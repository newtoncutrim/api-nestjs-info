import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'vehicles', pathMatch: 'full' },
  { path: 'login', loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) },
  { path: 'vehicles', loadComponent: () => import('./pages/vehicles/vehicles.component').then(m => m.VehiclesComponent), canActivate: [authGuard] },
  { path: 'models',   loadComponent: () => import('./pages/models/models.component').then(m => m.ModelsComponent),   canActivate: [authGuard] },
  { path: 'brands',   loadComponent: () => import('./pages/brands/brands.component').then(m => m.BrandsComponent),   canActivate: [authGuard] },
  { path: 'audit',    loadComponent: () => import('./pages/audit/audit.component').then(m => m.AuditComponent),     canActivate: [authGuard] },
  { path: '**', redirectTo: 'vehicles' },
];
