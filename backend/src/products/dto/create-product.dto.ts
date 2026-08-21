import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsNumber,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateProductDto {
  @ApiProperty({ example: 'Enterprise CRM License' })
  @IsString()
  @IsNotEmpty({ message: 'Product name is required' })
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional({ example: 'Software' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ example: 'Full-featured CRM license for enterprise' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ example: 'License', default: 'Unit' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(50)
  unit?: string;

  @ApiProperty({ example: 1500000 })
  @IsNumber()
  @IsNotEmpty({ message: 'Price is required' })
  @Min(0)
  price: number;

  @ApiPropertyOptional({ example: 11, default: 11 })
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  @Max(100)
  taxRate?: number;
}
