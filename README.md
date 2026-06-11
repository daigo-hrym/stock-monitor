# stock-thesis-monitor

株式リサーチ、投資仮説管理、経過観察、当初仮説とのギャップ分析を行う、個人用のローカルファーストWebアプリです。

## 設計思想

- AIは最終投資判断をしない
- AIは候補抽出、根拠整理、財務分析、仮説との差分検知を支援する
- BUY / MONITOR / PASS / EXIT は人間が判断する
- 当初仮説と現在状況のギャップを継続的に確認する
- ランニングコストを最小化するため、現時点ではローカル実行、SQLite、Mock / ルールベース分析を採用する

## 技術構成

- Next.js App Router
- TypeScript
- Tailwind CSS
- Prisma ORM
- SQLite
- Server Actions
- Mock / ルールベース分析

## 実装済み機能

- Dashboardと共通ナビゲーション
- Research Themeの登録・一覧表示
- Companyの登録・一覧・詳細表示
- Financial Snapshotの登録・一覧表示
- Company別の財務推移比較テーブル
- Mock Financial Analysis
- Investment Decisionの登録・履歴表示
- Investment Thesisの登録・履歴表示
- Observation Logの登録・履歴表示
- Mock Gap Analysis
- BUY / MONITOR銘柄のWatchlist
- Gap Analysisやデータ不足から動的生成するNotifications

## ローカル起動

### 前提

- Node.js
- npm

### セットアップ

依存パッケージをインストールします。

```bash
npm install
```

`.env.example` を参考に、プロジェクト直下へ `.env` を作成します。

```env
DATABASE_URL="file:./dev.db"
```

DB migrationを適用し、SQLite DBを作成します。

```bash
npx prisma migrate dev
```

MVP確認用のサンプルデータを投入する場合は、seedを実行します。

```bash
npm run db:seed
```

seedは対象となるサンプルCompany（`7203 / TSE`、`6758 / TSE`）を削除してから再投入するため、繰り返し実行できます。その他のCompanyは削除しません。

開発サーバーを起動します。

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開きます。

## 基本利用フロー

1. CompaniesでCompanyを登録する
2. Financial Snapshotsで過去数期の財務指標を登録する
3. Company詳細で財務推移比較テーブルを確認する
4. Mock Financial Analysisで財務上の確認観点を確認する
5. Investment Decisionで人間による判断と理由を登録する
6. BUYまたはMONITORの判断にInvestment Thesisを登録する
7. Observation Logへ現在状況や人間のメモを記録する
8. Mock Gap Analysisで当初仮説との差分を確認する
9. WatchlistでBUY / MONITOR銘柄の状態を横断的に確認する
10. Notificationsで警告、要確認項目、データ不足を確認する

## 財務データの入力単位

Financial Snapshotの金額項目は、ユーザーが入力した単位に依存します。同一企業や比較対象期間では、同じ単位を使用してください。

### Seedデータについて

seedで投入されるCompany名と証券コードは画面確認用の例です。Financial Snapshot、株価、投資判断、投資仮説、Observation Logの内容は、実際の企業開示や市場データではなく、MVPの動作確認用に作成した架空・概算サンプルです。投資判断には利用しないでください。

seed実行後は、WatchlistにBUY / MONITORの2社が表示され、Notificationsで`warning`と`watch`のサンプルを確認できます。

## 検証コマンド

```bash
npm run build
npm run lint
npx prisma validate
npx prisma migrate status
npm run db:seed
```

`npm run build` は、Prisma Clientの生成後にNext.jsの本番ビルドを実行します。

## Git運用

- `.env` はGit管理しない
- SQLite実DBファイル（`*.db`）はGit管理しない
- 生成されたPrisma ClientはGit管理しない
- `.env.example` はGit管理する
- `prisma/schema.prisma` と `prisma/migrations/` はGit管理する
- schema変更時はmigrationを作成し、schemaとmigrationを同じコミットに含める
- buildとlintが成功した状態でコミットする

## 未実装

- OpenAI API連携
- 外部財務データAPI連携
- CSV取込
- NotificationのDB永続化、既読管理
- 定期実行
- 外部通知
- 認証・ユーザー管理

これらは後続フェーズで追加する予定です。現時点のMVPは、外部サービスに依存せずローカルで投資仮説管理の流れを検証することを優先しています。
