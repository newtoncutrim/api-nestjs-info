import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

const mockRouter = { navigate: vi.fn() };

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    mockRouter.navigate.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: mockRouter },
      ],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => { http.verify(); localStorage.clear(); });

  it('deve ser criado', () => {
    expect(service).toBeTruthy();
  });

  it('isLoggedIn começa false quando não há token', () => {
    expect(service.isLoggedIn()).toBe(false);
  });

  it('login salva token e seta isLoggedIn=true', () => {
    service.login('test@test.com', '123456').subscribe();
    const req = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'test@test.com', password: '123456' });
    req.flush({ access_token: 'fake-token' });
    expect(localStorage.getItem('fleet_token')).toBe('fake-token');
    expect(service.isLoggedIn()).toBe(true);
  });

  it('getToken retorna null quando não logado', () => {
    expect(service.getToken()).toBeNull();
  });

  it('getToken retorna o token salvo', () => {
    localStorage.setItem('fleet_token', 'meu-token');
    expect(service.getToken()).toBe('meu-token');
  });

  it('logout remove token, seta isLoggedIn=false e navega para /login', () => {
    localStorage.setItem('fleet_token', 'fake-token');
    service.isLoggedIn.set(true);
    service.logout();
    expect(service.getToken()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/login']);
  });
});
