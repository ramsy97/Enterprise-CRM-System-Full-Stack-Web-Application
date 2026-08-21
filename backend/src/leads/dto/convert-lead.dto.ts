import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsNumber,
  IsDateString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class ConvertLeadDto {
  @ApiProperty({ example: 'Enterprise Software Deal' })
  @IsString()
  @IsNotEmpty({ message: 'Opportunity name is required' })
  @MaxLength(200)
  opportunityName: string;

  @ApiPropertyOptional({
    example: 'PT Teknologi Nusantara',
    description: 'Override the customer company name created on conversion',
  })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(200)
  customerName?: string;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  amount?: number;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @EmptyToUndefined()
  @IsDateString()
  expectedCloseDate?: string;

  @ApiPropertyOptional({ example: 'Interested in enterprise plan' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
