import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AppService, HealthResponse } from './app.service';
import { ALLOWED_VISITOR_SOURCES } from './common/schemas/visitor.schema';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get(['', 'health', 'api/v1/health', 'api/health'])
  @ApiOperation({ summary: 'Check API health and record visitor source count' })
  @ApiQuery({
    name: 'source',
    required: false,
    enum: ALLOWED_VISITOR_SOURCES,
    description: 'Allowed client URL to increment visitCount for',
  })
  getHealth(@Query('source') source?: string): Promise<HealthResponse> {
    return this.appService.getHealth(source);
  }
}
