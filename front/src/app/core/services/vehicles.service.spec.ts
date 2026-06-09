import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { VehiclesService, Vehicle } from './vehicles.service';
import { environment } from '../../../environments/environment';

const mockVehicle: Vehicle = {
  id: 1, license_plate: 'ABC-1234', chassis: 'CHAS001', renavam: '12345678900',
  year: 2022, model_id: 1, model: { id: 1, name: 'Corolla', brand_id: 1, brand: null, created_by: 'admin' }, created_by: 'admin',
};
const paginatedResponse = { data: [mockVehicle], meta: { total: 1, page: 1, limit: 10, totalPages: 1 } };

describe('VehiclesService', () => {
  let service: VehiclesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(VehiclesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('deve ser criado', () => expect(service).toBeTruthy());

  it('getAll faz GET /vehicles com page e limit', () => {
    service.getAll(1, 10).subscribe(res => expect(res).toEqual(paginatedResponse));
    const req = http.expectOne(r => r.url === `${environment.apiUrl}/vehicles`
      && r.params.get('page') === '1' && r.params.get('limit') === '10');
    expect(req.request.method).toBe('GET');
    req.flush(paginatedResponse);
  });

  it('getAll usa page 1 e limit 10 por padrão', () => {
    service.getAll().subscribe();
    const req = http.expectOne(r => r.url === `${environment.apiUrl}/vehicles`);
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('limit')).toBe('10');
    req.flush(paginatedResponse);
  });

  it('create faz POST /vehicles com payload correto', () => {
    const payload = { license_plate: 'ABC-1234', chassis: 'CHAS001', renavam: '12345678900', year: 2022, model_id: 1 };
    service.create(payload).subscribe(v => expect(v).toEqual(mockVehicle));
    const req = http.expectOne(`${environment.apiUrl}/vehicles`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(mockVehicle);
  });

  it('update faz PATCH /vehicles/:id', () => {
    service.update(1, { year: 2023 }).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/vehicles/1`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ ...mockVehicle, year: 2023 });
  });

  it('remove faz DELETE /vehicles/:id', () => {
    service.remove(1).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/vehicles/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
