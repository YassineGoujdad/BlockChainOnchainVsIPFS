
import {
  Controller,
  Post,
  Get,
  Param,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IpfsService } from './ipfs.service.js';
import type { UploadedFile as UploadedFileType } from '../blockchain/interfaces/uploaded-file.interface.js';

@Controller('ipfs')
export class IpfsController {
  constructor(private readonly ipfsService: IpfsService) { }

  @Get('status')
  async getStatus() {
    return this.ipfsService.getStatus();
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async uploadFile(@UploadedFile() file?: UploadedFileType) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.ipfsService.uploadFile(file);
  }

  @Get('retrieve/:cid')
  async retrieveFile(@Param('cid') cid: string) {
    return this.ipfsService.retrieveFile(cid);
  }
}
