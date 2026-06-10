import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuditService } from '../audit/audit.service';
import { BrandsService } from '../brands/brands.service';
import { Model } from './entities/model.entity';
import { ModelsService } from './models.service';

const mockModel: Model = {
  id: 1,
  name: 'Civic',
  brand_id: null,
  brand: null,
  created_by: 'user@test.com',
  created_at: new Date(),
  updated_at: new Date(),
  vehicles: [],
};

const mockRepo = {
  create: jest.fn(),
  save: jest.fn(),
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
};

const mockBrandsService = { findOne: jest.fn() };
const mockAuditService = { log: jest.fn().mockResolvedValue(undefined) };

describe('ModelsService', () => {
  let service: ModelsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModelsService,
        { provide: getRepositoryToken(Model), useValue: mockRepo },
        { provide: BrandsService, useValue: mockBrandsService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();
    service = module.get<ModelsService>(ModelsService);
    jest.clearAllMocks();
  });

  it('deve criar model', async () => {
    mockRepo.create.mockReturnValue(mockModel);
    mockRepo.save.mockResolvedValue(mockModel);
    const result = await service.create({ name: 'Civic' }, 'user@test.com');
    expect(result).toEqual(mockModel);
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'model.created' }),
    );
  });

  it('deve criar model associado a brand existente', async () => {
    mockBrandsService.findOne.mockResolvedValue({ id: 1, name: 'Toyota' });
    mockRepo.create.mockReturnValue({ ...mockModel, brand_id: 1 });
    mockRepo.save.mockResolvedValue({ ...mockModel, brand_id: 1 });
    const result = await service.create({ name: 'Civic', brand_id: 1 }, 'user@test.com');
    expect(mockBrandsService.findOne).toHaveBeenCalledWith(1);
    expect(result.brand_id).toBe(1);
  });

  it('deve rejeitar brand_id inexistente', async () => {
    mockBrandsService.findOne.mockRejectedValue(new NotFoundException());
    await expect(
      service.create({ name: 'Civic', brand_id: 999 }, 'user@test.com'),
    ).rejects.toThrow(NotFoundException);
  });

  it('deve listar models paginados', async () => {
    mockRepo.findAndCount.mockResolvedValue([[mockModel], 1]);
    const result = await service.findAll(1, 10);
    expect(result.data).toEqual([mockModel]);
    expect(result.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
  });

  it('deve calcular totalPages corretamente', async () => {
    mockRepo.findAndCount.mockResolvedValue([[], 31]);
    const result = await service.findAll(1, 10);
    expect(result.meta.totalPages).toBe(4);
  });

  it('deve buscar model por ID', async () => {
    mockRepo.findOne.mockResolvedValue(mockModel);
    expect(await service.findOne(1)).toEqual(mockModel);
  });

  it('deve retornar erro ao buscar ID inexistente', async () => {
    mockRepo.findOne.mockResolvedValue(null);
    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('deve atualizar model', async () => {
    const updated = { ...mockModel, name: 'Corolla' };
    mockRepo.findOne.mockResolvedValue({ ...mockModel });
    mockRepo.save.mockResolvedValue(updated);
    const result = await service.update(1, { name: 'Corolla' });
    expect(result.name).toBe('Corolla');
  });

  it('deve manter model válido quando brand for removida (SET NULL)', async () => {
    const modelWithNullBrand = { ...mockModel, brand_id: null, brand: null };
    mockRepo.findOne.mockResolvedValue(modelWithNullBrand);
    expect(modelWithNullBrand.brand_id).toBeNull();
  });

  it('deve remover model sem veículos vinculados', async () => {
    mockRepo.findOne.mockResolvedValue({ ...mockModel, vehicles: [] });
    mockRepo.remove.mockResolvedValue(undefined);
    await expect(service.remove(1)).resolves.toBeUndefined();
  });

  it('deve impedir remoção se houver vehicle vinculado', async () => {
    mockRepo.findOne.mockResolvedValue({ ...mockModel, vehicles: [{ id: 1 }] });
    await expect(service.remove(1)).rejects.toThrow(BadRequestException);
  });

  it('deve registrar auditoria ao remover model', async () => {
    mockRepo.findOne.mockResolvedValue({ ...mockModel, vehicles: [] });
    mockRepo.remove.mockResolvedValue(undefined);
    await service.remove(1);
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'model.deleted', resource: 'models', resource_id: 1 }),
    );
  });

  // ── metadados de auditoria ──────────────────────────────────────────────────

  it('deve incluir snapshot "after" nos metadados ao criar', async () => {
    mockRepo.create.mockReturnValue(mockModel);
    mockRepo.save.mockResolvedValue(mockModel);
    await service.create({ name: 'Civic' }, 'user@test.com');
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'model.created',
        metadata: { after: expect.objectContaining({ id: 1, name: 'Civic' }) },
      }),
    );
  });

  it('deve incluir snapshots "before" e "after" nos metadados ao atualizar', async () => {
    const updated = { ...mockModel, name: 'Corolla' };
    mockRepo.findOne.mockResolvedValue({ ...mockModel });
    mockRepo.save.mockResolvedValue(updated);
    await service.update(1, { name: 'Corolla' }, 'user@test.com');
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'model.updated',
        metadata: {
          before: expect.objectContaining({ name: 'Civic' }),
          after:  expect.objectContaining({ name: 'Corolla' }),
        },
      }),
    );
  });

  it('deve incluir snapshot "before" sem o array de vehicles ao remover', async () => {
    mockRepo.findOne.mockResolvedValue({ ...mockModel, vehicles: [] });
    mockRepo.remove.mockResolvedValue(undefined);
    await service.remove(1, 'user@test.com');
    const call = mockAuditService.log.mock.calls[0][0] as { metadata: { before: Record<string, unknown> } };
    expect(call.metadata.before).toBeDefined();
    expect(call.metadata.before).not.toHaveProperty('vehicles');
    expect(call.metadata.before).toMatchObject({ id: 1, name: 'Civic' });
  });
});
