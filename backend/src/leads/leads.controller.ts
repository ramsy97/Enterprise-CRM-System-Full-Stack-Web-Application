import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { LeadsService } from './leads.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { ConvertLeadDto } from './dto/convert-lead.dto';
import { QueryLeadDto } from './dto/query-lead.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { PermissionsGuard } from '@/auth/permissions.guard';import { Roles } from '@/auth/roles.decorator';
import { RequirePermissions } from '@/auth/permissions.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@ApiTags('leads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, RolesGuard)
@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  @RequirePermissions('leads:create')
  @ApiOperation({ summary: 'Create a new lead' })
  @ApiResponse({ status: 201, description: 'Lead created successfully' })
  async create(
    @Body() createLeadDto: CreateLeadDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.leadsService.create(createLeadDto, userId);
  }

  @Get()
  @RequirePermissions('leads:view')
  @ApiOperation({ summary: 'Get all leads with pagination and filtering' })
  async findAll(@Query() queryDto: QueryLeadDto) {
    return this.leadsService.findAll(queryDto);
  }

  @Get(':id')
  @RequirePermissions('leads:view')
  @ApiOperation({ summary: 'Get lead by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.leadsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('leads:update')
  @ApiOperation({ summary: 'Update lead' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateLeadDto: UpdateLeadDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.leadsService.update(id, updateLeadDto, userId);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'SALES_MANAGER')
  @RequirePermissions('leads:delete')
  @ApiOperation({ summary: 'Soft-delete a lead' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.leadsService.remove(id, userId);
  }

  @Post(':id/convert')
  @RequirePermissions('leads:update')
  @ApiOperation({
    summary:
      'Convert a qualified lead into customer + contact + opportunity (transactional)',
  })
  async convert(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
    @Body() convertLeadDto: ConvertLeadDto,
  ) {
    return this.leadsService.convert(id, userId, convertLeadDto);
  }

  @Patch(':id/assign')
  @RequirePermissions('leads:assign')
  @ApiOperation({ summary: 'Assign lead to a user' })
  async assign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('ownerId') ownerId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.leadsService.assign(id, ownerId, userId);
  }
}
