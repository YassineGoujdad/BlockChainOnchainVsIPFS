
import {
  Param,
  Controller,
  Get,
  Post,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { BlockchainService } from './blockchain.service.js';
import type { UploadedFile as UploadedFileType } from './interfaces/uploaded-file.interface.js';

@Controller('blockchain')
export class BlockchainController {
  constructor(
    private readonly blockchainService: BlockchainService,
  ) { }

  @Get('status')
  async getStatus() {
    const provider = this.blockchainService.getProvider();
    const wallet = this.blockchainService.getWallet();

    const network = await provider.getNetwork();
    const balance = await this.blockchainService.getBalance();

    return {
      connected: true,
      chainId: network.chainId.toString(),
      wallet: wallet.address,
      balance: `${balance} ETH`,
    };
  }

  @Get('contracts')
  async getContracts() {
    const onChain = this.blockchainService.getOnChainContract();
    const ipfs = this.blockchainService.getIpfsContract();

    return {
      onChainStorage: await onChain.getAddress(),
      ipfsStorage: await ipfs.getAddress(),
    };
  }

  @Post('store')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024,
      },
    }),
  )
  async storeFile(
    @UploadedFile() file?: UploadedFileType,
  ) {
    if (!file) {
      throw new BadRequestException('Aucun fichier fourni');
    }

    return this.blockchainService.storeFile(file);
  }
  @Get('retrieve/:id')
  async retrieveFile(@Param('id') id: string) {
    return this.blockchainService.retrieveFile(id);
  }
}
