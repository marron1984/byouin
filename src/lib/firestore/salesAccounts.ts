/**
 * 営業先データの Firestore 操作
 */

import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  writeBatch,
  Timestamp,
  QueryConstraint,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firebase/config';
import { SalesAccount, SalesAccountType, SalesAccountCSVRow } from '@/types/sales';

const COLLECTION_NAME = 'salesAccounts';

/**
 * 営業先一覧を取得
 */
export async function getSalesAccounts(
  tenantId: string,
  filters?: {
    type?: SalesAccountType;
    prefecture?: string;
  }
): Promise<SalesAccount[]> {
  const db = getFirestoreDb();
  const constraints: QueryConstraint[] = [where('tenantId', '==', tenantId)];

  if (filters?.type) {
    constraints.push(where('type', '==', filters.type));
  }

  if (filters?.prefecture) {
    constraints.push(where('prefecture', '==', filters.prefecture));
  }

  constraints.push(orderBy('createdAt', 'desc'));

  const q = query(collection(db, COLLECTION_NAME), ...constraints);
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate() || new Date(),
    updatedAt: doc.data().updatedAt?.toDate(),
  })) as SalesAccount[];
}

/**
 * 営業先を追加
 */
export async function addSalesAccount(
  account: Omit<SalesAccount, 'id' | 'createdAt'>
): Promise<string> {
  const db = getFirestoreDb();
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    ...account,
    createdAt: Timestamp.now(),
  });
  return docRef.id;
}

/**
 * 営業先を更新
 */
export async function updateSalesAccount(
  id: string,
  updates: Partial<SalesAccount>
): Promise<void> {
  const db = getFirestoreDb();
  const docRef = doc(db, COLLECTION_NAME, id);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: Timestamp.now(),
  });
}

/**
 * 営業先を削除
 */
export async function deleteSalesAccount(id: string): Promise<void> {
  const db = getFirestoreDb();
  const docRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(docRef);
}

/**
 * 重複チェック用：既存の name + address の組み合わせを取得
 */
export async function getExistingKeys(
  tenantId: string
): Promise<Set<string>> {
  const db = getFirestoreDb();
  const q = query(
    collection(db, COLLECTION_NAME),
    where('tenantId', '==', tenantId)
  );
  const snapshot = await getDocs(q);

  const keys = new Set<string>();
  snapshot.docs.forEach((doc) => {
    const data = doc.data();
    const key = `${data.name?.trim() || ''}|${data.address?.trim() || ''}`;
    keys.add(key);
  });

  return keys;
}

/**
 * CSVデータを一括インポート
 */
export async function batchImportSalesAccounts(
  tenantId: string,
  rows: SalesAccountCSVRow[],
  createdBy?: string,
  createdByName?: string
): Promise<{
  imported: number;
  skipped: number;
  duplicateKeys: string[];
}> {
  const db = getFirestoreDb();
  const existingKeys = await getExistingKeys(tenantId);

  const duplicateKeys: string[] = [];
  const newRows: SalesAccountCSVRow[] = [];

  // 重複チェック
  for (const row of rows) {
    const key = `${row.name.trim()}|${row.address.trim()}`;
    if (existingKeys.has(key)) {
      duplicateKeys.push(key);
    } else {
      newRows.push(row);
      existingKeys.add(key); // 今回インポート分も重複チェック対象に追加
    }
  }

  // バッチ書き込み（500件ずつ）
  const BATCH_SIZE = 500;
  let imported = 0;

  for (let i = 0; i < newRows.length; i += BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = newRows.slice(i, i + BATCH_SIZE);

    for (const row of chunk) {
      const docRef = doc(collection(db, COLLECTION_NAME));
      batch.set(docRef, {
        tenantId,
        name: row.name.trim(),
        type: row.type.trim(),
        phone: row.phone.trim() || null,
        fax: row.fax?.trim() || null,
        postalCode: row.postalCode?.trim() || null,
        prefecture: row.prefecture.trim() || null,
        city: row.city?.trim() || null,
        address: row.address.trim() || null,
        contactPerson: row.contactPerson?.trim() || null,
        contactPhone: row.contactPhone?.trim() || null,
        contactEmail: row.contactEmail?.trim() || null,
        bedCount: row.bedCount ? parseInt(row.bedCount, 10) : null,
        notes: row.notes?.trim() || null,
        totalDeals: 0,
        activeDeals: 0,
        completedDeals: 0,
        createdAt: Timestamp.now(),
        createdBy: createdBy || null,
        createdByName: createdByName || null,
      });
    }

    await batch.commit();
    imported += chunk.length;
  }

  return {
    imported,
    skipped: duplicateKeys.length,
    duplicateKeys,
  };
}
