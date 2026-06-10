import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateModelDto {
  @ApiProperty({ example: 'Civic', description: 'Nome do modelo de veículo' })
  @IsString()
  @IsNotEmpty({ message: 'O nome não pode ser vazio' })
  @MinLength(2, { message: 'Nome deve ter pelo menos 2 caracteres' })
  @MaxLength(100, { message: 'Nome deve ter no máximo 100 caracteres' })
  name: string;

  @ApiPropertyOptional({ example: 1, description: 'ID da marca (opcional)' })
  @IsInt()
  @IsOptional()
  brand_id?: number;
}
