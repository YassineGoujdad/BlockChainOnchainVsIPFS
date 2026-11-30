
import { Injectable } from '@nestjs/common';

import { BlockchainService } from '../blockchain/blockchain.service.js';
import { IpfsService } from '../ipfs/ipfs.service.js';
import { HybridService } from '../hybrid/hybrid.service.js';

import type { UploadedFile } from '../blockchain/interfaces/uploaded-file.interface.js';

@Injectable()
export class TripleBenchmarkService {
  constructor(
    private readonly blockchainService: BlockchainService,
    private readonly ipfsService: IpfsService,
    private readonly hybridService: HybridService,
  ) {}

  async uploadFile(file: UploadedFile) {
    const startTime = performance.now();

    const results: Record<string, unknown> = {};

    // 1. ONCHAIN
    try {
      results.onchain = await this.blockchainService.storeFile(file);
    } catch (error) {
      results.onchain = {
        success: false,
        error: error instanceof Error ? error.message : 'On-chain upload failed',
      };
    }

    // 2. IPFS
    try {
      results.ipfs = await this.ipfsService.uploadFile(file);
    } catch (error) {
      results.ipfs = {
        success: false,
        error: error instanceof Error ? error.message : 'IPFS upload failed',
      };
    }

    // 3. HYBRID
    try {
      results.hybrid = await this.hybridService.uploadFile(file);
    } catch (error) {
      results.hybrid = {
        success: false,
        error: error instanceof Error ? error.message : 'Hybrid upload failed',
      };
    }

    return {
      fileName: file.originalname,
      fileSize: file.size,
      totalDurationMs: performance.now() - startTime,
      results,
    };
  }
}
