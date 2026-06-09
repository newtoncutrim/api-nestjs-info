import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuditService } from '../audit/audit.service';
import { BrandsService } from './brands.service';
import { Brand } from './entities/brand.entity';

const mockBrand: Brand = {
  id: 1,
  name: 'Toyota',
  created_by: 'user@test.com',
  created_at: new Date(),
  updated_at: new Date(),
  models: [],
};

const mockRepo = {
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
};

const mockAuditService = { log: jest.fn().mockResolvedValue(undefined) };

describe('BrandsService', () => {
  let service: BrandsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BrandsService,
        { provide: getRepositoryToken(Brand), useValue: mockRepo },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();
    service = module.get<BrandsService>(BrandsService);
    jest.clearAllMocks();
  });

  it('deve criar brand', async () => {
    mockRepo.findOne.mockResolvedValue(null);
    mockRepo.create.mockReturnValue(mockBrand);
    mockRepo.save.mockResolvedValue(mockBrand);
    const result = await service.create({ name: 'Toyota' }, 'user@test.com');
    expect(result).toEqual(mockBrand);
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'brand.created' }),
    );
  });

  it('não deve criar brand duplicada', async () => {
    mockRepo.findOne.mockResolvedValue(mockBrand);
    await expect(
      service.create({ name: 'Toyota' }, 'user@test.com'),
    ).rejects.toThrow(ConflictException);
  });

  it('deve listar brands', async () => {
    mockRepo.find.mockResolvedValue([mockBrand]);
    expect(await service.findAll()).toEqual([mockBrand]);
  });

  it('deve buscar brand por ID', async () => {
    mockRepo.findOne.mockResolvedValue(mockBrand);
    expect(await service.findOne(1)).toEqual(mockBrand);
  });

  it('deve retornar 404 para brand inexistente', async () => {
    mockRepo.findOne.mockResolvedValue(null);
    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('deve atualizar brand', async () => {
    const updated = { ...mockBrand, name: 'Honda' };
    mockRepo.findOne
      .mockResolvedValueOnce(mockBrand)
      .mockResolvedValueOnce(null);
    mockRepo.save.mockResolvedValue(updated);
    const result = await service.update(1, { name: 'Honda' });
    expect(result.name).toBe('Honda');
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'brand.updated' }),
    );
  });

  it('deve remover brand', async () => {
    mockRepo.findOne.mockResolvedValue(mockBrand);
    mockRepo.remove.mockResolvedValue(undefined);
    await expect(service.remove(1)).resolves.toBeUndefined();
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'brand.deleted' }),
    );
  });
});
