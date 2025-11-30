import { type Request } from 'express';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface PaginatedResponse<T> {
  meta: PaginationMeta;
  data: T[];
}

export interface Nutrition {
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
}

export interface RecipeMeta {
  durationMs?: number;
  analysisModelVersion?: string;
}

export interface GeminiRecipeResponse {
  dishName: string;
  ingredients: string[];
  instructions: string[];
  nutrition: Nutrition;
  similarDishes: string[];
  confidence: number;
}

