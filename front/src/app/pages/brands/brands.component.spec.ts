import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { vi } from 'vitest';
import { of } from 'rxjs';
import Swal from 'sweetalert2';
import { BrandsComponent } from './brands.component';
import { Brand, BrandsService } from '../../core/services/brands.service';

vi.mock('sweetalert2', () => ({ default: { fire: vi.fn() } }));

const mockBrand: Brand = {
  id: 1,
  name: 'Toyota',
  created_by: 'user@test.com',
  created_at: '2026-01-01T00:00:00.000Z',
};

const emptyPage = { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } };

describe('BrandsComponent', () => {
  let fixture: ComponentFixture<BrandsComponent>;
  let component: BrandsComponent;
  const brandsSpy = { getAll: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() };
  const dialogSpy = { open: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    brandsSpy.getAll.mockReturnValue(of(emptyPage));

    await TestBed.configureTestingModule({
      imports: [BrandsComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: BrandsService, useValue: brandsSpy },
        { provide: MatDialog,     useValue: dialogSpy },
      ],
    }).compileComponents();

    fixture   = TestBed.createComponent(BrandsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('deve ser criado', () => expect(component).toBeTruthy());

  it('carrega marcas no init', () => {
    expect(brandsSpy.getAll).toHaveBeenCalledWith(1, 10);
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
    brandsSpy.getAll.mockReturnValue(of(emptyPage));
    component.onPage({ pageIndex: 1, pageSize: 20, length: 50 } as any);
    expect(component.page).toBe(2);
    expect(component.limit).toBe(20);
    expect(brandsSpy.getAll).toHaveBeenCalledWith(2, 20);
  });

  // ── delete() com SweetAlert2 ──────────────────────────────────────────────

  it('delete() chama Swal.fire com icon warning e showCancelButton', async () => {
    vi.mocked(Swal.fire).mockResolvedValue({ isConfirmed: false } as any);
    await component.delete(mockBrand);
    expect(Swal.fire).toHaveBeenCalledWith(
      expect.objectContaining({ icon: 'warning', showCancelButton: true }),
    );
  });

  it('delete() remove marca quando confirmado', async () => {
    vi.mocked(Swal.fire).mockResolvedValue({ isConfirmed: true } as any);
    brandsSpy.remove.mockReturnValue(of(undefined));
    brandsSpy.getAll.mockReturnValue(of(emptyPage));
    await component.delete(mockBrand);
    expect(brandsSpy.remove).toHaveBeenCalledWith(1);
  });

  it('delete() não remove marca quando cancelado', async () => {
    vi.mocked(Swal.fire).mockResolvedValue({ isConfirmed: false } as any);
    await component.delete(mockBrand);
    expect(brandsSpy.remove).not.toHaveBeenCalled();
  });

  it('delete() exibe nome da marca no texto do Swal', async () => {
    vi.mocked(Swal.fire).mockResolvedValue({ isConfirmed: false } as any);
    await component.delete(mockBrand);
    expect(Swal.fire).toHaveBeenCalledWith(
      expect.objectContaining({ text: expect.stringContaining('Toyota') }),
    );
  });
});
