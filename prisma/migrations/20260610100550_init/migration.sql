-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "exchange" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ResearchTheme" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "FinancialSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "periodEnd" DATETIME NOT NULL,
    "periodType" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "revenue" DECIMAL,
    "operatingIncome" DECIMAL,
    "netIncome" DECIMAL,
    "totalAssets" DECIMAL,
    "totalLiabilities" DECIMAL,
    "equity" DECIMAL,
    "operatingCashFlow" DECIMAL,
    "freeCashFlow" DECIMAL,
    "eps" DECIMAL,
    "roe" DECIMAL,
    "operatingMargin" DECIMAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FinancialSnapshot_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "InvestmentDecision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "rationale" TEXT NOT NULL,
    "targetPrice" DECIMAL,
    "currency" TEXT,
    "decidedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "InvestmentDecision_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "_CompanyToResearchTheme" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_CompanyToResearchTheme_A_fkey" FOREIGN KEY ("A") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_CompanyToResearchTheme_B_fkey" FOREIGN KEY ("B") REFERENCES "ResearchTheme" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Company_name_idx" ON "Company"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Company_ticker_exchange_key" ON "Company"("ticker", "exchange");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchTheme_name_key" ON "ResearchTheme"("name");

-- CreateIndex
CREATE INDEX "FinancialSnapshot_periodEnd_idx" ON "FinancialSnapshot"("periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialSnapshot_companyId_periodEnd_periodType_key" ON "FinancialSnapshot"("companyId", "periodEnd", "periodType");

-- CreateIndex
CREATE INDEX "InvestmentDecision_companyId_decidedAt_idx" ON "InvestmentDecision"("companyId", "decidedAt");

-- CreateIndex
CREATE INDEX "InvestmentDecision_decision_idx" ON "InvestmentDecision"("decision");

-- CreateIndex
CREATE UNIQUE INDEX "_CompanyToResearchTheme_AB_unique" ON "_CompanyToResearchTheme"("A", "B");

-- CreateIndex
CREATE INDEX "_CompanyToResearchTheme_B_index" ON "_CompanyToResearchTheme"("B");
