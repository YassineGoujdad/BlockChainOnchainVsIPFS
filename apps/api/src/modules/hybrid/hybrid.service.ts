
import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { ethers } from 'ethers';
import { IpfsService } from '../ipfs/ipfs.service.js';
import { BlockchainService } from '../blockchain/blockchain.service.js';
import type { UploadedFile } from '../blockchain/interfaces/uploaded-file.interface.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class HybridService {
  constructor(
    private readonly ipfsService: IpfsService,
    private readonly blockchainService: BlockchainService,
    private readonly prismaService: PrismaService
  ) { }

  async uploadFile(file: UploadedFile) {

    const startTime = performance.now();

    // 1. Upload the file to IPFS
    const ipfsResult = await this.ipfsService.uploadFile(file);

    // 2. Generate a unique file ID
    const fileId = ethers.hexlify(randomBytes(32));

    // 3. Store the IPFS CID on the blockchain
    const contract = this.blockchainService.getIpfsContract();
    const tx = await contract.storeCID(fileId, ipfsResult.cid);
    const receipt = await tx.wait();

    const savedFile = await this.prismaService.storageFile.create({
      data: {
        fileName: ipfsResult.fileName,
        mimeType: ipfsResult.mimeType,
        fileSize: ipfsResult.fileSize,
        architecture: 'HYBRID',
        storageId: fileId,
        cid: ipfsResult.cid,
        sha256: ipfsResult.sha256,
        transactionHash: receipt.hash,
        gasUsed: receipt.gasUsed.toString(),
        blockNumber: receipt.blockNumber,
        pinned: ipfsResult.pinned,
      },
    });

    await this.prismaService.storageOperation.create({
      data: {
        fileId: savedFile.id,
        type: 'UPLOAD',
        status: 'SUCCESS',
        durationMs: performance.now() - startTime,
        integrityVerified: true,
      },
    });

    return {
      success: true,
      storageType: 'hybrid',
      fileId,
      cid: ipfsResult.cid,
      fileName: ipfsResult.fileName,
      mimeType: ipfsResult.mimeType,
      fileSize: ipfsResult.fileSize,
      sha256: ipfsResult.sha256,
      transactionHash: receipt.hash,
      gasUsed: receipt.gasUsed.toString(),
      blockNumber: receipt.blockNumber,
      pinned: ipfsResult.pinned,
    };
  }

  async retrieveFile(fileId: string) {

    const startTime = performance.now();

    if (!ethers.isHexString(fileId, 32)) {
      throw new Error('Invalid file ID');
    }

    // 1. Retrieve the CID from the blockchain
    const contract = this.blockchainService.getIpfsContract();
    const cid = await contract.retrieveCID(fileId);

    // 2. Retrieve the actual file from IPFS
    const ipfsResult = await this.ipfsService.retrieveFile(cid, false);

    const savedFile = await this.prismaService.storageFile.findFirst({
      where: {
        storageId: fileId,
        architecture: 'HYBRID',
      },
    });

    if (savedFile) {
      await this.prismaService.storageOperation.create({
        data: {
          fileId: savedFile.id,
          type: 'RETRIEVE',
          status: 'SUCCESS',
          durationMs: performance.now() - startTime,
          integrityVerified: true,
        },
      });
    }

    return {
      ...ipfsResult,
      storageType: 'hybrid',
      fileId,
    };
  }
}
