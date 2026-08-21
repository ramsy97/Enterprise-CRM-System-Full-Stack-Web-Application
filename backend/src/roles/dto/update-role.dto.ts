import { IsOptional, IsString, IsArray, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PermissionAction } from '@prisma/client';
import { EmptyToUndefined } from '@/common/decorators/empty-to-undefined.decorator';

export class UpdateRoleDto {
  @ApiPropertyOptional({ example: 'Updated description' })
  @IsOptional()
  @EmptyToUndefined()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    type: [Object],
    example: [{ module: 'customers', action: 'CREATE' }],
  })
  @IsOptional()
  @EmptyToUndefined()
  @IsArray()
  permissions?: { module: string; action: PermissionAction }[];
}
