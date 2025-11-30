import { Router } from 'express';
import { RecipeController } from '../controllers/recipe.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { uploadMiddleware } from '../middlewares/upload.middleware';
import { validate, validateQuery } from '../middlewares/validation.middleware';
import { favoriteUpdateSchema, recipeQuerySchema } from '../validators/recipe.validator';

const router = Router();

router.use(authMiddleware);

router.post(
  '/analyze',
  uploadMiddleware.single('image'),
  RecipeController.analyze
);

router.get('/recent', validateQuery(recipeQuerySchema), RecipeController.getRecent);

router.get('/:id', RecipeController.getById);

router.patch('/:id/favorite', validate(favoriteUpdateSchema), RecipeController.updateFavorite);

router.delete('/:id', RecipeController.delete);

export default router;

