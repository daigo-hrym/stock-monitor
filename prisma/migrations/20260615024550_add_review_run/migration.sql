-- CreateTable
CREATE TABLE "ReviewRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "runType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL,
    "completedAt" DATETIME,
    "targetCompanyCount" INTEGER NOT NULL,
    "generatedNotifications" INTEGER NOT NULL DEFAULT 0,
    "recordedScores" INTEGER NOT NULL DEFAULT 0,
    "recordedGapStatuses" INTEGER NOT NULL DEFAULT 0,
    "generatedResearchMemos" INTEGER NOT NULL DEFAULT 0,
    "summary" TEXT,
    "errorMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "ReviewRun_startedAt_idx" ON "ReviewRun"("startedAt");
