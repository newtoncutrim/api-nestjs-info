import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { AuditService } from '../audit/audit.service';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

jest.mock('bcrypt', () => ({ compare: jest.fn(), hash: jest.fn() }));
import * as bcrypt from 'bcrypt';

const mockUser = {
  id: 1,
  email: 'aivacol@aivacol.com',
  nickname: 'aivacol',
  password: 'hashed',
};
const mockUsersService = { findByEmail: jest.fn() };
const mockJwtService = { sign: jest.fn().mockReturnValue('mock-token') };
const mockAuditService = { log: jest.fn().mockResolvedValue(undefined) };

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();
    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  it('deve autenticar usuário válido', async () => {
    mockUsersService.findByEmail.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    const result = await service.login({
      email: mockUser.email,
      password: 'Aivacol@123',
    });
    expect(result).toEqual({ access_token: 'mock-token' });
    expect(mockAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'user.login' }),
    );
  });

  it('deve rejeitar senha inválida', async () => {
    mockUsersService.findByEmail.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);
    await expect(
      service.login({ email: mockUser.email, password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('deve rejeitar email inexistente', async () => {
    mockUsersService.findByEmail.mockResolvedValue(null);
    await expect(
      service.login({ email: 'nao@existe.com', password: 'any' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
