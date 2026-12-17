-- Perfil somente leitura: ve o painel do admin, menos Funcionarios, e nao altera nada.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'VISUALIZADOR';
