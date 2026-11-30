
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
  ) { }


  async uploadFile(file: UploadedFile) {
    const startTime = performance.now();

    const results: Record<string, unknown> = {};

    // 1. ONCHAIN
    const onchainStart = performance.now();

    try {
      const result = await this.blockchainService.storeFile(file);

      results.onchain = {
        ...result,
        durationMs: performance.now() - onchainStart,
      };
    } catch (error) {
      results.onchain = {
        success: false,
        error: error instanceof Error ? error.message : 'On-chain upload failed',
        durationMs: performance.now() - onchainStart,
      };
    }

    // 2. IPFS
    const ipfsStart = performance.now();

    try {
      const result = await this.ipfsService.uploadFile(file);

      results.ipfs = {
        ...result,
        durationMs: performance.now() - ipfsStart,
      };
    } catch (error) {
      results.ipfs = {
        success: false,
        error: error instanceof Error ? error.message : 'IPFS upload failed',
        durationMs: performance.now() - ipfsStart,
      };
    }

    // 3. HYBRID
    const hybridStart = performance.now();

    try {
      const result = await this.hybridService.uploadFile(file);

      results.hybrid = {
        ...result,
        durationMs: performance.now() - hybridStart,
      };
    } catch (error) {
      results.hybrid = {
        success: false,
        error: error instanceof Error ? error.message : 'Hybrid upload failed',
        durationMs: performance.now() - hybridStart,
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
