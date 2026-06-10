import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { AuditLog, AuditService } from '../../core/services/audit.service';

const ACTION_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  'vehicle.created': { label: 'Criado',     color: '#2E7D32', icon: 'add_circle' },
  'vehicle.updated': { label: 'Atualizado', color: '#1565C0', icon: 'edit' },
  'vehicle.deleted': { label: 'Removido',   color: '#C62828', icon: 'delete' },
  'model.created':   { label: 'Criado',     color: '#2E7D32', icon: 'add_circle' },
  'model.updated':   { label: 'Atualizado', color: '#1565C0', icon: 'edit' },
  'model.deleted':   { label: 'Removido',   color: '#C62828', icon: 'delete' },
  'brand.created':   { label: 'Criado',     color: '#2E7D32', icon: 'add_circle' },
  'brand.updated':   { label: 'Atualizado', color: '#1565C0', icon: 'edit' },
  'brand.deleted':   { label: 'Removido',   color: '#C62828', icon: 'delete' },
  'user.login':      { label: 'Login',      color: '#6A1B9A', icon: 'login' },
};

const RESOURCE_LABEL: Record<string, string> = {
  vehicles: 'Veículo',
  models:   'Modelo',
  brands:   'Marca',
  users:    'Usuário',
};

const FIELD_LABELS: Record<string, string> = {
  id:            'ID',
  name:          'Nome',
  license_plate: 'Placa',
  chassis:       'Chassi',
  renavam:       'RENAVAM',
  year:          'Ano',
  model_id:      'Modelo ID',
  brand_id:      'Marca ID',
  created_by:    'Criado por',
  created_at:    'Criado em',
  updated_at:    'Atualizado em',
};

// ─── Detail Dialog ────────────────────────────────────────────────────────────

@Component({
  selector: 'app-audit-detail-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <h2 mat-dialog-title style="display:flex;align-items:center;gap:8px">
      <mat-icon [style.color]="actionColor">{{ actionIcon }}</mat-icon>
      <span>{{ title }}</span>
    </h2>
    <mat-dialog-content style="min-width:400px;max-width:640px;padding-top:8px">
      @if (!hasData) {
        <p style="color:var(--color-text-muted);text-align:center;padding:24px 0">
          Nenhum detalhe disponível para este registro.
        </p>
      } @else {
        <table class="diff-table">
          <thead>
            <tr>
              <th class="field-col">Campo</th>
              @if (!isCreateOnly) { <th>Antes</th> }
              @if (!isDeleteOnly) { <th>Depois</th> }
            </tr>
          </thead>
          <tbody>
            @for (row of rows; track row.field) {
              <tr [class.changed]="row.changed">
                <td class="field-col">{{ row.label }}</td>
                @if (!isCreateOnly) { <td class="value-cell">{{ row.before }}</td> }
                @if (!isDeleteOnly) { <td class="value-cell">{{ row.after }}</td> }
              </tr>
            }
          </tbody>
        </table>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Fechar</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .diff-table {
      width: 100%;
      border-collapse: collapse;
    }
    .diff-table th {
      padding: 8px 14px;
      text-align: left;
      background: var(--color-bg);
      font-size: .8rem;
      font-weight: 600;
      color: var(--color-text-muted);
      border-bottom: 2px solid var(--color-border);
    }
    .diff-table td {
      padding: 7px 14px;
      font-size: .85rem;
      border-bottom: 1px solid var(--color-border);
      vertical-align: middle;
      color: var(--color-text-primary);
    }
    .field-col  { font-weight: 500; color: var(--color-text-secondary); width: 130px; white-space: nowrap; }
    .value-cell { word-break: break-word; max-width: 220px; }
    .changed    { background: #FFF9C4; }
    .changed td { font-weight: 500; }
  `],
})
export class AuditDetailDialogComponent {
  readonly log = inject<AuditLog>(MAT_DIALOG_DATA);

  get before(): Record<string, unknown> | null {
    return (this.log.metadata['before'] as Record<string, unknown>) ?? null;
  }
  get after(): Record<string, unknown> | null {
    return (this.log.metadata['after'] as Record<string, unknown>) ?? null;
  }
  get isCreateOnly() { return !this.before && !!this.after; }
  get isDeleteOnly()  { return !!this.before && !this.after; }
  get hasData()       { return !!(this.before ?? this.after); }

  get title() {
    const action = ACTION_CONFIG[this.log.action]?.label ?? this.log.action;
    const res    = RESOURCE_LABEL[this.log.resource]   ?? this.log.resource;
    return `${action} — ${res}${this.log.resource_id ? ' #' + this.log.resource_id : ''}`;
  }
  get actionColor() { return ACTION_CONFIG[this.log.action]?.color ?? '#546E7A'; }
  get actionIcon()  { return ACTION_CONFIG[this.log.action]?.icon  ?? 'info'; }

  get rows(): { field: string; label: string; before: string; after: string; changed: boolean }[] {
    const source = this.before ?? this.after ?? {};
    const fields = Object.keys(source).filter(k => !k.startsWith('__') && this.isLeaf(source[k]));
    return fields.map(field => {
      const bv = this.before?.[field] ?? null;
      const av = this.after?.[field]  ?? null;
      return {
        field,
        label:   FIELD_LABELS[field] ?? field,
        before:  this.fmt(bv),
        after:   this.fmt(av),
        changed: !this.isCreateOnly && !this.isDeleteOnly
          ? JSON.stringify(bv) !== JSON.stringify(av)
          : false,
      };
    });
  }

  private isLeaf(v: unknown): boolean {
    return v === null || v === undefined || typeof v !== 'object';
  }

  private fmt(v: unknown): string {
    if (v === null || v === undefined) return '—';
    if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
    if (typeof v === 'object') return JSON.stringify(v);
    return `${v as string | number}`;
  }
}

// ─── Audit Page ───────────────────────────────────────────────────────────────

@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [
    NavbarComponent, DatePipe,
    MatTableModule, MatIconModule, MatButtonModule,
    MatChipsModule, MatPaginatorModule, MatProgressSpinnerModule, MatTooltipModule,
  ],
  template: `
    <app-navbar />
    <div class="page-container">
      <div class="page-header">
        <div class="page-header-left">
          <h1>Auditoria</h1>
          <span class="header-meta">Histórico de todas as operações realizadas</span>
        </div>
      </div>

      @if (loading) {
        <div class="center"><mat-spinner diameter="48" /></div>
      } @else if (logs.length === 0) {
        <div class="empty">Nenhum registro de auditoria encontrado.</div>
      } @else {
        <mat-table [dataSource]="logs" class="audit-table">

          <ng-container matColumnDef="created_at">
            <mat-header-cell *matHeaderCellDef>Data / Hora</mat-header-cell>
            <mat-cell *matCellDef="let row">
              {{ row.created_at | date:'dd/MM/yyyy HH:mm:ss' }}
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="action">
            <mat-header-cell *matHeaderCellDef>Ação</mat-header-cell>
            <mat-cell *matCellDef="let row">
              <span class="action-badge"
                    [style.background]="actionColor(row.action) + '1A'"
                    [style.color]="actionColor(row.action)"
                    [style.border-color]="actionColor(row.action) + '55'">
                <mat-icon class="action-icon">{{ actionIcon(row.action) }}</mat-icon>
                {{ actionLabel(row.action) }}
              </span>
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="resource">
            <mat-header-cell *matHeaderCellDef>Recurso</mat-header-cell>
            <mat-cell *matCellDef="let row">
              <span class="resource-label">{{ resourceLabel(row.resource) }}</span>
              @if (row.resource_id) {
                <span class="resource-id">#{{ row.resource_id }}</span>
              }
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="user_email">
            <mat-header-cell *matHeaderCellDef>Usuário</mat-header-cell>
            <mat-cell *matCellDef="let row">
              @if (row.user_email) {
                <span class="user-email">
                  <mat-icon class="user-icon">person</mat-icon>
                  {{ row.user_email }}
                </span>
              } @else {
                <span class="no-user">—</span>
              }
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="details">
            <mat-header-cell *matHeaderCellDef style="width:48px"></mat-header-cell>
            <mat-cell *matCellDef="let row" style="width:48px;justify-content:center">
              <mat-icon class="detail-icon" matTooltip="Ver detalhes">chevron_right</mat-icon>
            </mat-cell>
          </ng-container>

          <mat-header-row *matHeaderRowDef="columns" />
          <mat-row *matRowDef="let row; columns: columns;"
                   class="clickable-row"
                   (click)="openDetail(row)" />
        </mat-table>

        <mat-paginator
          [length]="total"
          [pageSize]="limit"
          [pageSizeOptions]="[10, 20, 50]"
          [pageIndex]="page - 1"
          (page)="onPage($event)"
        />
      }
    </div>
  `,
  styles: [`
    .audit-table { width: 100%; }

    .action-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 10px;
      border-radius: 999px;
      border: 1px solid;
      font-size: 0.78rem;
      font-weight: 600;
      white-space: nowrap;
    }
    .action-icon { font-size: 14px; width: 14px; height: 14px; }

    .resource-label { font-weight: 500; color: var(--color-text-primary); }
    .resource-id    { margin-left: 6px; font-size: 0.8rem; color: var(--color-text-muted);
                      background: var(--color-bg); padding: 1px 6px; border-radius: 4px; }

    .user-email { display:inline-flex; align-items:center; gap:4px; color: var(--color-text-secondary); font-size:0.85rem; }
    .user-icon  { font-size:15px; width:15px; height:15px; color: var(--color-text-muted); }
    .no-user    { color: var(--color-text-muted); }

    .clickable-row {
      cursor: pointer;
      transition: background 0.12s;
    }
    .clickable-row:hover { background: var(--color-row-hover) !important; }
    .detail-icon { font-size: 18px; width: 18px; height: 18px; color: var(--color-text-muted);
                   transition: color 0.12s; }
    .clickable-row:hover .detail-icon { color: var(--color-primary); }
  `],
})
export class AuditComponent implements OnInit {
  private readonly svc    = inject(AuditService);
  private readonly dialog = inject(MatDialog);

  logs: AuditLog[] = [];
  loading = false;
  columns = ['created_at', 'action', 'resource', 'user_email', 'details'];
  total = 0;
  page  = 1;
  limit = 20;

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.svc.getAll(this.page, this.limit).subscribe({
      next:  res => { this.logs = res.data; this.total = res.meta.total; this.loading = false; },
      error: ()  => { this.loading = false; },
    });
  }

  onPage(e: PageEvent) {
    this.page  = e.pageIndex + 1;
    this.limit = e.pageSize;
    this.load();
  }

  openDetail(log: AuditLog) {
    this.dialog.open(AuditDetailDialogComponent, {
      data: log,
      width: '560px',
      position: { top: '60px' },
    });
  }

  actionColor(action: string) { return ACTION_CONFIG[action]?.color ?? '#546E7A'; }
  actionIcon(action: string)  { return ACTION_CONFIG[action]?.icon  ?? 'info'; }
  actionLabel(action: string) { return ACTION_CONFIG[action]?.label ?? action; }
  resourceLabel(r: string)    { return RESOURCE_LABEL[r] ?? r; }
}
