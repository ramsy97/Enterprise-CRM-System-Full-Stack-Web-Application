import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { OpportunitiesService } from './opportunities.service';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';
import { UpdateStageDto } from './dto/update-stage.dto';
import { QueryOpportunityDto } from './dto/query-opportunity.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { PermissionsGuard } from '@/auth/permissions.guard';
import { RequirePermissions } from '@/auth/permissions.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@ApiTags('opportunities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, RolesGuard)
@Controller('opportunities')
export class OpportunitiesController {
  constructor(private readonly opportunitiesService: OpportunitiesService) {}

  @Post()
  @RequirePermissions('opportunities:create')
  @ApiOperation({ summary: 'Create a new opportunity' })
  async create(
    @Body() createOpportunityDto: CreateOpportunityDto,
    @CurrentUser() user: { userId: string; role: string },
  ) {
    return this.opportunitiesService.create(
      createOpportunityDto,
      user.userId,
      user.role,
    );
  }

  @Get()
  @RequirePermissions('opportunities:view')
  @ApiOperation({ summary: 'Get all opportunities with pagination and filtering' })
  async findAll(@Query() queryDto: QueryOpportunityDto) {
    return this.opportunitiesService.findAll(queryDto);
  }

  @Get('pipeline')
  @RequirePermissions('opportunities:view')
  @ApiOperation({ summary: 'Get opportunity pipeline data grouped by stage' })
  async getPipeline() {
    return this.opportunitiesService.getPipeline();
  }

  @Get(':id')
  @RequirePermissions('opportunities:view')
  @ApiOperation({ summary: 'Get opportunity by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.opportunitiesService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('opportunities:update')
  @ApiOperation({ summary: 'Update opportunity (owner or manager only)' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateOpportunityDto: UpdateOpportunityDto,
    @CurrentUser() user: { userId: string; role: string },
  ) {
    return this.opportunitiesService.update(
      id,
      updateOpportunityDto,
      user.userId,
      user.role,
    );
  }

  @Post(':id/stage')
  @RequirePermissions('opportunities:update')
  @ApiOperation({
    summary:
      'Move opportunity stage. LOST requires lossReason; WON requires confirmed=true.',
  })
  async updateStage(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { userId: string; role: string },
    @Body() updateStageDto: UpdateStageDto,
  ) {
    return this.opportunitiesService.updateStage(
      id,
      user.userId,
      user.role,
      updateStageDto,
    );
  }
}
