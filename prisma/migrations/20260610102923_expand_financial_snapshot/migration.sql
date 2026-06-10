/*
  Warnings:

  - You are about to drop the column `currency` on the `FinancialSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `equity` on the `FinancialSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `netIncome` on the `FinancialSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `operatingIncome` on the `FinancialSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `periodEnd` on the `FinancialSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `periodType` on the `FinancialSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `roe` on the `FinancialSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `totalAssets` on the `FinancialSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `totalLiabilities` on the `FinancialSnapshot` table. All the data in the column will be lost.
  - Added the required column `fiscalPeriod` to the `FinancialSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fiscalYear` to the `FinancialSnapshot` table without a default value. This is not possible if the table is not empty.
  - Added the required column `periodEndDate` to the `FinancialSnapshot` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_FinancialSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "fiscalYear" INTEGER NOT NULL,
    "fiscalPeriod" TEXT NOT NULL,
    "periodEndDate" DATETIME NOT NULL,
    "revenue" DECIMAL,
    "operatingProfit" DECIMAL,
    "operatingMargin" DECIMAL,
    "roa" DECIMAL,
    "stockPrice" DECIMAL,
    "sharesOutstanding" DECIMAL,
    "eps" DECIMAL,
    "per" DECIMAL,
    "pbr" DECIMAL,
    "operatingCashFlow" DECIMAL,
    "investingCashFlow" DECIMAL,
    "freeCashFlow" DECIMAL,
    "financingCashFlow" DECIMAL,
    "dividendPerShare" DECIMAL,
    "payoutRatio" DECIMAL,
    "debtRatio" DECIMAL,
    "equityRatio" DECIMAL,
    "accountsReceivable" DECIMAL,
    "accountsReceivableSalesRatio" DECIMAL,
    "inventory" DECIMAL,
    "inventorySalesRatio" DECIMAL,
    "buybackAmount" DECIMAL,
    "buybackShares" DECIMAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FinancialSnapshot_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_FinancialSnapshot" ("companyId", "createdAt", "eps", "freeCashFlow", "id", "operatingCashFlow", "operatingMargin", "revenue", "updatedAt") SELECT "companyId", "createdAt", "eps", "freeCashFlow", "id", "operatingCashFlow", "operatingMargin", "revenue", "updatedAt" FROM "FinancialSnapshot";
DROP TABLE "FinancialSnapshot";
ALTER TABLE "new_FinancialSnapshot" RENAME TO "FinancialSnapshot";
CREATE INDEX "FinancialSnapshot_companyId_periodEndDate_idx" ON "FinancialSnapshot"("companyId", "periodEndDate");
CREATE INDEX "FinancialSnapshot_periodEndDate_idx" ON "FinancialSnapshot"("periodEndDate");
CREATE UNIQUE INDEX "FinancialSnapshot_companyId_fiscalYear_fiscalPeriod_key" ON "FinancialSnapshot"("companyId", "fiscalYear", "fiscalPeriod");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
