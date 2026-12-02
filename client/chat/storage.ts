'use client';

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { memoryStore, type OutboxStore, type QueuedMessage } from './send-queue';

/**
 * Offline drafts and the send queue live in IndexedDB (UF-02 R1 offline drafts) so they survive reloads
 * and going offline. If IndexedDB is unavailable (private mode, blocked storage) we fall back to memory
 * and the UI says so honestly — nothing pretends to be saved when it isn't.
 */
interface ChatDB extends DBSchema {
  outbox: { key: string; value: QueuedMessage };
  drafts: { key: string; value: { conversationId: string; text: string; updatedAt: number } };
}

let dbPromise: Promise<IDBPDatabase<ChatDB> | null> | null = null;

function open(): Promise<IDBPDatabase<ChatDB> | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  dbPromise ??= openDB<ChatDB>('nudge-chat', 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', { keyPath: 'clientMsgId' });
      if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts', { keyPath: 'conversationId' });
    },
  }).catch(() => null);
  return dbPromise;
}

export async function storageIsPersistent() {
  return (await open()) !== null;
}

const fallbackOutbox = memoryStore();
const fallbackDrafts = new Map<string, string>();

export const outboxStore: OutboxStore = {
  async all() {
    const db = await open();
    return db ? db.getAll('outbox') : fallbackOutbox.all();
  },
  async put(m) {
    const db = await open();
    if (db) await db.put('outbox', m);
    else await fallbackOutbox.put(m);
  },
  async delete(id) {
    const db = await open();
    if (db) await db.delete('outbox', id);
    else await fallbackOutbox.delete(id);
  },
};

export const drafts = {
  async get(conversationId: string): Promise<string> {
    const db = await open();
    if (!db) return fallbackDrafts.get(conversationId) ?? '';
    return (await db.get('drafts', conversationId))?.text ?? '';
  },
  async set(conversationId: string, text: string) {
    const db = await open();
    if (!db) {
      if (text) fallbackDrafts.set(conversationId, text);
      else fallbackDrafts.delete(conversationId);
      return;
    }
    if (text) await db.put('drafts', { conversationId, text, updatedAt: Date.now() });
    else await db.delete('drafts', conversationId);
  },
};
