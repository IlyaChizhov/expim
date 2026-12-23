import { Controller, Get, Inject, Query } from '@nestjs/common';
import type { Report, ReportDetails } from '../../../shared/contract';
import { DetailsQuery, PeriodQuery } from './report.query';
import { ReportsService } from './reports.service';

@Controller('report')
export class ReportsController {
  constructor(@Inject(ReportsService) private readonly reports: ReportsService) {}

  @Get()
  report(@Query() period: PeriodQuery): Report {
    return this.reports.report(period);
  }

  @Get('details')
  details(@Query() filter: DetailsQuery): ReportDetails {
    return this.reports.details(filter);
  }
}
