import {
  BadRequestException,
  ExecutionContext,
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ModelsController } from './models.controller';
import { ModelsService } from './models.service';

const mockModel = {
  id: 1,
  name: 'Civic',
  brand_id: null,
  brand: null,
  created_by: 'user@test.com',
};
const mockService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};
const mockGuard = {
  canActivate: (ctx: ExecutionContext) => {
    ctx.switchToHttp().getRequest().user = { id: 1, email: 'user@test.com' };
    return true;
  },
};

describe('ModelsController (HTTP)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [ModelsController],
      providers: [{ provide: ModelsService, useValue: mockService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockGuard)
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    jest.clearAllMocks();
  });

  afterEach(() => app.close());

  it('POST /models → 201 ao criar modelo', async () => {
    mockService.create.mockResolvedValue(mockModel);
    const res = await request(app.getHttpServer())
      .post('/models')
      .send({ name: 'Civic' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual(mockModel);
    expect(mockService.create).toHaveBeenCalledWith({ name: 'Civic' }, 'user@test.com');
  });

  it('POST /models → 404 brand inexistente', async () => {
    mockService.create.mockRejectedValue(
      new NotFoundException('Brand #999 não encontrada'),
    );
    const res = await request(app.getHttpServer())
      .post('/models')
      .send({ name: 'Civic', brand_id: 999 });
    expect(res.status).toBe(404);
  });

  it('GET /models → 200 lista modelos', async () => {
    mockService.findAll.mockResolvedValue([mockModel]);
    const res = await request(app.getHttpServer()).get('/models');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([mockModel]);
  });

  it('GET /models/:id → 200 modelo encontrado', async () => {
    mockService.findOne.mockResolvedValue(mockModel);
    const res = await request(app.getHttpServer()).get('/models/1');
    expect(res.status).toBe(200);
  });

  it('GET /models/:id → 404 modelo inexistente', async () => {
    mockService.findOne.mockRejectedValue(
      new NotFoundException('Model #999 não encontrado'),
    );
    const res = await request(app.getHttpServer()).get('/models/999');
    expect(res.status).toBe(404);
  });

  it('PATCH /models/:id → 200 modelo atualizado', async () => {
    const updated = { ...mockModel, name: 'Corolla' };
    mockService.update.mockResolvedValue(updated);
    const res = await request(app.getHttpServer())
      .patch('/models/1')
      .send({ name: 'Corolla' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Corolla');
  });

  it('DELETE /models/:id → 204 modelo removido', async () => {
    mockService.remove.mockResolvedValue(undefined);
    const res = await request(app.getHttpServer()).delete('/models/1');
    expect(res.status).toBe(204);
  });

  it('DELETE /models/:id → 404 modelo inexistente', async () => {
    mockService.remove.mockRejectedValue(
      new NotFoundException('Model #999 não encontrado'),
    );
    const res = await request(app.getHttpServer()).delete('/models/999');
    expect(res.status).toBe(404);
  });

  it('DELETE /models/:id → 400 modelo com veículos vinculados', async () => {
    mockService.remove.mockRejectedValue(
      new BadRequestException('Não é possível remover um modelo com veículos vinculados'),
    );
    const res = await request(app.getHttpServer()).delete('/models/1');
    expect(res.status).toBe(400);
  });
});
