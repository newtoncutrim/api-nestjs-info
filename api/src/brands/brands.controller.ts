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
import { BrandsService } from './brands.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

@ApiTags('brands')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar marca' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Marca criada',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Nome já cadastrado',
  })
  create(@Body() dto: CreateBrandDto, @CurrentUser() user: { email: string }) {
    return this.brandsService.create(dto, user.email);
  }

  @Get()
  @ApiOperation({ summary: 'Listar marcas paginadas' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista paginada de marcas',
  })
  findAll(@Query() pagination: PaginationDto) {
    return this.brandsService.findAll(
      pagination.page ?? 1,
      pagination.limit ?? 10,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar marca por ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Marca encontrada',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Marca não encontrada',
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.brandsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar marca' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Marca atualizada',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Marca não encontrada',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Nome já cadastrado',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBrandDto,
    @CurrentUser() user: { email: string },
  ) {
    return this.brandsService.update(id, dto, user.email);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remover marca (models ficam com brand_id nulo)' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Marca removida',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Marca não encontrada',
  })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { email: string },
  ) {
    return this.brandsService.remove(id, user.email);
  }
}
