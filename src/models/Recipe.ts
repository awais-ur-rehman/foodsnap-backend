import mongoose, { type Document, type Model, type Types } from 'mongoose';

export interface INutrition {
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
}

export interface IRecipeMeta {
  durationMs?: number;
  analysisModelVersion?: string;
}

export interface IRecipe extends Document {
  userId: Types.ObjectId;
  imageUrl: string;
  imagePublicId: string;
  dishName?: string;
  ingredients: string[];
  instructions: string[];
  nutrition: INutrition;
  similarDishes: string[];
  confidence?: number;
  meta?: IRecipeMeta;
  isFavorite: boolean;
  createdAt: Date;
}

const nutritionSchema = new mongoose.Schema<INutrition>(
  {
    calories: { type: Number, default: null },
    protein: { type: Number, default: null },
    carbs: { type: Number, default: null },
    fat: { type: Number, default: null },
  },
  { _id: false }
);

const recipeMetaSchema = new mongoose.Schema<IRecipeMeta>(
  {
    durationMs: { type: Number },
    analysisModelVersion: { type: String },
  },
  { _id: false }
);

const recipeSchema = new mongoose.Schema<IRecipe>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    imageUrl: {
      type: String,
      required: true,
    },
    imagePublicId: {
      type: String,
      required: true,
    },
    dishName: {
      type: String,
      index: true,
    },
    ingredients: {
      type: [String],
      default: [],
    },
    instructions: {
      type: [String],
      default: [],
    },
    nutrition: {
      type: nutritionSchema,
      default: {},
    },
    similarDishes: {
      type: [String],
      default: [],
    },
    confidence: {
      type: Number,
    },
    meta: {
      type: recipeMetaSchema,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'recipes',
  }
);

recipeSchema.index({ userId: 1, createdAt: -1 });
recipeSchema.index({ dishName: 'text', ingredients: 'text' });

export const Recipe: Model<IRecipe> = mongoose.model<IRecipe>('Recipe', recipeSchema);

