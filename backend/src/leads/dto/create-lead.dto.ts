import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEmail,
  IsUUID,
  IsInt,
  IsEnum,
  MaxLength,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeadScore } from '@prisma/client';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateLeadDto {
  @ApiProperty({ example: 'Ahmad' })
  @IsString()
  @IsNotEmpty({ message: 'First name is required' })
  @MaxLength(100)
  firstName: string;

  @ApiPropertyOptional({ example: 'Firmansyah' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({ example: 'PT Teknologi Nusantara' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(200)
  company?: string;

  @ApiPropertyOptional({ example: 'ahmad@teknologi.co.id' })
  @IsOptional()
  @EmptyToUndefined()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+628123456789' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: 'Technology' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  industry?: string;

  @ApiPropertyOptional({ example: 'CTO' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  position?: string;

  @ApiPropertyOptional({ description: 'Lead source ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  sourceId?: string;

  @ApiPropertyOptional({ description: 'Campaign ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  campaignId?: string;

  @ApiPropertyOptional({ description: 'Owner user ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  ownerId?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 100 })
  @IsOptional()
  @EmptyToUndefined()
  @IsInt()
  @Min(0)
  @Max(100)
  score?: number;

  @ApiPropertyOptional({ enum: LeadScore, default: LeadScore.COLD })
  @IsOptional()
  @EmptyToUndefined()
  @IsEnum(LeadScore)
  scoreCategory?: LeadScore;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
