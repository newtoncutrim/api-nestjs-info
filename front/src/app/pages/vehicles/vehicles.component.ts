import { Component, inject, OnInit } from '@angular/core';
import Swal from 'sweetalert2';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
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
import { Vehicle, VehiclesService } from '../../core/services/vehicles.service';

export interface VehicleDialogData { vehicle: Vehicle | null; }

const PLATE_NORMAL    = /^[A-Z]{3}-?\d{4}$/;
const PLATE_MERCOSUL  = /^[A-Z]{3}\d[A-Z]\d{2}$/;
const CHASSIS_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;
const RENAVAM_PATTERN = /^\d{9}(\d{2})?$/;

function plateValidator(ctrl: AbstractControl): ValidationErrors | null {
  const val: string = (ctrl.value ?? '').toUpperCase();
  const mercosul: boolean = ctrl.parent?.get('mercosul')?.value ?? false;
  const ok = mercosul ? PLATE_MERCOSUL.test(val) : PLATE_NORMAL.test(val);
  return ok ? null : { placa: true };
}

function chassisValidator(ctrl: AbstractControl): ValidationErrors | null {
  const val: string = (ctrl.value ?? '').toUpperCase();
  return CHASSIS_PATTERN.test(val) ? null : { chassis: true };
}

function renavamValidator(ctrl: AbstractControl): ValidationErrors | null {
  const val: string = (ctrl.value ?? '').replace(/\D/g, '');
  return RENAVAM_PATTERN.test(val) ? null : { renavam: true };
}

@Component({
  selector: 'app-vehicle-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule,
            MatSelectModule, MatButtonModule, MatCheckboxModule, MatProgressSpinnerModule],
  template: `
    <h2 mat-dialog-title>{{ data.vehicle ? 'Editar Veículo' : 'Novo Veículo' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">

        <div class="model-field-wrap">
          @if (loadingModels) {
            <div class="model-loading">
              <mat-spinner diameter="20"></mat-spinner>
              <span>Carregando modelos…</span>
            </div>
          } @else {
            <mat-form-field appearance="outline" subscriptSizing="dynamic" style="width:100%">
              <mat-label>Modelo</mat-label>
              <mat-select formControlName="model_id">
                @for (m of models; track m.id) {
                  <mat-option [value]="m.id">{{ m.name }}{{ m.brand ? ' — ' + m.brand.name : '' }}</mat-option>
                }
              </mat-select>
              <mat-error>Modelo obrigatório</mat-error>
            </mat-form-field>
          }
        </div>

        <div class="plate-row">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="plate-field">
            <mat-label>Placa</mat-label>
            <input matInput formControlName="license_plate"
                   [placeholder]="form.get('mercosul')?.value ? 'ABC1D23' : 'ABC-1234'"
                   (input)="onPlateInput($event)" maxlength="8" />
            <mat-error>
              @if (form.get('license_plate')?.errors?.['required']) { Placa obrigatória }
              @else { Formato inválido — {{ form.get('mercosul')?.value ? 'Mercosul: ABC1D23' : 'Padrão: ABC-1234' }} }
            </mat-error>
          </mat-form-field>
          <mat-checkbox formControlName="mercosul" (change)="onMercosulChange()" class="mercosul-check">
            Mercosul
          </mat-checkbox>
        </div>

        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Chassi (VIN — 17 caracteres)</mat-label>
          <input matInput formControlName="chassis" maxlength="17"
                 (input)="toUpper($event, 'chassis')" placeholder="Ex: 9BWZZZ377VT004251" />
          <mat-error>
            @if (form.get('chassis')?.errors?.['required']) { Chassi obrigatório }
            @else { VIN inválido — 17 chars alfanuméricos, sem I, O ou Q }
          </mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Renavam (9 ou 11 dígitos)</mat-label>
          <input matInput formControlName="renavam" maxlength="11"
                 inputmode="numeric" placeholder="Ex: 12345678901" />
          <mat-error>
            @if (form.get('renavam')?.errors?.['required']) { Renavam obrigatório }
            @else { Renavam inválido — digite 9 ou 11 dígitos }
          </mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Ano</mat-label>
          <input matInput type="number" formControlName="year" min="1900" [max]="currentYear + 1" />
          <mat-error>Ano inválido (entre 1900 e {{ currentYear + 1 }})</mat-error>
        </mat-form-field>

      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary" (click)="confirm()">Salvar</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form        { display:flex; flex-direction:column; gap:12px; min-width:400px; padding-top:8px; }
    .plate-row          { display:flex; align-items:flex-start; gap:16px; }
    .plate-field        { flex:1; }
    .mercosul-check     { margin-top:12px; white-space:nowrap; flex-shrink:0; }
    .model-field-wrap   { width:100%; }
    .model-loading      { display:flex; align-items:center; gap:10px; padding:12px 0; color:#666; font-size:14px; }
  `],
})
export class VehicleDialogComponent implements OnInit {
  private readonly fb       = inject(FormBuilder);
  private readonly ref      = inject(MatDialogRef<VehicleDialogComponent>);
  private readonly modelSvc = inject(ModelsService);
  readonly data = inject<VehicleDialogData>(MAT_DIALOG_DATA);

  readonly currentYear = new Date().getFullYear();
  models: VehicleModel[] = [];
  loadingModels = true;

  form = this.fb.group({
    mercosul:      [this.isMercosul(this.data.vehicle?.license_plate)],
    license_plate: [this.data.vehicle?.license_plate ?? '', [Validators.required, plateValidator]],
    chassis:       [this.data.vehicle?.chassis       ?? '', [Validators.required, chassisValidator]],
    renavam:       [this.data.vehicle?.renavam        ?? '', [Validators.required, renavamValidator]],
    year:          [this.data.vehicle?.year ?? new Date().getFullYear(),
                    [Validators.required, Validators.min(1900), Validators.max(new Date().getFullYear() + 1)]],
    model_id:      [this.data.vehicle?.model_id ?? null, Validators.required],
  });

  private isMercosul(plate?: string): boolean {
    if (!plate) return false;
    return PLATE_MERCOSUL.test(plate.toUpperCase());
  }

  ngOnInit() {
    this.modelSvc.getAll(1, 100).subscribe({
      next:  res => { this.models = res.data; this.loadingModels = false; },
      error: ()  => { this.loadingModels = false; },
    });
  }

  onMercosulChange() {
    this.form.get('license_plate')?.updateValueAndValidity();
  }

  onPlateInput(event: Event) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.toUpperCase();
    this.form.get('license_plate')?.setValue(input.value, { emitEvent: false });
  }

  toUpper(event: Event, ctrl: string) {
    const input = event.target as HTMLInputElement;
    const pos = input.selectionStart ?? 0;
    input.value = input.value.toUpperCase();
    input.setSelectionRange(pos, pos);
    this.form.get(ctrl)?.setValue(input.value, { emitEvent: false });
  }

  confirm() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { mercosul, ...payload } = this.form.value;
    this.ref.close(payload);
  }
}

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [NavbarComponent, MatTableModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule, MatPaginatorModule],
  templateUrl: './vehicles.component.html',
  styleUrl: './vehicles.component.scss',
})
export class VehiclesComponent implements OnInit {
  private readonly svc    = inject(VehiclesService);
  private readonly dialog = inject(MatDialog);
  private readonly snack  = inject(MatSnackBar);

  vehicles: Vehicle[] = [];
  loading = false;
  columns = ['id', 'license_plate', 'chassis', 'renavam', 'year', 'model', 'actions'];

  total = 0;
  page  = 1;
  limit = 10;

  ngOnInit() { this.load(); }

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
    this.dialog.open(VehicleDialogComponent, { width: '460px', position: { top: '60px' }, data: { vehicle: null } })
      .afterClosed().subscribe(data => {
        if (!data) return;
        this.svc.create(data).subscribe({
          next:  () => { this.snack.open('Veículo criado!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  openEdit(v: Vehicle) {
    this.dialog.open(VehicleDialogComponent, { width: '460px', position: { top: '60px' }, data: { vehicle: v } })
      .afterClosed().subscribe(data => {
        if (!data) return;
        this.svc.update(v.id, data).subscribe({
          next:  () => { this.snack.open('Veículo atualizado!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  async delete(v: Vehicle) {
    const result = await Swal.fire({
      title: 'Remover veículo?',
      text: `A placa ${v.license_plate} será removida permanentemente.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#C62828',
      cancelButtonColor: '#757575',
      confirmButtonText: 'Sim, remover',
      cancelButtonText: 'Cancelar',
    });
    if (!result.isConfirmed) return;
    this.svc.remove(v.id).subscribe({
      next:  () => { this.snack.open('Veículo removido!', '', { duration: 2500 }); this.load(); },
      error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
    });
  }
}
