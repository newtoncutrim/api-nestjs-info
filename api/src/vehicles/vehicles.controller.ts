import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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
  @ApiOperation({ summary: 'Criar veículo' })
  @ApiResponse({ status: 201, description: 'Veículo criado' })
  @ApiResponse({ status: 400, description: 'Model ID inexistente' })
  @ApiResponse({
    status: 409,
    description: 'Placa, chassi ou renavam já cadastrado',
  })
  create(
    @Body() dto: CreateVehicleDto,
    @CurrentUser() user: { id: number; email: string },
  ) {
    return this.vehiclesService.create(dto, user.email, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar veículos (com cache Redis)' })
  findAll() {
    return this.vehiclesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar veículo por ID (com cache Redis)' })
  @ApiResponse({ status: 404, description: 'Veículo não encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.vehiclesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar veículo (invalida cache)' })
  @ApiResponse({ status: 409, description: 'Conflito de dados únicos' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVehicleDto,
    @CurrentUser() user: { id: number },
  ) {
    return this.vehiclesService.update(id, dto, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover veículo (invalida cache)' })
  @ApiResponse({ status: 404, description: 'Veículo não encontrado' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: number },
  ) {
    return this.vehiclesService.remove(id, user.id);
  }
}
