import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import {
  PaginatedResponse,
  paginate,
} from '../common/dto/paginated-response.dto';
import { Brand } from './entities/brand.entity';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

@Injectable()
export class BrandsService {
  constructor(
    @InjectRepository(Brand)
    private readonly brandsRepository: Repository<Brand>,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateBrandDto, createdBy: string): Promise<Brand> {
    await this.assertUniqueName(dto.name);
    const brand = this.brandsRepository.create({
      ...dto,
      created_by: createdBy,
    });
    const saved = await this.brandsRepository.save(brand);
    await this.auditService.log({
      action: 'brand.created',
      resource: 'brands',
      resource_id: saved.id,
      user_email: createdBy,
      metadata: { after: { ...saved } },
    });
    return saved;
  }

  async findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponse<Brand>> {
    const [data, total] = await this.brandsRepository.findAndCount({
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async findOne(id: number): Promise<Brand> {
    const brand = await this.brandsRepository.findOne({ where: { id } });
    if (!brand) throw new NotFoundException(`Brand #${id} não encontrada`);
    return brand;
  }

  async update(id: number, dto: UpdateBrandDto, userEmail?: string): Promise<Brand> {
    const brand = await this.findOne(id);
    if (dto.name && dto.name !== brand.name) {
      await this.assertUniqueName(dto.name);
    }
    const before = { ...brand };
    Object.assign(brand, dto);
    const saved = await this.brandsRepository.save(brand);
    await this.auditService.log({
      action: 'brand.updated',
      resource: 'brands',
      resource_id: id,
      user_email: userEmail,
      metadata: { before, after: { ...saved } },
    });
    return saved;
  }

  async remove(id: number, userEmail?: string): Promise<void> {
    const brand = await this.findOne(id);
    const before = { ...brand };
    await this.brandsRepository.remove(brand);
    await this.auditService.log({
      action: 'brand.deleted',
      resource: 'brands',
      resource_id: id,
      user_email: userEmail,
      metadata: { before },
    });
  }

  private async assertUniqueName(name: string): Promise<void> {
    const existing = await this.brandsRepository.findOne({ where: { name } });
    if (existing)
      throw new ConflictException(`Brand com nome "${name}" já existe`);
  }
}
