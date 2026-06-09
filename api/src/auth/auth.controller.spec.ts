import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UnauthorizedException } from '@nestjs/common';

const mockAuthService = { login: jest.fn() };

describe('AuthController (HTTP)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    jest.clearAllMocks();
  });

  afterEach(() => app.close());

  it('POST /auth/login → 200 com token válido', async () => {
    mockAuthService.login.mockResolvedValue({ access_token: 'jwt-token' });
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'user@test.com', password: '123456' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ access_token: 'jwt-token' });
  });

  it('POST /auth/login → 401 com credenciais inválidas', async () => {
    mockAuthService.login.mockRejectedValue(
      new UnauthorizedException('Credenciais inválidas'),
    );
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'user@test.com', password: 'errada' });
    expect(res.status).toBe(401);
  });

  it('POST /auth/login → 400 sem body', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({});
    expect(res.status).toBe(400);
  });
});
