import {
  Injectable,
  ServiceUnavailableException,
  InternalServerErrorException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { UploadedFile } from '../blockchain/interfaces/uploaded-file.interface.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class IpfsService {

  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  private readonly apiUrl = 'http://127.0.0.1:5001/api/v0';


  async getStatus() {
    let response: Response;

    try {
      response = await fetch(`${this.apiUrl}/id`, {
        method: 'POST',
      });
    } catch {
      throw new ServiceUnavailableException(
        'Unable to connect to the local IPFS node',
      );
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'IPFS node is unavailable',
      );
    }

    const result = await response.json() as {
      ID: string;
      AgentVersion: string;
      ProtocolVersion: string;
    };

    return {
      connected: true,
      nodeId: result.ID,
      agentVersion: result.AgentVersion,
      protocolVersion: result.ProtocolVersion,
    };
  }


  async uploadFile(file: UploadedFile) {

    const startTime = performance.now();

    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
      file.originalname,
    );

    let response: Response;

    try {
      response = await fetch(`${this.apiUrl}/add?pin=true`, {
        method: 'POST',
        body: form,
      });
    } catch {
      throw new ServiceUnavailableException(
        'Unable to connect to the local IPFS node',
      );
    }

    if (!response.ok) {
      throw new InternalServerErrorException('IPFS upload failed');
    }

    const result = await response.json() as {
      Hash: string;
      Name: string;
      Size: string;
    };

    const sha256 = createHash('sha256')
      .update(file.buffer)
      .digest('hex');

    const savedFile = await this.prismaService.storageFile.create({
      data: {
        fileName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
        architecture: 'IPFS',
        cid: result.Hash,
        sha256,
        pinned: true,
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
      cid: result.Hash,
      fileName: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      sha256: createHash('sha256').update(file.buffer).digest('hex'),
      pinned: true,
    };
  }

  async retrieveFile(cid: string, persist = true) {

    const startTime = performance.now();

    if (!cid || !/^[a-zA-Z0-9]+$/.test(cid)) {
      throw new InternalServerErrorException('Invalid IPFS CID');
    }

    let response: Response;

    try {
      response = await fetch(
        `${this.apiUrl}/cat?arg=${encodeURIComponent(cid)}`,
        { method: 'POST' },
      );
    } catch {
      throw new ServiceUnavailableException(
        'Unable to connect to the local IPFS node',
      );
    }

    if (!response.ok) {
      throw new InternalServerErrorException('IPFS retrieval failed');
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    const sha256 = createHash('sha256').update(buffer).digest('hex');

    if (persist) {

      const savedFile = await this.prismaService.storageFile.findFirst({
        where: {
          cid,
          architecture: 'IPFS',
        },
        orderBy: {
          createdAt: 'desc',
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
    }

    return {
      success: true,
      cid,
      fileSize: buffer.length,
      sha256,
      content: buffer.toString('base64'),
    };
  }
}
