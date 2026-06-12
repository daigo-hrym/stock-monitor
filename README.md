# stock-thesis-monitor

株式リサーチ、投資仮説管理、経過観察、当初仮説とのギャップ分析を行う、個人用のLocal-first investment thesis OSです。

## MVP 1.3

MVP 1.3のテーマは **Persistent monitoring history** です。

MVP 1.2までの企業分析・学習機能に、通知、Company Card Score、Gap Statusの履歴保存を追加しています。最新状態だけでなく、いつどのような確認事項や状態変化が記録されたかをローカルDBで振り返れます。

- ローカル実行を前提としたNext.js Webアプリ
- SQLiteによるデータ保存
- Mock / ルールベースの財務分析と仮説ギャップ分析
- CSV Importと編集・削除による入力効率改善
- Company Comparisonによる候補企業の横比較
- Company Cardによる企業特性と分析進捗の可視化
- Score / Badgeの算出根拠と学習用Dictionary
- Notificationsの永続化、未読管理、発生履歴
- Company Card ScoreとGap Statusの手動履歴記録
- 外部財務API、OpenAI API、クラウドサービスは未接続

## 設計思想

- AIやMock分析は最終投資判断を行わない
- AIは候補抽出、根拠整理、財務分析、仮説との差分検知を支援する
- BUY / MONITOR / PASS / EXITは人間が判断する
- 当初仮説と現在状況のギャップを継続的に確認する
- Score、Badge、通知、比較ハイライトは投資助言ではなく、分析可視化・学習補助・確認観点の提示として扱う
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

### MVP 1.2

- Company Card Score / Badge Explanation
- Score / Badge Dictionary
- Company Comparison Score Difference Explanation
- Company Card / Gallery / Comparison / Dictionary間の学習導線

### MVP 1.3

- Notification persistence
- Notification generation history
- Notification read / unread management
- Top barとDashboardの未読通知集計
- Company Card Score History
- Gap Status History
- Scoreの前回記録との差分表示
- Gap Statusの状態遷移表示
- DashboardのRecent Analysis History

Company削除は、Financial Snapshot、Investment Decision、Investment Thesis、Observation Logなどの関連データがある場合は実行できません。関連データを意図せず失わないため、cascade deleteは使用していません。

## MVP 1.3の使い方

### Notifications

Notificationsページの `Generate notifications` を実行すると、現在のBUY / MONITOR銘柄について、Gap Analysis、設定不足、Observationの鮮度から通知候補を生成してSQLiteへ保存します。

- 同じCompany、type、severity、titleの通知は重複保存しない
- `Mark as read` で個別に既読化する
- `Mark all as read` で未読通知を一括既読化する
- Top barのベルとDashboardにはDB上の未読件数を表示する
- 通知生成は手動実行であり、定期実行はまだ行わない

### Score / Gap Status History

Company詳細から現在の分析状態を手動で記録できます。

- `Record current score`: 8種類のCompany Card Score、対象決算期、理由要約を保存する
- `Record current gap status`: 現在と前回のGap Status、要約、主要理由を保存する
- 同一Companyで同じ日に同じScoreが記録済みの場合は重複保存しない
- 同一Company、Thesis、日、status、summaryのGap Statusは重複保存しない
- Score Historyでは前回記録との差分を確認できる
- Gap Status Historyではstatusの変化を確認できる
- Dashboardの `Recent Analysis History` から最近記録されたCompanyへ移動できる

履歴は自動売買や投資判断の記録ではなく、分析状態と確認観点を振り返るための観察記録です。

### Company詳細

Company Card付近の `Score & Badges` から、そのCompany固有の算出結果を確認できます。

- Scoreを構成するpositive / neutral / warning / insufficient data要因
- Scoreに関連する財務指標
- Badgeが付与された理由
- Badgeに関連する財務指標やGap Analysis項目

Score名またはBadge名から、Dictionaryの該当定義へ移動できます。

### Dictionary

左ナビの `Dictionary` から、全ScoreとBadgeの共通定義を確認できます。

- Scoreが何を測るか
- positive / warning signalの例
- データ不足になる例
- Badgeが表示される条件
- 関連指標
- 次に確認すべき内容

キーワード検索、Score / Badge切り替え、Badge typeフィルターを利用できます。

### Company Comparison

左ナビの `Comparison` で2社から5社を選択します。

- 最新Financial Snapshotと前期変化率
- Company Card Stats
- strongest / weakest Company
- score spread
- スコア差の理由
- データ不足のCompany
- positive / warning Badgeの違い
- 次に確認すべき指標

Score Difference ExplanationからDictionaryへ移動し、比較に使われたScoreやBadgeの共通定義を確認できます。

### Gallery

左ナビの `Gallery` から全Company Cardを検索・絞り込みできます。画面上部のDictionaryリンクから、Galleryに表示されるScoreやBadgeの意味を確認できます。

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
6. Company CardのScore / Badge Explanationを確認する
7. DictionaryでScoreやBadgeの共通定義を学ぶ
8. 人間がInvestment Decisionと判断理由を登録する
9. BUYまたはMONITORの場合はInvestment Thesisを登録する
10. Observation Logへ現在状況と所見を記録する
11. Mock Gap Analysis、Staleness、Next Actionを確認する
12. Company詳細で現在のScoreとGap Statusを履歴として記録する
13. WatchlistとNotificationsで監視対象を横断確認する
14. Notificationsで通知候補を保存し、既読状態を管理する
15. Dashboardで最近のScore / Gap Status履歴を確認する
16. GalleryでCompany Cardを検索・絞り込みする
17. Comparisonで複数Companyの財務・Score・Badge差分を確認する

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
- Scheduled analysis
- Automatic notification generation
- Automatic score / gap history recording
- Authentication
- Cloud deployment
- External IR data integration

## Roadmap

- **MVP 1.4**: OpenAI API analysis
- **MVP 1.5**: scheduled local analysis
- **MVP 2.0**: external financial data / IR integration

## Disclaimer

本アプリの分析、Score、Badge、通知、比較結果、Dictionary、サンプルデータは投資助言ではありません。これらは分析状況の可視化、学習、確認観点の整理を目的としています。最終的な投資判断とその責任は人間にあります。
