
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma/prisma.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly prismaService: PrismaService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('database/status')
  async getDatabaseStatus() {
    await this.prismaService.testConnection();

    return {
      connected: true,
      database: 'PostgreSQL',
      message: 'Database connection successful',
    };
  }
}
