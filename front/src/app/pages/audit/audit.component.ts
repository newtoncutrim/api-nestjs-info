import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { AuditLog, AuditService } from '../../core/services/audit.service';

const ACTION_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  'vehicle.created': { label: 'Criado',    color: '#2E7D32', icon: 'add_circle' },
  'vehicle.updated': { label: 'Atualizado', color: '#1565C0', icon: 'edit' },
  'vehicle.deleted': { label: 'Removido',   color: '#C62828', icon: 'delete' },
  'model.created':   { label: 'Criado',    color: '#2E7D32', icon: 'add_circle' },
  'model.updated':   { label: 'Atualizado', color: '#1565C0', icon: 'edit' },
  'model.deleted':   { label: 'Removido',   color: '#C62828', icon: 'delete' },
  'brand.created':   { label: 'Criado',    color: '#2E7D32', icon: 'add_circle' },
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
              <span class="action-badge" [style.background]="actionColor(row.action) + '1A'"
                    [style.color]="actionColor(row.action)" [style.border-color]="actionColor(row.action) + '55'">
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

          <mat-header-row *matHeaderRowDef="columns" />
          <mat-row *matRowDef="let row; columns: columns;" />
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
  `],
})
export class AuditComponent implements OnInit {
  private readonly svc = inject(AuditService);

  logs: AuditLog[] = [];
  loading = false;
  columns = ['created_at', 'action', 'resource', 'user_email'];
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

  actionColor(action: string) { return ACTION_CONFIG[action]?.color ?? '#546E7A'; }
  actionIcon(action: string)  { return ACTION_CONFIG[action]?.icon  ?? 'info'; }
  actionLabel(action: string) { return ACTION_CONFIG[action]?.label ?? action; }
  resourceLabel(r: string)    { return RESOURCE_LABEL[r] ?? r; }
}
