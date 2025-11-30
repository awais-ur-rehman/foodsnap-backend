import { Types } from 'mongoose';
import { Recipe, type IRecipe } from '../models/Recipe';
import { type RecipeQueryDTO } from '../validators/recipe.validator';
import { logger } from '../utils/logger';

export interface CreateRecipePayload {
  userId: string;
  imageUrl: string;
  imagePublicId: string;
  dishName?: string;
  ingredients: string[];
  instructions: string[];
  nutrition: {
    calories?: number | null;
    protein?: number | null;
    carbs?: number | null;
    fat?: number | null;
  };
  similarDishes: string[];
  confidence?: number;
  meta?: {
    durationMs?: number;
    analysisModelVersion?: string;
  };
}

export class RecipeService {
  static async createRecipe(payload: CreateRecipePayload): Promise<IRecipe> {
    const recipe = new Recipe({
      userId: new Types.ObjectId(payload.userId),
      imageUrl: payload.imageUrl,
      imagePublicId: payload.imagePublicId,
      dishName: payload.dishName,
      ingredients: payload.ingredients,
      instructions: payload.instructions,
      nutrition: payload.nutrition,
      similarDishes: payload.similarDishes,
      confidence: payload.confidence,
      meta: payload.meta,
    });

    await recipe.save();
    logger.info(`Recipe created: ${recipe._id} for user: ${payload.userId}`);
    return recipe;
  }

  static async getRecipes(
    userId: string,
    filters: RecipeQueryDTO
  ): Promise<{ recipes: IRecipe[]; total: number }> {
    try {
      const query: any = { userId: new Types.ObjectId(userId) };

      if (filters.dishName) {
        query.dishName = { $regex: filters.dishName, $options: 'i' };
      }

      if (filters.dateFrom || filters.dateTo) {
        query.createdAt = {};
        if (filters.dateFrom) {
          query.createdAt.$gte = new Date(filters.dateFrom);
        }
        if (filters.dateTo) {
          query.createdAt.$lte = new Date(filters.dateTo);
        }
      }

      if (filters.minConfidence !== undefined && filters.minConfidence !== null) {
        query.confidence = { $gte: filters.minConfidence };
      }

      if (filters.isFavorite !== undefined && filters.isFavorite !== null) {
        query.isFavorite = filters.isFavorite;
      }

      const sortField = filters.sortBy || 'createdAt';
      const sortOrder = filters.sortOrder === 'asc' ? 1 : -1;
      const sort: any = { [sortField]: sortOrder };

      const page = filters.page || 1;
      const limit = filters.limit || 10;
      const skip = (page - 1) * limit;

      const [recipes, total] = await Promise.all([
        Recipe.find(query).sort(sort).skip(skip).limit(limit).lean(),
        Recipe.countDocuments(query),
      ]);

      return { recipes: recipes as unknown as IRecipe[], total };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      logger.error({ 
        error: errorMessage, 
        stack: errorStack,
        userId, 
        filters 
      }, 'Error fetching recipes');
      throw error;
    }
  }

  static async getRecipeById(userId: string, recipeId: string): Promise<IRecipe | null> {
    try {
      const recipe = await Recipe.findOne({
        _id: new Types.ObjectId(recipeId),
        userId: new Types.ObjectId(userId),
      });

      return recipe;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      logger.error({ 
        error: errorMessage,
        stack: errorStack,
        userId, 
        recipeId 
      }, 'Error fetching recipe by ID');
      return null;
    }
  }

  static async updateFavorite(
    userId: string,
    recipeId: string,
    isFavorite: boolean
  ): Promise<IRecipe | null> {
    try {
      const recipe = await Recipe.findOneAndUpdate(
        {
          _id: new Types.ObjectId(recipeId),
          userId: new Types.ObjectId(userId),
        },
        { isFavorite },
        { new: true }
      );

      return recipe;
    } catch (error) {
      logger.error({ error, userId, recipeId }, 'Error updating favorite');
      return null;
    }
  }

  static async deleteRecipe(userId: string, recipeId: string): Promise<IRecipe | null> {
    try {
      const recipe = await Recipe.findOneAndDelete({
        _id: new Types.ObjectId(recipeId),
        userId: new Types.ObjectId(userId),
      });

      return recipe;
    } catch (error) {
      logger.error({ error, userId, recipeId }, 'Error deleting recipe');
      return null;
    }
  }
}

