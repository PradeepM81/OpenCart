import fs from 'fs';
import { parse } from 'csv-parse/sync';
import XLSX from 'xlsx';

export class DataProvider {
  static readJson(filePath: string) {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content, (_key, value: unknown) =>
      typeof value === 'string' ? this.resolveEnvironmentPlaceholders(value) : value);
  }

  static readCsv(filePath: string) {
    const content = fs.readFileSync(filePath);
    const rows = parse<Record<string, string>>(content, {
      columns: true,
      skip_empty_lines: true,
    });
    return rows.map((row: Record<string, string>) => {
      for (const [key, value] of Object.entries(row)) {
        row[key] = this.resolveEnvironmentPlaceholders(value);
      }
      return row;
    });
  }

  static readExcel(filePath: string) {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1 });
    return rows.map((row: unknown[]) => row.map(value =>
      typeof value === 'string' ? this.resolveEnvironmentPlaceholders(value) : value));
  }

  private static resolveEnvironmentPlaceholders(value: string): string {
    return value.replace(/\$\{([A-Z_][A-Z0-9_]*)\}/g, (_placeholder, name: string) => {
      const environmentValue = process.env[name];
      if (!environmentValue) {
        throw new Error(`${name} must be set to resolve test data.`);
      }
      return environmentValue;
    });
  }
}