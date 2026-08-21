import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsUUID,
  IsArray,
  ValidateNested,
  IsNumber,
  IsDateString,
  IsInt,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class QuotationItemDto {
  @ApiProperty({ description: 'Product ID' })
  @IsNotEmpty({ message: 'Product ID is required' })
  @IsUUID()
  productId: string;

  @ApiPropertyOptional({ example: 'Custom CRM implementation service' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ example: 10 })
  @IsInt()
  @IsNotEmpty({ message: 'Quantity is required' })
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({
    description: 'Deprecated - unit price is resolved from the product catalog',
    example: 1500000,
  })
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  unitPrice?: number;

  @ApiPropertyOptional({ example: 10, default: 0 })
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number;
}

export class CreateQuotationDto {
  @ApiProperty({ description: 'Customer ID' })
  @IsNotEmpty({ message: 'Customer ID is required' })
  @IsUUID()
  customerId: string;

  @ApiPropertyOptional({ description: 'Contact ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  contactId?: string;

  @ApiPropertyOptional({ description: 'Opportunity ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  opportunityId?: string;

  @ApiPropertyOptional({ description: 'Owner user ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  ownerId?: string;

  @ApiProperty({ type: [QuotationItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuotationItemDto)
  @IsNotEmpty({ message: 'At least one item is required' })
  items: QuotationItemDto[];

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @EmptyToUndefined()
  @IsDateString()
  validUntil?: string;

  @ApiPropertyOptional({ example: 'Net 30 days' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  paymentTerms?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({ example: 5, minimum: 0, maximum: 100 })
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number;
}
