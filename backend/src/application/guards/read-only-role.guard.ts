import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { UserRole } from '@/domain/enums/enums';

/** Métodos que só leem. Qualquer outro altera dados. */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Guard global: o perfil VISUALIZADOR é somente leitura. Ele vê o painel do
 * admin, mas qualquer requisição que altere dados (POST, PUT, PATCH, DELETE) é
 * recusada aqui, antes de chegar ao controller. Roda depois do JwtAuthGuard,
 * que popula `request.user`; rotas públicas (sem usuário) passam direto.
 */
@Injectable()
export class ReadOnlyRoleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const role = request.user?.role;

    if (role === UserRole.VISUALIZADOR && !SAFE_METHODS.has(String(request.method).toUpperCase())) {
      throw new ForbiddenException(
        'Este perfil é somente de visualização e não pode alterar dados.',
      );
    }
    return true;
  }
}
