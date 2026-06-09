import { ConflictException, ExecutionContext, INestApplication, NotFoundException, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BrandsController } from './brands.controller';
import { BrandsService } from './brands.service';

const mockBrand = { id: 1, name: 'Toyota', created_by: 'user@test.com' };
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

describe('BrandsController (HTTP)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [BrandsController],
      providers: [{ provide: BrandsService, useValue: mockService }],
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

  it('POST /brands → 201 ao criar marca', async () => {
    mockService.create.mockResolvedValue(mockBrand);
    const res = await request(app.getHttpServer())
      .post('/brands')
      .send({ name: 'Toyota' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual(mockBrand);
    expect(mockService.create).toHaveBeenCalledWith(
      { name: 'Toyota' },
      'user@test.com',
    );
  });

  it('POST /brands → 409 em nome duplicado', async () => {
    mockService.create.mockRejectedValue(
      new ConflictException('Brand com nome "Toyota" já existe'),
    );
    const res = await request(app.getHttpServer())
      .post('/brands')
      .send({ name: 'Toyota' });
    expect(res.status).toBe(409);
  });

  it('GET /brands → 200 lista marcas', async () => {
    mockService.findAll.mockResolvedValue([mockBrand]);
    const res = await request(app.getHttpServer()).get('/brands');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([mockBrand]);
  });

  it('GET /brands/:id → 200 marca encontrada', async () => {
    mockService.findOne.mockResolvedValue(mockBrand);
    const res = await request(app.getHttpServer()).get('/brands/1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockBrand);
  });

  it('GET /brands/:id → 404 marca inexistente', async () => {
    mockService.findOne.mockRejectedValue(
      new NotFoundException('Brand #999 não encontrada'),
    );
    const res = await request(app.getHttpServer()).get('/brands/999');
    expect(res.status).toBe(404);
  });

  it('PATCH /brands/:id → 200 marca atualizada', async () => {
    const updated = { ...mockBrand, name: 'Honda' };
    mockService.update.mockResolvedValue(updated);
    const res = await request(app.getHttpServer())
      .patch('/brands/1')
      .send({ name: 'Honda' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Honda');
  });

  it('DELETE /brands/:id → 204 marca removida', async () => {
    mockService.remove.mockResolvedValue(undefined);
    const res = await request(app.getHttpServer()).delete('/brands/1');
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
  });

  it('DELETE /brands/:id → 404 marca inexistente', async () => {
    mockService.remove.mockRejectedValue(
      new NotFoundException('Brand #999 não encontrada'),
    );
    const res = await request(app.getHttpServer()).delete('/brands/999');
    expect(res.status).toBe(404);
  });
});
