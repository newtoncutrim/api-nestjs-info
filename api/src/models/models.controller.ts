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
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar modelo de veículo' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Modelo criado',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Brand não encontrada',
  })
  create(@Body() dto: CreateModelDto, @CurrentUser() user: { email: string }) {
    return this.modelsService.create(dto, user.email);
  }

  @Get()
  @ApiOperation({ summary: 'Listar modelos paginados' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista paginada de modelos',
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.modelsService.findAll(
      pagination.page ?? 1,
      pagination.limit ?? 10,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar modelo por ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Modelo encontrado',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Modelo não encontrado',
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.modelsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar modelo' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Modelo atualizado',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Modelo não encontrado',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateModelDto,
    @CurrentUser() user: { email: string },
  ) {
    return this.modelsService.update(id, dto, user.email);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Remover modelo (falha se houver veículos vinculados)',
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Modelo removido',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Modelo possui veículos vinculados',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Modelo não encontrado',
  })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { email: string },
  ) {
    return this.modelsService.remove(id, user.email);
  }
}
