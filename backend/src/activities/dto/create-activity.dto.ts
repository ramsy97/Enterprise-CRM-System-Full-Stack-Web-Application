import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsUUID,
  IsDateString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ActivityType, TicketPriority } from '@prisma/client';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateActivityDto {
  @ApiProperty({ enum: ActivityType })
  @IsEnum(ActivityType, { message: 'Invalid activity type' })
  @IsNotEmpty({ message: 'Activity type is required' })
  type: ActivityType;

  @ApiProperty({ example: 'Follow up on proposal' })
  @IsString()
  @IsNotEmpty({ message: 'Subject is required' })
  @MaxLength(200)
  subject: string;

  @ApiPropertyOptional({ example: 'Called to discuss pricing options' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ enum: TicketPriority, default: TicketPriority.MEDIUM })
  @IsOptional()
  @EmptyToUndefined()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @ApiPropertyOptional({ example: '2026-09-01T10:00:00Z' })
  @IsOptional()
  @EmptyToUndefined()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional({ description: 'Customer ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({ description: 'Lead ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  leadId?: string;

  @ApiPropertyOptional({ description: 'Opportunity ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  opportunityId?: string;

  @ApiPropertyOptional({ description: 'Ticket ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  ticketId?: string;

  @ApiPropertyOptional({ description: 'Assigned to user ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  assignedToId?: string;
}
