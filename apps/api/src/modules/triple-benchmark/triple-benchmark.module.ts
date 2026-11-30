
import { Module } from '@nestjs/common';

import { BlockchainModule } from '../blockchain/blockchain.module.js';
import { IpfsModule } from '../ipfs/ipfs.module.js';
import { HybridModule } from '../hybrid/hybrid.module.js';

import { TripleBenchmarkController } from './triple-benchmark.controller.js';
import { TripleBenchmarkService } from './triple-benchmark.service.js';

@Module({
  imports: [
    BlockchainModule,
    IpfsModule,
    HybridModule,
  ],
  controllers: [TripleBenchmarkController],
  providers: [TripleBenchmarkService],
})
export class TripleBenchmarkModule {}