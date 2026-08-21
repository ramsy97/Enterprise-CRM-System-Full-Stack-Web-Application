import { IsNotEmpty, IsString, IsOptional, IsBoolean, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CommentTicketDto {
  @ApiProperty({ example: 'We are investigating the issue and will update you shortly.' })
  @IsString()
  @IsNotEmpty({ message: 'Comment content is required' })
  @MaxLength(5000)
  content: string;

  @ApiPropertyOptional({ example: false, description: 'Whether this is an internal note' })
  @IsOptional()
  @IsBoolean()
  isInternal?: boolean;
}
