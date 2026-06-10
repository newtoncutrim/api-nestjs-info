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
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Brand, BrandsService } from '../../core/services/brands.service';

@Component({
  selector: 'app-brand-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Editar Marca' : 'Nova Marca' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form">
        <mat-form-field appearance="outline" style="width:100%;margin-top:8px">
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
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary" (click)="confirm()">Salvar</button>
    </mat-dialog-actions>
  `,
})
export class BrandDialogComponent {
  private readonly fb  = inject(FormBuilder);
  private readonly ref = inject(MatDialogRef<BrandDialogComponent>);
  readonly data = inject<Brand | null>(MAT_DIALOG_DATA);
  form = this.fb.group({ name: [this.data?.name ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]] });
  confirm() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.ref.close(this.form.value.name);
  }
}

@Component({
  selector: 'app-brands',
  standalone: true,
  imports: [NavbarComponent, MatTableModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSnackBarModule, MatPaginatorModule, MatTooltipModule],
  templateUrl: './brands.component.html',
  styleUrl: './brands.component.scss',
})
export class BrandsComponent implements OnInit {
  private readonly svc    = inject(BrandsService);
  private readonly dialog = inject(MatDialog);
  private readonly snack  = inject(MatSnackBar);

  brands: Brand[] = [];
  loading = false;
  columns = ['id', 'name', 'created_by', 'actions'];

  total = 0;
  page  = 1;
  limit = 10;

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.svc.getAll(this.page, this.limit).subscribe({
      next: res => { this.brands = res.data; this.total = res.meta.total; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  onPage(e: PageEvent) {
    this.page  = e.pageIndex + 1;
    this.limit = e.pageSize;
    this.load();
  }

  openCreate() {
    this.dialog.open(BrandDialogComponent, { width: '400px', data: null })
      .afterClosed().subscribe(name => {
        if (!name) return;
        this.svc.create(name).subscribe({
          next:  () => { this.snack.open('Marca criada!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  openEdit(brand: Brand) {
    this.dialog.open(BrandDialogComponent, { width: '400px', data: brand })
      .afterClosed().subscribe(name => {
        if (!name) return;
        this.svc.update(brand.id, name).subscribe({
          next:  () => { this.snack.open('Marca atualizada!', '', { duration: 2500 }); this.load(); },
          error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
        });
      });
  }

  async delete(brand: Brand) {
    const result = await Swal.fire({
      title: 'Remover marca?',
      text: `A marca "${brand.name}" será removida permanentemente.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#C62828',
      cancelButtonColor: '#757575',
      confirmButtonText: 'Sim, remover',
      cancelButtonText: 'Cancelar',
    });
    if (!result.isConfirmed) return;
    this.svc.remove(brand.id).subscribe({
      next:  () => { this.snack.open('Marca removida!', '', { duration: 2500 }); this.load(); },
      error: e  => this.snack.open(e.error?.message ?? 'Erro', '', { duration: 3000 }),
    });
  }
}
