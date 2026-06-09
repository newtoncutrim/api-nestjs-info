import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateBrandDto {
  @ApiProperty({ example: 'Toyota', description: 'Nome da marca (único)' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  name: string;
}
