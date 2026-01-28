'use client';

/**
 * 営業先一覧ページ
 * /sales/accounts
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  SalesAccount,
  SalesAccountType,
  SALES_ACCOUNT_TYPES,
  SALES_ACCOUNT_TYPE_LABELS,
  PREFECTURES,
  CSVImportResult,
} from '@/types/sales';
import { getSalesAccounts } from '@/lib/firestore/salesAccounts';
import AccountImportModal from '@/components/sales/AccountImportModal';
import AccountImportResult from '@/components/sales/AccountImportResult';

// デモ用のテナントID（実際の実装ではログインユーザーから取得）
const DEMO_TENANT_ID = 'demo-tenant';

export default function SalesAccountsPage() {
  const [accounts, setAccounts] = useState<SalesAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<SalesAccountType | ''>('');
  const [prefectureFilter, setPrefectureFilter] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  const [importResult, setImportResult] = useState<CSVImportResult | null>(null);

  // データ取得
  const fetchAccounts = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getSalesAccounts(DEMO_TENANT_ID, {
        type: typeFilter || undefined,
        prefecture: prefectureFilter || undefined,
      });
      setAccounts(data);
    } catch (error) {
      console.error('営業先データの取得に失敗しました:', error);
    } finally {
      setIsLoading(false);
    }
  }, [typeFilter, prefectureFilter]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  // 検索フィルター
  const filteredAccounts = accounts.filter((account) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      account.name.toLowerCase().includes(query) ||
      account.address?.toLowerCase().includes(query) ||
      account.phone?.includes(query) ||
      account.contactPerson?.toLowerCase().includes(query)
    );
  });

  // インポート完了ハンドラー
  const handleImportComplete = useCallback((result: CSVImportResult) => {
    setImportResult(result);
    setIsResultModalOpen(true);
    // データを再取得
    fetchAccounts();
  }, [fetchAccounts]);

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ヘッダー */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">営業先一覧</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <svg
                className="-ml-1 mr-2 h-5 w-5 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
              </svg>
              CSVインポート
            </button>
            <button className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
              <svg
                className="-ml-1 mr-2 h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              新規登録
            </button>
          </div>
        </div>

        {/* フィルター */}
        <div className="bg-white rounded-lg shadow mb-6 p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 検索 */}
            <div>
              <label
                htmlFor="search"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                検索
              </label>
              <input
                type="text"
                id="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="施設名、住所、電話番号..."
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>

            {/* タイプフィルター */}
            <div>
              <label
                htmlFor="type"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                タイプ
              </label>
              <select
                id="type"
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(e.target.value as SalesAccountType | '')
                }
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              >
                <option value="">すべて</option>
                {SALES_ACCOUNT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {SALES_ACCOUNT_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>

            {/* 都道府県フィルター */}
            <div>
              <label
                htmlFor="prefecture"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                都道府県
              </label>
              <select
                id="prefecture"
                value={prefectureFilter}
                onChange={(e) => setPrefectureFilter(e.target.value)}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              >
                <option value="">すべて</option>
                {PREFECTURES.map((pref) => (
                  <option key={pref} value={pref}>
                    {pref}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 一覧テーブル */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    施設名
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    タイプ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    電話番号
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    都道府県
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    住所
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    担当者
                  </th>
                  <th className="relative px-6 py-3">
                    <span className="sr-only">操作</span>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex items-center justify-center">
                        <svg
                          className="animate-spin h-8 w-8 text-blue-500"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                      </div>
                    </td>
                  </tr>
                ) : filteredAccounts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-gray-500"
                    >
                      {searchQuery || typeFilter || prefectureFilter
                        ? '条件に一致する営業先がありません'
                        : '営業先が登録されていません。CSVインポートまたは新規登録から追加してください。'}
                    </td>
                  </tr>
                ) : (
                  filteredAccounts.map((account) => (
                    <tr key={account.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {account.name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {SALES_ACCOUNT_TYPE_LABELS[account.type] || account.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {account.phone || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {account.prefecture || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                        {account.address || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {account.contactPerson || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button className="text-blue-600 hover:text-blue-900">
                          詳細
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* 件数表示 */}
          {!isLoading && (
            <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
              <p className="text-sm text-gray-500">
                全{filteredAccounts.length}件
                {(searchQuery || typeFilter || prefectureFilter) &&
                  ` / ${accounts.length}件中`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* インポートモーダル */}
      <AccountImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportComplete={handleImportComplete}
        tenantId={DEMO_TENANT_ID}
      />

      {/* 結果モーダル */}
      <AccountImportResult
        isOpen={isResultModalOpen}
        onClose={() => setIsResultModalOpen(false)}
        result={importResult}
      />
    </div>
  );
}
