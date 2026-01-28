/**
 * 営業先CSVインポートAPI
 * POST /api/sales/accounts/import
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  parseCSV,
  validateAllRows,
  generateDuplicateKey,
} from '@/lib/sales/csvParser';
import { batchImportSalesAccounts } from '@/lib/firestore/salesAccounts';
import { CSVImportResult, SalesAccountCSVRow } from '@/types/sales';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const tenantId = formData.get('tenantId') as string | null;
    const createdBy = formData.get('createdBy') as string | null;
    const createdByName = formData.get('createdByName') as string | null;

    // バリデーション
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'ファイルが選択されていません' },
        { status: 400 }
      );
    }

    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: 'テナントIDが指定されていません' },
        { status: 400 }
      );
    }

    // ファイル読み込み
    const text = await file.text();

    // CSVパース
    let rows: SalesAccountCSVRow[];
    try {
      rows = parseCSV(text);
    } catch (error) {
      return NextResponse.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : 'CSVファイルの解析に失敗しました',
        },
        { status: 400 }
      );
    }

    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'CSVファイルにデータがありません' },
        { status: 400 }
      );
    }

    // バリデーション
    const validationErrors = validateAllRows(rows);

    if (validationErrors.length > 0) {
      const result: CSVImportResult = {
        success: false,
        imported: 0,
        skipped: 0,
        errors: validationErrors,
      };
      return NextResponse.json(result, { status: 400 });
    }

    // CSVファイル内での重複チェック
    const seenKeys = new Set<string>();
    const duplicateInFile: number[] = [];
    const uniqueRows: SalesAccountCSVRow[] = [];

    rows.forEach((row, index) => {
      const key = generateDuplicateKey(row);
      if (seenKeys.has(key)) {
        duplicateInFile.push(index + 2); // ヘッダー行 + 0-indexed補正
      } else {
        seenKeys.add(key);
        uniqueRows.push(row);
      }
    });

    // Firestoreにインポート
    const importResult = await batchImportSalesAccounts(
      tenantId,
      uniqueRows,
      createdBy || undefined,
      createdByName || undefined
    );

    const result: CSVImportResult = {
      success: true,
      imported: importResult.imported,
      skipped: importResult.skipped + duplicateInFile.length,
      errors: duplicateInFile.map((row) => ({
        row,
        field: '',
        message: 'CSVファイル内で重複しています',
      })),
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('CSVインポートエラー:', error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'インポート処理中にエラーが発生しました',
      },
      { status: 500 }
    );
  }
}

/**
 * CSVプレビューAPI
 * POST /api/sales/accounts/import?preview=true
 */
export async function GET(request: NextRequest) {
  // テンプレートダウンロード用
  const template = `name,type,phone,fax,postalCode,prefecture,city,address,contactPerson,contactPhone,contactEmail,bedCount,notes
大阪大学医学部附属病院,MSW,06-6879-5111,06-6879-5112,565-0871,大阪府,吹田市,大阪府吹田市山田丘2-15,山田太郎,06-6879-5113,,1086,地域連携室直通
大阪市立総合医療センター,MSW,06-6929-1221,06-6929-1091,534-0021,大阪府,都島区,大阪府大阪市都島区都島本通2-13-22,,,,,
東大阪市地域包括支援センター,地域包括,072-988-6628,072-988-6671,578-0941,大阪府,東大阪市,大阪府東大阪市岩田町4-3-22-300,,,,,`;

  return new NextResponse(template, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition':
        'attachment; filename="sales_accounts_template.csv"',
    },
  });
}
