/**
 * CSV パーサー
 * 営業先データのCSVインポート処理
 */

import {
  SalesAccountCSVRow,
  CSVValidationError,
  CSVPreviewRow,
  SALES_ACCOUNT_TYPES,
  SalesAccountType,
} from '@/types/sales';

/**
 * CSVテキストをパースして行データの配列を返す
 */
export function parseCSV(csvText: string): SalesAccountCSVRow[] {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) {
    throw new Error('CSVファイルにはヘッダー行とデータ行が必要です');
  }

  const headers = parseCSVLine(lines[0]);
  const expectedHeaders = [
    'name',
    'type',
    'phone',
    'fax',
    'postalCode',
    'prefecture',
    'city',
    'address',
    'contactPerson',
    'contactPhone',
    'contactEmail',
    'bedCount',
    'notes',
  ];

  // ヘッダー検証
  const missingHeaders = expectedHeaders
    .slice(0, 3) // 最初の3つ（name, type, phone）は必須
    .filter((h) => !headers.includes(h));

  if (missingHeaders.length > 0) {
    throw new Error(`必須ヘッダーがありません: ${missingHeaders.join(', ')}`);
  }

  const rows: SalesAccountCSVRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCSVLine(line);
    const row: Record<string, string> = {};

    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });

    rows.push({
      name: row['name'] || '',
      type: row['type'] || '',
      phone: row['phone'] || '',
      fax: row['fax'] || '',
      postalCode: row['postalCode'] || '',
      prefecture: row['prefecture'] || '',
      city: row['city'] || '',
      address: row['address'] || '',
      contactPerson: row['contactPerson'] || '',
      contactPhone: row['contactPhone'] || '',
      contactEmail: row['contactEmail'] || '',
      bedCount: row['bedCount'] || '',
      notes: row['notes'] || '',
    });
  }

  return rows;
}

/**
 * CSV行をパースしてフィールド配列を返す（ダブルクォート対応）
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
  }

  result.push(current.trim());
  return result;
}

/**
 * 1行のバリデーションを行う
 */
export function validateRow(
  row: SalesAccountCSVRow,
  rowNumber: number
): CSVValidationError[] {
  const errors: CSVValidationError[] = [];

  // 必須チェック
  if (!row.name || row.name.trim() === '') {
    errors.push({
      row: rowNumber,
      field: 'name',
      message: '施設名は必須です',
    });
  }

  if (!row.type || row.type.trim() === '') {
    errors.push({
      row: rowNumber,
      field: 'type',
      message: 'タイプは必須です',
    });
  } else if (!SALES_ACCOUNT_TYPES.includes(row.type as SalesAccountType)) {
    errors.push({
      row: rowNumber,
      field: 'type',
      message: `タイプが不正な値です（${row.type}）。有効な値: ${SALES_ACCOUNT_TYPES.join(', ')}`,
    });
  }

  if (!row.phone || row.phone.trim() === '') {
    errors.push({
      row: rowNumber,
      field: 'phone',
      message: '電話番号は必須です',
    });
  } else if (!isValidPhoneNumber(row.phone)) {
    errors.push({
      row: rowNumber,
      field: 'phone',
      message: '電話番号の形式が不正です（半角数字とハイフンのみ）',
    });
  }

  if (!row.prefecture || row.prefecture.trim() === '') {
    errors.push({
      row: rowNumber,
      field: 'prefecture',
      message: '都道府県は必須です',
    });
  }

  if (!row.address || row.address.trim() === '') {
    errors.push({
      row: rowNumber,
      field: 'address',
      message: '住所は必須です',
    });
  }

  // 形式チェック（任意フィールド）
  if (row.fax && !isValidPhoneNumber(row.fax)) {
    errors.push({
      row: rowNumber,
      field: 'fax',
      message: 'FAX番号の形式が不正です（半角数字とハイフンのみ）',
    });
  }

  if (row.postalCode && !isValidPostalCode(row.postalCode)) {
    errors.push({
      row: rowNumber,
      field: 'postalCode',
      message: '郵便番号の形式が不正です（XXX-XXXX形式）',
    });
  }

  if (row.bedCount && !isValidBedCount(row.bedCount)) {
    errors.push({
      row: rowNumber,
      field: 'bedCount',
      message: '病床数/定員は0以上の整数で入力してください',
    });
  }

  if (row.contactEmail && !isValidEmail(row.contactEmail)) {
    errors.push({
      row: rowNumber,
      field: 'contactEmail',
      message: 'メールアドレスの形式が不正です',
    });
  }

  return errors;
}

/**
 * 電話番号の形式チェック
 */
function isValidPhoneNumber(phone: string): boolean {
  return /^[\d-]+$/.test(phone.trim());
}

/**
 * 郵便番号の形式チェック
 */
function isValidPostalCode(postalCode: string): boolean {
  return /^\d{3}-\d{4}$/.test(postalCode.trim());
}

/**
 * 病床数の形式チェック
 */
function isValidBedCount(bedCount: string): boolean {
  const num = parseInt(bedCount, 10);
  return !isNaN(num) && num >= 0;
}

/**
 * メールアドレスの形式チェック
 */
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * 全行のバリデーションを行う
 */
export function validateAllRows(
  rows: SalesAccountCSVRow[]
): CSVValidationError[] {
  const errors: CSVValidationError[] = [];

  rows.forEach((row, index) => {
    const rowErrors = validateRow(row, index + 2); // +2 はヘッダー行(1) + 0-indexedの補正
    errors.push(...rowErrors);
  });

  return errors;
}

/**
 * プレビュー用データを生成（最初のN件）
 */
export function generatePreview(
  rows: SalesAccountCSVRow[],
  limit: number = 5
): CSVPreviewRow[] {
  return rows.slice(0, limit).map((row, index) => {
    const rowErrors = validateRow(row, index + 2);
    return {
      rowNumber: index + 2,
      data: row,
      isValid: rowErrors.length === 0,
      errors: rowErrors.map((e) => e.message),
    };
  });
}

/**
 * CSVテンプレートのヘッダー行を生成
 */
export function generateCSVTemplate(): string {
  const headers = [
    'name',
    'type',
    'phone',
    'fax',
    'postalCode',
    'prefecture',
    'city',
    'address',
    'contactPerson',
    'contactPhone',
    'contactEmail',
    'bedCount',
    'notes',
  ];
  return headers.join(',');
}

/**
 * CSVテンプレート（サンプルデータ付き）を生成
 */
export function generateCSVTemplateWithSample(): string {
  const header = generateCSVTemplate();
  const sampleRows = [
    'name,type,phone,fax,postalCode,prefecture,city,address,contactPerson,contactPhone,contactEmail,bedCount,notes',
    '大阪大学医学部附属病院,MSW,06-6879-5111,06-6879-5112,565-0871,大阪府,吹田市,大阪府吹田市山田丘2-15,山田太郎,06-6879-5113,,1086,地域連携室直通',
    '大阪市立総合医療センター,MSW,06-6929-1221,06-6929-1091,534-0021,大阪府,都島区,大阪府大阪市都島区都島本通2-13-22,,,,,',
    '東大阪市地域包括支援センター,地域包括,072-988-6628,072-988-6671,578-0941,大阪府,東大阪市,大阪府東大阪市岩田町4-3-22-300,,,,,',
  ];

  return sampleRows.join('\n');
}

/**
 * 重複チェック用のキーを生成
 */
export function generateDuplicateKey(row: SalesAccountCSVRow): string {
  return `${row.name.trim()}|${row.address.trim()}`;
}
