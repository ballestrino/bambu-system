-- AlterTable
ALTER TABLE "AgentConversation" ADD COLUMN     "activeTurnId" TEXT,
ADD COLUMN     "activeTurnStartedAt" TIMESTAMP(3),
ADD COLUMN     "stopRequestedAt" TIMESTAMP(3);
