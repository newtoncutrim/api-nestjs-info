import {
  ConflictException,
  ExecutionContext,
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';

const mockVehicle = {
  id: 1,
  license_plate: 'ABC-1234',
  chassis: 'CH001',
  renavam: 'RN001',
  year: 2022,
  model_id: 1,
  created_by: 'user@test.com',
};
const createDto = {
  license_plate: 'ABC-1234',
  chassis: 'CH001',
  renavam: 'RN001',
  year: 2022,
  model_id: 1,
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

describe('VehiclesController (HTTP)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [VehiclesController],
      providers: [{ provide: VehiclesService, useValue: mockService }],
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

  it('POST /vehicles → 201 ao criar veículo', async () => {
    mockService.create.mockResolvedValue(mockVehicle);
    const res = await request(app.getHttpServer())
      .post('/vehicles')
      .send(createDto);
    expect(res.status).toBe(201);
    expect(res.body).toEqual(mockVehicle);
    expect(mockService.create).toHaveBeenCalledWith(
      createDto,
      'user@test.com',
      1,
    );
  });

  it('POST /vehicles → 409 em placa duplicada', async () => {
    mockService.create.mockRejectedValue(
      new ConflictException('Placa já cadastrada'),
    );
    const res = await request(app.getHttpServer())
      .post('/vehicles')
      .send(createDto);
    expect(res.status).toBe(409);
  });

  it('POST /vehicles → 404 model inexistente', async () => {
    mockService.create.mockRejectedValue(
      new NotFoundException('Model #999 não encontrado'),
    );
    const res = await request(app.getHttpServer())
      .post('/vehicles')
      .send({ ...createDto, model_id: 999 });
    expect(res.status).toBe(404);
  });

  it('GET /vehicles → 200 lista veículos', async () => {
    mockService.findAll.mockResolvedValue([mockVehicle]);
    const res = await request(app.getHttpServer()).get('/vehicles');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([mockVehicle]);
  });

  it('GET /vehicles/:id → 200 veículo encontrado', async () => {
    mockService.findOne.mockResolvedValue(mockVehicle);
    const res = await request(app.getHttpServer()).get('/vehicles/1');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockVehicle);
  });

  it('GET /vehicles/:id → 404 veículo inexistente', async () => {
    mockService.findOne.mockRejectedValue(
      new NotFoundException('Veículo #999 não encontrado'),
    );
    const res = await request(app.getHttpServer()).get('/vehicles/999');
    expect(res.status).toBe(404);
  });

  it('PATCH /vehicles/:id → 200 veículo atualizado', async () => {
    const updated = { ...mockVehicle, year: 2023 };
    mockService.update.mockResolvedValue(updated);
    const res = await request(app.getHttpServer())
      .patch('/vehicles/1')
      .send({ year: 2023 });
    expect(res.status).toBe(200);
    expect(res.body.year).toBe(2023);
  });

  it('PATCH /vehicles/:id → 409 conflito de dados únicos', async () => {
    mockService.update.mockRejectedValue(
      new ConflictException('Placa já cadastrada'),
    );
    const res = await request(app.getHttpServer())
      .patch('/vehicles/1')
      .send({ license_plate: 'XYZ-9999' });
    expect(res.status).toBe(409);
  });

  it('DELETE /vehicles/:id → 204 veículo removido', async () => {
    mockService.remove.mockResolvedValue(undefined);
    const res = await request(app.getHttpServer()).delete('/vehicles/1');
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
  });

  it('DELETE /vehicles/:id → 404 veículo inexistente', async () => {
    mockService.remove.mockRejectedValue(
      new NotFoundException('Veículo #999 não encontrado'),
    );
    const res = await request(app.getHttpServer()).delete('/vehicles/999');
    expect(res.status).toBe(404);
  });
});
