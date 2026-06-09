import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { AuditService } from './audit.service';
import { AuditLog } from './audit.schema';

jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

const makeFindChain = (data: unknown[], count: number) => {
  const chain = {
    sort:  jest.fn().mockReturnThis(),
    skip:  jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean:  jest.fn().mockReturnThis(),
    exec:  jest.fn().mockResolvedValue(data),
  };
  return {
    find:             jest.fn().mockReturnValue(chain),
    countDocuments:   jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(count) }),
    create:           jest.fn(),
    _chain:           chain,
  };
};

describe('AuditService', () => {
  let service: AuditService;
  let mockModel: ReturnType<typeof makeFindChain>;

  beforeEach(async () => {
    mockModel = makeFindChain([], 0);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        { provide: getModelToken(AuditLog.name), useValue: mockModel },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
    jest.clearAllMocks();
  });

  // ── log() ──────────────────────────────────────────────────────
  describe('log()', () => {
    beforeEach(() => mockModel.create.mockResolvedValue({}));

    it.each([
      ['vehicle.created', 'vehicles', 1],
      ['vehicle.updated', 'vehicles', 2],
      ['vehicle.deleted', 'vehicles', 3],
      ['model.created',   'models',   1],
      ['model.updated',   'models',   2],
      ['model.deleted',   'models',   3],
      ['brand.created',   'brands',   1],
      ['brand.updated',   'brands',   2],
      ['brand.deleted',   'brands',   3],
      ['user.login',      'users',    1],
    ])('registra ação "%s" no recurso "%s"', async (action, resource, resource_id) => {
      await service.log({ action, resource, resource_id });
      expect(mockModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ action, resource }),
      );
    });

    it('inclui user_email quando fornecido', async () => {
      await service.log({
        action: 'vehicle.created',
        resource: 'vehicles',
        resource_id: 1,
        user_id: 1,
        user_email: 'user@test.com',
      });
      expect(mockModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ user_email: 'user@test.com' }),
      );
    });

    it('não lança erro se MongoDB indisponível', async () => {
      mockModel.create.mockRejectedValue(new Error('MongoNetworkError'));
      await expect(
        service.log({ action: 'vehicle.created', resource: 'vehicles' }),
      ).resolves.toBeUndefined();
    });
  });

  // ── findAll() ──────────────────────────────────────────────────
  describe('findAll()', () => {
    const fakeLogs = [
      { _id: 'a', action: 'vehicle.created', resource: 'vehicles', resource_id: 1, created_at: new Date() },
      { _id: 'b', action: 'user.login',      resource: 'users',    resource_id: 1, created_at: new Date() },
    ];

    beforeEach(() => {
      mockModel = makeFindChain(fakeLogs, 25);
      (service as any).auditModel = mockModel;
    });

    it('retorna data e meta com totalPages calculado', async () => {
      const result = await service.findAll(1, 10);
      expect(result.data).toEqual(fakeLogs);
      expect(result.meta).toEqual({ total: 25, page: 1, limit: 10, totalPages: 3 });
    });

    it('aplica skip correto para página 2', async () => {
      await service.findAll(2, 10);
      expect(mockModel._chain.skip).toHaveBeenCalledWith(10);
      expect(mockModel._chain.limit).toHaveBeenCalledWith(10);
    });

    it('ordena por created_at decrescente', async () => {
      await service.findAll(1, 20);
      expect(mockModel._chain.sort).toHaveBeenCalledWith({ created_at: -1 });
    });

    it('retorna lista vazia quando não há registros', async () => {
      mockModel = makeFindChain([], 0);
      (service as any).auditModel = mockModel;
      const result = await service.findAll(1, 10);
      expect(result.data).toHaveLength(0);
      expect(result.meta.total).toBe(0);
      expect(result.meta.totalPages).toBe(0);
    });
  });
});
