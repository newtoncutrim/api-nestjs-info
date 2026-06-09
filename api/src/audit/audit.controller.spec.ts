import { Test, TestingModule } from '@nestjs/testing';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';

const fakePage = {
  data: [
    { _id: 'a', action: 'vehicle.created', resource: 'vehicles', resource_id: 1, user_email: 'u@t.com', created_at: new Date() },
    { _id: 'b', action: 'user.login',      resource: 'users',    resource_id: 1, user_email: null,      created_at: new Date() },
  ],
  meta: { total: 2, page: 1, limit: 20, totalPages: 1 },
};

describe('AuditController', () => {
  let controller: AuditController;
  const auditSvc = { findAll: jest.fn() };

  beforeEach(async () => {
    auditSvc.findAll.mockResolvedValue(fakePage);

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuditController],
      providers: [{ provide: AuditService, useValue: auditSvc }],
    }).compile();

    controller = module.get<AuditController>(AuditController);
    jest.clearAllMocks();
  });

  it('deve ser criado', () => {
    expect(controller).toBeDefined();
  });

  it('findAll delega ao serviço com page e limit padrão', async () => {
    auditSvc.findAll.mockResolvedValue(fakePage);
    const result = await controller.findAll({});
    expect(auditSvc.findAll).toHaveBeenCalledWith(1, 20);
    expect(result).toEqual(fakePage);
  });

  it('findAll passa page e limit vindos da query', async () => {
    auditSvc.findAll.mockResolvedValue(fakePage);
    await controller.findAll({ page: 3, limit: 50 });
    expect(auditSvc.findAll).toHaveBeenCalledWith(3, 50);
  });

  it('retorna estrutura com data e meta', async () => {
    auditSvc.findAll.mockResolvedValue(fakePage);
    const result = await controller.findAll({});
    expect(result).toHaveProperty('data');
    expect(result).toHaveProperty('meta');
    expect(result.meta).toMatchObject({ total: 2, totalPages: 1 });
  });
});
