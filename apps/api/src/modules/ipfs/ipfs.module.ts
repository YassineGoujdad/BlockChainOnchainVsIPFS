import { Module } from '@nestjs/common';
import { IpfsController } from './ipfs.controller.js';
import { IpfsService } from './ipfs.service.js';

@Module({
  controllers: [IpfsController],
  providers: [IpfsService],
  exports: [IpfsService],
})
export class IpfsModule {}
