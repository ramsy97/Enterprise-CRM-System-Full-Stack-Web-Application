import { IsOptional, IsEnum, IsUUID } from 'class-validator';
import { ActivityStatus, ActivityType } from '@prisma/client';
import { PaginationDto } from '@/common/dto/pagination.dto';

export class QueryActivityDto extends PaginationDto {
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @IsOptional()
  @IsUUID()
  leadId?: string;

  @IsOptional()
  @IsUUID()
  opportunityId?: string;

  @IsOptional()
  @IsUUID()
  ticketId?: string;

  @IsOptional()
  @IsEnum(ActivityStatus)
  status?: ActivityStatus;

  @IsOptional()
  @IsEnum(ActivityType)
  type?: ActivityType;
}
