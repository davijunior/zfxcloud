-- CreateEnum
CREATE TYPE "ServiceStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED');

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'MAIN_ADMIN';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "pendingInvite" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "admin_client_access" (
    "adminId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_client_access_pkey" PRIMARY KEY ("adminId","clientId")
);

-- CreateTable
CREATE TABLE "zfx_services" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "priceInCents" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "zfx_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_services" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "status" "ServiceStatus" NOT NULL DEFAULT 'ACTIVE',
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_client_access_adminId_idx" ON "admin_client_access"("adminId");

-- CreateIndex
CREATE UNIQUE INDEX "zfx_services_slug_key" ON "zfx_services"("slug");

-- CreateIndex
CREATE INDEX "client_services_userId_idx" ON "client_services"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "client_services_userId_serviceId_key" ON "client_services"("userId", "serviceId");

-- AddForeignKey
ALTER TABLE "admin_client_access" ADD CONSTRAINT "admin_client_access_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_client_access" ADD CONSTRAINT "admin_client_access_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_services" ADD CONSTRAINT "client_services_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_services" ADD CONSTRAINT "client_services_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "zfx_services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
