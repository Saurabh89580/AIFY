-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CredentialType" ADD VALUE 'GITHUB';
ALTER TYPE "CredentialType" ADD VALUE 'NOTION';
ALTER TYPE "CredentialType" ADD VALUE 'HTTP_BEARER';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NodeType" ADD VALUE 'SWITCH';
ALTER TYPE "NodeType" ADD VALUE 'CODE';
ALTER TYPE "NodeType" ADD VALUE 'RUN_WORKFLOW';
ALTER TYPE "NodeType" ADD VALUE 'AI_AGENT';
ALTER TYPE "NodeType" ADD VALUE 'EXTRACT';
ALTER TYPE "NodeType" ADD VALUE 'GITHUB';
ALTER TYPE "NodeType" ADD VALUE 'NOTION';
ALTER TYPE "NodeType" ADD VALUE 'RSS';

-- AlterTable
ALTER TABLE "Execution" ADD COLUMN     "retryOfId" TEXT,
ADD COLUMN     "triggerData" JSONB,
ADD COLUMN     "triggerNodeId" TEXT,
ADD COLUMN     "triggerType" "NodeType";

-- AlterTable
ALTER TABLE "Workflow" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "WorkflowVersion" (
    "id" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "graph" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkflowVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WorkflowVersion_workflowId_createdAt_idx" ON "WorkflowVersion"("workflowId", "createdAt");

-- AddForeignKey
ALTER TABLE "WorkflowVersion" ADD CONSTRAINT "WorkflowVersion_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "Workflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;
