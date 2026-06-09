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
import { VehicleModel, ModelsService } from '../../core/services/models.service';
import { Vehicle, VehiclePayload, VehiclesService } from '../../core/services/vehicles.service';

export interface VehicleDialogData { vehicle: Vehicle | null; models: VehicleModel[]; }

@Component({
  selector: 'app-vehicle-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.vehicle ? 'Editar Veículo' : 'Novo Veículo' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline">
          <mat-label>Placa</mat-label>
          <input matInput formControlName="license_plate" placeholder="ABC-1234" />
          @if (form.get('license_plate')?.invalid && form.get('license_plate')?.touched) {
            <mat-error>Placa obrigatória</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Chassi</mat-label>
          <input matInput formControlName="chassis" />
          @if (form.get('chassis')?.invalid && form.get('chassis')?.touched) {
            <mat-error>Chassi obrigatório</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Renavam</mat-label>
          <input matInput formControlName="renavam" />
          @if (form.get('renavam')?.invalid && form.get('renavam')?.touched) {
            <mat-error>Renavam obrigatório</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Ano</mat-label>
          <input matInput type="number" formControlName="year" />
          @if (form.get('year')?.invalid && form.get('year')?.touched) {
            <mat-error>Ano inválido (mínimo 1900)</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Modelo</mat-label>
          <mat-select formControlName="model_id">
            @for (m of data.models; track m.id) {
              <mat-option [value]="m.id">{{ m.name }}{{ m.brand ? ' — ' + m.brand.name : '' }}</mat-option>
            }
          </mat-select>
          @if (form.get('model_id')?.invalid && form.get('model_id')?.touched) {
            <mat-error>Modelo obrigatório</mat-error>
          }
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="confirm()">Salvar</button>
    </mat-dialog-actions>
  `,
  styles: [`.dialog-form { display:flex; flex-direction:column; gap:4px; min-width:360px; padding-top:8px; }`],
})
export class VehicleDialogComponent {
  private readonly fb  = inject(FormBuilder);
  private readonly ref = inject(MatDialogRef<VehicleDialogComponent>);
  readonly data = inject<VehicleDialogData>(MAT_DIALOG_DATA);
  form = this.fb.group({
    license_plate: [this.data.vehicle?.license_plate ?? '', Validators.required],
    chassis:       [this.data.vehicle?.chassis       ?? '', Validators.required],
    renavam:       [this.data.vehicle?.renavam        ?? '', Validators.required],
    year:          [this.data.vehicle?.year ?? new Date().getFullYear(), [Validators.required, Validators.min(1900)]],
    model_id:      [this.data.vehicle?.model_id ?? null, Validators.required],
  });
  confirm() { this.ref.close(this.form.value); }
}

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [NavbarComponent, MatTableModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule, MatPaginatorModule],
  templateUrl: './vehicles.component.html',
  styleUrl: './vehicles.component.scss',
})
export class VehiclesComponent implements OnInit {
  private readonly svc      = inject(VehiclesService);
  private readonly modelSvc = inject(ModelsService);
  private readonly dialog   = inject(MatDialog);
  private readonly snack    = inject(MatSnackBar);

  vehicles: Vehicle[] = [];
  models: VehicleModel[] = [];
  loading = false;
  columns = ['id', 'license_plate', 'chassis', 'renavam', 'year', 'model', 'actions'];

  total = 0;
  page  = 1;
  limit = 10;

  ngOnInit() {
    this.modelSvc.getAll(1, 1000).subscribe(res => this.models = res.data);
    this.load();
  }

  load() {
    this.loading = true;
    this.svc.getAll(this.page, this.limit).subscribe({
      next: res => { this.vehicles = res.data; this.total = res.meta.total; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  onPage(e: PageEvent) {
    this.page  = e.pageIndex + 1;
    this.limit = e.pageSize;
    this.load();
  }

  openCreate() {
    this.dialog.open(VehicleDialogComponent, { width: '440px', data: { vehicle: null, models: this.models } })
      .afterClosed().subscribe(data => {
        if (!data) return;
        this.svc.create(data).subscribe({
          next:  () => { this.snack.open('Veículo criado!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  openEdit(v: Vehicle) {
    this.dialog.open(VehicleDialogComponent, { width: '440px', data: { vehicle: v, models: this.models } })
      .afterClosed().subscribe(data => {
        if (!data) return;
        this.svc.update(v.id, data).subscribe({
          next:  () => { this.snack.open('Veículo atualizado!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  delete(v: Vehicle) {
    if (!confirm(`Remover o veículo ${v.license_plate}?`)) return;
    this.svc.remove(v.id).subscribe({
      next:  () => { this.snack.open('Veículo removido!', '', { duration: 2500 }); this.load(); },
      error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
    });
  }
}
