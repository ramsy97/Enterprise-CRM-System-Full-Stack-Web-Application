import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RoleName, PermissionAction } from '@prisma/client';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class CreateRoleDto {
  @ApiProperty({ enum: RoleName })
  @IsEnum(RoleName, { message: 'Invalid role name' })
  @IsNotEmpty({ message: 'Role name is required' })
  name: RoleName;

  @ApiPropertyOptional({ example: 'Sales manager role with full access' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    type: [Object],
    example: [{ module: 'customers', action: 'CREATE' }],
    description: 'Array of {module, action} permission objects',
  })
  @IsOptional()
  @EmptyToUndefined()
  @IsArray()
  permissions?: { module: string; action: PermissionAction }[];
}
