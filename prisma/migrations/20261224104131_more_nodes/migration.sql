-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CredentialType" ADD VALUE 'RESEND';
ALTER TYPE "CredentialType" ADD VALUE 'TELEGRAM';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NodeType" ADD VALUE 'WEBHOOK_TRIGGER';
ALTER TYPE "NodeType" ADD VALUE 'SCHEDULE_TRIGGER';
ALTER TYPE "NodeType" ADD VALUE 'TELEGRAM';
ALTER TYPE "NodeType" ADD VALUE 'EMAIL';
ALTER TYPE "NodeType" ADD VALUE 'SET_FIELDS';
ALTER TYPE "NodeType" ADD VALUE 'WAIT';

-- CreateIndex
CREATE INDEX "Node_type_idx" ON "Node"("type");
