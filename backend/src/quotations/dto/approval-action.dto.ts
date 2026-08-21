import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ApprovalActionDto {
  @ApiProperty({ example: 'Approved - pricing looks good' })
  @IsString()
  @IsNotEmpty({ message: 'Comments are required' })
  @MaxLength(1000)
  comments: string;
}
