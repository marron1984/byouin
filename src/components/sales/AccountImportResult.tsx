'use client';

/**
 * 営業先CSVインポート結果表示コンポーネント
 */

import React, { useCallback } from 'react';
import { CSVImportResult } from '@/types/sales';

interface AccountImportResultProps {
  isOpen: boolean;
  onClose: () => void;
  result: CSVImportResult | null;
}

export default function AccountImportResult({
  isOpen,
  onClose,
  result,
}: AccountImportResultProps) {
  const handleDownloadErrors = useCallback(() => {
    if (!result || result.errors.length === 0) return;

    const errorLines = [
      '行番号,フィールド,エラー内容',
      ...result.errors.map(
        (e) => `${e.row},"${e.field}","${e.message.replace(/"/g, '""')}"`
      ),
    ];

    const blob = new Blob([errorLines.join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'import_errors.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [result]);

  if (!isOpen || !result) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">
            インポート{result.success ? '完了' : 'エラー'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* コンテンツ */}
        <div className="px-6 py-4">
          {/* サマリー */}
          <div className="space-y-3 mb-4">
            {/* 成功件数 */}
            <div className="flex items-center gap-2">
              <svg
                className="w-5 h-5 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span className="text-gray-700">
                成功: <strong className="text-green-600">{result.imported}件</strong>
              </span>
            </div>

            {/* スキップ件数 */}
            {result.skipped > 0 && (
              <div className="flex items-center gap-2">
                <svg
                  className="w-5 h-5 text-yellow-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <span className="text-gray-700">
                  スキップ（重複）: <strong className="text-yellow-600">{result.skipped}件</strong>
                </span>
              </div>
            )}

            {/* エラー件数 */}
            {result.errors.length > 0 && (
              <div className="flex items-center gap-2">
                <svg
                  className="w-5 h-5 text-red-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
                <span className="text-gray-700">
                  エラー: <strong className="text-red-600">{result.errors.length}件</strong>
                </span>
              </div>
            )}
          </div>

          {/* エラー詳細 */}
          {result.errors.length > 0 && (
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">
                エラー詳細:
              </p>
              <div className="bg-red-50 border border-red-200 rounded-md p-3 max-h-40 overflow-y-auto">
                <ul className="text-sm text-red-700 space-y-1">
                  {result.errors.slice(0, 10).map((error, index) => (
                    <li key={index}>
                      行{error.row}: {error.message}
                    </li>
                  ))}
                  {result.errors.length > 10 && (
                    <li className="text-red-500">
                      ...他{result.errors.length - 10}件のエラー
                    </li>
                  )}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* フッター */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50">
          {result.errors.length > 0 && (
            <button
              onClick={handleDownloadErrors}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              エラーCSVダウンロード
            </button>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
