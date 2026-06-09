import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { AuditService, AuditLog } from './audit.service';
import { environment } from '../../../environments/environment';

const makeLog = (overrides: Partial<AuditLog> = {}): AuditLog => ({
  _id: 'abc123',
  action: 'vehicle.created',
  resource: 'vehicles',
  resource_id: 1,
  user_id: 1,
  user_email: 'user@test.com',
  metadata: {},
  created_at: '2026-06-09T10:00:00.000Z',
  ...overrides,
});

const paginatedResponse = (data: AuditLog[], total = data.length) => ({
  data,
  meta: { total, page: 1, limit: 20, totalPages: Math.ceil(total / 20) },
});

describe('AuditService', () => {
  let service: AuditService;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/audit`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuditService);
    http    = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('deve ser criado', () => expect(service).toBeTruthy());

  it('getAll faz GET /audit com page e limit', () => {
    const resp = paginatedResponse([makeLog()]);
    service.getAll(1, 20).subscribe(res => expect(res).toEqual(resp));
    const req = http.expectOne(r =>
      r.url === url &&
      r.params.get('page') === '1' &&
      r.params.get('limit') === '20',
    );
    expect(req.request.method).toBe('GET');
    req.flush(resp);
  });

  it('getAll usa page 1 e limit 20 por padrão', () => {
    service.getAll().subscribe();
    const req = http.expectOne(r => r.url === url);
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('limit')).toBe('20');
    req.flush(paginatedResponse([]));
  });

  it('getAll aceita page e limit customizados', () => {
    service.getAll(3, 50).subscribe();
    const req = http.expectOne(r => r.url === url);
    expect(req.request.params.get('page')).toBe('3');
    expect(req.request.params.get('limit')).toBe('50');
    req.flush(paginatedResponse([]));
  });

  it('retorna log com user_email nulo sem erro', () => {
    const log = makeLog({ user_email: null });
    const resp = paginatedResponse([log]);
    service.getAll().subscribe(res => {
      expect(res.data[0].user_email).toBeNull();
    });
    http.expectOne(r => r.url === url).flush(resp);
  });

  it('retorna meta com totalPages correto', () => {
    const resp = { data: [], meta: { total: 55, page: 1, limit: 20, totalPages: 3 } };
    service.getAll().subscribe(res => {
      expect(res.meta.totalPages).toBe(3);
      expect(res.meta.total).toBe(55);
    });
    http.expectOne(r => r.url === url).flush(resp);
  });
});
