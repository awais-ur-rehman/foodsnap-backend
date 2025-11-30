import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env';
import { type GeminiRecipeResponse } from '../types';
import { logger } from '../utils/logger';

const PROMPT_TEMPLATE = `You are an expert recipe and food recognition assistant. Analyze the image at the provided URL and return ONLY valid JSON with the following structure:
{
  "dishName": "string (name of the dish)",
  "ingredients": ["string array of ingredients"],
  "instructions": ["string array of cooking steps, keep each step concise"],
  "nutrition": {
    "calories": number or null,
    "protein": number or null (in grams),
    "carbs": number or null (in grams),
    "fat": number or null (in grams)
  },
  "similarDishes": ["string array of similar dish names"],
  "confidence": number between 0 and 1
}

Respond with JSON only, no markdown, no explanations.`;

export class GeminiService {
  private static genAI: GoogleGenerativeAI;
  private static model: any;
  private static readonly MODEL_NAMES = [
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-1.5-flash',
  ];
  private static currentModelIndex = 0;

  static initialize(modelName?: string): void {
    this.genAI = new GoogleGenerativeAI(env.geminiApiKey);
    const model = modelName || this.MODEL_NAMES[this.currentModelIndex];
    this.model = this.genAI.getGenerativeModel({ model });
    logger.info(`Initialized Gemini with model: ${model}`);
  }

  static async analyzeFoodImage(
    imageUrl: string,
    context?: { language?: string }
  ): Promise<GeminiRecipeResponse> {
    if (!this.model) {
      this.initialize();
    }

    const startTime = Date.now();
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const prompt = context?.language
          ? `${PROMPT_TEMPLATE}\n\nNote: Respond in ${context.language} language.`
          : PROMPT_TEMPLATE;

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);

        let imageResponse;
        try {
          imageResponse = await fetch(imageUrl, { signal: controller.signal });
          clearTimeout(timeoutId);
        } catch (error) {
          clearTimeout(timeoutId);
          throw new Error(`Failed to fetch image: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }

        if (!imageResponse.ok) {
          throw new Error(`Failed to fetch image: ${imageResponse.status} ${imageResponse.statusText}`);
        }

        const imageBuffer = await imageResponse.arrayBuffer();
        const imageBase64 = Buffer.from(imageBuffer).toString('base64');
        const mimeType = imageResponse.headers.get('content-type') || 'image/jpeg';

        const result = await this.model.generateContent([
          prompt,
          {
            inlineData: {
              data: imageBase64,
              mimeType,
            },
          },
        ]);

        const response = await result.response;
        const text = response.text();

        let jsonText = text.trim();
        if (jsonText.startsWith('```json')) {
          jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
        } else if (jsonText.startsWith('```')) {
          jsonText = jsonText.replace(/^```\s*/, '').replace(/\s*```$/, '');
        }

        const parsed = JSON.parse(jsonText) as GeminiRecipeResponse;
        const durationMs = Date.now() - startTime;
        const validated = this.validateResponse(parsed);

        logger.info(`Gemini analysis completed in ${durationMs}ms using model ${this.MODEL_NAMES[this.currentModelIndex]}`);
        return validated;
      } catch (error) {
        lastError = error as Error;
        const errorMessage = error instanceof Error ? error.message : String(error);
        logger.warn({
          attempt,
          model: this.MODEL_NAMES[this.currentModelIndex],
          error: errorMessage
        }, 'Gemini attempt failed');

        if (errorMessage.includes('404') || errorMessage.includes('not found') || errorMessage.includes('not supported')) {
          if (this.currentModelIndex < this.MODEL_NAMES.length - 1) {
            this.currentModelIndex++;
            logger.info(`Trying fallback model: ${this.MODEL_NAMES[this.currentModelIndex]}`);
            this.initialize(this.MODEL_NAMES[this.currentModelIndex]);
            continue;
          }
        }

        if (attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        }
      }
    }

    logger.error({ error: lastError }, 'Gemini analysis failed after retries');
    throw new Error(`AI service error: ${lastError?.message || 'Unknown error'}`);
  }

  private static validateResponse(data: any): GeminiRecipeResponse {
    const defaultResponse: GeminiRecipeResponse = {
      dishName: data.dishName || 'Unknown Dish',
      ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
      instructions: Array.isArray(data.instructions) ? data.instructions : [],
      nutrition: {
        calories: typeof data.nutrition?.calories === 'number' ? data.nutrition.calories : null,
        protein: typeof data.nutrition?.protein === 'number' ? data.nutrition.protein : null,
        carbs: typeof data.nutrition?.carbs === 'number' ? data.nutrition.carbs : null,
        fat: typeof data.nutrition?.fat === 'number' ? data.nutrition.fat : null,
      },
      similarDishes: Array.isArray(data.similarDishes) ? data.similarDishes : [],
      confidence: typeof data.confidence === 'number' && data.confidence >= 0 && data.confidence <= 1
        ? data.confidence
        : 0.5,
    };

    return defaultResponse;
  }
}

