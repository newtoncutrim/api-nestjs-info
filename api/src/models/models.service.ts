import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { BrandsService } from '../brands/brands.service';
import {
  PaginatedResponse,
  paginate,
} from '../common/dto/paginated-response.dto';
import { Model } from './entities/model.entity';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';

@Injectable()
export class ModelsService {
  constructor(
    @InjectRepository(Model)
    private readonly modelsRepository: Repository<Model>,
    private readonly brandsService: BrandsService,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateModelDto, createdBy: string): Promise<Model> {
    if (dto.brand_id) await this.brandsService.findOne(dto.brand_id);
    const model = this.modelsRepository.create({
      ...dto,
      created_by: createdBy,
    });
    const saved = await this.modelsRepository.save(model);
    await this.auditService.log({
      action: 'model.created',
      resource: 'models',
      resource_id: saved.id,
      user_email: createdBy,
      metadata: { after: { ...saved } },
    });
    return saved;
  }

  async findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<Model>> {
    const [data, total] = await this.modelsRepository.findAndCount({
      relations: { brand: true },
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async findOne(id: number): Promise<Model> {
    const model = await this.modelsRepository.findOne({
      where: { id },
      relations: { brand: true },
    });
    if (!model) throw new NotFoundException(`Model #${id} não encontrado`);
    return model;
  }

  async update(id: number, dto: UpdateModelDto, userEmail?: string): Promise<Model> {
    const model = await this.findOne(id);
    if (dto.brand_id) await this.brandsService.findOne(dto.brand_id);
    const before = { ...model };
    Object.assign(model, dto);
    const saved = await this.modelsRepository.save(model);
    await this.auditService.log({
      action: 'model.updated',
      resource: 'models',
      resource_id: id,
      user_email: userEmail,
      metadata: { before, after: { ...saved } },
    });
    return saved;
  }

  async remove(id: number, userEmail?: string): Promise<void> {
    const model = await this.modelsRepository.findOne({
      where: { id },
      relations: { vehicles: true },
    });
    if (!model) throw new NotFoundException(`Model #${id} não encontrado`);
    if (model.vehicles && model.vehicles.length > 0) {
      throw new BadRequestException(
        'Não é possível remover um modelo com veículos vinculados',
      );
    }
    const { vehicles: _v, ...before } = model;
    await this.modelsRepository.remove(model);
    await this.auditService.log({
      action: 'model.deleted',
      resource: 'models',
      resource_id: id,
      user_email: userEmail,
      metadata: { before },
    });
  }
}
