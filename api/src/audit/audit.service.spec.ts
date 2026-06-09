import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { AuditService } from './audit.service';
import { AuditLog } from './audit.schema';

jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

const mockModel = { create: jest.fn() };

describe('AuditService', () => {
  let service: AuditService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        { provide: getModelToken(AuditLog.name), useValue: mockModel },
      ],
    }).compile();
    service = module.get<AuditService>(AuditService);
    jest.clearAllMocks();
  });

  it('deve registrar auditoria ao criar vehicle', async () => {
    mockModel.create.mockResolvedValue({});
    await service.log({
      action: 'vehicle.created',
      resource: 'vehicles',
      resource_id: 1,
      user_id: 1,
    });
    expect(mockModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'vehicle.created',
        resource: 'vehicles',
      }),
    );
  });

  it('deve registrar auditoria ao atualizar vehicle', async () => {
    mockModel.create.mockResolvedValue({});
    await service.log({
      action: 'vehicle.updated',
      resource: 'vehicles',
      resource_id: 1,
      user_id: 1,
    });
    expect(mockModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'vehicle.updated' }),
    );
  });

  it('deve registrar auditoria ao remover vehicle', async () => {
    mockModel.create.mockResolvedValue({});
    await service.log({
      action: 'vehicle.deleted',
      resource: 'vehicles',
      resource_id: 1,
      user_id: 1,
    });
    expect(mockModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'vehicle.deleted' }),
    );
  });

  it('deve registrar auditoria ao criar brand', async () => {
    mockModel.create.mockResolvedValue({});
    await service.log({
      action: 'brand.created',
      resource: 'brands',
      resource_id: 1,
    });
    expect(mockModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'brand.created' }),
    );
  });

  it('deve registrar auditoria ao atualizar brand', async () => {
    mockModel.create.mockResolvedValue({});
    await service.log({
      action: 'brand.updated',
      resource: 'brands',
      resource_id: 1,
    });
    expect(mockModel.create).toHaveBeenCalled();
  });

  it('deve registrar auditoria ao remover brand', async () => {
    mockModel.create.mockResolvedValue({});
    await service.log({
      action: 'brand.deleted',
      resource: 'brands',
      resource_id: 1,
    });
    expect(mockModel.create).toHaveBeenCalled();
  });

  it('não deve lançar erro se MongoDB indisponível', async () => {
    mockModel.create.mockRejectedValue(new Error('MongoNetworkError'));
    await expect(
      service.log({ action: 'vehicle.created', resource: 'vehicles' }),
    ).resolves.toBeUndefined();
  });
});
