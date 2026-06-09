import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { of } from 'rxjs';
import { VehiclesComponent } from './vehicles.component';
import { VehiclesService } from '../../core/services/vehicles.service';
import { ModelsService } from '../../core/services/models.service';

const emptyPage = { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } };

describe('VehiclesComponent', () => {
  let fixture: ComponentFixture<VehiclesComponent>;
  let component: VehiclesComponent;
  const vehiclesSpy = { getAll: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() };
  const modelsSpy   = { getAll: vi.fn() };

  beforeEach(async () => {
    vehiclesSpy.getAll.mockReturnValue(of(emptyPage));
    modelsSpy.getAll.mockReturnValue(of(emptyPage));

    await TestBed.configureTestingModule({
      imports: [VehiclesComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: VehiclesService, useValue: vehiclesSpy },
        { provide: ModelsService,   useValue: modelsSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VehiclesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve ser criado', () => expect(component).toBeTruthy());

  it('carrega veículos no init', () => {
    expect(vehiclesSpy.getAll).toHaveBeenCalledWith(1, 10);
  });

  it('columns definidas corretamente', () => {
    expect(component.columns).toContain('license_plate');
    expect(component.columns).toContain('actions');
  });

  it('loading volta a false após carregar', () => {
    expect(component.loading).toBe(false);
  });

  it('total atualizado com meta.total', () => {
    expect(component.total).toBe(0);
  });

  it('onPage atualiza page e limit e recarrega', () => {
    vehiclesSpy.getAll.mockReturnValue(of(emptyPage));
    component.onPage({ pageIndex: 1, pageSize: 25, length: 100 } as any);
    expect(component.page).toBe(2);
    expect(component.limit).toBe(25);
    expect(vehiclesSpy.getAll).toHaveBeenCalledWith(2, 25);
  });
});
