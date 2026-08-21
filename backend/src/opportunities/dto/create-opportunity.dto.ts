import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsUUID,
  IsNumber,
  IsInt,
  IsDateString,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateOpportunityDto {
  @ApiProperty({ example: 'Enterprise CRM Implementation' })
  @IsString()
  @IsNotEmpty({ message: 'Opportunity name is required' })
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional({ description: 'Customer ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ description: 'Contact ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  contactId?: string;

  @ApiPropertyOptional({ description: 'Owner user ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  ownerId?: string;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  amount?: number;

  @ApiPropertyOptional({ example: 75, minimum: 0, maximum: 100 })
  @IsOptional()
  @EmptyToUndefined()
  @IsInt()
  @Min(0)
  @Max(100)
  probability?: number;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @EmptyToUndefined()
  @IsDateString()
  expectedCloseDate?: string;

  @ApiPropertyOptional({ example: 'Referral' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(200)
  source?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
