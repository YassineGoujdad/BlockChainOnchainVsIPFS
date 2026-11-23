import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';

import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import { randomBytes } from 'node:crypto';

import onChainArtifact from '../../../../../packages/blockchain/artifacts/contracts/OnChainStorage.sol/OnChainStorage.json' with { type: 'json' };

import ipfsArtifact from '../../../../../packages/blockchain/artifacts/contracts/IPFSStorage.sol/IPFSStorage.json' with { type: 'json' };

import type { UploadedFile } from './interfaces/uploaded-file.interface.js';
import { createHash } from "node:crypto";

import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class BlockchainService implements OnModuleInit, OnModuleDestroy {
  private provider!: ethers.JsonRpcProvider;
  private wallet!: ethers.Wallet;

  private onChainContract!: ethers.Contract;
  private ipfsContract!: ethers.Contract;

  constructor(
    private readonly configService: ConfigService,
    private readonly prismaService: PrismaService,
  ) { }

  async onModuleInit() {
    const rpcUrl = this.configService.get<string>('BLOCKCHAIN_RPC_URL');
    const privateKey = this.configService.get<string>('BLOCKCHAIN_PRIVATE_KEY');

    const onChainAddress = this.configService.get<string>(
      'ONCHAIN_STORAGE_ADDRESS',
    );

    const ipfsAddress = this.configService.get<string>(
      'IPFS_STORAGE_ADDRESS',
    );

    if (!rpcUrl || !privateKey || !onChainAddress || !ipfsAddress) {
      throw new Error('Blockchain configuration is missing in .env');
    }

    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);

    try {
      const network = await this.provider.getNetwork();

      this.onChainContract = new ethers.Contract(
        onChainAddress,
        onChainArtifact.abi,
        this.wallet,
      );

      this.ipfsContract = new ethers.Contract(
        ipfsAddress,
        ipfsArtifact.abi,
        this.wallet,
      );

      console.log('Blockchain connected');
      console.log('Chain ID:', network.chainId.toString());
      console.log('Wallet:', this.wallet.address);
      console.log('OnChainStorage:', onChainAddress);
      console.log('IPFSStorage:', ipfsAddress);
    } catch {
      throw new ServiceUnavailableException(
        'Cannot connect to the Hardhat network or initialize contracts',
      );
    }
  }

  async onModuleDestroy() {
    await this.provider?.destroy();
  }

  getProvider() {
    return this.provider;
  }

  getWallet() {
    return this.wallet;
  }

  getOnChainContract() {
    return this.onChainContract;
  }

  getIpfsContract() {
    return this.ipfsContract;
  }

  async getBalance() {
    const balance = await this.provider.getBalance(
      this.wallet.address,
    );

    return ethers.formatEther(balance);
  }

  async storeFile(file: UploadedFile) {

    const startTime = performance.now();

    const dataId = ethers.hexlify(randomBytes(32));

    const content = ethers.hexlify(file.buffer);

    const tx = await this.onChainContract.store(
      dataId,
      content,
    );

    const receipt = await tx.wait();
    const sha256 = createHash("sha256").update(file.buffer).digest("hex");

    await this.prismaService.storageFile.create({
      data: {
        fileName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
        architecture: 'ONCHAIN',
        storageId: dataId,
        sha256,
        transactionHash: receipt.hash,
        gasUsed: receipt.gasUsed.toString(),
        blockNumber: receipt.blockNumber,
      },
    });

    const durationMs = performance.now() - startTime;

    const savedFile = await this.prismaService.storageFile.findUniqueOrThrow({
      where: { storageId: dataId },
    });

    await this.prismaService.storageOperation.create({
      data: {
        fileId: savedFile.id,
        type: 'UPLOAD',
        status: 'SUCCESS',
        durationMs,
        integrityVerified: true,
      },
    });

    return {
      success: true,
      dataId,
      fileName: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      sha256,
      transactionHash: receipt.hash,
      gasUsed: receipt.gasUsed.toString(),
      blockNumber: receipt.blockNumber,
    };
  }


  async retrieveFile(dataId: string) {

    const startTime = performance.now();

    if (!ethers.isHexString(dataId, 32)) {
      throw new BadRequestException('Invalid file ID');
    }

    const content = await this.onChainContract.retrieve(dataId);

    const buffer = Buffer.from(
      ethers.getBytes(content),
    );

    const metadata = await this.onChainContract.getMetadata(dataId);
    const sha256 = createHash("sha256").update(buffer).digest("hex");

    const savedFile = await this.prismaService.storageFile.findUnique({
      where: { storageId: dataId },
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
      success: true,
      dataId,
      fileSize: buffer.length,
      sha256,
      owner: metadata.owner,
      createdAt: metadata.createdAt.toString(),
      content: buffer.toString('base64'),
    };
  }
}
