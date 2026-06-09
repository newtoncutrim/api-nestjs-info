import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AuditDocument = HydratedDocument<AuditLog>;

@Schema({
  collection: 'audit_logs',
  timestamps: { createdAt: 'created_at', updatedAt: false },
})
export class AuditLog {
  @Prop({ required: true })
  action: string;

  @Prop({ required: true })
  resource: string;

  @Prop({ nullable: true })
  resource_id: number;

  @Prop({ nullable: true })
  user_id: number;

  @Prop({ nullable: true })
  user_email: string;

  @Prop({ type: Object, default: {} })
  metadata: Record<string, unknown>;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
