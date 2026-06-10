import { Component, inject, OnInit } from '@angular/core';
import Swal from 'sweetalert2';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Brand, BrandsService } from '../../core/services/brands.service';
import { VehicleModel, ModelsService } from '../../core/services/models.service';

export interface ModelDialogData { model: VehicleModel | null; }

@Component({
  selector: 'app-model-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule,
            MatSelectModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <h2 mat-dialog-title>{{ data.model ? 'Editar Modelo' : 'Novo Modelo' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" style="display:flex;flex-direction:column;gap:12px;padding-top:8px;min-width:320px">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="name" maxlength="100" />
          <mat-hint align="end">{{ form.get('name')?.value?.length ?? 0 }}/100</mat-hint>
          @if (form.get('name')?.hasError('required')) {
            <mat-error>Nome obrigatório</mat-error>
          } @else if (form.get('name')?.hasError('minlength')) {
            <mat-error>Mínimo de 2 caracteres</mat-error>
          } @else if (form.get('name')?.hasError('maxlength')) {
            <mat-error>Máximo de 100 caracteres</mat-error>
          }
        </mat-form-field>

        @if (loadingBrands) {
          <div style="display:flex;align-items:center;gap:10px;padding:8px 0;color:#666;font-size:14px">
            <mat-spinner diameter="20" />
            <span>Carregando marcas…</span>
          </div>
        } @else {
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Marca (opcional)</mat-label>
            <mat-select formControlName="brand_id">
              <mat-option [value]="null">— Sem marca —</mat-option>
              @for (b of brands; track b.id) {
                <mat-option [value]="b.id">{{ b.name }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary" (click)="confirm()">Salvar</button>
    </mat-dialog-actions>
  `,
})
export class ModelDialogComponent implements OnInit {
  private readonly fb        = inject(FormBuilder);
  private readonly ref       = inject(MatDialogRef<ModelDialogComponent>);
  private readonly brandsSvc = inject(BrandsService);
  readonly data = inject<ModelDialogData>(MAT_DIALOG_DATA);

  brands: Brand[] = [];
  loadingBrands = true;

  form = this.fb.group({
    name:     [this.data.model?.name     ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    brand_id: [this.data.model?.brand_id ?? null],
  });

  ngOnInit() {
    this.brandsSvc.getAll(1, 100).subscribe({
      next:  res => { this.brands = res.data; this.loadingBrands = false; },
      error: ()  => { this.loadingBrands = false; },
    });
  }

  confirm() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.value;
    this.ref.close({ name: v.name, brand_id: v.brand_id ?? undefined });
  }
}

@Component({
  selector: 'app-models',
  standalone: true,
  imports: [NavbarComponent, MatTableModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule, MatPaginatorModule, MatTooltipModule],
  templateUrl: './models.component.html',
  styleUrl: './models.component.scss',
})
export class ModelsComponent implements OnInit {
  private readonly svc    = inject(ModelsService);
  private readonly dialog = inject(MatDialog);
  private readonly snack  = inject(MatSnackBar);

  models: VehicleModel[] = [];
  loading = false;
  columns = ['id', 'name', 'brand', 'created_by', 'actions'];

  total = 0;
  page  = 1;
  limit = 10;

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.svc.getAll(this.page, this.limit).subscribe({
      next: res => { this.models = res.data; this.total = res.meta.total; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  onPage(e: PageEvent) {
    this.page  = e.pageIndex + 1;
    this.limit = e.pageSize;
    this.load();
  }

  openCreate() {
    this.dialog.open(ModelDialogComponent, { width: '420px', position: { top: '60px' }, data: { model: null } })
      .afterClosed().subscribe(data => {
        if (!data) return;
        this.svc.create(data).subscribe({
          next:  () => { this.snack.open('Modelo criado!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  openEdit(model: VehicleModel) {
    this.dialog.open(ModelDialogComponent, { width: '420px', position: { top: '60px' }, data: { model } })
      .afterClosed().subscribe(data => {
        if (!data) return;
        this.svc.update(model.id, data).subscribe({
          next:  () => { this.snack.open('Modelo atualizado!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  async delete(model: VehicleModel) {
    const result = await Swal.fire({
      title: 'Remover modelo?',
      text: `O modelo "${model.name}" será removido permanentemente.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#C62828',
      cancelButtonColor: '#757575',
      confirmButtonText: 'Sim, remover',
      cancelButtonText: 'Cancelar',
    });
    if (!result.isConfirmed) return;
    this.svc.remove(model.id).subscribe({
      next:  () => { this.snack.open('Modelo removido!', '', { duration: 2500 }); this.load(); },
      error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
    });
  }
}
