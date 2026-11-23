import { Module } from '@nestjs/common';
import { StatisticsService } from './statistics.service.js';
import { StatisticsController } from './statistics.controller.js';

@Module({
  providers: [StatisticsService],
  controllers: [StatisticsController]
})
export class StatisticsModule {}
