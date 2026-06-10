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
  findAndCount: jest.fn(),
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
    await expect(service.create({ name: 'Toyota' }, 'user@test.com')).rejects.toThrow(ConflictException);
  });

  it('deve listar brands paginadas', async () => {
    mockRepo.findAndCount.mockResolvedValue([[mockBrand], 1]);
    const result = await service.findAll(1, 10);
    expect(result.data).toEqual([mockBrand]);
    expect(result.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
  });

  it('deve calcular totalPages corretamente', async () => {
    mockRepo.findAndCount.mockResolvedValue([[], 25]);
    const result = await service.findAll(2, 10);
    expect(result.meta.totalPages).toBe(3);
    expect(result.meta.page).toBe(2);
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
    mockRepo.findOne.mockResolvedValueOnce(mockBrand).mockResolvedValueOnce(null);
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

  // ── metadados de auditoria ──────────────────────────────────────────────────

  it('deve incluir snapshot "after" nos metadados ao criar', async () => {
    const fresh = { ...mockBrand, name: 'Toyota' };
    mockRepo.findOne.mockResolvedValue(null);
    mockRepo.create.mockReturnValue(fresh);
    mockRepo.save.mockResolvedValue(fresh);
    await service.create({ name: 'Toyota' }, 'user@test.com');
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'brand.created',
        metadata: { after: expect.objectContaining({ id: 1, name: 'Toyota' }) },
      }),
    );
  });

  it('deve incluir snapshots "before" e "after" nos metadados ao atualizar', async () => {
    const brandBefore = { ...mockBrand, name: 'Toyota' };
    const brandAfter  = { ...mockBrand, name: 'Honda' };
    mockRepo.findOne.mockResolvedValueOnce(brandBefore).mockResolvedValueOnce(null);
    mockRepo.save.mockResolvedValue(brandAfter);
    await service.update(1, { name: 'Honda' }, 'user@test.com');
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'brand.updated',
        metadata: {
          before: expect.objectContaining({ name: 'Toyota' }),
          after:  expect.objectContaining({ name: 'Honda' }),
        },
      }),
    );
  });

  it('deve incluir snapshot "before" nos metadados ao remover', async () => {
    const fresh = { ...mockBrand, name: 'Toyota' };
    mockRepo.findOne.mockResolvedValue(fresh);
    mockRepo.remove.mockResolvedValue(undefined);
    await service.remove(1, 'user@test.com');
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'brand.deleted',
        metadata: { before: expect.objectContaining({ id: 1, name: 'Toyota' }) },
      }),
    );
  });
});
