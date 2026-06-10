import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../cache/cache.service';
import {
  PaginatedResponse,
  paginate,
} from '../common/dto/paginated-response.dto';
import { MessagingService } from '../messaging/messaging.service';
import { ModelsService } from '../models/models.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { Vehicle } from './entities/vehicle.entity';

const LIST_PREFIX = 'vehicles:list:';
const cacheItemKey = (id: number) => `vehicles:item:${id}`;
const cacheListKey = (page: number, limit: number) =>
  `${LIST_PREFIX}${page}:${limit}`;

@Injectable()
export class VehiclesService {
  private readonly ttl: number;

  constructor(
    @InjectRepository(Vehicle)
    private readonly vehiclesRepository: Repository<Vehicle>,
    private readonly modelsService: ModelsService,
    private readonly cacheService: CacheService,
    private readonly configService: ConfigService,
    private readonly messagingService: MessagingService,
    private readonly auditService: AuditService,
  ) {
    this.ttl = Number(this.configService.get<number>('CACHE_TTL_SECONDS', 300));
  }

  async create(
    dto: CreateVehicleDto,
    createdBy: string,
    userId: number,
  ): Promise<Vehicle> {
    await this.modelsService.findOne(dto.model_id);
    await this.assertNoDuplicates(dto);

    const vehicle = this.vehiclesRepository.create({
      ...dto,
      created_by: createdBy,
    });
    const saved = await this.vehiclesRepository.save(vehicle);
    await this.cacheService.delByPattern(LIST_PREFIX);

    await this.messagingService.publish({
      event: 'vehicle.created',
      vehicle_id: saved.id,
      user_id: userId,
      timestamp: new Date().toISOString(),
    });
    await this.auditService.log({
      action: 'vehicle.created',
      resource: 'vehicles',
      resource_id: saved.id,
      user_id: userId,
      user_email: createdBy,
      metadata: { after: { ...saved } },
    });

    return saved;
  }

  async findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<Vehicle>> {
    const key = cacheListKey(page, limit);
    const cached = await this.cacheService.get<PaginatedResponse<Vehicle>>(key);
    if (cached) return cached;

    const [data, total] = await this.vehiclesRepository.findAndCount({
      relations: { model: true },
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const result = paginate(data, total, page, limit);
    await this.cacheService.set(key, result, this.ttl);
    return result;
  }

  async findOne(id: number): Promise<Vehicle> {
    const key = cacheItemKey(id);
    const cached = await this.cacheService.get<Vehicle>(key);
    if (cached) return cached;

    const vehicle = await this.vehiclesRepository.findOne({
      where: { id },
      relations: { model: true },
    });
    if (!vehicle) throw new NotFoundException(`Veículo #${id} não encontrado`);

    await this.cacheService.set(key, vehicle, this.ttl);
    return vehicle;
  }

  async update(
    id: number,
    dto: UpdateVehicleDto,
    userId: number,
    userEmail?: string,
  ): Promise<Vehicle> {
    const vehicle = await this.vehiclesRepository.findOne({ where: { id } });
    if (!vehicle) throw new NotFoundException(`Veículo #${id} não encontrado`);

    if (dto.model_id) await this.modelsService.findOne(dto.model_id);
    await this.assertNoDuplicates(dto, id);

    const before = { ...vehicle };
    Object.assign(vehicle, dto);
    const saved = await this.vehiclesRepository.save(vehicle);
    await this.cacheService.delByPattern(LIST_PREFIX);
    await this.cacheService.del(cacheItemKey(id));

    await this.messagingService.publish({
      event: 'vehicle.updated',
      vehicle_id: id,
      user_id: userId,
      timestamp: new Date().toISOString(),
    });
    await this.auditService.log({
      action: 'vehicle.updated',
      resource: 'vehicles',
      resource_id: id,
      user_id: userId,
      user_email: userEmail,
      metadata: { before, after: { ...saved } },
    });

    return saved;
  }

  async remove(id: number, userId: number, userEmail?: string): Promise<void> {
    const vehicle = await this.vehiclesRepository.findOne({ where: { id } });
    if (!vehicle) throw new NotFoundException(`Veículo #${id} não encontrado`);
    const before = { ...vehicle };
    await this.vehiclesRepository.remove(vehicle);
    await this.cacheService.delByPattern(LIST_PREFIX);
    await this.cacheService.del(cacheItemKey(id));

    await this.messagingService.publish({
      event: 'vehicle.deleted',
      vehicle_id: id,
      user_id: userId,
      timestamp: new Date().toISOString(),
    });
    await this.auditService.log({
      action: 'vehicle.deleted',
      resource: 'vehicles',
      resource_id: id,
      user_id: userId,
      user_email: userEmail,
      metadata: { before },
    });
  }

  private async assertNoDuplicates(
    dto: Partial<CreateVehicleDto>,
    excludeId?: number,
  ): Promise<void> {
    const checks: Array<{ field: keyof CreateVehicleDto; label: string }> = [
      { field: 'license_plate', label: 'Placa' },
      { field: 'chassis', label: 'Chassi' },
      { field: 'renavam', label: 'Renavam' },
    ];

    for (const { field, label } of checks) {
      const value = dto[field];
      if (!value) continue;
      const existing = await this.vehiclesRepository.findOne({
        where: { [field]: value },
      });
      if (existing && existing.id !== excludeId) {
        throw new ConflictException(`${label} já cadastrado`);
      }
    }
  }
}
