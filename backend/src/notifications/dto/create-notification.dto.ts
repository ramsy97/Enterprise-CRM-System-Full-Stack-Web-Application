import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsUUID,
  IsObject,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationType } from '@prisma/client';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateNotificationDto {
  @ApiProperty({ enum: NotificationType })
  @IsEnum(NotificationType, { message: 'Invalid notification type' })
  @IsNotEmpty({ message: 'Notification type is required' })
  type: NotificationType;

  @ApiProperty({ example: 'New Lead Assigned' })
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'You have been assigned a new lead from PT Teknologi' })
  @IsString()
  @IsNotEmpty({ message: 'Message is required' })
  @MaxLength(1000)
  message: string;

  @ApiProperty({ description: 'User ID to notify' })
  @IsNotEmpty({ message: 'User ID is required' })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({ example: '/leads/123' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  link?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @EmptyToUndefined()
  @IsObject()
  metadata?: Record<string, any>;
}
