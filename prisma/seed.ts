import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { DecisionType, ResearchThemeStatus } from "../src/generated/prisma/enums";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./dev.db",
});
const prisma = new PrismaClient({ adapter });

const seedCompanies = [
  { ticker: "7203", exchange: "TSE" },
  { ticker: "6758", exchange: "TSE" },
];

const decimal = (value: string | number) => new Prisma.Decimal(value);
const date = (value: string) => new Date(`${value}T00:00:00.000Z`);

async function main() {
  await prisma.$transaction(async (tx) => {
    await tx.company.deleteMany({
      where: {
        OR: seedCompanies,
      },
    });

    const theme = await tx.researchTheme.upsert({
      where: {
        title: "日本企業の資本効率と株主還元",
      },
      update: {
        purpose:
          "資本効率の改善と持続的な株主還元が企業価値へ与える影響を観察する。",
        searchCriteria:
          "ROA、営業利益率、FCF、配当性向、自社株買い、発行済株式数の推移を確認する。",
        status: ResearchThemeStatus.ACTIVE,
        companies: {
          set: [],
        },
      },
      create: {
        title: "日本企業の資本効率と株主還元",
        purpose:
          "資本効率の改善と持続的な株主還元が企業価値へ与える影響を観察する。",
        searchCriteria:
          "ROA、営業利益率、FCF、配当性向、自社株買い、発行済株式数の推移を確認する。",
        status: ResearchThemeStatus.ACTIVE,
      },
    });

    const toyota = await tx.company.create({
      data: {
        ticker: "7203",
        name: "トヨタ自動車",
        exchange: "TSE",
        industry: "輸送用機器",
        currency: "JPY",
        description: "MVP動作確認用のサンプルCompanyです。",
        financialSnapshots: {
          create: [
            {
              fiscalYear: 2024,
              fiscalPeriod: "FY",
              periodEndDate: date("2024-03-31"),
              revenue: decimal("45000000"),
              operatingProfit: decimal("4800000"),
              operatingMargin: decimal("10.67"),
              roa: decimal("5.2"),
              stockPrice: decimal("2800"),
              sharesOutstanding: decimal("15800"),
              eps: decimal("310"),
              per: decimal("9.0"),
              pbr: decimal("1.05"),
              operatingCashFlow: decimal("5200000"),
              investingCashFlow: decimal("-3600000"),
              freeCashFlow: decimal("1600000"),
              financingCashFlow: decimal("-1200000"),
              dividendPerShare: decimal("75"),
              payoutRatio: decimal("24"),
              debtRatio: decimal("58"),
              equityRatio: decimal("42"),
              accountsReceivable: decimal("3600000"),
              accountsReceivableSalesRatio: decimal("8.0"),
              inventory: decimal("4200000"),
              inventorySalesRatio: decimal("9.3"),
              buybackAmount: decimal("180000"),
              buybackShares: decimal("65"),
            },
            {
              fiscalYear: 2025,
              fiscalPeriod: "FY",
              periodEndDate: date("2025-03-31"),
              revenue: decimal("47000000"),
              operatingProfit: decimal("4500000"),
              operatingMargin: decimal("9.57"),
              roa: decimal("4.8"),
              stockPrice: decimal("2550"),
              sharesOutstanding: decimal("15650"),
              eps: decimal("295"),
              per: decimal("10.2"),
              pbr: decimal("1.1"),
              operatingCashFlow: decimal("4700000"),
              investingCashFlow: decimal("-3500000"),
              freeCashFlow: decimal("1200000"),
              financingCashFlow: decimal("-900000"),
              dividendPerShare: decimal("80"),
              payoutRatio: decimal("32"),
              debtRatio: decimal("60"),
              equityRatio: decimal("40"),
              accountsReceivable: decimal("4100000"),
              accountsReceivableSalesRatio: decimal("8.7"),
              inventory: decimal("4700000"),
              inventorySalesRatio: decimal("10.0"),
              buybackAmount: decimal("220000"),
              buybackShares: decimal("80"),
            },
            {
              fiscalYear: 2026,
              fiscalPeriod: "FY",
              periodEndDate: date("2026-03-31"),
              revenue: decimal("45500000"),
              operatingProfit: decimal("3100000"),
              operatingMargin: decimal("6.81"),
              roa: decimal("2.6"),
              stockPrice: decimal("1700"),
              sharesOutstanding: decimal("15550"),
              eps: decimal("190"),
              per: decimal("15.0"),
              pbr: decimal("1.5"),
              operatingCashFlow: decimal("2800000"),
              investingCashFlow: decimal("-3400000"),
              freeCashFlow: decimal("-600000"),
              financingCashFlow: decimal("500000"),
              dividendPerShare: decimal("85"),
              payoutRatio: decimal("112"),
              debtRatio: decimal("69"),
              equityRatio: decimal("31"),
              accountsReceivable: decimal("6200000"),
              accountsReceivableSalesRatio: decimal("13.6"),
              inventory: decimal("6500000"),
              inventorySalesRatio: decimal("14.3"),
              buybackAmount: decimal("0"),
              buybackShares: decimal("0"),
            },
          ],
        },
      },
    });

    const toyotaDecision = await tx.investmentDecision.create({
      data: {
        companyId: toyota.id,
        decision: DecisionType.MONITOR,
        decisionDate: date("2026-04-15"),
        decisionPrice: decimal("2500"),
        currency: "JPY",
        reason:
          "収益性の悪化を確認しており、回復条件が見えるまでMONITORとする。",
      },
    });

    const toyotaThesis = await tx.investmentThesis.create({
      data: {
        companyId: toyota.id,
        investmentDecisionId: toyotaDecision.id,
        thesis:
          "生産正常化と原価改善により営業利益率が回復し、株主還元も再開する。",
        expectedScenario:
          "営業利益率が8%以上へ回復し、FCFが再びプラスへ転じる。",
        riskScenario:
          "販売鈍化とコスト上昇が長期化し、運転資本負担が拡大する。",
        exitStrategy:
          "収益性の構造的な回復が確認できなければ保有候補から除外する。",
        profitTakingCondition:
          "利益率回復が株価へ織り込まれ、PERが過去レンジを大きく上回る。",
        lossCutCondition:
          "株価下落に加えてFCF赤字が継続し、財務安全性が悪化する。",
        thesisBreakCondition:
          "下方修正、営業利益率悪化、FCF赤字、在庫増加が同時に継続する。",
        watchKpis:
          "operatingMargin, roa, freeCashFlow, inventorySalesRatio, payoutRatio",
      },
    });

    await tx.observationLog.create({
      data: {
        companyId: toyota.id,
        investmentThesisId: toyotaThesis.id,
        observedAt: date("2026-06-01"),
        currentPrice: decimal("1650"),
        summary:
          "業績の下方修正があり、営業利益率悪化とFCF赤字が継続している。",
        financialNotes:
          "売掛金売上比率と棚卸資産売上比率が上昇し、運転資本負担が拡大。",
        priceNotes:
          "判断時点から株価が大きく下落。割安化だけでなく業績悪化を反映している可能性がある。",
        newsNotes:
          "原材料費と販売構成の悪化が報告されている。",
        humanMemo:
          "仮説崩壊条件に近いため、次回決算までに回復兆候がなければEXITを検討する。",
      },
    });

    const sony = await tx.company.create({
      data: {
        ticker: "6758",
        name: "ソニーグループ",
        exchange: "TSE",
        industry: "電気機器",
        currency: "JPY",
        description: "MVP動作確認用のサンプルCompanyです。",
        financialSnapshots: {
          create: [
            {
              fiscalYear: 2024,
              fiscalPeriod: "FY",
              periodEndDate: date("2024-03-31"),
              revenue: decimal("13000000"),
              operatingProfit: decimal("1250000"),
              operatingMargin: decimal("9.62"),
              roa: decimal("4.6"),
              stockPrice: decimal("2600"),
              sharesOutstanding: decimal("6200"),
              eps: decimal("145"),
              per: decimal("17.9"),
              pbr: decimal("1.9"),
              operatingCashFlow: decimal("1800000"),
              investingCashFlow: decimal("-1200000"),
              freeCashFlow: decimal("600000"),
              financingCashFlow: decimal("-350000"),
              dividendPerShare: decimal("20"),
              payoutRatio: decimal("14"),
              debtRatio: decimal("55"),
              equityRatio: decimal("45"),
              accountsReceivable: decimal("1350000"),
              accountsReceivableSalesRatio: decimal("10.4"),
              inventory: decimal("1050000"),
              inventorySalesRatio: decimal("8.1"),
              buybackAmount: decimal("100000"),
              buybackShares: decimal("38"),
            },
            {
              fiscalYear: 2025,
              fiscalPeriod: "FY",
              periodEndDate: date("2025-03-31"),
              revenue: decimal("13800000"),
              operatingProfit: decimal("1420000"),
              operatingMargin: decimal("10.29"),
              roa: decimal("5.0"),
              stockPrice: decimal("3000"),
              sharesOutstanding: decimal("6150"),
              eps: decimal("162"),
              per: decimal("18.5"),
              pbr: decimal("2.0"),
              operatingCashFlow: decimal("1950000"),
              investingCashFlow: decimal("-1250000"),
              freeCashFlow: decimal("700000"),
              financingCashFlow: decimal("-420000"),
              dividendPerShare: decimal("22"),
              payoutRatio: decimal("16"),
              debtRatio: decimal("53"),
              equityRatio: decimal("47"),
              accountsReceivable: decimal("1400000"),
              accountsReceivableSalesRatio: decimal("10.1"),
              inventory: decimal("1080000"),
              inventorySalesRatio: decimal("7.8"),
              buybackAmount: decimal("120000"),
              buybackShares: decimal("42"),
            },
            {
              fiscalYear: 2026,
              fiscalPeriod: "FY",
              periodEndDate: date("2026-03-31"),
              revenue: decimal("14500000"),
              operatingProfit: decimal("1550000"),
              operatingMargin: decimal("10.69"),
              roa: decimal("5.2"),
              stockPrice: decimal("3450"),
              sharesOutstanding: decimal("6080"),
              eps: decimal("175"),
              per: decimal("21.0"),
              pbr: decimal("2.15"),
              operatingCashFlow: decimal("2050000"),
              investingCashFlow: decimal("-1280000"),
              freeCashFlow: decimal("770000"),
              financingCashFlow: decimal("-500000"),
              dividendPerShare: decimal("24"),
              payoutRatio: decimal("18"),
              debtRatio: decimal("51"),
              equityRatio: decimal("49"),
              accountsReceivable: decimal("1480000"),
              accountsReceivableSalesRatio: decimal("10.2"),
              inventory: decimal("1120000"),
              inventorySalesRatio: decimal("7.7"),
              buybackAmount: decimal("150000"),
              buybackShares: decimal("48"),
            },
          ],
        },
      },
    });

    const sonyDecision = await tx.investmentDecision.create({
      data: {
        companyId: sony.id,
        decision: DecisionType.BUY,
        decisionDate: date("2026-04-20"),
        decisionPrice: decimal("3000"),
        currency: "JPY",
        reason:
          "利益率、ROA、FCFが改善しており、事業ポートフォリオの成長を評価する。",
      },
    });

    const sonyThesis = await tx.investmentThesis.create({
      data: {
        companyId: sony.id,
        investmentDecisionId: sonyDecision.id,
        thesis:
          "コンテンツとゲームを中心とした収益成長が継続し、資本効率も改善する。",
        expectedScenario:
          "営業利益率とROAが緩やかに改善し、FCF成長と株主還元が継続する。",
        riskScenario:
          "大型タイトルの遅延やコンテンツ投資の回収不足で利益率が低下する。",
        exitStrategy:
          "成長投資の成果が確認できず、収益性が連続して悪化した場合に見直す。",
        profitTakingCondition:
          "成長期待が過度に織り込まれ、PERとPBRが急上昇する。",
        lossCutCondition:
          "営業利益率とROAが同時に悪化し、FCFもマイナスへ転じる。",
        thesisBreakCondition:
          "ゲームまたはコンテンツ事業の構造的な成長停止と収益性低下。",
        watchKpis:
          "revenue, operatingMargin, roa, freeCashFlow, per, pbr",
      },
    });

    await tx.observationLog.create({
      data: {
        companyId: sony.id,
        investmentThesisId: sonyThesis.id,
        observedAt: date("2026-06-01"),
        currentPrice: decimal("3450"),
        summary:
          "業績は概ね計画線だが、株価上昇によりPERが前期から上昇している。",
        financialNotes:
          "営業利益率、ROA、FCFは改善傾向を維持している。",
        priceNotes:
          "判断価格から15%上昇しており、バリュエーションの切り上がりを確認する。",
        newsNotes:
          "主要事業は概ね計画どおりで、大きなネガティブ材料は確認していない。",
        humanMemo:
          "事業進捗は良好。追加投資はPERとPBRの水準を見ながら判断する。",
      },
    });

    await tx.researchTheme.update({
      where: { id: theme.id },
      data: {
        companies: {
          connect: [{ id: toyota.id }, { id: sony.id }],
        },
      },
    });
  });

  const counts = await Promise.all([
    prisma.company.count({
      where: {
        OR: seedCompanies,
      },
    }),
    prisma.financialSnapshot.count({
      where: {
        company: {
          OR: seedCompanies,
        },
      },
    }),
    prisma.investmentDecision.count({
      where: {
        company: {
          OR: seedCompanies,
        },
      },
    }),
    prisma.investmentThesis.count({
      where: {
        company: {
          OR: seedCompanies,
        },
      },
    }),
    prisma.observationLog.count({
      where: {
        company: {
          OR: seedCompanies,
        },
      },
    }),
  ]);

  console.log(
    `Seed completed: ${counts[0]} companies, ${counts[1]} snapshots, ${counts[2]} decisions, ${counts[3]} theses, ${counts[4]} observations.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
