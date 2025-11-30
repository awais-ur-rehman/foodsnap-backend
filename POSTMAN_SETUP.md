# Postman API Testing Guide

This guide will help you set up and test all FoodSnap Backend APIs using Postman.

## Quick Setup

### 1. Import Collection and Environment

1. Open Postman
2. Click **Import** button (top left)
3. Import both files:
   - `FoodSnap_API.postman_collection.json` - Contains all API endpoints
   - `FoodSnap_API.postman_environment.json` - Contains environment variables

### 2. Select Environment

1. In the top right corner, click the environment dropdown
2. Select **"FoodSnap API Environment"**

### 3. Verify Base URL

The default base URL is set to `http://localhost:3000`. If your server runs on a different port, update the `base_url` variable in the environment.

## Testing Flow

### Step 1: Signup or Login

**Option A: Signup (Create New User)**
1. Go to **Authentication → Signup**
2. The request body is pre-filled with example data
3. Click **Send**
4. The response will automatically save the `auth_token` and `user_id` to environment variables

**Option B: Login (Existing User)**
1. Go to **Authentication → Login**
2. Update the email and password in the request body
3. Click **Send**
4. The response will automatically save the `auth_token` and `user_id` to environment variables

### Step 2: Analyze Food Image

1. Go to **Recipes → Analyze Image**
2. In the **Body** tab, click on the `image` field
3. Select **File** and choose an image file (JPEG/PNG, max 5MB)
4. Optionally set `source` to "camera" or "gallery"
5. Click **Send**
6. The response will automatically save the `recipe_id` to environment variables

### Step 3: Get Recent Recipes

1. Go to **Recipes → Get Recent Recipes**
2. The query parameters are pre-configured with defaults
3. You can enable/disable filters as needed:
   - `dishName`: Filter by dish name (partial match)
   - `dateFrom` / `dateTo`: Filter by date range (ISO format)
   - `minConfidence`: Filter by minimum confidence score (0-1)
   - `isFavorite`: Filter by favorite status (true/false)
   - `sortBy`: Sort by 'createdAt' or 'confidence'
   - `sortOrder`: Sort order 'desc' or 'asc'
4. Click **Send**

### Step 4: Get Recipe by ID

1. Go to **Recipes → Get Recipe by ID**
2. The `recipe_id` is automatically populated from the environment (set after analyzing an image)
3. You can manually update it if needed
4. Click **Send**

### Step 5: Update Favorite Status

1. Go to **Recipes → Update Favorite Status**
2. Update the `isFavorite` value in the request body (true/false)
3. Click **Send**

### Step 6: Delete Recipe

1. Go to **Recipes → Delete Recipe**
2. The `recipe_id` is automatically populated from the environment
3. Click **Send**
4. This will delete the recipe and remove the image from Cloudinary

## Environment Variables

The collection uses the following environment variables:

| Variable | Description | Auto-populated |
|----------|-------------|----------------|
| `base_url` | API base URL | No (default: http://localhost:3000) |
| `auth_token` | JWT authentication token | Yes (after signup/login) |
| `user_id` | Current user ID | Yes (after signup/login) |
| `recipe_id` | Last created recipe ID | Yes (after analyze image) |

## Request Examples

### Signup Request
```json
{
    "name": "John Doe",
    "email": "john.doe@example.com",
    "password": "password123"
}
```

### Login Request
```json
{
    "email": "john.doe@example.com",
    "password": "password123"
}
```

### Analyze Image Request
- **Method**: POST
- **Content-Type**: multipart/form-data
- **Body**:
  - `image`: [File] (required)
  - `source`: "camera" (optional)

### Update Favorite Request
```json
{
    "isFavorite": true
}
```

## Response Examples

### Signup/Login Success (200)
```json
{
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
        "id": "64a9b2c...",
        "name": "John Doe",
        "email": "john.doe@example.com",
        "createdAt": "2025-11-30T00:00:00.000Z"
    }
}
```

### Analyze Image Success (201)
```json
{
    "recipeId": "64a9b2c...",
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

### Get Recent Recipes Success (200)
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
            "recipeId": "64a9b2c...",
            "dishName": "Chicken Biryani",
            "imageUrl": "https://res.cloudinary.com/.../image.jpg",
            "createdAt": "2025-11-30T02:00:00.000Z",
            "confidence": 0.86,
            "isFavorite": false
        }
    ]
}
```

## Error Responses

All errors follow this format:

```json
{
    "status": 400,
    "message": "Error message here"
}
```

### Common Error Codes

- **400**: Bad Request (validation errors)
- **401**: Unauthorized (missing/invalid token)
- **403**: Forbidden (not the owner)
- **404**: Not Found (resource doesn't exist)
- **409**: Conflict (email already exists)
- **413**: Payload Too Large (image > 5MB)
- **429**: Too Many Requests (rate limit exceeded)
- **500**: Internal Server Error
- **502**: Bad Gateway (AI service error)

## Tips

1. **Auto-saved Tokens**: After signup/login, the token is automatically saved and used in subsequent requests
2. **Auto-saved Recipe ID**: After analyzing an image, the recipe ID is automatically saved for use in other recipe endpoints
3. **Filter Testing**: Enable/disable query parameters in "Get Recent Recipes" to test different filters
4. **Image Testing**: Use actual food images for best results with the AI analysis
5. **Error Testing**: Try invalid data to see validation errors (e.g., short passwords, invalid emails)

## Troubleshooting

### 400 Bad Request on Signup/Login
- Check that `Content-Type` header is set to `application/json`
- Verify the request body is valid JSON
- Ensure password is at least 8 characters
- Ensure email is in valid format

### 401 Unauthorized
- Make sure you've signed up or logged in first
- Check that the `auth_token` environment variable is set
- Verify the token hasn't expired (default: 1 day)

### 413 Payload Too Large
- Image file must be 5MB or less
- Try compressing the image before uploading

### 502 AI Service Error
- Check that `GEMINI_API_KEY` is set correctly in your `.env` file
- Verify the image URL is accessible
- The AI service may be temporarily unavailable

## Next Steps

1. Test all endpoints in order (Signup → Analyze → Get Recent → etc.)
2. Try different filter combinations
3. Test error cases (invalid data, missing fields, etc.)
4. Test with multiple users to verify data isolation

Happy testing! 🚀

