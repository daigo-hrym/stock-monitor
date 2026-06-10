/*
  Warnings:

  - You are about to drop the column `description` on the `ResearchTheme` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `ResearchTheme` table. All the data in the column will be lost.
  - Added the required column `purpose` to the `ResearchTheme` table without a default value. This is not possible if the table is not empty.
  - Added the required column `searchCriteria` to the `ResearchTheme` table without a default value. This is not possible if the table is not empty.
  - Added the required column `title` to the `ResearchTheme` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "exchange" TEXT NOT NULL,
    "industry" TEXT NOT NULL DEFAULT '',
    "currency" TEXT NOT NULL DEFAULT 'JPY',
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Company" ("createdAt", "description", "exchange", "id", "name", "ticker", "updatedAt") SELECT "createdAt", "description", "exchange", "id", "name", "ticker", "updatedAt" FROM "Company";
DROP TABLE "Company";
ALTER TABLE "new_Company" RENAME TO "Company";
CREATE INDEX "Company_name_idx" ON "Company"("name");
CREATE UNIQUE INDEX "Company_ticker_exchange_key" ON "Company"("ticker", "exchange");
CREATE TABLE "new_ResearchTheme" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "searchCriteria" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ResearchTheme" ("createdAt", "id", "updatedAt") SELECT "createdAt", "id", "updatedAt" FROM "ResearchTheme";
DROP TABLE "ResearchTheme";
ALTER TABLE "new_ResearchTheme" RENAME TO "ResearchTheme";
CREATE UNIQUE INDEX "ResearchTheme_title_key" ON "ResearchTheme"("title");
CREATE INDEX "ResearchTheme_status_idx" ON "ResearchTheme"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
