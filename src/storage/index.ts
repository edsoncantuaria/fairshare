import { MemoryRepository } from './memoryRepository';
import type { Repository } from './types';

let repoPromise: Promise<Repository> | null = null;

export async function getRepository(): Promise<Repository> {
  if (repoPromise) return repoPromise;
  repoPromise = createRepository();
  return repoPromise;
}

async function createRepository(): Promise<Repository> {
  try {
    const SQLite = require('expo-sqlite') as typeof import('expo-sqlite');
    const db = await SQLite.openDatabaseAsync('fairshare.db');
    const { SqliteRepository } = await import('./sqliteRepository');
    const repo = new SqliteRepository(db);
    await repo.init();
    return repo;
  } catch (e) {
    console.warn('SQLite unavailable, using in-memory repository', e);
    return new MemoryRepository();
  }
}

export function resetRepositoryForTests(): void {
  repoPromise = null;
}
