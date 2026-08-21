import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsBoolean,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OpportunityStage } from '@prisma/client';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class UpdateStageDto {
  @ApiProperty({ enum: OpportunityStage })
  @IsEnum(OpportunityStage, { message: 'Invalid opportunity stage' })
  @IsNotEmpty({ message: 'Stage is required' })
  stage: OpportunityStage;

  @ApiPropertyOptional({ example: 'Moved to negotiation after client meeting' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({ example: 'Budget constraints - lost the deal' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  lossReason?: string;

  @ApiPropertyOptional({
    description: 'Required to be true when marking an opportunity as WON',
  })
  @IsOptional()
  @EmptyToUndefined()
  @IsBoolean()
  confirmed?: boolean;
}
