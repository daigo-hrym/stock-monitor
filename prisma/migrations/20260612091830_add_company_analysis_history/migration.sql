-- CreateTable
CREATE TABLE "CompanyScoreHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "growth" INTEGER NOT NULL,
    "profitability" INTEGER NOT NULL,
    "cashPower" INTEGER NOT NULL,
    "safety" INTEGER NOT NULL,
    "shareholderReturn" INTEGER NOT NULL,
    "valuation" INTEGER NOT NULL,
    "quality" INTEGER NOT NULL,
    "momentum" INTEGER NOT NULL,
    "snapshotFiscalYear" INTEGER,
    "snapshotFiscalPeriod" TEXT,
    "reasonSummary" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CompanyScoreHistory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GapStatusHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "investmentThesisId" TEXT,
    "previousStatus" TEXT,
    "currentStatus" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "keyReasons" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GapStatusHistory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "GapStatusHistory_investmentThesisId_fkey" FOREIGN KEY ("investmentThesisId") REFERENCES "InvestmentThesis" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "CompanyScoreHistory_companyId_createdAt_idx" ON "CompanyScoreHistory"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "GapStatusHistory_companyId_createdAt_idx" ON "GapStatusHistory"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "GapStatusHistory_investmentThesisId_createdAt_idx" ON "GapStatusHistory"("investmentThesisId", "createdAt");
