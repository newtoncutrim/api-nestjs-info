import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqplib from 'amqplib';

export interface VehicleEvent {
  event: 'vehicle.created' | 'vehicle.updated' | 'vehicle.deleted';
  vehicle_id: number;
  user_id: number;
  timestamp: string;
}

@Injectable()
export class MessagingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MessagingService.name);
  private connection: amqplib.ChannelModel | null = null;
  private channel: amqplib.Channel | null = null;
  private readonly queue: string;
  private readonly url: string;

  constructor(private readonly configService: ConfigService) {
    this.url = this.configService.get<string>(
      'RABBITMQ_URL',
      'amqp://guest:guest@rabbitmq:5672',
    );
    this.queue = this.configService.get<string>(
      'RABBITMQ_QUEUE',
      'fleet_events',
    );
  }

  async onModuleInit() {
    await this.connect();
  }

  async onModuleDestroy() {
    await this.close();
  }

  async publish(event: VehicleEvent): Promise<void> {
    try {
      if (!this.channel) await this.connect();
      if (!this.channel) return;
      const message = Buffer.from(JSON.stringify(event));
      this.channel.sendToQueue(this.queue, message, { persistent: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`Falha ao publicar evento ${event.event}: ${message}`);
    }
  }

  private async connect(): Promise<void> {
    try {
      this.connection = await amqplib.connect(this.url);
      this.channel = await this.connection.createChannel();
      await this.channel.assertQueue(this.queue, { durable: true });
      this.logger.log(`RabbitMQ conectado. Fila: ${this.queue}`);

      this.connection.on('error', (err: Error) => {
        this.logger.error(`RabbitMQ connection error: ${err.message}`);
        this.channel = null;
        this.connection = null;
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `RabbitMQ indisponível — mensageria desativada: ${message}`,
      );
      this.channel = null;
      this.connection = null;
    }
  }

  private async close(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`Falha ao fechar conexão com RabbitMQ: ${message}`);
    }
  }
}
