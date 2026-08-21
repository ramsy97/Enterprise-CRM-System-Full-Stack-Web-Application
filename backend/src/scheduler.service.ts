import { Injectable, Logger } from '@nestjs/common';
import { Cron, Interval } from '@nestjs/schedule';
import { TicketsService } from './tickets/tickets.service';
import { QuotationsService } from './quotations/quotations.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private readonly ticketsService: TicketsService,
    private readonly quotationsService: QuotationsService,
  ) {}

  /** Refresh SLA statuses every 5 minutes */
  @Interval(5 * 60 * 1000)
  async refreshSla() {
    try {
      const changed = await this.ticketsService.refreshAllSla();
      if (changed > 0) {
        this.logger.log(`SLA status updated on ${changed} ticket(s)`);
      }
    } catch (error) {
      this.logger.error(`SLA refresh failed: ${error}`);
    }
  }

  /** Expire overdue quotations every hour */
  @Cron('10 * * * *')
  async expireQuotations() {
    try {
      const count = await this.quotationsService.expireOverdue();
      if (count > 0) {
        this.logger.log(`Expired ${count} overdue quotation(s)`);
      }
    } catch (error) {
      this.logger.error(`Quotation expiry failed: ${error}`);
    }
  }
}
