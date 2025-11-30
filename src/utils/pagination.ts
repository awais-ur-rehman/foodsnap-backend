import { type PaginationMeta, type PaginatedResponse } from '../types';

export function createPaginatedResponse<T>(
  data: T[],
  page: number,
  limit: number,
  total: number
): PaginatedResponse<T> {
  const pages = Math.ceil(total / limit);

  const meta: PaginationMeta = {
    page,
    limit,
    total,
    pages,
  };

  return {
    meta,
    data,
  };
}

