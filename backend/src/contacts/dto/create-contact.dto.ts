import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEmail,
  IsUUID,
  IsBoolean,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateContactDto {
  @ApiProperty({ example: 'Jane' })
  @IsString()
  @IsNotEmpty({ message: 'First name is required' })
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Smith' })
  @IsString()
  @IsNotEmpty({ message: 'Last name is required' })
  @MaxLength(100)
  lastName: string;

  @ApiPropertyOptional({ example: 'jane.smith@majubersama.co.id' })
  @IsOptional()
  @EmptyToUndefined()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+628123456789' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: '+6281987654321' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(20)
  mobile?: string;

  @ApiPropertyOptional({ example: 'Procurement Manager' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  position?: string;

  @ApiPropertyOptional({ example: 'Procurement' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(100)
  department?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @EmptyToUndefined()
  @IsBoolean()
  isPrimary?: boolean;

  @ApiProperty({ description: 'Customer ID this contact belongs to' })
  @IsNotEmpty({ message: 'Customer ID is required' })
  @IsUUID()
  customerId: string;
}
