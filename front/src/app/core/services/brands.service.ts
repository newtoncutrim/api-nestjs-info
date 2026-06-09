import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { PaginatedResponse } from '../models/pagination';

export interface Brand { id: number; name: string; created_by: string; created_at: string; }

@Injectable({ providedIn: 'root' })
export class BrandsService {
  private readonly url = `${environment.apiUrl}/brands`;
  constructor(private readonly http: HttpClient) {}

  getAll(page = 1, limit = 10) {
    return this.http.get<PaginatedResponse<Brand>>(this.url, { params: { page, limit } });
  }

  create(name: string) { return this.http.post<Brand>(this.url, { name }); }
  update(id: number, name: string) { return this.http.patch<Brand>(`${this.url}/${id}`, { name }); }
  remove(id: number) { return this.http.delete(`${this.url}/${id}`); }
}
