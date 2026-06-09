import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { PaginatedResponse } from '../models/pagination';
import { Brand } from './brands.service';

export interface VehicleModel { id: number; name: string; brand_id: number | null; brand: Brand | null; created_by: string; }

@Injectable({ providedIn: 'root' })
export class ModelsService {
  private readonly url = `${environment.apiUrl}/models`;
  constructor(private readonly http: HttpClient) {}

  getAll(page = 1, limit = 10) {
    return this.http.get<PaginatedResponse<VehicleModel>>(this.url, { params: { page, limit } });
  }

  create(data: { name: string; brand_id?: number }) { return this.http.post<VehicleModel>(this.url, data); }
  update(id: number, data: { name?: string; brand_id?: number }) { return this.http.patch<VehicleModel>(`${this.url}/${id}`, data); }
  remove(id: number) { return this.http.delete(`${this.url}/${id}`); }
}
