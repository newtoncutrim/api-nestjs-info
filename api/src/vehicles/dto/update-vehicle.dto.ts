import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class UpdateVehicleDto {
  @ApiPropertyOptional({ example: 'XYZ-9999' })
  @IsString()
  @IsOptional()
  @MinLength(1)
  license_plate?: string;

  @ApiPropertyOptional({ example: '9BWZZZ377VT004252' })
  @IsString()
  @IsOptional()
  @MinLength(1)
  chassis?: string;

  @ApiPropertyOptional({ example: '98765432100' })
  @IsString()
  @IsOptional()
  @MinLength(1)
  renavam?: string;

  @ApiPropertyOptional({ example: 2023 })
  @IsInt()
  @IsOptional()
  @Min(1900)
  year?: number;

  @ApiPropertyOptional({ example: 2 })
  @IsInt()
  @IsOptional()
  model_id?: number;
}
