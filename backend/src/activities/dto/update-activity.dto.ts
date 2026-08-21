import { PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ActivityStatus } from '@prisma/client';
import { CreateActivityDto } from './create-activity.dto';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class UpdateActivityDto extends PartialType(CreateActivityDto) {
  @ApiPropertyOptional({ enum: ActivityStatus })
  @IsOptional()
  @EmptyToUndefined()
  @IsEnum(ActivityStatus, { message: 'Invalid activity status' })
  status?: ActivityStatus;
}
