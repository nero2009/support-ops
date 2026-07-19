import { ValidationError } from '../errors';
import * as categoryRepository from '../repositories/categoryRepository';

export function listCategories() {
  return categoryRepository.listCategories();
}

export async function createCategory(name: unknown) {
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new ValidationError('name is required');
  }

  const trimmed = name.trim().toLowerCase().replace(/\s+/g, '_');

  if (!/^[a-z0-9_]+$/.test(trimmed)) {
    throw new ValidationError('name may only contain letters, numbers, and underscores');
  }

  return categoryRepository.createCategory(trimmed);
}
