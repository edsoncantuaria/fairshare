import { MemoryRepository } from './memoryRepository';
import type { Repository } from './types';

let repo: Repository | null = null;

export async function getRepository(): Promise<Repository> {
  if (repo) return repo;
  repo = new MemoryRepository();
  return repo;
}

export function resetRepositoryForTests(): void {
  repo = null;
}
