-- CreateTable
CREATE TABLE "ObservationLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "investmentThesisId" TEXT NOT NULL,
    "observedAt" DATETIME NOT NULL,
    "currentPrice" DECIMAL,
    "summary" TEXT NOT NULL,
    "financialNotes" TEXT,
    "priceNotes" TEXT,
    "newsNotes" TEXT,
    "humanMemo" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ObservationLog_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ObservationLog_investmentThesisId_fkey" FOREIGN KEY ("investmentThesisId") REFERENCES "InvestmentThesis" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ObservationLog_companyId_observedAt_idx" ON "ObservationLog"("companyId", "observedAt");

-- CreateIndex
CREATE INDEX "ObservationLog_investmentThesisId_observedAt_idx" ON "ObservationLog"("investmentThesisId", "observedAt");
