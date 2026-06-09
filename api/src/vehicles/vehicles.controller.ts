import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PaginationDto } from '../common/dto/pagination.dto';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehiclesService } from './vehicles.service';

@ApiTags('vehicles')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar veículo' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Veículo criado',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Model ID inexistente',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Placa, chassi ou renavam já cadastrado',
  })
  create(
    @Body() dto: CreateVehicleDto,
    @CurrentUser() user: { id: number; email: string },
  ) {
    return this.vehiclesService.create(dto, user.email, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar veículos paginados (com cache Redis)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista paginada de veículos',
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.vehiclesService.findAll(
      pagination.page ?? 1,
      pagination.limit ?? 10,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar veículo por ID (com cache Redis)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Veículo encontrado',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Veículo não encontrado',
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.vehiclesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar veículo (invalida cache)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Veículo atualizado',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Veículo não encontrado',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Conflito de dados únicos',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVehicleDto,
    @CurrentUser() user: { id: number; email: string },
  ) {
    return this.vehiclesService.update(id, dto, user.id, user.email);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remover veículo (invalida cache)' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Veículo removido',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Veículo não encontrado',
  })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: number; email: string },
  ) {
    return this.vehiclesService.remove(id, user.id, user.email);
  }
}
