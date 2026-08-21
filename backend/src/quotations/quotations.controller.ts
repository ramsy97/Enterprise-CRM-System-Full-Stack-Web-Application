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
import { QuotationsService } from './quotations.service';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { UpdateQuotationDto } from './dto/update-quotation.dto';
import { ApprovalActionDto } from './dto/approval-action.dto';
import { QueryQuotationDto } from './dto/query-quotation.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { PermissionsGuard } from '@/auth/permissions.guard';
import { Roles } from '@/auth/roles.decorator';
import { RequirePermissions } from '@/auth/permissions.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@ApiTags('quotations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, RolesGuard)
@Controller('quotations')
export class QuotationsController {
  constructor(private readonly quotationsService: QuotationsService) {}

  @Post()
  @RequirePermissions('quotations:create')
  @ApiOperation({ summary: 'Create a new quotation (linked to an opportunity)' })
  async create(
    @CurrentUser('userId') userId: string,
    @Body() createQuotationDto: CreateQuotationDto,
  ) {
    return this.quotationsService.create(userId, createQuotationDto);
  }

  @Get()
  @RequirePermissions('quotations:view')
  @ApiOperation({ summary: 'Get all quotations with pagination and filtering' })
  async findAll(@Query() queryDto: QueryQuotationDto) {
    return this.quotationsService.findAll(queryDto);
  }

  @Get(':id')
  @RequirePermissions('quotations:view')
  @ApiOperation({ summary: 'Get quotation by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.quotationsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('quotations:update')
  @ApiOperation({ summary: 'Update quotation (only DRAFT or REJECTED)' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateQuotationDto: UpdateQuotationDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.quotationsService.update(id, updateQuotationDto, userId);
  }

  @Post(':id/submit')
  @RequirePermissions('quotations:update')
  @ApiOperation({
    summary:
      'Submit for approval. Discount above threshold requires manager approval; otherwise auto-approved.',
  })
  async submitForApproval(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.quotationsService.submitForApproval(id, userId);
  }

  @Post(':id/approve')
  @RequirePermissions('quotations:approve')
  @Roles('SUPER_ADMIN', 'SALES_MANAGER', 'MANAGEMENT')
  @ApiOperation({ summary: 'Approve a pending quotation' })
  async approve(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
    @Body() approvalActionDto: ApprovalActionDto,
  ) {
    return this.quotationsService.approve(id, userId, approvalActionDto);
  }

  @Post(':id/reject')
  @RequirePermissions('quotations:approve')
  @Roles('SUPER_ADMIN', 'SALES_MANAGER', 'MANAGEMENT')
  @ApiOperation({ summary: 'Reject a pending quotation (reason required)' })
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
    @Body() approvalActionDto: ApprovalActionDto,
  ) {
    return this.quotationsService.reject(id, userId, approvalActionDto);
  }

  @Post(':id/send')
  @RequirePermissions('quotations:update')
  @ApiOperation({ summary: 'Mark an approved quotation as sent to customer' })
  async send(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.quotationsService.send(id, userId);
  }

  @Post(':id/accept')
  @RequirePermissions('quotations:update')
  @ApiOperation({ summary: 'Mark a sent quotation as accepted by the customer' })
  async accept(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.quotationsService.accept(id, userId);
  }

  @Post(':id/cancel')
  @RequirePermissions('quotations:update')
  @ApiOperation({ summary: 'Cancel a quotation' })
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
    @Body('reason') reason?: string,
  ) {
    return this.quotationsService.cancel(id, userId, reason);
  }
}
