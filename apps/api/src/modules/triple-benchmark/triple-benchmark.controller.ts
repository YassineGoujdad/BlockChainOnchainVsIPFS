import {
    Controller,
    Post,
    UploadedFile,
    UseInterceptors,
    BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { TripleBenchmarkService } from './triple-benchmark.service.js';

@Controller('triple-benchmark')
export class TripleBenchmarkController {
    constructor(
        private readonly tripleBenchmarkService: TripleBenchmarkService,
    ) { }

    @Post('upload')
    @UseInterceptors(
        FileInterceptor('file', {
            limits: {
                fileSize: 10 * 1024 * 1024, // 10 MB
            },
        }),
    )
    async uploadFile(
        @UploadedFile() file: {
            originalname: string;
            mimetype: string;
            size: number;
            buffer: Buffer;
        },
    ) {
        if (!file) {
            throw new BadRequestException('Please provide a file');
        }

        return this.tripleBenchmarkService.uploadFile({
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            buffer: file.buffer,
        });
    }
}
