import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { LeadSourcesService } from './lead-sources.service';
import { CreateLeadSourceDto } from './dto/create-lead-source.dto';
import { UpdateLeadSourceDto } from './dto/update-lead-source.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { Roles } from '@/auth/roles.decorator';

@ApiTags('lead-sources')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('lead-sources')
export class LeadSourcesController {
  constructor(private readonly leadSourcesService: LeadSourcesService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'SALES_MANAGER', 'MARKETING')
  @ApiOperation({ summary: 'Create a new lead source' })
  @ApiResponse({ status: 201, description: 'Lead source created' })
  async create(@Body() createLeadSourceDto: CreateLeadSourceDto) {
    return this.leadSourcesService.create(createLeadSourceDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all lead sources' })
  @ApiResponse({ status: 200, description: 'Returns all lead sources' })
  async findAll() {
    return this.leadSourcesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get lead source by ID' })
  @ApiResponse({ status: 200, description: 'Returns lead source' })
  @ApiResponse({ status: 404, description: 'Lead source not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.leadSourcesService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'SALES_MANAGER', 'MARKETING')
  @ApiOperation({ summary: 'Update lead source' })
  @ApiResponse({ status: 200, description: 'Lead source updated' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateLeadSourceDto: UpdateLeadSourceDto,
  ) {
    return this.leadSourcesService.update(id, updateLeadSourceDto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'MANAGEMENT')
  @ApiOperation({ summary: 'Delete lead source' })
  @ApiResponse({ status: 200, description: 'Lead source deleted' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.leadSourcesService.remove(id);
  }
}
