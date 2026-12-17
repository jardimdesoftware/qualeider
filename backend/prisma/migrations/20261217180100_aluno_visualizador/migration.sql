-- A conta padrao de aluno vira somente leitura (ve o painel do admin, nao altera nada).
-- Migration separada: o valor novo do enum so pode ser usado depois do commit da anterior.
UPDATE "User" SET "role" = 'VISUALIZADOR' WHERE "email" = 'aluno@qualeider.test' AND "role" = 'VAQUEIRO';
