export type CsvImportError = {
  lineNumber: number | null;
  message: string;
};

export type CsvImportState = {
  status: "idle" | "success" | "error";
  successCount: number;
  errors: CsvImportError[];
};

export const initialCsvImportState: CsvImportState = {
  status: "idle",
  successCount: 0,
  errors: [],
};
