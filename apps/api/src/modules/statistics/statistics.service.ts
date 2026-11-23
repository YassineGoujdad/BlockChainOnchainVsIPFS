import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

@Injectable()
export class StatisticsService {
    constructor(
        private readonly prismaService: PrismaService,
    ) { }

    async getAdvancedAnalysis() {
        const reportPath = resolve(
            process.cwd(),
            '../../packages/benchmark-engine/results/benchmarks/advanced-analysis.json',
        );

        const content = await readFile(reportPath, 'utf-8');

        return JSON.parse(content);
    }

    async getTotalFiles() {
        return this.prismaService.storageFile.count();
    }


    async getFilesByArchitecture() {
        const results = await this.prismaService.storageFile.groupBy({
            by: ['architecture'],
            _count: {
                id: true,
            },
        });

        return {
            ONCHAIN: results.find((item) => item.architecture === 'ONCHAIN')?._count.id ?? 0,
            IPFS: results.find((item) => item.architecture === 'IPFS')?._count.id ?? 0,
            HYBRID: results.find((item) => item.architecture === 'HYBRID')?._count.id ?? 0,
        };
    }

    async getTotalOperations() {
        return this.prismaService.storageOperation.count();
    }

    async getOperationsByType() {
        const results = await this.prismaService.storageOperation.groupBy({
            by: ['type'],
            _count: {
                id: true,
            },
        });

        return {
            UPLOAD: results.find((item) => item.type === 'UPLOAD')?._count.id ?? 0,
            RETRIEVE: results.find((item) => item.type === 'RETRIEVE')?._count.id ?? 0,
        };
    }

    async getSuccessRate() {
        const total = await this.prismaService.storageOperation.count();

        if (total === 0) {
            return 0;
        }

        const successful = await this.prismaService.storageOperation.count({
            where: {
                status: 'SUCCESS',
            },
        });

        return Number(((successful / total) * 100).toFixed(2));
    }

    async getAverageDuration() {
        const result = await this.prismaService.storageOperation.aggregate({
            _avg: {
                durationMs: true,
            },
        });

        return Number((result._avg.durationMs ?? 0).toFixed(2));
    }

    async getOverview() {
        const [
            totalFiles,
            filesByArchitecture,
            totalOperations,
            operationsByType,
            successRate,
            averageDuration,
        ] = await Promise.all([
            this.getTotalFiles(),
            this.getFilesByArchitecture(),
            this.getTotalOperations(),
            this.getOperationsByType(),
            this.getSuccessRate(),
            this.getAverageDuration(),
        ]);

        return {
            totalFiles,
            filesByArchitecture,
            totalOperations,
            operationsByType,
            successRate,
            averageDuration,
        };
    }

    async getArchitectureStatistics() {
        const architectures = ['ONCHAIN', 'IPFS', 'HYBRID'] as const;

        const results = await Promise.all(
            architectures.map(async (architecture) => {
                const files = await this.prismaService.storageFile.findMany({
                    where: { architecture },
                    select: {
                        gasUsed: true,
                        operations: {
                            select: {
                                type: true,
                                status: true,
                                durationMs: true,
                            },
                        },
                    },
                });

                const operations = files.flatMap((file) => file.operations);

                const totalOperations = operations.length;

                const successfulOperations = operations.filter(
                    (operation) => operation.status === 'SUCCESS',
                ).length;

                const uploads = operations.filter(
                    (operation) => operation.type === 'UPLOAD',
                ).length;

                const retrieves = operations.filter(
                    (operation) => operation.type === 'RETRIEVE',
                ).length;

                const durations = operations
                    .map((operation) => operation.durationMs)
                    .filter((duration): duration is number => duration !== null);

                const averageDuration = durations.length
                    ? durations.reduce((sum, duration) => sum + duration, 0) /
                    durations.length
                    : 0;

                const gasValues = files
                    .map((file) => file.gasUsed)
                    .filter((gas): gas is string => gas !== null)
                    .map(Number);

                const averageGasUsed = gasValues.length
                    ? gasValues.reduce((sum, gas) => sum + gas, 0) / gasValues.length
                    : null;

                return {
                    architecture,
                    totalFiles: files.length,
                    totalOperations,
                    uploads,
                    retrieves,
                    successRate: totalOperations
                        ? Number(((successfulOperations / totalOperations) * 100).toFixed(2))
                        : 0,
                    averageDuration: Number(averageDuration.toFixed(2)),
                    averageGasUsed:
                        averageGasUsed === null
                            ? null
                            : Number(averageGasUsed.toFixed(2)),
                };
            }),
        );

        return results;
    }
}