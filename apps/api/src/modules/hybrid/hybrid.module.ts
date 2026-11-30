
import { Module } from '@nestjs/common';
import { HybridController } from './hybrid.controller.js';
import { HybridService } from './hybrid.service.js';
import { IpfsModule } from '../ipfs/ipfs.module.js';
import { BlockchainModule } from '../blockchain/blockchain.module.js';

@Module({
  imports: [IpfsModule, BlockchainModule],
  controllers: [HybridController],
  providers: [HybridService],
  exports: [HybridService],
})
export class HybridModule {}
