import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';


export class CreateUserDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;

  @ApiProperty({ example: 'password123', minLength: 8 })
  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @MaxLength(128)
  password: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  @IsNotEmpty({ message: 'First name is required' })
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @IsNotEmpty({ message: 'Last name is required' })
  @MaxLength(100)
  lastName: string;

  @ApiPropertyOptional({ example: '+628123456789' })
  @IsOptional()
  @EmptyToUndefined()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiProperty({ description: 'Role ID' })
  @IsNotEmpty({ message: 'Role ID is required' })
  @IsUUID()
  roleId: string;

  @ApiPropertyOptional({ description: 'Department ID' })
  @IsOptional()
  @EmptyToUndefined()
  @EmptyToUndefined()
  @IsUUID()
  departmentId?: string;
}
