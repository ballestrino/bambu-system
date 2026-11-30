-- AlterTable
ALTER TABLE "WebFormSubmission" ADD COLUMN     "followUpPending" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastInboundAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "WebFormInboundMessage" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "messageId" VARCHAR(255) NOT NULL,
    "fromAddress" VARCHAR(254) NOT NULL,
    "fromName" VARCHAR(200),
    "subject" VARCHAR(300) NOT NULL,
    "body" TEXT NOT NULL,
    "attachments" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebFormInboundMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WebFormInboundMessage_messageId_key" ON "WebFormInboundMessage"("messageId");

-- CreateIndex
CREATE INDEX "WebFormInboundMessage_submissionId_receivedAt_idx" ON "WebFormInboundMessage"("submissionId", "receivedAt");

-- CreateIndex
CREATE INDEX "WebFormSubmission_lastInboundAt_idx" ON "WebFormSubmission"("lastInboundAt");

-- AddForeignKey
ALTER TABLE "WebFormInboundMessage" ADD CONSTRAINT "WebFormInboundMessage_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "WebFormSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

