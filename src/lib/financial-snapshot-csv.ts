import { Prisma } from "@/generated/prisma/client";
import type {
  CsvImportError,
  CsvImportState,
} from "@/domain/financial-snapshot-csv";
import { financialSnapshotDecimalFields } from "@/lib/financial-snapshot";

export type { CsvImportState };

type CompanyReference = {
  id: string;
  ticker: string;
};

type ValidationInput = {
  csvText: string;
  companies: CompanyReference[];
  existingKeys: Set<string>;
};

export type FinancialSnapshotCsvData = {
  companyId: string;
  fiscalYear: number;
  fiscalPeriod: string;
  periodEndDate: Date;
} & Record<
  (typeof financialSnapshotDecimalFields)[number],
  Prisma.Decimal | null
>;

const requiredColumns = ["ticker", "fiscalYear", "fiscalPeriod"] as const;
const optionalColumns = [
  "periodEndDate",
  ...financialSnapshotDecimalFields,
] as const;
const allowedColumns = new Set<string>([
  ...requiredColumns,
  ...optionalColumns,
]);

export function validateFinancialSnapshotCsv({
  csvText,
  companies,
  existingKeys,
}: ValidationInput): {
  data: FinancialSnapshotCsvData[];
  errors: CsvImportError[];
} {
  const parsed = parseCsv(csvText);

  if (parsed.error) {
    return { data: [], errors: [parsed.error] };
  }

  const [headerRecord, ...records] = parsed.records;

  if (!headerRecord) {
    return {
      data: [],
      errors: [{ lineNumber: null, message: "CSVが空です。" }],
    };
  }

  const headers = headerRecord.values.map((value) =>
    value.replace(/^\uFEFF/, "").trim(),
  );
  const headerErrors = validateHeaders(headers);

  if (headerErrors.length > 0) {
    return { data: [], errors: headerErrors };
  }

  const companyMap = Map.groupBy(
    companies,
    (company) => company.ticker.trim().toUpperCase(),
  );
  const data: FinancialSnapshotCsvData[] = [];
  const errors: CsvImportError[] = [];
  const importKeys = new Set<string>();

  for (const record of records) {
    if (record.values.every((value) => value.trim() === "")) {
      continue;
    }

    const row = Object.fromEntries(
      headers.map((header, index) => [
        header,
        (record.values[index] ?? "").trim(),
      ]),
    );
    const ticker = row.ticker.toUpperCase();
    const fiscalPeriod = row.fiscalPeriod.toUpperCase();
    const fiscalYear = Number(row.fiscalYear);
    const rowErrors: string[] = [];
    const matchingCompanies = companyMap.get(ticker) ?? [];

    if (!ticker) {
      rowErrors.push("tickerが空です。");
    } else if (matchingCompanies.length === 0) {
      rowErrors.push(`ticker ${ticker} はCompanyに登録されていません。`);
    } else if (matchingCompanies.length > 1) {
      rowErrors.push(
        `ticker ${ticker} は複数市場に存在するためCompanyを特定できません。`,
      );
    }

    if (
      !Number.isInteger(fiscalYear) ||
      fiscalYear < 1900 ||
      fiscalYear > 2200
    ) {
      rowErrors.push("fiscalYearは1900〜2200の整数で入力してください。");
    }

    if (!fiscalPeriod) {
      rowErrors.push("fiscalPeriodが空です。");
    } else if (fiscalPeriod.length > 20) {
      rowErrors.push("fiscalPeriodは20文字以内で入力してください。");
    }

    const periodEndDate = parsePeriodEndDate(
      row.periodEndDate,
      fiscalYear,
      rowErrors,
    );
    const decimalData = {} as Record<
      (typeof financialSnapshotDecimalFields)[number],
      Prisma.Decimal | null
    >;

    for (const field of financialSnapshotDecimalFields) {
      const value = row[field];

      if (!value) {
        decimalData[field] = null;
        continue;
      }

      try {
        decimalData[field] = new Prisma.Decimal(value);
      } catch {
        rowErrors.push(`${field}をDecimalへ変換できません。`);
      }
    }

    const company = matchingCompanies[0];

    if (
      rowErrors.length === 0 &&
      company &&
      periodEndDate &&
      Number.isInteger(fiscalYear)
    ) {
      const key = buildSnapshotKey(company.id, fiscalYear, fiscalPeriod);

      if (existingKeys.has(key)) {
        rowErrors.push(
          "同じCompany、fiscalYear、fiscalPeriodのSnapshotが既に存在します。",
        );
      } else if (importKeys.has(key)) {
        rowErrors.push(
          "CSV内でCompany、fiscalYear、fiscalPeriodが重複しています。",
        );
      } else {
        importKeys.add(key);
      }
    }

    if (rowErrors.length > 0) {
      errors.push(
        ...rowErrors.map((message) => ({
          lineNumber: record.lineNumber,
          message,
        })),
      );
      continue;
    }

    data.push({
      companyId: company.id,
      fiscalYear,
      fiscalPeriod,
      periodEndDate: periodEndDate as Date,
      ...decimalData,
    });
  }

  if (records.length === 0 || (data.length === 0 && errors.length === 0)) {
    errors.push({
      lineNumber: null,
      message: "CSVにデータ行がありません。",
    });
  }

  return { data, errors };
}

export function buildSnapshotKey(
  companyId: string,
  fiscalYear: number,
  fiscalPeriod: string,
) {
  return `${companyId}:${fiscalYear}:${fiscalPeriod.toUpperCase()}`;
}

function validateHeaders(headers: string[]) {
  const errors: CsvImportError[] = [];
  const duplicateHeaders = headers.filter(
    (header, index) => headers.indexOf(header) !== index,
  );
  const unknownHeaders = headers.filter(
    (header) => header && !allowedColumns.has(header),
  );

  for (const column of requiredColumns) {
    if (!headers.includes(column)) {
      errors.push({
        lineNumber: 1,
        message: `必須列 ${column} がありません。`,
      });
    }
  }

  if (headers.some((header) => !header)) {
    errors.push({
      lineNumber: 1,
      message: "空の列名があります。",
    });
  }

  if (duplicateHeaders.length > 0) {
    errors.push({
      lineNumber: 1,
      message: `列名が重複しています: ${[...new Set(duplicateHeaders)].join(", ")}`,
    });
  }

  if (unknownHeaders.length > 0) {
    errors.push({
      lineNumber: 1,
      message: `未対応の列があります: ${unknownHeaders.join(", ")}`,
    });
  }

  return errors;
}

function parsePeriodEndDate(
  value: string,
  fiscalYear: number,
  errors: string[],
) {
  if (!value) {
    if (!Number.isInteger(fiscalYear)) {
      return null;
    }

    return new Date(Date.UTC(fiscalYear, 11, 31));
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    errors.push("periodEndDateはYYYY-MM-DD形式で入力してください。");
    return null;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    errors.push("periodEndDateを日付へ変換できません。");
    return null;
  }

  return date;
}

function parseCsv(csvText: string):
  | {
      records: Array<{ values: string[]; lineNumber: number }>;
      error?: never;
    }
  | { records: []; error: CsvImportError } {
  const records: Array<{ values: string[]; lineNumber: number }> = [];
  let record: string[] = [];
  let value = "";
  let inQuotes = false;
  let lineNumber = 1;
  let recordLineNumber = 1;

  for (let index = 0; index < csvText.length; index += 1) {
    const character = csvText[index];
    const nextCharacter = csvText[index + 1];

    if (inQuotes) {
      if (character === '"' && nextCharacter === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        inQuotes = false;
      } else {
        value += character;
        if (character === "\n") {
          lineNumber += 1;
        }
      }
      continue;
    }

    if (character === '"') {
      if (value.length > 0) {
        return {
          records: [],
          error: {
            lineNumber,
            message: "引用符の位置が不正です。",
          },
        };
      }
      inQuotes = true;
    } else if (character === ",") {
      record.push(value);
      value = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && nextCharacter === "\n") {
        index += 1;
      }
      record.push(value);
      records.push({ values: record, lineNumber: recordLineNumber });
      record = [];
      value = "";
      lineNumber += 1;
      recordLineNumber = lineNumber;
    } else {
      value += character;
    }
  }

  if (inQuotes) {
    return {
      records: [],
      error: {
        lineNumber: recordLineNumber,
        message: "引用符が閉じられていません。",
      },
    };
  }

  if (value.length > 0 || record.length > 0) {
    record.push(value);
    records.push({ values: record, lineNumber: recordLineNumber });
  }

  return { records };
}
