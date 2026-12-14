import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  // Mesmo escopo e mesmo gate do CI (jest.unit.config.ts herda daqui): só o
  // código que os testes unitários exercitam. Repositórios, configuração e
  // bootstrap são cobertos pelos testes de integração e e2e.
  collectCoverageFrom: [
    'src/domain/**/*.(t|j)s',
    'src/application/**/*.(t|j)s',
    'src/infrastructure/services/**/*.(t|j)s',
    'src/presentation/controllers/**/*.(t|j)s',
    'src/auth/**/*.(t|j)s',
    'src/mail/**/*.(t|j)s',
    'src/listener/**/*.(t|j)s',
    'src/common/filters/**/*.(t|j)s',
    '!**/*.module.ts',
    '!**/*.interface.ts',
    '!**/*.enum.ts',
  ],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests/'],
  // Sem isso, "npm test" casa com TODOS os specs em tests/ (unit + integration +
  // e2e + arch) via glob padrao do Jest — duplicando test:unit/test:integration/
  // test:e2e e falhando nos e2e por faltar DATABASE_URL/JWT_SECRET (só
  // jest.e2e.config.ts carrega o .env.test). Escopo pro que é seguro rodar sem
  // infra externa; os outros configs continuam com seus proprios testMatch.
  testMatch: [
    '<rootDir>/tests/unit/**/*.spec.ts',
    '<rootDir>/tests/arch/**/*.spec.ts',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  coverageThreshold: {
    global: {
      branches: 90,
      functions: 90,
      lines: 90,
      statements: 90,
    },
  },
};

export default config;
