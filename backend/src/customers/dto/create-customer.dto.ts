import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsEmail,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CustomerType } from '@prisma/client';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateCustomerDto {
  @ApiProperty({ example: 'PT Maju Bersama' })
  @IsString()
  @IsNotEmpty({ message: 'Company name is required' })
  @MaxLength(200)
  companyName: string;

  @ApiPropertyOptional({ enum: CustomerType, default: CustomerType.ENTERPRISE })
  @IsOptional()
  @EmptyToUndefined()
  @IsEnum(CustomerType)
  customerType?: CustomerType;

  @ApiPropertyOptional({ example: 'Technology' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  industry?: string;

  @ApiPropertyOptional({ example: 'Jl. Sudirman No. 123' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  address?: string;

  @ApiPropertyOptional({ example: 'Jakarta' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: 'DKI Jakarta' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  province?: string;

  @ApiPropertyOptional({ example: '12345' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(10)
  postalCode?: string;

  @ApiPropertyOptional({ example: 'Indonesia', default: 'Indonesia' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({ example: '+62211234567' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: 'info@majubersama.co.id' })
  @IsOptional()
  @EmptyToUndefined()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'https://majubersama.co.id' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(200)
  website?: string;

  @ApiPropertyOptional({ example: '01.234.567.8-901.000' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(30)
  taxId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({ description: 'Owner user ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  ownerId?: string;
}
