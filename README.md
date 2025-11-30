# FoodSnap Backend

Backend API for FoodSnap: upload food photos, get AI-generated recipe & nutrition via Google Gemini, store user recipes, list/filter/paginate results.

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose)
- **Image Storage**: Cloudinary
- **AI**: Google Gemini API (multimodal)
- **Validation**: Zod
- **Authentication**: JWT (access tokens)
- **File Upload**: Multer (memory storage) → Cloudinary
- **Logging**: Pino
- **Rate Limiting**: express-rate-limit

## Prerequisites

- Node.js 18+ and npm/yarn
- MongoDB instance (local or Atlas)
- Cloudinary account
- Google Gemini API key

## Installation

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Create a `.env` file in the root directory with the following variables:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# MongoDB
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/foodsnap

# JWT Authentication
JWT_SECRET=secure_jwt_secret_here_change_in_production
JWT_EXPIRES_IN=1d
BCRYPT_SALT_ROUNDS=10

# Cloudinary Image Storage
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=100

# CORS (comma-separated origins)
CORS_ORIGINS=your.ios.app.bundleid://,https://your-frontend.example.com

# Optional: Sentry Error Tracking
# SENTRY_DSN=your_sentry_dsn
```

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PORT` | Server port | No | `3000` |
| `NODE_ENV` | Environment (development/production) | No | `development` |
| `MONGO_URI` | MongoDB connection string | Yes | - |
| `JWT_SECRET` | Secret for JWT token signing | Yes | - |
| `JWT_EXPIRES_IN` | JWT token expiration | No | `1d` |
| `BCRYPT_SALT_ROUNDS` | Bcrypt salt rounds for password hashing | No | `10` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | Yes | - |
| `CLOUDINARY_API_KEY` | Cloudinary API key | Yes | - |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | Yes | - |
| `GEMINI_API_KEY` | Google Gemini API key | Yes | - |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in milliseconds | No | `60000` |
| `RATE_LIMIT_MAX` | Max requests per window | No | `100` |
| `CORS_ORIGINS` | Comma-separated allowed origins | No | `*` |
| `SENTRY_DSN` | Sentry DSN for error tracking | No | - |

## Running the Application

### Development

```bash
npm run dev
```

The server will start on `http://localhost:3000` (or the port specified in `.env`).

### Production

1. Build the TypeScript code:

```bash
npm run build
```

2. Start the server:

```bash
npm start
```

## API Endpoints

### Authentication

#### POST `/api/v1/auth/signup`
Create a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2025-11-30T00:00:00.000Z"
  }
}
```

#### POST `/api/v1/auth/login`
Login and receive JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### Recipes

All recipe endpoints require authentication via `Authorization: Bearer <token>` header.

#### POST `/api/v1/recipes/analyze`
Upload an image and get AI-generated recipe analysis.

**Content-Type:** `multipart/form-data`

**Form Fields:**
- `image` (file, required): Image file (JPEG/PNG, max 5MB)
- `source` (string, optional): e.g., 'camera' or 'gallery'

**Response (201):**
```json
{
  "recipeId": "recipe_id",
  "dishName": "Chicken Biryani",
  "imageUrl": "https://res.cloudinary.com/.../image.jpg",
  "ingredients": ["chicken", "rice", "yogurt", "onion", "spices"],
  "instructions": ["Marinate chicken...", "Fry onions...", "Layer rice and chicken..."],
  "nutrition": {
    "calories": 650,
    "protein": 35,
    "carbs": 70,
    "fat": 25
  },
  "similarDishes": ["Pulao", "Chicken Pulao"],
  "confidence": 0.86,
  "createdAt": "2025-11-30T02:00:00.000Z"
}
```

#### GET `/api/v1/recipes/recent`
Get paginated list of user's recipes with filters.

**Query Parameters:**
- `page` (number, optional, default: 1): Page number
- `limit` (number, optional, default: 10, max: 50): Items per page
- `dishName` (string, optional): Partial match filter
- `dateFrom` (ISO date, optional): Filter from date
- `dateTo` (ISO date, optional): Filter to date
- `minConfidence` (number 0-1, optional): Minimum confidence score
- `isFavorite` (boolean, optional): Filter by favorite status
- `sortBy` (enum: 'createdAt'|'confidence', optional, default: 'createdAt'): Sort field
- `sortOrder` (enum: 'desc'|'asc', optional, default: 'desc'): Sort order

**Response:**
```json
{
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "pages": 3
  },
  "data": [
    {
      "recipeId": "recipe_id",
      "dishName": "Chicken Biryani",
      "imageUrl": "https://res.cloudinary.com/.../image.jpg",
      "createdAt": "2025-11-30T02:00:00.000Z",
      "confidence": 0.86,
      "isFavorite": false
    }
  ]
}
```

#### GET `/api/v1/recipes/:id`
Get full recipe details by ID (owner only).

**Response:**
```json
{
  "id": "recipe_id",
  "dishName": "Chicken Biryani",
  "imageUrl": "https://res.cloudinary.com/.../image.jpg",
  "ingredients": ["chicken", "rice", "yogurt"],
  "instructions": ["Step 1", "Step 2"],
  "nutrition": {
    "calories": 650,
    "protein": 35,
    "carbs": 70,
    "fat": 25
  },
  "similarDishes": ["Pulao"],
  "meta": {
    "durationMs": 1234,
    "analysisModelVersion": "gemini-1.5-flash"
  },
  "createdAt": "2025-11-30T02:00:00.000Z"
}
```

#### PATCH `/api/v1/recipes/:id/favorite`
Toggle favorite status for a recipe.

**Request Body:**
```json
{
  "isFavorite": true
}
```

**Response:**
```json
{
  "id": "recipe_id",
  "isFavorite": true
}
```

#### DELETE `/api/v1/recipes/:id`
Delete a recipe (owner only). Also removes image from Cloudinary.

**Response:**
```json
{
  "message": "Recipe deleted successfully"
}
```

## Project Structure

```
foodsnap-backend/
├── src/
│   ├── config/          # Configuration files
│   │   ├── database.ts  # MongoDB connection
│   │   └── env.ts       # Environment variables
│   ├── controllers/     # Request handlers
│   │   ├── auth.controller.ts
│   │   └── recipe.controller.ts
│   ├── middlewares/     # Express middlewares
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── rateLimit.middleware.ts
│   │   ├── upload.middleware.ts
│   │   └── validation.middleware.ts
│   ├── models/          # Mongoose models
│   │   ├── User.ts
│   │   └── Recipe.ts
│   ├── routes/          # API routes
│   │   ├── auth.routes.ts
│   │   ├── recipe.routes.ts
│   │   └── index.ts
│   ├── services/        # Business logic
│   │   ├── auth.service.ts
│   │   ├── cloudinary.service.ts
│   │   ├── gemini.service.ts
│   │   └── recipe.service.ts
│   ├── types/           # TypeScript types
│   │   └── index.ts
│   ├── utils/           # Utility functions
│   │   ├── errors.ts
│   │   └── logger.ts
│   ├── validators/      # Zod validation schemas
│   │   ├── auth.validator.ts
│   │   └── recipe.validator.ts
│   └── index.ts         # Application entry point
├── .env                 # Environment variables (not in git)
├── .env.example         # Example environment variables
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## Security Considerations

- All secrets are stored in environment variables (never hardcoded)
- Passwords are hashed using bcrypt
- JWT tokens are used for authentication
- Input validation using Zod schemas
- Image uploads are validated (type and size)
- Rate limiting to prevent abuse
- CORS configured for allowed origins only

## Error Handling

All errors are handled centrally through the error middleware. Error responses follow this format:

```json
{
  "status": 400,
  "message": "Error message here"
}
```

## Logging

The application uses Pino for structured logging. In development, logs are prettified. In production, logs are in JSON format for better parsing.

## Health Check

A health check endpoint is available at `/health`:

```bash
GET /health
```

## Docker Support

A Dockerfile is included for containerization. Build and run:

```bash
docker build -t foodsnap-backend .
docker run -p 3000:3000 --env-file .env foodsnap-backend
```

## Development

### Type Checking

```bash
npm run type-check
```

### Linting

```bash
npm run lint
```

## License

ISC

