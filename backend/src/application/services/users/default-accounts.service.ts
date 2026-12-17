import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IUserRepository } from '@/domain/repositories/user.repository';
import { IHashService } from '@/application/ports/hash.service';
import { BCRYPT_ROUNDS_USER_CREATION } from '@/common/constants/security.constants';
import { Status, UserCategory, UserRole, UserType } from '@/domain/enums/enums';
import { UserEntity } from '@/domain/entities/user.entity';

// Mesma politica de senha do cadastro de usuarios (CreateUserDto).
const PASSWORD_POLICY =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,72}$/;

/**
 * Contas de TESTE embutidas de proposito (decisao do projeto: ambiente de
 * demonstracao/avaliacao). Qualquer `DEFAULT_ADMIN_*` ou `DEFAULT_ALUNO_*` no
 * ambiente sobrescreve estes valores; `DEFAULT_ACCOUNTS_DISABLED=true` desliga a
 * criacao (use em producao real). Em NODE_ENV=test nada e criado por padrao, para
 * nao sujar a base dos testes.
 */
const TEST_ACCOUNTS = {
  DEFAULT_ADMIN: { email: 'admin@qualeider.test', password: 'Teste@12345', name: 'Administrador de Teste' },
  DEFAULT_ALUNO: { email: 'aluno@qualeider.test', password: 'Aluno@12345', name: 'Aluno de Teste' },
} as const;

type Prefix = keyof typeof TEST_ACCOUNTS;

interface AccountSpec {
  prefix: Prefix;
  role: UserRole;
  label: string;
  fallbackName: string;
}

const ADMIN_SPEC: AccountSpec = { prefix: 'DEFAULT_ADMIN', role: UserRole.ADMIN, label: 'ADMIN', fallbackName: 'Administrador' };
// Aluno = perfil VISUALIZADOR: ve o painel do admin, mas nao altera nada.
const ALUNO_SPEC: AccountSpec = { prefix: 'DEFAULT_ALUNO', role: UserRole.VISUALIZADOR, label: 'ALUNO', fallbackName: 'Aluno' };

/**
 * Garante, na subida da aplicacao, as contas fixas do sistema (login por e-mail e
 * senha, sem Google):
 *
 * - o UNICO ADMIN fixo;
 * - um ALUNO (perfil VAQUEIRO) vinculado a esse admin, para visitantes e alunos
 *   entrarem e verem o rebanho sem conta Google do IFPE.
 *
 * As demais contas vem do login pelo Google ou sao criadas por um admin
 * (Funcionarios).
 *
 * - Sem variaveis, usa as contas de teste (`TEST_ACCOUNTS`). Defina
 *   `DEFAULT_ADMIN_*`/`DEFAULT_ALUNO_*` para trocar ou
 *   `DEFAULT_ACCOUNTS_DISABLED=true` para nao criar nada.
 * - O aluno so e criado se o admin existir, e fica vinculado a ele (`adminId`).
 * - Idempotente: se o e-mail ja existe, a conta nao e alterada (senha incluida),
 *   exceto que, se estiver inativa, e reativada a cada subida.
 * - Sem corrida: chamadas simultaneas no mesmo processo compartilham uma unica
 *   execucao, e se outra instancia criar a conta no meio do caminho, a conta criada
 *   por ela e adotada como existente.
 * - Falha aqui nunca derruba a API: apenas registra o motivo.
 */
@Injectable()
export class DefaultAccountsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DefaultAccountsService.name);
  private inFlight: Promise<void> | null = null;

  constructor(
    @Inject(IUserRepository) private readonly userRepository: IUserRepository,
    @Inject(IHashService) private readonly hashService: IHashService,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.ensureDefaultAccounts();
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.error(`Conta padrao nao foi criada: ${reason}`);
    }
  }

  /** Chamadas durante uma execucao em andamento reaproveitam a mesma promessa. */
  ensureDefaultAccounts(): Promise<void> {
    if (!this.inFlight) {
      this.inFlight = this.ensureAll().finally(() => {
        this.inFlight = null;
      });
    }
    return this.inFlight;
  }

  private async ensureAll(): Promise<void> {
    if (this.isDisabled()) return;

    const admin = await this.ensureAccount(ADMIN_SPEC);
    if (!admin) return;
    if (admin.role !== UserRole.ADMIN) {
      this.logger.warn('E-mail do admin padrao pertence a uma conta que nao e ADMIN; aluno padrao nao criado.');
      return;
    }
    await this.ensureAccount(ALUNO_SPEC, admin.id);
  }

  /** Cria a conta se faltar; devolve a conta (existente ou criada) ou null. */
  private async ensureAccount(spec: AccountSpec, adminId?: number): Promise<UserEntity | null> {
    const email = this.read(`${spec.prefix}_EMAIL`)?.toLowerCase();
    const password = this.read(`${spec.prefix}_PASSWORD`);
    if (!email || !password) return null;

    if (!PASSWORD_POLICY.test(password)) {
      this.logger.warn(`${spec.prefix}_PASSWORD fora da politica de senha; conta ${spec.label} nao criada.`);
      return null;
    }

    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      await this.keepActive(spec, email, existing);
      return existing;
    }

    const hashedPassword = await this.hashService.hash(password, BCRYPT_ROUNDS_USER_CREATION);
    try {
      const created = await this.userRepository.create({
        name: this.read(`${spec.prefix}_NAME`) ?? spec.fallbackName,
        email,
        password: hashedPassword,
        role: spec.role,
        userType: UserType.Pecuarista,
        userCategory: UserCategory.Fisica,
        city: this.read('DEFAULT_ACCOUNTS_CITY') ?? 'Belo Jardim',
        state: this.read('DEFAULT_ACCOUNTS_STATE') ?? 'PE',
        ...(adminId === undefined ? {} : { adminId }),
      });
      this.logger.log(`Conta padrao ${spec.label} criada: ${created.email} (ID: ${created.id})`);
      return created;
    } catch (error) {
      // Corrida entre instancias: outra criou a conta depois do nosso `findByEmail`
      // e o `create` bateu na unicidade do e-mail. Se a conta existe agora, segue
      // como se ja existisse; qualquer outra falha continua sendo propagada.
      const raced = await this.userRepository.findByEmail(email);
      if (!raced) throw error;
      await this.keepActive(spec, email, raced);
      return raced;
    }
  }

  /**
   * Conta ja existe: senha, perfil e dados ficam como estao, mas ela precisa
   * continuar ativa (alguem pode ter desativado a conta padrao).
   */
  private async keepActive(spec: AccountSpec, email: string, existing: UserEntity): Promise<void> {
    if (existing.status === Status.Active) return;
    await this.userRepository.update(existing.id, { status: Status.Active });
    this.logger.warn(`Conta padrao ${spec.label} reativada: ${email} (ID: ${existing.id})`);
  }

  /** E-mails das contas padrao em vigor (vazio se a criacao esta desligada). */
  getDefaultEmails(): string[] {
    if (this.isDisabled()) return [];
    return [ADMIN_SPEC, ALUNO_SPEC]
      .map((spec) => this.read(`${spec.prefix}_EMAIL`)?.toLowerCase())
      .filter((email): email is string => Boolean(email));
  }

  private isDisabled(): boolean {
    return this.configService.get<string>('DEFAULT_ACCOUNTS_DISABLED')?.trim().toLowerCase() === 'true';
  }

  /** Valor do ambiente; sem ele, o da conta de teste (exceto em NODE_ENV=test). */
  private read(key: string): string | undefined {
    const value = this.configService.get<string>(key)?.trim();
    if (value) return value;

    const match = /^(DEFAULT_ADMIN|DEFAULT_ALUNO)_(EMAIL|PASSWORD|NAME)$/.exec(key);
    if (!match || this.configService.get<string>('NODE_ENV') === 'test') return undefined;
    return TEST_ACCOUNTS[match[1] as Prefix][match[2].toLowerCase() as 'email' | 'password' | 'name'];
  }
}
