import { type NextFunction, type Response } from 'express';
import { Types } from 'mongoose';
import { CloudinaryService } from '../services/cloudinary.service';
import { GeminiService } from '../services/gemini.service';
import { RecipeService } from '../services/recipe.service';
import { type AuthenticatedRequest } from '../types';
import { type RecipeQueryDTO } from '../validators/recipe.validator';
import { AppError } from '../utils/errors';
import { createPaginatedResponse } from '../utils/pagination';

export class RecipeController {
  static async analyze(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Unauthorized', 401);
      }

      const file = req.file;
      if (!file) {
        throw new AppError('Image file is required', 400);
      }

      const uploadResult = await CloudinaryService.uploadImage(file.buffer);
      const imageUrl = uploadResult.url;
      const imagePublicId = uploadResult.publicId;

      const analysisStartTime = Date.now();
      let geminiResult;
      try {
        geminiResult = await GeminiService.analyzeFoodImage(imageUrl, {
          language: req.body.language,
        });
      } catch (error) {
        await CloudinaryService.deleteImage(imagePublicId);
        throw new AppError(
          `AI service error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          502
        );
      }
      const analysisDurationMs = Date.now() - analysisStartTime;

      const recipe = await RecipeService.createRecipe({
        userId: req.user.id,
        imageUrl,
        imagePublicId,
        dishName: geminiResult.dishName,
        ingredients: geminiResult.ingredients,
        instructions: geminiResult.instructions,
        nutrition: geminiResult.nutrition,
        similarDishes: geminiResult.similarDishes,
        confidence: geminiResult.confidence,
        meta: {
          durationMs: analysisDurationMs,
          analysisModelVersion: 'gemini-2.5-flash',
        },
      });

      res.status(201).json({
        recipeId: recipe._id.toString(),
        dishName: recipe.dishName,
        imageUrl: recipe.imageUrl,
        ingredients: recipe.ingredients,
        instructions: recipe.instructions,
        nutrition: recipe.nutrition,
        similarDishes: recipe.similarDishes,
        confidence: recipe.confidence,
        createdAt: recipe.createdAt.toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  static async getRecent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Unauthorized', 401);
      }

      const query = req.query as unknown as RecipeQueryDTO;
      const { recipes, total } = await RecipeService.getRecipes(req.user.id, query);

      const page = query.page || 1;
      const limit = query.limit || 10;

      const response = createPaginatedResponse(
        recipes.map((recipe) => ({
          recipeId: recipe._id.toString(),
          dishName: recipe.dishName,
          imageUrl: recipe.imageUrl,
          createdAt: recipe.createdAt.toISOString(),
          confidence: recipe.confidence,
          isFavorite: recipe.isFavorite,
        })),
        page,
        limit,
        total
      );

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Unauthorized', 401);
      }

      const { id } = req.params;

      if (!Types.ObjectId.isValid(id)) {
        throw new AppError('Invalid recipe ID format', 400);
      }

      const recipe = await RecipeService.getRecipeById(req.user.id, id);

      if (!recipe) {
        throw new AppError('Recipe not found', 404);
      }

      res.status(200).json({
        id: recipe._id.toString(),
        dishName: recipe.dishName,
        imageUrl: recipe.imageUrl,
        ingredients: recipe.ingredients,
        instructions: recipe.instructions,
        nutrition: recipe.nutrition,
        similarDishes: recipe.similarDishes,
        meta: recipe.meta,
        createdAt: recipe.createdAt.toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateFavorite(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Unauthorized', 401);
      }

      const { id } = req.params;

      if (!Types.ObjectId.isValid(id)) {
        throw new AppError('Invalid recipe ID format', 400);
      }

      const { isFavorite } = req.body;

      const recipe = await RecipeService.updateFavorite(req.user.id, id, isFavorite);

      if (!recipe) {
        throw new AppError('Recipe not found', 404);
      }

      res.status(200).json({
        id: recipe._id.toString(),
        isFavorite: recipe.isFavorite,
      });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Unauthorized', 401);
      }

      const { id } = req.params;

      if (!Types.ObjectId.isValid(id)) {
        throw new AppError('Invalid recipe ID format', 400);
      }

      const recipe = await RecipeService.deleteRecipe(req.user.id, id);

      if (!recipe) {
        throw new AppError('Recipe not found', 404);
      }

      await CloudinaryService.deleteImage(recipe.imagePublicId);

      res.status(200).json({
        message: 'Recipe deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}

