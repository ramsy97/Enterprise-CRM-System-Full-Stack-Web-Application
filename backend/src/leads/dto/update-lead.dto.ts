import { PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { LeadStatus } from '@prisma/client';
import { CreateLeadDto } from './create-lead.dto';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class UpdateLeadDto extends PartialType(CreateLeadDto) {
  @ApiPropertyOptional({ enum: LeadStatus })
  @IsOptional()
  @EmptyToUndefined()
  @IsEnum(LeadStatus, { message: 'Invalid lead status' })
  status?: LeadStatus;
}
