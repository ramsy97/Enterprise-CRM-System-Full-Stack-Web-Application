import { IsOptional, IsString, IsNumber, IsArray, ValidateNested, IsDateString, IsInt, Min, Max, IsUUID, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class UpdateQuotationItemDto {
  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional({ description: 'Product ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  productId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsInt()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  unitPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number;
}

export class UpdateQuotationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  contactId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  opportunityId?: string;

  @ApiPropertyOptional({ type: [UpdateQuotationItemDto] })
  @IsOptional()
  @EmptyToUndefined()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateQuotationItemDto)
  items?: UpdateQuotationItemDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsDateString()
  validUntil?: string;

  @ApiPropertyOptional()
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

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  @Max(100)
  discountPercent?: number;
}
