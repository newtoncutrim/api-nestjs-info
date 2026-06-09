import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../core/services/auth.service';

const mockRouter = { navigate: vi.fn() };

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  const authSpy = { login: vi.fn() };

  beforeEach(async () => {
    authSpy.login.mockReset();
    mockRouter.navigate.mockReset();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authSpy },
        { provide: Router,      useValue: mockRouter },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve ser criado', () => expect(component).toBeTruthy());

  it('formulário começa inválido', () => expect(component.form.invalid).toBe(true));

  it('formulário válido com email e senha preenchidos', () => {
    component.form.setValue({ email: 'test@test.com', password: '123456' });
    expect(component.form.valid).toBe(true);
  });

  it('não submete com formulário inválido', () => {
    component.submit();
    expect(authSpy.login).not.toHaveBeenCalled();
  });

  it('chama auth.login e navega para /vehicles em sucesso', () => {
    authSpy.login.mockReturnValue(of({ access_token: 'token' }));
    component.form.setValue({ email: 'test@test.com', password: '123456' });
    component.submit();
    expect(authSpy.login).toHaveBeenCalledWith('test@test.com', '123456');
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/vehicles']);
  });

  it('exibe mensagem de erro em credenciais inválidas', () => {
    authSpy.login.mockReturnValue(throwError(() => ({ status: 401 })));
    component.form.setValue({ email: 'test@test.com', password: 'errada' });
    component.submit();
    expect(component.error).toBe('Credenciais inválidas.');
    expect(component.loading).toBe(false);
  });
});
