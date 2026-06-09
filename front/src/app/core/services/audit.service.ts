import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { PaginatedResponse } from '../models/pagination';

export interface AuditLog {
  _id: string;
  action: string;
  resource: string;
  resource_id: number | null;
  user_id: number | null;
  user_email: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly url = `${environment.apiUrl}/audit`;
  constructor(private readonly http: HttpClient) {}

  getAll(page = 1, limit = 20) {
    return this.http.get<PaginatedResponse<AuditLog>>(this.url, { params: { page, limit } });
  }
}
