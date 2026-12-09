// backend/src/class/utils/class-academic-helpers.ts

import { NotFoundException } from '@nestjs/common';
import { ObjectId } from 'mongodb';

export function toObjectId(id: string, label = 'Item'): ObjectId {
  if (!ObjectId.isValid(id) || String(id).length !== 24) {
    throw new NotFoundException(`${label} not found`);
  }

  return new ObjectId(id);
}

export function slugify(value: string): string {
  const slug = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  return slug || 'course';
}

// undefined = not provided, null / '' = clear, string = date.
export function parseDate(
  value: string | null | undefined,
): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function uniqueIds(ids: string[] | undefined): ObjectId[] {
  return Array.from(new Set(ids ?? [])).map((id) => new ObjectId(id));
}