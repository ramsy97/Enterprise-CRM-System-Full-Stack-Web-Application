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
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { CommentTicketDto } from './dto/comment-ticket.dto';
import { QueryTicketDto } from './dto/query-ticket.dto';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { RolesGuard } from '@/auth/roles.guard';
import { PermissionsGuard } from '@/auth/permissions.guard';
import { RequirePermissions } from '@/auth/permissions.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@ApiTags('tickets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, RolesGuard)
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  @RequirePermissions('tickets:create')
  @ApiOperation({ summary: 'Create a new ticket' })
  async create(
    @CurrentUser('userId') userId: string,
    @Body() createTicketDto: CreateTicketDto,
  ) {
    return this.ticketsService.create(userId, createTicketDto);
  }

  @Get()
  @RequirePermissions('tickets:view')
  @ApiOperation({ summary: 'Get all tickets with pagination and filtering' })
  async findAll(@Query() queryDto: QueryTicketDto) {
    return this.ticketsService.findAll(queryDto);
  }

  @Get('stats')
  @RequirePermissions('tickets:view')
  @ApiOperation({ summary: 'Get ticket statistics' })
  async getStats() {
    return this.ticketsService.getStats();
  }

  @Get(':id')
  @RequirePermissions('tickets:view')
  @ApiOperation({ summary: 'Get ticket by ID with comments and timeline' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions('tickets:update')
  @ApiOperation({ summary: 'Update / assign / change status of a ticket' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTicketDto: UpdateTicketDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.ticketsService.update(id, updateTicketDto, userId);
  }

  @Post(':id/resolve')
  @RequirePermissions('tickets:update')
  @ApiOperation({ summary: 'Resolve a ticket (resolution text required)' })
  async resolve(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
    @Body('resolution') resolution: string,
  ) {
    return this.ticketsService.resolve(id, userId, resolution);
  }

  @Post(':id/close')
  @RequirePermissions('tickets:update')
  @ApiOperation({ summary: 'Close a resolved ticket' })
  async close(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.ticketsService.close(id, userId);
  }

  @Post(':id/comment')
  @RequirePermissions('tickets:update')
  @ApiOperation({ summary: 'Add comment to ticket' })
  async addComment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
    @Body() commentTicketDto: CommentTicketDto,
  ) {
    return this.ticketsService.addComment(id, userId, commentTicketDto);
  }
}
