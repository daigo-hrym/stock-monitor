# stock-thesis-monitor

株式リサーチ、投資仮説管理、経過観察、当初仮説とのギャップ分析を行う、個人用のLocal-first investment thesis OSです。

## MVP 1.1

MVP 1.1のテーマは **Input efficiency and comparison enhancement** です。MVP 1.0の投資仮説管理フローに、CSV一括登録、基本データの編集・削除、複数企業の比較機能を追加しています。

- ローカル実行を前提としたNext.js Webアプリ
- SQLiteによるデータ保存
- Mock / ルールベースの財務分析と仮説ギャップ分析
- Company Card Galleryによる企業特性の可視化
- CSV Importと編集・削除による入力効率改善
- Company Comparisonによる候補企業の横比較
- 外部財務API、OpenAI API、クラウドサービスは未接続

## 設計思想

- AIやMock分析は最終投資判断を行わない
- AIは候補抽出、根拠整理、財務分析、仮説との差分検知を支援する
- BUY / MONITOR / PASS / EXITは人間が判断する
- 当初仮説と現在状況のギャップを継続的に確認する
- スコア、Badge、通知、比較ハイライトは投資助言ではなく、確認観点の可視化として扱う
- ランニングコストを抑えるため、現時点ではローカル実行、SQLite、Mock分析を使用する

## 技術構成

- Next.js App Router
- TypeScript
- Tailwind CSS
- Prisma ORM
- SQLite
- Server Actions
- Mock / ルールベース分析

## 実装済み機能

### MVP 1.0

- Dashboard / Today's Review
- Research Theme管理
- Company管理
- Financial Snapshot管理
- Financial Trend Comparison
- Mock Financial Analysis
- Investment Decision
- Investment Thesis
- Observation Logs
- Mock Gap Analysis
- Watchlist
- Notifications Bell / Notifications page
- Next Actions
- Observation Staleness
- Company Cards
- Gallery filters
- Empty States
- Seed Data

### MVP 1.1

- Financial Snapshot CSV Import
- CSV template download
- Financial Snapshot edit / delete
- Company edit / delete
- Research Theme edit / delete
- Company Comparison

Company削除は、Financial Snapshot、Investment Decision、Investment Thesis、Observation Logなどの関連データがある場合は実行できません。関連データを意図せず失わないため、cascade deleteは使用していません。

## ローカル起動

### 前提

- Node.js
- npm

### セットアップ

1. 依存パッケージをインストールします。

```bash
npm install
```

2. `.env.example`を参考に、プロジェクト直下へ`.env`を作成します。

```env
DATABASE_URL="file:./dev.db"
```

3. migrationを適用してSQLite DBを作成します。

```bash
npx prisma migrate dev
```

4. 必要に応じて動作確認用のSeed Dataを投入します。

```bash
npm run db:seed
```

5. 開発サーバーを起動します。

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開きます。

## Seed Data

```bash
npm run db:seed
```

Seedは対象サンプルCompany（`7203 / TSE`、`6758 / TSE`）を削除して再投入するため、繰り返し実行できます。その他のCompanyは削除しません。

Company名、Financial Snapshot、株価、投資判断、投資仮説、Observation Logは、画面確認用の架空または概算サンプルです。実際の企業開示や市場データではなく、投資判断には利用できません。

## 基本利用フロー

1. DashboardでToday's ReviewとNext Actionsを確認する
2. Researchで調査テーマと検索条件を登録する
3. Companiesで分析対象のCompanyを登録する
4. Financial Snapshotsを手入力またはCSVで2期以上登録する
5. Company詳細で財務推移とMock Financial Analysisを確認する
6. 人間がInvestment Decisionと判断理由を登録する
7. BUYまたはMONITORの場合はInvestment Thesisを登録する
8. Observation Logへ現在状況と所見を記録する
9. Mock Gap Analysis、Staleness、Next Actionを確認する
10. WatchlistとNotificationsで監視対象を横断確認する
11. GalleryでCompany Cardを検索・絞り込みする
12. Comparisonで複数Companyを横比較する

Financial Snapshotの金額項目は、ユーザーが入力した単位に依存します。同一企業・比較期間では同じ単位を使用してください。

## Financial Snapshot CSV Import

Financial Snapshotsページの `Import Financial Snapshots from CSV` からCSVをアップロードできます。テンプレートは画面内のリンク、または `/templates/financial-snapshots-template.csv` からダウンロードできます。

### 必須列

- `ticker`
- `fiscalYear`
- `fiscalPeriod`

### 任意列

- `periodEndDate`
- `revenue`
- `operatingProfit`
- `operatingMargin`
- `roa`
- `stockPrice`
- `sharesOutstanding`
- `eps`
- `per`
- `pbr`
- `operatingCashFlow`
- `investingCashFlow`
- `freeCashFlow`
- `financingCashFlow`
- `dividendPerShare`
- `payoutRatio`
- `debtRatio`
- `equityRatio`
- `accountsReceivable`
- `accountsReceivableSalesRatio`
- `inventory`
- `inventorySalesRatio`
- `buybackAmount`
- `buybackShares`

### Importルール

- `ticker`で登録済みCompanyと紐付ける
- 未登録tickerはエラーにし、Companyを自動作成しない
- 同じtickerが複数市場に存在し、Companyを特定できない場合はエラーにする
- `periodEndDate`は`YYYY-MM-DD`形式で入力する
- `periodEndDate`省略時は`fiscalYear-12-31`を補完する
- Decimalへ変換できない値はエラーにする
- CSV内の同一Company + `fiscalYear` + `fiscalPeriod`重複はエラーにする
- DBに同じSnapshotが存在する場合もエラーにする
- 全行の検証に成功した場合のみ登録する
- エラーが1件でもあればDBを変更しない
- 既存Snapshotの上書きやskip duplicatesは行わない

## Company Comparison

左ナビの `Comparison` から利用できます。

1. 比較対象を2社から5社選択する
2. 最新Financial Snapshotと、取得可能な場合は前期からの変化率を確認する
3. Growth、Profitability、Cash Power、SafetyなどのCompany Card Statsを横比較する
4. Comparison SummaryでCash Power、Safety、Valuation Heat、データ不足を確認する
5. 必要に応じてCompany詳細へ戻り、財務推移、仮説、Observation Logを確認する

比較表は、方向性が比較的明確な指標だけを軽くハイライトします。PER、PBR、Debt Ratioなどは低い値を比較対象とし、収益性やCash Flowなどは高い値を比較対象とします。ただし、業種差、企業規模、会計方針、成長段階を考慮した推奨順位ではありません。

## 検証コマンド

```bash
npm run build
npm run lint
npx prisma validate
npx prisma migrate status
git diff --check
```

`npm run build`はPrisma Client生成後にNext.jsの本番ビルドを実行します。

## Git運用

- `.env`、SQLite実DB（`*.db`）、生成済みPrisma Clientはコミットしない
- `.env.example`、`prisma/schema.prisma`、`prisma/migrations/`、`prisma/seed.ts`はコミットする
- schema変更時はmigrationを作成し、schemaとmigrationを同じコミットに含める
- build、lint、Prisma検証が成功した状態で機能単位のコミットを作成する

## 未実装

- OpenAI API analysis
- External financial data API
- Notification persistence
- Score history
- Scheduled analysis
- Authentication
- Cloud deployment
- External IR data integration

## Roadmap

- **MVP 1.2**: richer company card analysis / score explanation / badge explanation
- **MVP 1.3**: notification persistence / score history
- **MVP 1.4**: OpenAI API analysis
- **MVP 1.5**: scheduled local analysis
- **MVP 2.0**: external financial data / IR integration

## Disclaimer

本アプリの分析、スコア、Badge、通知、比較結果、サンプルデータは投資助言ではありません。最終的な投資判断とその責任は人間にあります。
