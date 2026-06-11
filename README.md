# stock-thesis-monitor

株式リサーチ、投資仮説、経過観察、当初仮説とのギャップを継続管理する、個人用のLocal-first investment thesis OSです。

## MVP 1.0

MVP 1.0は、企業情報と財務推移を記録し、人間の投資判断・仮説・観察ログを一つの流れで管理できるローカルWebアプリです。分析管理の進捗と企業の特徴はCompany Cardとして可視化し、Galleryから横断的に探索できます。

- ローカル実行を前提とするLocal-first構成
- SQLiteによるデータ保存
- Company Card Galleryによる企業の探索・可視化
- Mock / ルールベースによる財務分析と仮説ギャップ分析
- 外部財務API、OpenAI API、クラウドサービスには未接続

## 設計思想

- AIやMock分析は最終投資判断を行わない
- AIは将来的に候補抽出、根拠整理、財務分析、仮説との差分検知を支援する
- BUY / MONITOR / PASS / EXITは人間が判断する
- 当初仮説と現在状況のギャップを継続的に確認する
- スコア、Badge、通知は投資助言ではなく、確認観点と分析管理状況の可視化として扱う
- ランニングコストを抑えるため、MVP 1.0はローカル実行、SQLite、Mock分析を採用する

## 技術構成

- Next.js App Router
- TypeScript
- Tailwind CSS
- Prisma ORM
- SQLite
- Server Actions
- Mock / ルールベース分析

## 実装済み機能

- **Dashboard / Today’s Review**: 監視対象数、通知、不足データ、最近のCompany・Observationを表示
- **Research**: Research Themeの登録と一覧表示
- **Companies**: Companyの登録、一覧、詳細表示
- **Financial Snapshots**: 決算期別財務指標の登録と一覧表示
- **Financial Snapshot CSV Import**: tickerでCompanyを照合し、複数期の財務データを一括登録
- **Financial Trend Comparison**: Company別に複数期の財務指標を横並び比較
- **Mock Financial Analysis**: 財務推移をルールベースで分析
- **Investment Decision**: BUY / MONITOR / PASS / EXITと判断理由を記録
- **Investment Thesis**: 期待・リスクシナリオ、出口戦略、仮説崩壊条件、監視KPIを記録
- **Observation Logs**: 仮説に対する現在状況と人間のメモを記録
- **Mock Gap Analysis**: 財務、仮説、観察ログから確認すべきギャップを生成
- **Watchlist**: 最新判断がBUYまたはMONITORのCompanyを一覧表示
- **Notifications**: 動的通知ページとseverity別件数付き通知ベル
- **Next Actions**: Companyごとに次に行うべき登録・確認アクションを提示
- **Observation Staleness**: 最新観察日と経過日数を表示し、30日以上をstaleとして識別
- **Company Cards**: 財務特性、分析進捗、Badge、Thesis / Gap Statusをカード化
- **Gallery Filters**: キーワード、属性、Badge、Status、Level、Watchlist等でカードを絞り込み
- **Empty States**: 新規環境や不足データに応じて理由と次アクションを表示
- **Seed Data**: Watchlist、Notifications、Galleryを確認できるサンプルデータ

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

4. 必要に応じてMVP確認用のSeedデータを投入します。

```bash
npm run db:seed
```

5. 開発サーバーを起動します。

```bash
npm run dev
```

ブラウザで`http://localhost:3000`を開きます。

## Seed Data

```bash
npm run db:seed
```

Seedは対象サンプルCompany（`7203 / TSE`、`6758 / TSE`）を削除して再投入するため、繰り返し実行できます。その他のCompanyは削除しません。

Company名と証券コードは画面確認用の例です。Financial Snapshot、株価、投資判断、投資仮説、Observation Logは実際の企業開示や市場データではなく、動作確認用の架空・概算値です。投資判断には利用しないでください。

投入後は、Dashboard、Watchlist、Notifications、Company詳細、Galleryの主要導線を確認できます。

## 基本利用フロー

1. DashboardのToday’s ReviewとNext Actionsを確認する
2. Researchで調査テーマと検索条件を登録する
3. Companiesで分析対象のCompanyを登録する
4. Financial SnapshotsをCompanyごとに2期以上登録する
5. Company詳細で財務推移とMock Financial Analysisを確認する
6. 人間がInvestment Decisionと判断理由を登録する
7. BUYまたはMONITORの判断にInvestment Thesisを登録する
8. Observation Logへ現在状況と人間の所見を記録する
9. Mock Gap Analysis、Staleness、Next Actionを確認する
10. WatchlistとNotificationsで監視対象を横断確認する
11. GalleryでCompany Cardを検索・絞り込みする

## 財務データの入力単位

Financial Snapshotの金額項目はユーザーが入力した単位に依存します。同一企業・比較期間では同じ単位を使用してください。

## Financial Snapshot CSV Import

Financial Snapshotsページの`Import Financial Snapshots from CSV`からCSVをアップロードできます。テンプレートは画面内のリンク、または`/templates/financial-snapshots-template.csv`から取得できます。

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

`ticker`は登録済みCompanyと照合します。未登録、または同じtickerが複数市場に存在してCompanyを特定できない場合はエラーです。`periodEndDate`は`YYYY-MM-DD`形式で入力し、省略時は`fiscalYear-12-31`を補完します。

Importは全件成功方式です。Decimal変換、日付、必須値、CSV内重複、既存の`Company + fiscalYear + fiscalPeriod`を全行検証し、エラーが1件でもあればDBを変更しません。既存データの上書きやskipは行いません。

## 検証コマンド

```bash
npm run build
npm run lint
npx prisma validate
npx prisma migrate status
```

`npm run build`はPrisma Client生成後にNext.jsの本番ビルドを実行します。

## Git運用

- `.env`、SQLite実DB（`*.db`）、生成Prisma Clientはコミットしない
- `.env.example`、`prisma/schema.prisma`、`prisma/migrations/`、`prisma/seed.ts`はコミットする
- schema変更時はmigrationを作成し、schemaとmigrationを同じコミットに含める
- buildとlintが成功した状態で、機能単位のコミットを作成する

## MVP 1.0未実装

- OpenAI APIによる分析
- 外部財務データAPI連携
- CSVインポート
- NotificationのDB永続化と既読管理
- 定期分析・スケジュール実行
- 認証・ユーザー管理
- クラウドデプロイ

## Roadmap

- **MVP 1.1**: CSV import / input efficiency
- **MVP 1.2**: comparison and richer company card analysis
- **MVP 1.3**: notification and score history
- **MVP 1.4**: OpenAI API analysis
- **MVP 1.5**: scheduled local analysis
- **MVP 2.0**: external financial data / IR integration

## Disclaimer

本アプリの分析、スコア、Badge、通知、サンプルデータは投資助言ではありません。最終的な投資判断とその責任は人間にあります。
