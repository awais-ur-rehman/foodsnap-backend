import { z } from 'zod';

const isISODate = (val: string): boolean => {
  const date = new Date(val);
  return !isNaN(date.getTime()) && val === date.toISOString();
};

export const recipeQuerySchema = z.preprocess(
  (data) => {
    if (typeof data !== 'object' || data === null) return {};
    return data;
  },
  z
    .object({
      page: z
        .any()
        .optional()
        .transform((val) => {
          if (val === undefined || val === null) return 1;
          const parsed = parseInt(String(val), 10);
          return isNaN(parsed) ? 1 : parsed;
        })
        .pipe(z.number().min(1)),
      limit: z
        .any()
        .optional()
        .transform((val) => {
          if (val === undefined || val === null) return 10;
          const parsed = parseInt(String(val), 10);
          return isNaN(parsed) ? 10 : parsed;
        })
        .pipe(z.number().min(1).max(50)),
      dishName: z.any().optional().transform((val) => (val ? String(val) : undefined)),
      dateFrom: z
        .any()
        .optional()
        .refine((val) => !val || isISODate(String(val)), {
          message: 'dateFrom must be a valid ISO date string',
        })
        .transform((val) => (val ? String(val) : undefined)),
      dateTo: z
        .any()
        .optional()
        .refine((val) => !val || isISODate(String(val)), {
          message: 'dateTo must be a valid ISO date string',
        })
        .transform((val) => (val ? String(val) : undefined)),
      minConfidence: z
        .any()
        .optional()
        .transform((val) => {
          if (!val || val === undefined || val === null) return undefined;
          const parsed = parseFloat(String(val));
          return isNaN(parsed) ? undefined : parsed;
        })
        .pipe(z.number().min(0).max(1).optional()),
      isFavorite: z
        .any()
        .optional()
        .transform((val) => {
          if (val === undefined || val === null) return undefined;
          return String(val) === 'true';
        }),
      sortBy: z.enum(['createdAt', 'confidence']).optional(),
      sortOrder: z.enum(['desc', 'asc']).optional(),
    })
    .transform((data) => ({
      page: data.page || 1,
      limit: data.limit || 10,
      dishName: data.dishName,
      dateFrom: data.dateFrom,
      dateTo: data.dateTo,
      minConfidence: data.minConfidence,
      isFavorite: data.isFavorite,
      sortBy: data.sortBy || 'createdAt',
      sortOrder: data.sortOrder || 'desc',
    }))
);

export const favoriteUpdateSchema = z.object({
  isFavorite: z.boolean(),
});

export type RecipeQueryDTO = z.infer<typeof recipeQuerySchema>;
export type FavoriteUpdateDTO = z.infer<typeof favoriteUpdateSchema>;

