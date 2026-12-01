import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { AnimalsService } from '@/application/services/animals/animals.service';
import { createAnimal } from '../../../factories/animal.factory';
import { createUser } from '../../../factories/user.factory';
import { CreateAnimalDto } from '@/application/dtos/animals/create-animal.dto';
import { AnimalType, UserRole } from '@/domain/enums/enums';
import { IAnimalRepository } from '@/domain/repositories/animal.repository';
import { IUserRepository } from '@/domain/repositories/user.repository';
import { IDailyCollectionRepository } from '@/domain/repositories/daily-collection.repository';
import { EntityNotFoundException } from '@/common/exceptions/entity-not-found.exception';
import { BusinessException } from '@/common/exceptions/business.exception';
import { ActivityLogService } from '@/application/services/activity-logs/activity-logs.service';

/**
 * Casos do AnimalsService que o spec principal nao cobria: validacao de mae/pai,
 * reconciliacao de parentesco pelo numero do brinco, checagens de rebanho e
 * leitura com escopo.
 */
describe('AnimalsService (parentesco, rebanho e leitura)', () => {
  let service: AnimalsService;
  let animalRepository: jest.Mocked<IAnimalRepository>;
  let userRepository: jest.Mocked<IUserRepository>;

  const admin = createUser({ id: 1, role: UserRole.ADMIN, adminId: null });
  const baseDto: CreateAnimalDto = {
    name: 'Mimosa',
    animalType: AnimalType.Vaca,
    breed: 'Leiteira',
    age: 3,
    userId: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnimalsService,
        {
          provide: IAnimalRepository,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findById: jest.fn(),
            findConflictingTagNumber: jest.fn().mockResolvedValue(null),
            findPendingByParentCode: jest.fn().mockResolvedValue([]),
            findProductionSummary: jest.fn(),
            update: jest.fn(),
            softDelete: jest.fn(),
          },
        },
        {
          provide: IUserRepository,
          useValue: { findById: jest.fn(), findByIdAny: jest.fn() },
        },
        {
          provide: IDailyCollectionRepository,
          useValue: { countItemsByAnimalId: jest.fn() },
        },
        { provide: ActivityLogService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = module.get(AnimalsService);
    animalRepository = module.get(IAnimalRepository);
    userRepository = module.get(IUserRepository);
    userRepository.findById.mockResolvedValue(admin);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('nega quando um ADMIN tenta cadastrar animal para usuario de outro rebanho', async () => {
      userRepository.findById.mockResolvedValue(createUser({ id: 9, role: UserRole.ADMIN, adminId: null }));

      await expect(
        service.create({ ...baseDto, userId: 9 }, { id: 1, role: UserRole.ADMIN, adminId: null }),
      ).rejects.toThrow(ForbiddenException);
      expect(animalRepository.create).not.toHaveBeenCalled();
    });

    it('recusa mae inexistente', async () => {
      animalRepository.findById.mockResolvedValue(null);

      await expect(service.create({ ...baseDto, motherId: 50 })).rejects.toThrow(EntityNotFoundException);
      expect(animalRepository.create).not.toHaveBeenCalled();
    });

    it('recusa pai que pertence a outro produtor', async () => {
      animalRepository.findById.mockResolvedValue(createAnimal({ id: 60, userId: 2 }));

      await expect(service.create({ ...baseDto, fatherId: 60 })).rejects.toThrow(BusinessException);
      expect(animalRepository.create).not.toHaveBeenCalled();
    });

    it('aceita mae e pai do mesmo produtor', async () => {
      animalRepository.findById.mockImplementation(async (id) => createAnimal({ id: Number(id), userId: 1 }));
      animalRepository.create.mockResolvedValue(createAnimal({ id: 70, userId: 1, tagNumber: null as any }));

      await service.create({ ...baseDto, motherId: 50, fatherId: 60 });

      expect(animalRepository.findById).toHaveBeenCalledWith(50);
      expect(animalRepository.findById).toHaveBeenCalledWith(60);
      expect(animalRepository.create).toHaveBeenCalled();
    });

    it('vincula filhos pendentes que citavam o brinco do novo animal como mae ou pai', async () => {
      animalRepository.create.mockResolvedValue(createAnimal({ id: 80, userId: 1, tagNumber: '15' }));
      animalRepository.findPendingByParentCode.mockResolvedValue([
        createAnimal({ id: 81, motherCode: '15', motherId: null as any, fatherCode: null as any }),
        createAnimal({ id: 82, fatherCode: '15', fatherId: null as any, motherCode: null as any }),
        createAnimal({ id: 83, motherCode: '15', motherId: 99 }),
      ]);

      await service.create({ ...baseDto, tagNumber: '15' });

      expect(animalRepository.findPendingByParentCode).toHaveBeenCalledWith(1, '15');
      expect(animalRepository.update).toHaveBeenCalledWith(81, { motherId: 80 });
      expect(animalRepository.update).toHaveBeenCalledWith(82, { fatherId: 80 });
      expect(animalRepository.update).not.toHaveBeenCalledWith(83, expect.anything());
    });
  });

  describe('update', () => {
    it('valida mae e pai e reconcilia ao trocar o brinco', async () => {
      animalRepository.findById.mockImplementation(async (id) =>
        createAnimal({ id: Number(id), userId: 1, tagNumber: Number(id) === 5 ? '5' : undefined }),
      );
      animalRepository.update.mockResolvedValue(createAnimal({ id: 5, userId: 1, tagNumber: '7' }));

      await service.update(5, { tagNumber: '7', motherId: 50, fatherId: 60 } as any);

      expect(animalRepository.findById).toHaveBeenCalledWith(50);
      expect(animalRepository.findById).toHaveBeenCalledWith(60);
      expect(animalRepository.findPendingByParentCode).toHaveBeenCalledWith(1, '7');
    });
  });

  describe('getProductionSummary', () => {
    it('consulta o resumo no escopo do rebanho de quem pede', async () => {
      const start = new Date('2026-11-01');
      const end = new Date('2026-11-30');
      animalRepository.findProductionSummary.mockResolvedValue([] as any);

      await service.getProductionSummary({ id: 1, role: UserRole.ADMIN, adminId: null }, start, end);

      expect(animalRepository.findProductionSummary).toHaveBeenCalledWith({ adminGroupId: 1 }, start, end);
    });
  });

  describe('leitura com escopo', () => {
    it('findOne com leitor de outro rebanho e negado', async () => {
      animalRepository.findById.mockResolvedValue(createAnimal({ id: 5, userId: 9 }));
      userRepository.findByIdAny.mockResolvedValue(createUser({ id: 9, role: UserRole.ADMIN, adminId: null }));

      await expect(service.findOne(5, { id: 1, role: UserRole.ADMIN, adminId: null })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('findOne com o proprio dono como leitor retorna o animal', async () => {
      const animal = createAnimal({ id: 5, userId: 1 });
      animalRepository.findById.mockResolvedValue(animal);

      await expect(service.findOne(5, { id: 1, role: UserRole.ADMIN })).resolves.toBe(animal);
    });

    it('assertCanReadUserData recusa usuario inexistente', async () => {
      userRepository.findByIdAny.mockResolvedValue(null);

      await expect(service.assertCanReadUserData(9, { id: 1, role: UserRole.ADMIN })).rejects.toThrow(
        EntityNotFoundException,
      );
    });
  });
});
