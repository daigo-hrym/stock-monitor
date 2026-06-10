-- CreateTable
CREATE TABLE "InvestmentThesis" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "investmentDecisionId" TEXT NOT NULL,
    "thesis" TEXT NOT NULL,
    "expectedScenario" TEXT NOT NULL,
    "riskScenario" TEXT NOT NULL,
    "exitStrategy" TEXT NOT NULL,
    "profitTakingCondition" TEXT NOT NULL,
    "lossCutCondition" TEXT NOT NULL,
    "thesisBreakCondition" TEXT NOT NULL,
    "watchKpis" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "InvestmentThesis_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InvestmentThesis_investmentDecisionId_fkey" FOREIGN KEY ("investmentDecisionId") REFERENCES "InvestmentDecision" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "InvestmentThesis_investmentDecisionId_key" ON "InvestmentThesis"("investmentDecisionId");

-- CreateIndex
CREATE INDEX "InvestmentThesis_companyId_createdAt_idx" ON "InvestmentThesis"("companyId", "createdAt");
