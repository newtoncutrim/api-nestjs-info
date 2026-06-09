import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateModelDto {
  @ApiPropertyOptional({ example: 'Corolla' })
  @IsString()
  @IsOptional()
  @MinLength(1)
  name?: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'ID da marca (null para desvincular)',
  })
  @IsInt()
  @IsOptional()
  brand_id?: number;
}
