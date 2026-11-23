import { Controller, Get } from '@nestjs/common';
import { StatisticsService } from './statistics.service.js';

@Controller('statistics')
export class StatisticsController {
    constructor(
        private readonly statisticsService: StatisticsService,
    ) { }

    @Get('overview')
    async getOverview() {
        return this.statisticsService.getOverview();
    }

    @Get('architectures')
    async getArchitectureStatistics() {
        return this.statisticsService.getArchitectureStatistics();
    }

    @Get('advanced-analysis')
    async getAdvancedAnalysis() {
        return this.statisticsService.getAdvancedAnalysis();
    }
}