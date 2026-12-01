import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { DailyCollectionsService } from '@/application/services/daily-collections/daily-collections.service';
import { createDailyCollection } from '../../../factories/daily-collection.factory';
import { createUser } from '../../../factories/user.factory';
import { createAnimal } from '../../../factories/animal.factory';
import { MilkingPlace, UserRole } from '@/domain/enums/enums';
import { EntityNotFoundException } from '@/common/exceptions/entity-not-found.exception';
import { BusinessException } from '@/common/exceptions/business.exception';
import { IDailyCollectionRepository } from '@/domain/repositories/daily-collection.repository';
import { IUserRepository } from '@/domain/repositories/user.repository';
import { IAnimalRepository } from '@/domain/repositories/animal.repository';
import { IDestinationRepository } from '@/domain/repositories/destination.repository';
import { ActivityLogService } from '@/application/services/activity-logs/activity-logs.service';

/**
 * Casos do DailyCollectionsService que o spec principal nao cobria: rebanho
 * diferente no cadastro, leitura com escopo, data futura na edicao e historico
 * por animal.
 */
describe('DailyCollectionsService (rebanho e leitura com escopo)', () => {
  let service: DailyCollectionsService;
  let collections: jest.Mocked<IDailyCollectionRepository>;
  let users: jest.Mocked<IUserRepository>;
  let animals: jest.Mocked<IAnimalRepository>;

  const admin = { id: 1, role: UserRole.ADMIN, adminId: null };
  const otherAdmin = createUser({ id: 9, role: UserRole.ADMIN, adminId: null });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DailyCollectionsService,
        {
          provide: IDailyCollectionRepository,
          useValue: {
            create: jest.fn(),
            findById: jest.fn(),
            findByAnimalId: jest.fn(),
            update: jest.fn(),
            updateItems: jest.fn(),
            softDelete: jest.fn(),
          },
        },
        { provide: IAnimalRepository, useValue: { findById: jest.fn(), findByIds: jest.fn() } },
        { provide: IUserRepository, useValue: { findById: jest.fn(), findByIdAny: jest.fn() } },
        { provide: IDestinationRepository, useValue: { findById: jest.fn() } },
        { provide: ActivityLogService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = module.get(DailyCollectionsService);
    collections = module.get(IDailyCollectionRepository);
    users = module.get(IUserRepository);
    animals = module.get(IAnimalRepository);
  });

  afterEach(() => jest.clearAllMocks());

  it('nega quando um ADMIN registra coleta para usuario de outro rebanho', async () => {
    users.findById.mockResolvedValue(otherAdmin);

    await expect(
      service.create(
        {
          quantity: 10,
          userId: 9,
          numAnimals: 1,
          numOrdens: 1,
          rationProvided: false,
          milkingPlace: MilkingPlace.Curral,
          technicalAssistance: false,
          collectionDate: new Date(),
        } as any,
        admin,
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(collections.create).not.toHaveBeenCalled();
  });

  it('findOne nega leitor de outro rebanho', async () => {
    collections.findById.mockResolvedValue(createDailyCollection({ id: 3, userId: 9 }));
    users.findByIdAny.mockResolvedValue(otherAdmin);

    await expect(service.findOne(3, admin)).rejects.toThrow(ForbiddenException);
  });

  it('assertCanReadUserData recusa usuario inexistente', async () => {
    users.findByIdAny.mockResolvedValue(null);

    await expect(service.assertCanReadUserData(9, admin)).rejects.toThrow(EntityNotFoundException);
  });

  it('update recusa data de coleta futura', async () => {
    collections.findById.mockResolvedValue(createDailyCollection({ id: 3, userId: 1 }));
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await expect(service.update(3, { collectionDate: tomorrow } as any)).rejects.toThrow(BusinessException);
    expect(collections.update).not.toHaveBeenCalled();
  });

  describe('findHistoryByAnimal', () => {
    it('sem leitor, consulta direto o historico', async () => {
      collections.findByAnimalId.mockResolvedValue([] as any);

      await service.findHistoryByAnimal(5);

      expect(animals.findById).not.toHaveBeenCalled();
      expect(collections.findByAnimalId).toHaveBeenCalledWith(5);
    });

    it('com leitor, recusa animal inexistente', async () => {
      animals.findById.mockResolvedValue(null);

      await expect(service.findHistoryByAnimal(5, admin)).rejects.toThrow(EntityNotFoundException);
    });

    it('com leitor do mesmo dono, retorna o historico', async () => {
      animals.findById.mockResolvedValue(createAnimal({ id: 5, userId: 1 }));
      collections.findByAnimalId.mockResolvedValue([] as any);

      await expect(service.findHistoryByAnimal(5, admin)).resolves.toEqual([]);
    });

    it('com leitor de outro rebanho, nega', async () => {
      animals.findById.mockResolvedValue(createAnimal({ id: 5, userId: 9 }));
      users.findByIdAny.mockResolvedValue(otherAdmin);

      await expect(service.findHistoryByAnimal(5, admin)).rejects.toThrow(ForbiddenException);
      expect(collections.findByAnimalId).not.toHaveBeenCalled();
    });
  });
});
