import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { ReadOnlyRoleGuard } from '@/application/guards/read-only-role.guard';
import { UserRole } from '@/domain/enums/enums';

const contextWith = (method: string, user: unknown) =>
  ({ switchToHttp: () => ({ getRequest: () => ({ method, user }) }) }) as unknown as ExecutionContext;

describe('ReadOnlyRoleGuard', () => {
  const guard = new ReadOnlyRoleGuard();
  const visualizador = { id: 3, role: UserRole.VISUALIZADOR, adminId: 1 };

  it.each(['GET', 'HEAD', 'OPTIONS', 'get'])('libera leitura (%s) do VISUALIZADOR', (method) => {
    expect(guard.canActivate(contextWith(method, visualizador))).toBe(true);
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('recusa escrita (%s) do VISUALIZADOR', (method) => {
    expect(() => guard.canActivate(contextWith(method, visualizador))).toThrow(ForbiddenException);
  });

  it.each([
    ['ADMIN', { id: 1, role: UserRole.ADMIN }],
    ['VAQUEIRO', { id: 2, role: UserRole.VAQUEIRO }],
    ['rota pública, sem usuário', undefined],
  ])('não interfere na escrita de %s', (_label, user) => {
    expect(guard.canActivate(contextWith('POST', user))).toBe(true);
  });
});
