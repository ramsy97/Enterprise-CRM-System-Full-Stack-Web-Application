import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsDateString,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CampaignType } from '@prisma/client';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateCampaignDto {
  @ApiProperty({ example: 'Q3 Email Campaign' })
  @IsString()
  @IsNotEmpty({ message: 'Campaign name is required' })
  @MaxLength(200)
  name: string;

  @ApiProperty({ enum: CampaignType })
  @IsEnum(CampaignType, { message: 'Invalid campaign type' })
  @IsNotEmpty({ message: 'Campaign type is required' })
  type: CampaignType;

  @ApiPropertyOptional({ example: 'Quarterly email campaign for enterprise leads' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ example: 50000000 })
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  budget?: number;

  @ApiPropertyOptional({ example: '2026-07-01' })
  @IsOptional()
  @EmptyToUndefined()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-09-30' })
  @IsOptional()
  @EmptyToUndefined()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ example: 1000 })
  @IsOptional()
  @EmptyToUndefined()
  @IsNumber()
  @Min(0)
  target?: number;
}
