import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateBrandDto {
  @ApiPropertyOptional({ example: 'Honda' })
  @IsString()
  @IsOptional()
  @MinLength(1)
  name?: string;
}
