import { PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TicketStatus } from '@prisma/client';
import { CreateTicketDto } from './create-ticket.dto';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class UpdateTicketDto extends PartialType(CreateTicketDto) {
  @ApiPropertyOptional({ enum: TicketStatus })
  @IsOptional()
  @EmptyToUndefined()
  @IsEnum(TicketStatus, { message: 'Invalid ticket status' })
  status?: TicketStatus;
}
