import { IsNotEmpty, IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateDepartmentDto {
  @ApiProperty({ example: 'Sales' })
  @IsString()
  @IsNotEmpty({ message: 'Department name is required' })
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Handles all sales operations' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  description?: string;
}
