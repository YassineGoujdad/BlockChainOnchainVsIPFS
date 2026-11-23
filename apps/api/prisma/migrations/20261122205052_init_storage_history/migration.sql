-- CreateEnum
CREATE TYPE "StorageArchitecture" AS ENUM ('ONCHAIN', 'IPFS', 'HYBRID');

-- CreateEnum
CREATE TYPE "OperationType" AS ENUM ('UPLOAD', 'RETRIEVE');

-- CreateEnum
CREATE TYPE "OperationStatus" AS ENUM ('SUCCESS', 'FAILED');

-- CreateTable
CREATE TABLE "StorageFile" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "architecture" "StorageArchitecture" NOT NULL,
    "storageId" TEXT,
    "cid" TEXT,
    "sha256" TEXT NOT NULL,
    "transactionHash" TEXT,
    "gasUsed" TEXT,
    "blockNumber" INTEGER,
    "pinned" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StorageFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageOperation" (
    "id" TEXT NOT NULL,
    "fileId" TEXT NOT NULL,
    "type" "OperationType" NOT NULL,
    "status" "OperationStatus" NOT NULL,
    "durationMs" DOUBLE PRECISION,
    "integrityVerified" BOOLEAN,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StorageOperation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StorageFile_storageId_key" ON "StorageFile"("storageId");

-- CreateIndex
CREATE UNIQUE INDEX "StorageFile_cid_key" ON "StorageFile"("cid");

-- CreateIndex
CREATE INDEX "StorageOperation_fileId_idx" ON "StorageOperation"("fileId");

-- CreateIndex
CREATE INDEX "StorageOperation_createdAt_idx" ON "StorageOperation"("createdAt");

-- AddForeignKey
ALTER TABLE "StorageOperation" ADD CONSTRAINT "StorageOperation_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "StorageFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
