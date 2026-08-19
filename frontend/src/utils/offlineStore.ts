export interface OfflinePendingRecord {
  id: string;
  type: 'MILK' | 'FEED' | 'HEALTH';
  data: any;
  createdAt: string;
}

const STORAGE_KEY = 'dairy_farm_offline_pending_records';

export const offlineStore = {
  getPendingRecords: (): OfflinePendingRecord[] => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  addPendingRecord: (type: 'MILK' | 'FEED' | 'HEALTH', data: any): OfflinePendingRecord => {
    const records = offlineStore.getPendingRecords();
    const newRecord: OfflinePendingRecord = {
      id: `offline-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      type,
      data,
      createdAt: new Date().toISOString(),
    };
    records.push(newRecord);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    return newRecord;
  },

  removePendingRecord: (id: string) => {
    const records = offlineStore.getPendingRecords().filter((r) => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  },

  clearAll: () => {
    localStorage.removeItem(STORAGE_KEY);
  },
};
