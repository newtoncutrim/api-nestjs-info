import { ConflictException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../cache/cache.service';
import { MessagingService } from '../messaging/messaging.service';
import { ModelsService } from '../models/models.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { Vehicle } from './entities/vehicle.entity';
import { VehiclesService } from './vehicles.service';

const mockVehicle: Vehicle = {
  id: 1,
  license_plate: 'ABC-1234',
  chassis: 'CH001',
  renavam: 'RN001',
  year: 2022,
  model_id: 1,
  model: {
    id: 1,
    name: 'Civic',
    brand_id: null,
    brand: null,
    created_by: null,
    created_at: new Date(),
    updated_at: new Date(),
    vehicles: [],
  },
  created_by: 'user@test.com',
  created_at: new Date(),
  updated_at: new Date(),
};

const mockRepo = {
  create: jest.fn(),
  save: jest.fn(),
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
};

const mockModelsService = { findOne: jest.fn() };
const mockCacheService = {
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue(undefined),
  del: jest.fn().mockResolvedValue(undefined),
  delByPattern: jest.fn().mockResolvedValue(undefined),
};
const mockConfigService = { get: jest.fn().mockReturnValue(300) };
const mockMessagingService = { publish: jest.fn().mockResolvedValue(undefined) };
const mockAuditService = { log: jest.fn().mockResolvedValue(undefined) };

describe('VehiclesService', () => {
  let service: VehiclesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VehiclesService,
        { provide: getRepositoryToken(Vehicle), useValue: mockRepo },
        { provide: ModelsService, useValue: mockModelsService },
        { provide: CacheService, useValue: mockCacheService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: MessagingService, useValue: mockMessagingService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();
    service = module.get<VehiclesService>(VehiclesService);
    jest.clearAllMocks();
    mockCacheService.get.mockResolvedValue(null);
  });

  const createDto: CreateVehicleDto = {
    license_plate: 'ABC-1234',
    chassis: 'CH001',
    renavam: 'RN001',
    year: 2022,
    model_id: 1,
  };

  it('deve criar vehicle com model existente', async () => {
    mockModelsService.findOne.mockResolvedValue({ id: 1 });
    mockRepo.findOne.mockResolvedValue(null);
    mockRepo.create.mockReturnValue(mockVehicle);
    mockRepo.save.mockResolvedValue(mockVehicle);
    const result = await service.create(createDto, 'user@test.com', 1);
    expect(result).toEqual(mockVehicle);
    expect(mockCacheService.delByPattern).toHaveBeenCalledWith('vehicles:list:');
    expect(mockMessagingService.publish).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'vehicle.created', vehicle_id: 1, user_id: 1 }),
    );
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'vehicle.created' }),
    );
  });

  it('não deve criar vehicle com model inexistente', async () => {
    mockModelsService.findOne.mockRejectedValue(new NotFoundException());
    await expect(service.create(createDto, 'user@test.com', 1)).rejects.toThrow(NotFoundException);
  });

  it('não deve criar vehicle com license_plate duplicada', async () => {
    mockModelsService.findOne.mockResolvedValue({ id: 1 });
    mockRepo.findOne.mockResolvedValueOnce({ id: 99 });
    await expect(service.create(createDto, 'user@test.com', 1)).rejects.toThrow(ConflictException);
  });

  it('não deve criar vehicle com chassis duplicado', async () => {
    mockModelsService.findOne.mockResolvedValue({ id: 1 });
    mockRepo.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 99 });
    await expect(service.create(createDto, 'user@test.com', 1)).rejects.toThrow(ConflictException);
  });

  it('não deve criar vehicle com renavam duplicado', async () => {
    mockModelsService.findOne.mockResolvedValue({ id: 1 });
    mockRepo.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 99 });
    await expect(service.create(createDto, 'user@test.com', 1)).rejects.toThrow(ConflictException);
  });

  it('deve listar vehicles paginados usando cache (hit)', async () => {
    const cached = { data: [mockVehicle], meta: { total: 1, page: 1, limit: 10, totalPages: 1 } };
    mockCacheService.get.mockResolvedValueOnce(cached);
    expect(await service.findAll(1, 10)).toEqual(cached);
    expect(mockRepo.findAndCount).not.toHaveBeenCalled();
  });

  it('deve listar vehicles paginados do banco quando cache miss', async () => {
    mockRepo.findAndCount.mockResolvedValue([[mockVehicle], 1]);
    const result = await service.findAll(1, 10);
    expect(result.data).toEqual([mockVehicle]);
    expect(result.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
    expect(mockCacheService.set).toHaveBeenCalledWith(
      'vehicles:list:1:10',
      result,
      300,
    );
  });

  it('deve respeitar page e limit na paginação', async () => {
    mockRepo.findAndCount.mockResolvedValue([[mockVehicle], 25]);
    const result = await service.findAll(2, 5);
    expect(result.meta.page).toBe(2);
    expect(result.meta.limit).toBe(5);
    expect(result.meta.total).toBe(25);
    expect(result.meta.totalPages).toBe(5);
  });

  it('deve buscar vehicle por ID usando cache (hit)', async () => {
    mockCacheService.get.mockResolvedValueOnce(mockVehicle);
    expect(await service.findOne(1)).toEqual(mockVehicle);
    expect(mockRepo.findOne).not.toHaveBeenCalled();
  });

  it('deve buscar vehicle por ID do banco quando cache miss', async () => {
    mockRepo.findOne.mockResolvedValue(mockVehicle);
    const result = await service.findOne(1);
    expect(result).toEqual(mockVehicle);
    expect(mockCacheService.set).toHaveBeenCalledWith('vehicles:item:1', mockVehicle, 300);
  });

  it('deve invalidar cache de lista ao criar vehicle', async () => {
    mockModelsService.findOne.mockResolvedValue({ id: 1 });
    mockRepo.findOne.mockResolvedValue(null);
    mockRepo.create.mockReturnValue(mockVehicle);
    mockRepo.save.mockResolvedValue(mockVehicle);
    await service.create(createDto, 'user@test.com', 1);
    expect(mockCacheService.delByPattern).toHaveBeenCalledWith('vehicles:list:');
  });

  it('deve invalidar cache de lista e item ao atualizar vehicle', async () => {
    mockRepo.findOne.mockResolvedValueOnce(mockVehicle).mockResolvedValue(null);
    mockModelsService.findOne.mockResolvedValue({ id: 1 });
    mockRepo.save.mockResolvedValue({ ...mockVehicle, year: 2023 });
    await service.update(1, { year: 2023 }, 1);
    expect(mockCacheService.delByPattern).toHaveBeenCalledWith('vehicles:list:');
    expect(mockCacheService.del).toHaveBeenCalledWith('vehicles:item:1');
    expect(mockMessagingService.publish).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'vehicle.updated', user_id: 1 }),
    );
  });

  it('deve invalidar cache de lista e item ao remover vehicle', async () => {
    mockRepo.findOne.mockResolvedValue(mockVehicle);
    mockRepo.remove.mockResolvedValue(undefined);
    await service.remove(1, 1);
    expect(mockCacheService.delByPattern).toHaveBeenCalledWith('vehicles:list:');
    expect(mockCacheService.del).toHaveBeenCalledWith('vehicles:item:1');
    expect(mockMessagingService.publish).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'vehicle.deleted' }),
    );
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'vehicle.deleted' }),
    );
  });

  it('deve retornar 404 ao buscar vehicle inexistente', async () => {
    mockRepo.findOne.mockResolvedValue(null);
    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('deve retornar 404 ao remover vehicle inexistente', async () => {
    mockRepo.findOne.mockResolvedValue(null);
    await expect(service.remove(999, 1)).rejects.toThrow(NotFoundException);
  });

  // ── metadados de auditoria ──────────────────────────────────────────────────

  it('deve incluir snapshot "after" nos metadados ao criar', async () => {
    mockModelsService.findOne.mockResolvedValue({ id: 1 });
    mockRepo.findOne.mockResolvedValue(null);
    mockRepo.create.mockReturnValue(mockVehicle);
    mockRepo.save.mockResolvedValue(mockVehicle);
    await service.create(createDto, 'user@test.com', 1);
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'vehicle.created',
        metadata: { after: expect.objectContaining({ id: 1, license_plate: 'ABC-1234' }) },
      }),
    );
  });

  it('deve incluir snapshots "before" e "after" nos metadados ao atualizar', async () => {
    const vehicle = { ...mockVehicle, year: 2022 };
    mockRepo.findOne.mockResolvedValueOnce(vehicle).mockResolvedValue(null);
    mockModelsService.findOne.mockResolvedValue({ id: 1 });
    const updated = { ...vehicle, year: 2024 };
    mockRepo.save.mockResolvedValue(updated);
    await service.update(1, { year: 2024 }, 1, 'user@test.com');
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'vehicle.updated',
        metadata: {
          before: expect.objectContaining({ year: 2022 }),
          after:  expect.objectContaining({ year: 2024 }),
        },
      }),
    );
  });

  it('deve incluir snapshot "before" nos metadados ao remover', async () => {
    mockRepo.findOne.mockResolvedValue(mockVehicle);
    mockRepo.remove.mockResolvedValue(undefined);
    await service.remove(1, 1, 'user@test.com');
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'vehicle.deleted',
        metadata: { before: expect.objectContaining({ id: 1, license_plate: 'ABC-1234' }) },
      }),
    );
  });
});
