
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
import { HybridService } from './hybrid.service.js';
import type { UploadedFile as UploadedFileType } from '../blockchain/interfaces/uploaded-file.interface.js';

@Controller('hybrid')
export class HybridController {
  constructor(private readonly hybridService: HybridService) {}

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

    return this.hybridService.uploadFile(file);
  }

  @Get('retrieve/:id')
  async retrieveFile(@Param('id') id: string) {
    return this.hybridService.retrieveFile(id);
  }
}
