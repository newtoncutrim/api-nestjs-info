import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateModelDto {
  @ApiProperty({ example: 'Civic', description: 'Nome do modelo de veículo' })
  @IsString()
  @IsNotEmpty({ message: 'O nome não pode ser vazio' })
  @MinLength(1)
  name: string;

  @ApiPropertyOptional({ example: 1, description: 'ID da marca (opcional)' })
  @IsInt()
  @IsOptional()
  brand_id?: number;
}
