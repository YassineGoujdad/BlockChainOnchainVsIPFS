import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BlockchainModule } from './modules/blockchain/blockchain.module.js';
import { IpfsModule } from './modules/ipfs/ipfs.module.js';
import { HybridModule } from './modules/hybrid/hybrid.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StatisticsModule } from './modules/statistics/statistics.module.js';
import { TripleBenchmarkModule } from './modules/triple-benchmark/triple-benchmark.module.js';

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    BlockchainModule,
    IpfsModule,
    HybridModule,
    StatisticsModule,
    TripleBenchmarkModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}