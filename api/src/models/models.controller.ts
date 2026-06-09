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
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { ModelsService } from './models.service';

@ApiTags('models')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('models')
export class ModelsController {
  constructor(private readonly modelsService: ModelsService) {}

  @Post()
  @ApiOperation({ summary: 'Criar modelo de veículo' })
  @ApiResponse({ status: 201, description: 'Modelo criado' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  create(@Body() dto: CreateModelDto, @CurrentUser() user: { email: string }) {
    return this.modelsService.create(dto, user.email);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os modelos' })
  @ApiResponse({ status: 200, description: 'Lista de modelos' })
  findAll() {
    return this.modelsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar modelo por ID' })
  @ApiResponse({ status: 200, description: 'Modelo encontrado' })
  @ApiResponse({ status: 404, description: 'Modelo não encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.modelsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar modelo' })
  @ApiResponse({ status: 200, description: 'Modelo atualizado' })
  @ApiResponse({ status: 404, description: 'Modelo não encontrado' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateModelDto) {
    return this.modelsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Remover modelo (falha se houver veículos vinculados)',
  })
  @ApiResponse({ status: 200, description: 'Modelo removido' })
  @ApiResponse({
    status: 400,
    description: 'Modelo possui veículos vinculados',
  })
  @ApiResponse({ status: 404, description: 'Modelo não encontrado' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.modelsService.remove(id);
  }
}
