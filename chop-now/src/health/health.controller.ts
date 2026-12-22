import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Health check endpoint' })
  @ApiResponse({ status: 200, description: 'API is healthy and database is connected' })
  @ApiResponse({ status: 503, description: 'Database connection failed' })
  async check() {
    const dbHealthy = await this.healthService.checkDatabase();

    if (!dbHealthy) {
      return {
        success: false,
        message: 'Database connection failed',
        data: {
          status: 'unhealthy',
          database: 'disconnected',
          timestamp: new Date().toISOString(),
        },
      };
    }

    return {
      success: true,
      message: 'CHOP-Now backend is healthy',
      data: {
        status: 'healthy',
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
