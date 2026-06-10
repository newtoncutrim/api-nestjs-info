import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';
import { of } from 'rxjs';
import { AuditComponent, AuditDetailDialogComponent } from './audit.component';
import { AuditService, AuditLog } from '../../core/services/audit.service';

const makeLog = (overrides: Partial<AuditLog> = {}): AuditLog => ({
  _id: 'abc',
  action: 'vehicle.created',
  resource: 'vehicles',
  resource_id: 1,
  user_id: 1,
  user_email: 'user@test.com',
  metadata: {},
  created_at: '2026-06-09T10:00:00.000Z',
  ...overrides,
});

const emptyPage  = { data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0 } };
const singlePage = { data: [makeLog()], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } };

// ── AuditComponent ────────────────────────────────────────────────────────────

describe('AuditComponent', () => {
  let fixture: ComponentFixture<AuditComponent>;
  let component: AuditComponent;
  const auditSpy  = { getAll: vi.fn() };
  const dialogSpy = { open: vi.fn() };

  beforeEach(async () => {
    auditSpy.getAll.mockReturnValue(of(emptyPage));

    await TestBed.configureTestingModule({
      imports: [AuditComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),

        { provide: AuditService, useValue: auditSpy },
        { provide: MatDialog, useValue: dialogSpy },
      ],
    }).compileComponents();

    fixture   = TestBed.createComponent(AuditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve ser criado', () => expect(component).toBeTruthy());

  it('carrega logs no init', () => {
    expect(auditSpy.getAll).toHaveBeenCalledWith(1, 20);
  });

  it('loading volta a false após carregar', () => {
    expect(component.loading).toBe(false);
  });

  it('total atualizado com meta.total', () => {
    expect(component.total).toBe(0);
  });

  it('logs populados após resposta do serviço', () => {
    auditSpy.getAll.mockReturnValue(of(singlePage));
    component.load();
    expect(component.logs).toHaveLength(1);
    expect(component.logs[0].action).toBe('vehicle.created');
  });

  it('onPage atualiza page e limit e recarrega', () => {
    auditSpy.getAll.mockReturnValue(of(emptyPage));
    component.onPage({ pageIndex: 2, pageSize: 50, length: 200 } as any);
    expect(component.page).toBe(3);
    expect(component.limit).toBe(50);
    expect(auditSpy.getAll).toHaveBeenCalledWith(3, 50);
  });

  it('columns contém os campos esperados incluindo "details"', () => {
    expect(component.columns).toContain('created_at');
    expect(component.columns).toContain('action');
    expect(component.columns).toContain('resource');
    expect(component.columns).toContain('user_email');
    expect(component.columns).toContain('details');
  });

  it('openDetail abre dialog com dados do log', () => {
    const log = makeLog();
    component.openDetail(log);
    expect(dialogSpy.open).toHaveBeenCalledWith(
      AuditDetailDialogComponent,
      expect.objectContaining({ data: log, width: '560px' }),
    );
  });

  // ── helpers de apresentação ────────────────────────────────────
  describe('actionColor()', () => {
    it('retorna verde para ação de criação', () =>
      expect(component.actionColor('vehicle.created')).toBe('#2E7D32'));
    it('retorna azul para ação de atualização', () =>
      expect(component.actionColor('vehicle.updated')).toBe('#1565C0'));
    it('retorna vermelho para ação de remoção', () =>
      expect(component.actionColor('vehicle.deleted')).toBe('#C62828'));
    it('retorna roxo para login', () =>
      expect(component.actionColor('user.login')).toBe('#6A1B9A'));
    it('retorna cor padrão para ação desconhecida', () =>
      expect(component.actionColor('unknown.action')).toBe('#546E7A'));
  });

  describe('actionLabel()', () => {
    it('retorna "Criado" para created', () =>
      expect(component.actionLabel('vehicle.created')).toBe('Criado'));
    it('retorna "Atualizado" para updated', () =>
      expect(component.actionLabel('brand.updated')).toBe('Atualizado'));
    it('retorna "Removido" para deleted', () =>
      expect(component.actionLabel('model.deleted')).toBe('Removido'));
    it('retorna "Login" para user.login', () =>
      expect(component.actionLabel('user.login')).toBe('Login'));
    it('retorna a própria action para desconhecida', () =>
      expect(component.actionLabel('unknown.action')).toBe('unknown.action'));
  });

  describe('resourceLabel()', () => {
    it('retorna "Veículo" para vehicles', () =>
      expect(component.resourceLabel('vehicles')).toBe('Veículo'));
    it('retorna "Modelo" para models', () =>
      expect(component.resourceLabel('models')).toBe('Modelo'));
    it('retorna "Marca" para brands', () =>
      expect(component.resourceLabel('brands')).toBe('Marca'));
    it('retorna "Usuário" para users', () =>
      expect(component.resourceLabel('users')).toBe('Usuário'));
    it('retorna o próprio valor para recurso desconhecido', () =>
      expect(component.resourceLabel('unknown')).toBe('unknown'));
  });
});

// ── AuditDetailDialogComponent ────────────────────────────────────────────────

describe('AuditDetailDialogComponent — criação (só after)', () => {
  let comp: AuditDetailDialogComponent;

  beforeEach(async () => {
    const log = makeLog({ metadata: { after: { id: 1, name: 'Toyota', created_by: 'u@t.com' } } });
    await TestBed.configureTestingModule({
      imports: [AuditDetailDialogComponent],
      providers: [

        { provide: MAT_DIALOG_DATA, useValue: log },
        { provide: MatDialogRef, useValue: {} },
      ],
    }).compileComponents();
    comp = TestBed.createComponent(AuditDetailDialogComponent).componentInstance;
  });

  it('isCreateOnly é true', () => expect(comp.isCreateOnly).toBe(true));
  it('isDeleteOnly é false', () => expect(comp.isDeleteOnly).toBe(false));
  it('hasData é true', () => expect(comp.hasData).toBe(true));
  it('rows contém os campos do snapshot', () => {
    const fields = comp.rows.map(r => r.field);
    expect(fields).toContain('id');
    expect(fields).toContain('name');
  });
  it('nenhuma linha marcada como changed em criação', () => {
    expect(comp.rows.every(r => !r.changed)).toBe(true);
  });
});

describe('AuditDetailDialogComponent — remoção (só before)', () => {
  let comp: AuditDetailDialogComponent;

  beforeEach(async () => {
    const log = makeLog({
      action: 'vehicle.deleted',
      metadata: { before: { id: 1, license_plate: 'ABC-1234', year: 2022 } },
    });
    await TestBed.configureTestingModule({
      imports: [AuditDetailDialogComponent],
      providers: [

        { provide: MAT_DIALOG_DATA, useValue: log },
        { provide: MatDialogRef, useValue: {} },
      ],
    }).compileComponents();
    comp = TestBed.createComponent(AuditDetailDialogComponent).componentInstance;
  });

  it('isDeleteOnly é true', () => expect(comp.isDeleteOnly).toBe(true));
  it('isCreateOnly é false', () => expect(comp.isCreateOnly).toBe(false));
  it('hasData é true', () => expect(comp.hasData).toBe(true));
  it('rows contém campos do before', () => {
    expect(comp.rows.some(r => r.field === 'license_plate')).toBe(true);
  });
});

describe('AuditDetailDialogComponent — atualização (before + after)', () => {
  let comp: AuditDetailDialogComponent;

  beforeEach(async () => {
    const log = makeLog({
      action: 'vehicle.updated',
      metadata: {
        before: { id: 1, year: 2022, license_plate: 'ABC-1234' },
        after:  { id: 1, year: 2024, license_plate: 'ABC-1234' },
      },
    });
    await TestBed.configureTestingModule({
      imports: [AuditDetailDialogComponent],
      providers: [

        { provide: MAT_DIALOG_DATA, useValue: log },
        { provide: MatDialogRef, useValue: {} },
      ],
    }).compileComponents();
    comp = TestBed.createComponent(AuditDetailDialogComponent).componentInstance;
  });

  it('isCreateOnly e isDeleteOnly são false', () => {
    expect(comp.isCreateOnly).toBe(false);
    expect(comp.isDeleteOnly).toBe(false);
  });
  it('campo alterado (year) é marcado como changed', () => {
    const yearRow = comp.rows.find(r => r.field === 'year');
    expect(yearRow?.changed).toBe(true);
    expect(yearRow?.before).toBe('2022');
    expect(yearRow?.after).toBe('2024');
  });
  it('campo inalterado (license_plate) não é changed', () => {
    const plateRow = comp.rows.find(r => r.field === 'license_plate');
    expect(plateRow?.changed).toBe(false);
  });
});

describe('AuditDetailDialogComponent — sem metadados', () => {
  let comp: AuditDetailDialogComponent;

  beforeEach(async () => {
    const log = makeLog({ metadata: {} });
    await TestBed.configureTestingModule({
      imports: [AuditDetailDialogComponent],
      providers: [

        { provide: MAT_DIALOG_DATA, useValue: log },
        { provide: MatDialogRef, useValue: {} },
      ],
    }).compileComponents();
    comp = TestBed.createComponent(AuditDetailDialogComponent).componentInstance;
  });

  it('hasData é false para log sem before/after', () => expect(comp.hasData).toBe(false));
  it('rows está vazio', () => expect(comp.rows).toHaveLength(0));
});
