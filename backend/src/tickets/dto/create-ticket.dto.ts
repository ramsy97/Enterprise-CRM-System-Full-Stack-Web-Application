import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TicketPriority } from '@prisma/client';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateTicketDto {
  @ApiProperty({ example: 'Cannot access dashboard' })
  @IsString()
  @IsNotEmpty({ message: 'Subject is required' })
  @MaxLength(200)
  subject: string;

  @ApiPropertyOptional({ example: 'User getting 403 error when accessing dashboard' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ example: 'Technical Support' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  category?: string;

  @ApiPropertyOptional({ enum: TicketPriority, default: TicketPriority.MEDIUM })
  @IsOptional()
  @EmptyToUndefined()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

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

  @ApiPropertyOptional({ description: 'Assigned to user ID' })
  @IsOptional()
  @EmptyToUndefined()
  @IsUUID()
  assignedToId?: string;
}
