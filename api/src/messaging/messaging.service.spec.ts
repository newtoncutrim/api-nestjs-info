import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { MessagingService, VehicleEvent } from './messaging.service';

const mockChannel = {
  assertQueue: jest.fn().mockResolvedValue(undefined),
  sendToQueue: jest.fn(),
  close: jest.fn().mockResolvedValue(undefined),
};

const mockConnection = {
  createChannel: jest.fn().mockResolvedValue(mockChannel),
  close: jest.fn().mockResolvedValue(undefined),
  on: jest.fn(),
};

jest.mock('amqplib', () => ({
  connect: jest.fn(),
}));

import * as amqplib from 'amqplib';

const mockConfigService = {
  get: jest.fn((key: string, def?: unknown) => {
    if (key === 'RABBITMQ_URL') return 'amqp://guest:guest@rabbitmq:5672';
    if (key === 'RABBITMQ_QUEUE') return 'fleet_events';
    return def;
  }),
};

describe('MessagingService', () => {
  let service: MessagingService;

  beforeEach(async () => {
    (amqplib.connect as jest.Mock).mockResolvedValue(mockConnection);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MessagingService,
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<MessagingService>(MessagingService);
    await service.onModuleInit();
    jest.clearAllMocks();
    (amqplib.connect as jest.Mock).mockResolvedValue(mockConnection);
  });

  afterEach(async () => {
    await service.onModuleDestroy();
  });

  const event: VehicleEvent = {
    event: 'vehicle.created',
    vehicle_id: 1,
    user_id: 1,
    timestamp: new Date().toISOString(),
  };

  it('deve publicar evento ao criar vehicle', async () => {
    (service as any).channel = mockChannel;
    await service.publish({ ...event, event: 'vehicle.created' });
    expect(mockChannel.sendToQueue).toHaveBeenCalledWith(
      'fleet_events',
      expect.any(Buffer),
      { persistent: true },
    );
  });

  it('deve publicar evento ao atualizar vehicle', async () => {
    (service as any).channel = mockChannel;
    await service.publish({ ...event, event: 'vehicle.updated' });
    expect(mockChannel.sendToQueue).toHaveBeenCalled();
  });

  it('deve publicar evento ao remover vehicle', async () => {
    (service as any).channel = mockChannel;
    await service.publish({ ...event, event: 'vehicle.deleted' });
    expect(mockChannel.sendToQueue).toHaveBeenCalled();
  });

  it('não deve lançar erro se RabbitMQ indisponível', async () => {
    (service as any).channel = null;
    (amqplib.connect as jest.Mock).mockRejectedValue(new Error('ECONNREFUSED'));
    await expect(service.publish(event)).resolves.toBeUndefined();
  });
});
