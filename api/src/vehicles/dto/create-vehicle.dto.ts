import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min, MinLength } from 'class-validator';

export class CreateVehicleDto {
  @ApiProperty({ example: 'ABC-1234', description: 'Placa do veículo (única)' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  license_plate: string;

  @ApiProperty({ example: '9BWZZZ377VT004251', description: 'Chassi (único)' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  chassis: string;

  @ApiProperty({ example: '12345678900', description: 'Renavam (único)' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  renavam: string;

  @ApiProperty({ example: 2022, description: 'Ano de fabricação' })
  @IsInt()
  @Min(1900)
  year: number;

  @ApiProperty({ example: 1, description: 'ID do modelo do veículo' })
  @IsInt()
  model_id: number;
}
