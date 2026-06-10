import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { vi } from 'vitest';
import { of } from 'rxjs';
import Swal from 'sweetalert2';
import { ModelsComponent } from './models.component';
import { VehicleModel, ModelsService } from '../../core/services/models.service';
import { BrandsService } from '../../core/services/brands.service';

vi.mock('sweetalert2', () => ({ default: { fire: vi.fn() } }));

const mockModel: VehicleModel = {
  id: 1,
  name: 'Civic',
  brand_id: null,
  brand: null,
  created_by: 'user@test.com',
};

const emptyPage = { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } };

describe('ModelsComponent', () => {
  let fixture: ComponentFixture<ModelsComponent>;
  let component: ModelsComponent;
  const modelsSpy  = { getAll: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() };
  const brandsSpy  = { getAll: vi.fn() };
  const dialogSpy  = { open: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    modelsSpy.getAll.mockReturnValue(of(emptyPage));
    brandsSpy.getAll.mockReturnValue(of(emptyPage));

    await TestBed.configureTestingModule({
      imports: [ModelsComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ModelsService,  useValue: modelsSpy },
        { provide: BrandsService,  useValue: brandsSpy },
        { provide: MatDialog,      useValue: dialogSpy },
      ],
    }).compileComponents();

    fixture   = TestBed.createComponent(ModelsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve ser criado', () => expect(component).toBeTruthy());

  it('carrega modelos no init', () => {
    expect(modelsSpy.getAll).toHaveBeenCalledWith(1, 10);
  });

  it('loading volta a false após carregar', () => {
    expect(component.loading).toBe(false);
  });

  it('columns contém id, name e actions', () => {
    expect(component.columns).toContain('id');
    expect(component.columns).toContain('name');
    expect(component.columns).toContain('actions');
  });

  it('onPage atualiza page e limit e recarrega', () => {
    modelsSpy.getAll.mockReturnValue(of(emptyPage));
    component.onPage({ pageIndex: 2, pageSize: 20, length: 60 } as any);
    expect(component.page).toBe(3);
    expect(component.limit).toBe(20);
    expect(modelsSpy.getAll).toHaveBeenCalledWith(3, 20);
  });

  // ── delete() com SweetAlert2 ──────────────────────────────────────────────

  it('delete() chama Swal.fire com icon warning e showCancelButton', async () => {
    vi.mocked(Swal.fire).mockResolvedValue({ isConfirmed: false } as any);
    await component.delete(mockModel);
    expect(Swal.fire).toHaveBeenCalledWith(
      expect.objectContaining({ icon: 'warning', showCancelButton: true }),
    );
  });

  it('delete() remove modelo quando confirmado', async () => {
    vi.mocked(Swal.fire).mockResolvedValue({ isConfirmed: true } as any);
    modelsSpy.remove.mockReturnValue(of(undefined));
    modelsSpy.getAll.mockReturnValue(of(emptyPage));
    await component.delete(mockModel);
    expect(modelsSpy.remove).toHaveBeenCalledWith(1);
  });

  it('delete() não remove modelo quando cancelado', async () => {
    vi.mocked(Swal.fire).mockResolvedValue({ isConfirmed: false } as any);
    await component.delete(mockModel);
    expect(modelsSpy.remove).not.toHaveBeenCalled();
  });

  it('delete() exibe nome do modelo no texto do Swal', async () => {
    vi.mocked(Swal.fire).mockResolvedValue({ isConfirmed: false } as any);
    await component.delete(mockModel);
    expect(Swal.fire).toHaveBeenCalledWith(
      expect.objectContaining({ text: expect.stringContaining('Civic') }),
    );
  });
});
