'use client';

/**
 * 営業先CSVインポートモーダル
 */

import React, { useState, useCallback, useRef } from 'react';
import { parseCSV, generatePreview, validateAllRows } from '@/lib/sales/csvParser';
import { CSVPreviewRow, CSVImportResult, SalesAccountCSVRow } from '@/types/sales';

interface AccountImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: (result: CSVImportResult) => void;
  tenantId: string;
  createdBy?: string;
  createdByName?: string;
}

export default function AccountImportModal({
  isOpen,
  onClose,
  onImportComplete,
  tenantId,
  createdBy,
  createdByName,
}: AccountImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<CSVPreviewRow[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = event.target.files?.[0];
      if (!selectedFile) {
        setFile(null);
        setPreview([]);
        setTotalRows(0);
        setValidationErrors([]);
        return;
      }

      setFile(selectedFile);
      setValidationErrors([]);

      try {
        const text = await selectedFile.text();
        const rows = parseCSV(text);
        setTotalRows(rows.length);

        // プレビュー生成（最初の5件）
        const previewData = generatePreview(rows, 5);
        setPreview(previewData);

        // 全体のバリデーション
        const errors = validateAllRows(rows);
        if (errors.length > 0) {
          setValidationErrors(
            errors.slice(0, 10).map((e) => `行${e.row}: ${e.message}`)
          );
          if (errors.length > 10) {
            setValidationErrors((prev) => [
              ...prev,
              `...他${errors.length - 10}件のエラー`,
            ]);
          }
        }
      } catch (error) {
        setValidationErrors([
          error instanceof Error
            ? error.message
            : 'ファイルの読み込みに失敗しました',
        ]);
        setPreview([]);
        setTotalRows(0);
      }
    },
    []
  );

  const handleImport = useCallback(async () => {
    if (!file || validationErrors.length > 0) return;

    setIsLoading(true);
    setImportProgress(10);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('tenantId', tenantId);
      if (createdBy) formData.append('createdBy', createdBy);
      if (createdByName) formData.append('createdByName', createdByName);

      setImportProgress(30);

      const response = await fetch('/api/sales/accounts/import', {
        method: 'POST',
        body: formData,
      });

      setImportProgress(80);

      const result: CSVImportResult = await response.json();

      setImportProgress(100);

      onImportComplete(result);
      handleClose();
    } catch (error) {
      setValidationErrors([
        error instanceof Error
          ? error.message
          : 'インポート処理中にエラーが発生しました',
      ]);
    } finally {
      setIsLoading(false);
      setImportProgress(0);
    }
  }, [file, validationErrors, tenantId, createdBy, createdByName, onImportComplete]);

  const handleClose = useCallback(() => {
    setFile(null);
    setPreview([]);
    setTotalRows(0);
    setValidationErrors([]);
    setIsLoading(false);
    setImportProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onClose();
  }, [onClose]);

  const handleDownloadTemplate = useCallback(() => {
    window.location.href = '/api/sales/accounts/import';
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">CSVインポート</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-500"
            disabled={isLoading}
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
        <div className="px-6 py-4 overflow-y-auto max-h-[calc(90vh-140px)]">
          {/* テンプレートダウンロード */}
          <button
            onClick={handleDownloadTemplate}
            className="text-blue-600 hover:text-blue-800 text-sm mb-4 flex items-center gap-1"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            CSVテンプレートをダウンロード
          </button>

          {/* ファイル選択 */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ファイルを選択
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              disabled={isLoading}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {/* バリデーションエラー */}
          {validationErrors.length > 0 && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm font-medium text-red-800 mb-1">
                エラーが検出されました:
              </p>
              <ul className="text-sm text-red-700 list-disc list-inside">
                {validationErrors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          {/* プレビュー */}
          {preview.length > 0 && validationErrors.length === 0 && (
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">
                プレビュー（最初の5件）
              </p>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        施設名
                      </th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        タイプ
                      </th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        電話番号
                      </th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                        都道府県
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {preview.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={row.isValid ? '' : 'bg-red-50'}
                      >
                        <td className="px-3 py-2 whitespace-nowrap">
                          {row.data.name}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {row.data.type}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {row.data.phone}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {row.data.prefecture}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-gray-500 mt-2">
                全{totalRows}件をインポートします
              </p>
            </div>
          )}

          {/* 進捗バー */}
          {isLoading && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-700">インポート中...</span>
                <span className="text-sm text-gray-500">{importProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${importProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* フッター */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
          >
            キャンセル
          </button>
          <button
            onClick={handleImport}
            disabled={!file || validationErrors.length > 0 || isLoading}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'インポート中...' : 'インポート実行'}
          </button>
        </div>
      </div>
    </div>
  );
}
