import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuditLog, AuditDocument } from './audit.schema';

export interface AuditPayload {
  action: string;
  resource: string;
  resource_id?: number;
  user_id?: number;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditModel: Model<AuditDocument>,
  ) {}

  async log(payload: AuditPayload): Promise<void> {
    try {
      await this.auditModel.create(payload);
    } catch (err) {
      this.logger.error(
        `Falha ao registrar auditoria [${payload.action}]: ${err.message}`,
      );
    }
  }
}
