import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { PaginatedResponse } from '../models/pagination';
import { VehicleModel } from './models.service';

export interface Vehicle {
  id: number; license_plate: string; chassis: string;
  renavam: string; year: number; model_id: number; model: VehicleModel; created_by: string;
}
export interface VehiclePayload {
  license_plate: string; chassis: string; renavam: string; year: number; model_id: number;
}

@Injectable({ providedIn: 'root' })
export class VehiclesService {
  private readonly url = `${environment.apiUrl}/vehicles`;
  constructor(private readonly http: HttpClient) {}

  getAll(page = 1, limit = 10) {
    return this.http.get<PaginatedResponse<Vehicle>>(this.url, { params: { page, limit } });
  }

  create(data: VehiclePayload) { return this.http.post<Vehicle>(this.url, data); }
  update(id: number, data: Partial<VehiclePayload>) { return this.http.patch<Vehicle>(`${this.url}/${id}`, data); }
  remove(id: number) { return this.http.delete(`${this.url}/${id}`); }
}
