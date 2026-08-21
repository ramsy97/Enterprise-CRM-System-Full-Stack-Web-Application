import { IsNotEmpty, IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateLeadSourceDto {
  @ApiProperty({ example: 'Website' })
  @IsString()
  @IsNotEmpty({ message: 'Lead source name is required' })
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Inbound leads from the company website' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  description?: string;
}
