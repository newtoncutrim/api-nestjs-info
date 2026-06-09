import { Component, inject, OnInit } from '@angular/core';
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
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Brand, BrandsService } from '../../core/services/brands.service';
import { VehicleModel, ModelsService } from '../../core/services/models.service';

export interface ModelDialogData { model: VehicleModel | null; brands: Brand[]; }

@Component({
  selector: 'app-model-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.model ? 'Editar Modelo' : 'Novo Modelo' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" style="display:flex;flex-direction:column;gap:4px;padding-top:8px">
        <mat-form-field appearance="outline">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="name" />
          @if (form.get('name')?.hasError('required') && form.get('name')?.touched) {
            <mat-error>Nome obrigatório</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Marca (opcional)</mat-label>
          <mat-select formControlName="brand_id">
            <mat-option [value]="null">— Sem marca —</mat-option>
            @for (b of data.brands; track b.id) {
              <mat-option [value]="b.id">{{ b.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="confirm()">Salvar</button>
    </mat-dialog-actions>
  `,
})
export class ModelDialogComponent {
  private readonly fb  = inject(FormBuilder);
  private readonly ref = inject(MatDialogRef<ModelDialogComponent>);
  readonly data = inject<ModelDialogData>(MAT_DIALOG_DATA);
  form = this.fb.group({
    name:     [this.data.model?.name     ?? '', Validators.required],
    brand_id: [this.data.model?.brand_id ?? null],
  });
  confirm() {
    const v = this.form.value;
    this.ref.close({ name: v.name, brand_id: v.brand_id || undefined });
  }
}

@Component({
  selector: 'app-models',
  standalone: true,
  imports: [NavbarComponent, MatTableModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule, MatPaginatorModule],
  templateUrl: './models.component.html',
  styleUrl: './models.component.scss',
})
export class ModelsComponent implements OnInit {
  private readonly svc      = inject(ModelsService);
  private readonly brandSvc = inject(BrandsService);
  private readonly dialog   = inject(MatDialog);
  private readonly snack    = inject(MatSnackBar);

  models: VehicleModel[] = [];
  brands: Brand[] = [];
  loading = false;
  columns = ['id', 'name', 'brand', 'created_by', 'actions'];

  total = 0;
  page  = 1;
  limit = 10;

  ngOnInit() {
    this.brandSvc.getAll(1, 1000).subscribe(res => this.brands = res.data);
    this.load();
  }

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
    this.dialog.open(ModelDialogComponent, { width: '420px', data: { model: null, brands: this.brands } })
      .afterClosed().subscribe(data => {
        if (!data) return;
        this.svc.create(data).subscribe({
          next:  () => { this.snack.open('Modelo criado!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  openEdit(model: VehicleModel) {
    this.dialog.open(ModelDialogComponent, { width: '420px', data: { model, brands: this.brands } })
      .afterClosed().subscribe(data => {
        if (!data) return;
        this.svc.update(model.id, data).subscribe({
          next:  () => { this.snack.open('Modelo atualizado!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  delete(model: VehicleModel) {
    if (!confirm(`Remover o modelo "${model.name}"?`)) return;
    this.svc.remove(model.id).subscribe({
      next:  () => { this.snack.open('Modelo removido!', '', { duration: 2500 }); this.load(); },
      error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
    });
  }
}
