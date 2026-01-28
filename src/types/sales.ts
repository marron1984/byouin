/**
 * 営業先管理の型定義
 * AA-HUB 営業OS
 */

/**
 * 営業先タイプ
 * - MSW: 病院の地域連携室（Medical Social Worker）
 * - 仲介会社: 紹介会社
 * - ケアマネ: 居宅介護支援事業所
 * - 地域包括: 地域包括支援センター
 * - 老健: 介護老人保健施設
 * - 特養: 特別養護老人ホーム
 * - その他: その他
 */
export type SalesAccountType =
  | 'MSW'
  | '仲介会社'
  | 'ケアマネ'
  | '地域包括'
  | '老健'
  | '特養'
  | 'その他';

/**
 * 営業先タイプ一覧（UI表示用）
 */
export const SALES_ACCOUNT_TYPES: SalesAccountType[] = [
  'MSW',
  '仲介会社',
  'ケアマネ',
  '地域包括',
  '老健',
  '特養',
  'その他',
];

/**
 * 営業先タイプの表示名
 */
export const SALES_ACCOUNT_TYPE_LABELS: Record<SalesAccountType, string> = {
  MSW: '病院（地域連携室）',
  仲介会社: '紹介会社',
  ケアマネ: '居宅介護支援事業所',
  地域包括: '地域包括支援センター',
  老健: '介護老人保健施設',
  特養: '特別養護老人ホーム',
  その他: 'その他',
};

/**
 * 対象都道府県（近畿2府4県）
 */
export const PREFECTURES = [
  '大阪府',
  '京都府',
  '兵庫県',
  '奈良県',
  '滋賀県',
  '和歌山県',
] as const;

export type Prefecture = (typeof PREFECTURES)[number];

/**
 * 営業先情報
 */
export interface SalesAccount {
  id: string;
  tenantId: string;

  // 基本情報
  name: string; // 施設名
  type: SalesAccountType; // タイプ
  phone?: string; // 電話番号
  fax?: string; // FAX番号
  email?: string; // メールアドレス

  // 住所情報
  postalCode?: string; // 郵便番号
  prefecture?: string; // 都道府県
  city?: string; // 市区町村
  address?: string; // 住所（全体）

  // 施設情報
  bedCount?: number; // 病床数/定員

  // 担当者情報（先方）
  contactPerson?: string; // 担当者名
  contactPhone?: string; // 担当者電話
  contactEmail?: string; // 担当者メール

  // 自社担当
  assignedToId?: string;
  assignedToName?: string;

  // メモ
  notes?: string;

  // 統計（自動更新）
  totalDeals?: number;
  activeDeals?: number;
  completedDeals?: number;

  // メタ
  createdAt: Date;
  updatedAt?: Date;
  createdBy?: string;
  createdByName?: string;
}

/**
 * CSVインポート用の行データ
 */
export interface SalesAccountCSVRow {
  name: string;
  type: string;
  phone: string;
  fax?: string;
  postalCode?: string;
  prefecture: string;
  city?: string;
  address: string;
  contactPerson?: string;
  contactPhone?: string;
  contactEmail?: string;
  bedCount?: string;
  notes?: string;
}

/**
 * CSVインポートのバリデーションエラー
 */
export interface CSVValidationError {
  row: number;
  field: string;
  message: string;
}

/**
 * CSVインポートの結果
 */
export interface CSVImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  errors: CSVValidationError[];
}

/**
 * CSVインポートのプレビュー行
 */
export interface CSVPreviewRow {
  rowNumber: number;
  data: SalesAccountCSVRow;
  isValid: boolean;
  errors: string[];
}
