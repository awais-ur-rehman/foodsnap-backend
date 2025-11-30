# FoodSnap Backend API Documentation

**For Frontend Developers & UI/UX Designers**

This document provides complete API documentation with data structures, response formats, and field descriptions to help frontend developers integrate the APIs and UI/UX designers understand what data is available for display.

---

## 📋 Table of Contents

1. [API Data Structures](#api-data-structures)
2. [Authentication APIs](#authentication-apis)
3. [Recipe APIs](#recipe-apis)
4. [Postman Testing Guide](#postman-testing-guide)
5. [Error Handling](#error-handling)

---

## 🔑 API Data Structures

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication Header
All recipe endpoints require authentication:
```
Authorization: Bearer <jwt_token>
```

---

## 🔐 Authentication APIs

### POST `/api/v1/auth/signup`

**Purpose**: Create a new user account

**Request Body:**
```json
{
  "name": "John Doe",           // string, required, min 1 character
  "email": "john@example.com",  // string, required, valid email format
  "password": "password123"      // string, required, min 8 characters
}
```

**Success Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",  // JWT token - store this for authenticated requests
  "user": {
    "id": "692c1e95322069816fec1271",                  // string - MongoDB ObjectId, use for user identification
    "name": "John Doe",                                 // string - User's display name
    "email": "john@example.com",                        // string - User's email
    "createdAt": "2025-11-30T00:00:00.000Z"            // ISO 8601 date string - Account creation date
  }
}
```

**UI Display Notes:**
- Store `token` in secure storage (localStorage/sessionStorage or secure cookie)
- Display `user.name` in profile/navigation
- Use `user.id` for user-specific operations
- Format `createdAt` for display (e.g., "Joined Nov 30, 2025")

---

### POST `/api/v1/auth/login`

**Purpose**: Authenticate existing user

**Request Body:**
```json
{
  "email": "john@example.com",  // string, required, valid email
  "password": "password123"      // string, required, min 8 characters
}
```

**Success Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",  // JWT token - store this
  "user": {
    "id": "692c1e95322069816fec1271",                  // string - User ID
    "name": "John Doe",                                 // string - User's name
    "email": "john@example.com"                        // string - User's email
  }
}
```

**UI Display Notes:**
- Same as signup response
- Token expires after 1 day (default) - implement token refresh if needed

---

## 🍽️ Recipe APIs

### POST `/api/v1/recipes/analyze`

**Purpose**: Upload food image and get AI-generated recipe analysis

**Content-Type**: `multipart/form-data`

**Request Body:**
- `image` (file, required): Image file (JPEG/PNG, max 5MB)
- `source` (string, optional): "camera" or "gallery" - for analytics/tracking

**Success Response (201):**
```json
{
  "recipeId": "692c249bf477682f9586df29",              // string - MongoDB ObjectId, use for recipe operations
  "dishName": "Chicken Biryani",                       // string - AI-detected dish name (may be null)
  "imageUrl": "https://res.cloudinary.com/.../image.jpg", // string - Cloudinary CDN URL, use for display
  "ingredients": [                                     // array of strings - List of ingredients
    "Basmati rice",
    "Chicken pieces",
    "Onions",
    "Ginger-garlic paste",
    "Yogurt"
  ],
  "instructions": [                                    // array of strings - Step-by-step cooking instructions
    "Marinate chicken with yogurt, ginger-garlic paste, and spices.",
    "Fry sliced onions until golden brown.",
    "Prepare chicken curry base...",
    "Layer chicken and rice in pot..."
  ],
  "nutrition": {                                       // object - Nutritional information (values may be null)
    "calories": 650,                                   // number | null - Calories per serving
    "protein": 40,                                     // number | null - Protein in grams
    "carbs": 80,                                       // number | null - Carbohydrates in grams
    "fat": 30                                          // number | null - Fat in grams
  },
  "similarDishes": [                                   // array of strings - Related dish suggestions
    "Mutton Biryani",
    "Vegetable Biryani",
    "Pulao",
    "Hyderabadi Biryani"
  ],
  "confidence": 0.98,                                  // number (0-1) - AI confidence score, use for quality indicator
  "createdAt": "2025-11-30T11:03:55.611Z"             // ISO 8601 date string - Recipe creation timestamp
}
```

**UI Display Notes:**
- **Image**: Use `imageUrl` directly in `<img>` tags - it's a CDN URL, optimized for web
- **Dish Name**: Display prominently, handle null case (show "Unknown Dish" or placeholder)
- **Ingredients**: Display as bullet list or chips/tags
- **Instructions**: Display as numbered list or step-by-step cards
- **Nutrition**: Display as cards/badges, show "N/A" for null values
- **Confidence**: Show as percentage (e.g., "98% confident") or quality badge
- **Similar Dishes**: Display as suggestions/chips below recipe
- **Created At**: Format for display (e.g., "2 hours ago", "Nov 30, 2025")

---

### GET `/api/v1/recipes/recent`

**Purpose**: Get paginated list of user's recipes with filters

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | 1 | Page number (starts at 1) |
| `limit` | number | 10 | Items per page (max: 50) |
| `dishName` | string | - | Filter by dish name (partial match, case-insensitive) |
| `dateFrom` | ISO date | - | Filter recipes created from this date |
| `dateTo` | ISO date | - | Filter recipes created until this date |
| `minConfidence` | number (0-1) | - | Filter by minimum confidence score |
| `isFavorite` | boolean | - | Filter by favorite status (true/false) |
| `sortBy` | enum | "createdAt" | Sort field: "createdAt" or "confidence" |
| `sortOrder` | enum | "desc" | Sort order: "desc" or "asc" |

**Success Response (200):**
```json
{
  "meta": {                                            // Pagination metadata
    "page": 1,                                         // number - Current page number
    "limit": 10,                                       // number - Items per page
    "total": 25,                                       // number - Total number of recipes
    "pages": 3                                         // number - Total number of pages
  },
  "data": [                                            // array - Array of recipe summaries
    {
      "recipeId": "692c249bf477682f9586df29",         // string - Recipe ID for navigation/details
      "dishName": "Chicken Biryani",                   // string | null - Dish name
      "imageUrl": "https://res.cloudinary.com/.../image.jpg", // string - Recipe image URL
      "createdAt": "2025-11-30T11:03:55.611Z",        // ISO 8601 date - Creation timestamp
      "confidence": 0.98,                              // number | null - AI confidence (0-1)
      "isFavorite": false                              // boolean - Favorite status
    }
  ]
}
```

**UI Display Notes:**
- **Grid/List View**: Display `data` array as cards or list items
- **Pagination**: Use `meta.page`, `meta.pages`, `meta.total` for pagination controls
- **Image**: Use `imageUrl` as thumbnail (consider lazy loading)
- **Dish Name**: Display as title, handle null case
- **Confidence**: Show as badge or quality indicator
- **Favorite**: Show heart/star icon, make it toggleable
- **Date**: Format `createdAt` (e.g., "2 hours ago", "Today", "Yesterday")
- **Filters**: Implement filter UI using query parameters
- **Sorting**: Provide sort dropdown using `sortBy` and `sortOrder`

**Example Filter Usage:**
```
GET /api/v1/recipes/recent?page=1&limit=20&dishName=chicken&minConfidence=0.8&isFavorite=true&sortBy=confidence&sortOrder=desc
```

---

### GET `/api/v1/recipes/:id`

**Purpose**: Get full recipe details by ID

**URL Parameter:**
- `id` (string, required): Recipe ID (MongoDB ObjectId)

**Success Response (200):**
```json
{
  "id": "692c249bf477682f9586df29",                   // string - Recipe ID
  "dishName": "Chicken Biryani",                      // string | null - Dish name
  "imageUrl": "https://res.cloudinary.com/.../image.jpg", // string - Full-size image URL
  "ingredients": [                                    // array of strings - Complete ingredient list
    "Basmati rice",
    "Chicken pieces",
    "Onions",
    "Ginger-garlic paste"
  ],
  "instructions": [                                   // array of strings - Complete cooking instructions
    "Marinate chicken with yogurt and spices.",
    "Fry onions until golden brown.",
    "Layer chicken and rice in pot."
  ],
  "nutrition": {                                      // object - Complete nutrition info
    "calories": 650,                                  // number | null
    "protein": 40,                                    // number | null
    "carbs": 80,                                      // number | null
    "fat": 30                                         // number | null
  },
  "similarDishes": [                                  // array of strings - Related dishes
    "Mutton Biryani",
    "Vegetable Biryani",
    "Pulao"
  ],
  "meta": {                                           // object | null - Analysis metadata
    "durationMs": 9280,                               // number - AI analysis time in milliseconds
    "analysisModelVersion": "gemini-2.5-flash"        // string - AI model used
  },
  "createdAt": "2025-11-30T11:03:55.611Z"           // ISO 8601 date - Creation timestamp
}
```

**UI Display Notes:**
- **Detail Page**: Use this for full recipe detail view
- **Image**: Display large/hero image using `imageUrl`
- **Ingredients**: Show as checklist or ingredient cards
- **Instructions**: Display as step-by-step guide with numbers
- **Nutrition**: Show nutrition facts card/panel
- **Similar Dishes**: Display as "You might also like" section
- **Meta**: Optional - show analysis info in footer or debug section

---

### PATCH `/api/v1/recipes/:id/favorite`

**Purpose**: Toggle favorite status for a recipe

**URL Parameter:**
- `id` (string, required): Recipe ID

**Request Body:**
```json
{
  "isFavorite": true  // boolean, required - Set to true to favorite, false to unfavorite
}
```

**Success Response (200):**
```json
{
  "id": "692c249bf477682f9586df29",                   // string - Recipe ID
  "isFavorite": true                                  // boolean - Updated favorite status
}
```

**UI Display Notes:**
- **Toggle Button**: Update heart/star icon immediately on click
- **Optimistic Update**: Update UI before API response for better UX
- **Error Handling**: Revert UI if API call fails

---

### DELETE `/api/v1/recipes/:id`

**Purpose**: Delete a recipe (also removes image from Cloudinary)

**URL Parameter:**
- `id` (string, required): Recipe ID

**Success Response (200):**
```json
{
  "message": "Recipe deleted successfully"            // string - Success message
}
```

**UI Display Notes:**
- **Confirmation**: Show confirmation dialog before deletion
- **Remove from List**: Remove recipe from UI immediately after success
- **Navigation**: Redirect to recipe list if on detail page

---

## ⚠️ Error Handling

All errors follow this format:

```json
{
  "status": 400,                                      // number - HTTP status code
  "message": "Error message here"                    // string - Human-readable error message
}
```

### Common Error Codes

| Status | Code | Description | UI Action |
|--------|------|-------------|-----------|
| 400 | Bad Request | Validation errors (invalid input) | Show error message, highlight invalid fields |
| 401 | Unauthorized | Missing/invalid token | Redirect to login, clear stored token |
| 403 | Forbidden | Not the owner | Show "Access denied" message |
| 404 | Not Found | Resource doesn't exist | Show "Not found" page/message |
| 409 | Conflict | Email already exists | Show error, suggest login instead |
| 413 | Payload Too Large | Image > 5MB | Show error, suggest compressing image |
| 429 | Too Many Requests | Rate limit exceeded | Show "Too many requests, try again later" |
| 500 | Internal Server Error | Server error | Show generic error, log for debugging |
| 502 | Bad Gateway | AI service error | Show "AI service unavailable, please try again" |

---

## 🧪 Postman Testing Guide

### Quick Setup

1. **Import Collection and Environment**
   - Open Postman
   - Click **Import** button (top left)
   - Import both files:
     - `FoodSnap_API.postman_collection.json`
     - `FoodSnap_API.postman_environment.json`

2. **Select Environment**
   - In the top right corner, select **"FoodSnap API Environment"**

3. **Verify Base URL**
   - Default: `http://localhost:3000`
   - Update `base_url` variable if your server runs on a different port

### Testing Flow

1. **Signup or Login**
   - Use **Authentication → Signup** or **Authentication → Login**
   - Token is automatically saved to environment variables

2. **Analyze Food Image**
   - Use **Recipes → Analyze Image**
   - Select an image file (JPEG/PNG, max 5MB)
   - Recipe ID is automatically saved

3. **Get Recipes**
   - Use **Recipes → Get Recent Recipes** to see paginated list
   - Use **Recipes → Get Recipe by ID** to see full details

4. **Manage Recipes**
   - Use **Recipes → Update Favorite Status** to toggle favorite
   - Use **Recipes → Delete Recipe** to remove a recipe

### Environment Variables

| Variable | Description | Auto-populated |
|----------|-------------|----------------|
| `base_url` | API base URL | No (default: http://localhost:3000) |
| `auth_token` | JWT authentication token | Yes (after signup/login) |
| `user_id` | Current user ID | Yes (after signup/login) |
| `recipe_id` | Last created recipe ID | Yes (after analyze image) |

---

## 📝 Data Type Reference

### Date Format
All dates are in **ISO 8601** format: `YYYY-MM-DDTHH:mm:ss.sssZ`

**Examples:**
- `"2025-11-30T11:03:55.611Z"`
- Parse with: `new Date(dateString)`
- Format for display: Use date formatting library (e.g., date-fns, moment.js)

### Number Formats
- **Confidence**: Decimal between 0 and 1 (e.g., 0.98 = 98%)
- **Nutrition**: Numbers in grams/calories (may be `null`)
- **Pagination**: Integers starting from 1

### Boolean Values
- `true` / `false` (not strings)
- Used for: `isFavorite` status

### Nullable Fields
Fields that may be `null`:
- `dishName` (if AI couldn't detect dish name)
- `nutrition.calories`, `nutrition.protein`, `nutrition.carbs`, `nutrition.fat`
- `confidence` (rarely, but possible)
- `meta` (optional metadata)

**Always check for null before displaying these fields.**

---

## 🎨 UI/UX Design Considerations

### Image Handling
- All images are served from Cloudinary CDN
- URLs are optimized and can be used directly
- Consider lazy loading for recipe lists
- Provide fallback/placeholder for failed image loads

### Loading States
- Show loading indicators for:
  - Image upload/analysis (can take 5-15 seconds)
  - Recipe list fetching
  - Favorite toggle

### Empty States
- **No Recipes**: Show "No recipes yet, upload your first food image!"
- **No Search Results**: Show "No recipes found matching your filters"
- **No Favorites**: Show "You haven't favorited any recipes yet"

### Error States
- Show user-friendly error messages
- Provide retry buttons for failed requests
- Handle network errors gracefully

### Responsive Design
- Recipe cards should work on mobile, tablet, and desktop
- Image aspect ratios: Consider 16:9 or 4:3 for recipe images
- Pagination should be touch-friendly on mobile

---

## 🔒 Security Notes for Frontend

1. **Token Storage**: Store JWT token securely (consider httpOnly cookies for production)
2. **Token Expiry**: Tokens expire after 1 day - implement refresh logic or re-login flow
3. **Image Upload**: Validate file size (max 5MB) and type (JPEG/PNG) before upload
4. **Input Validation**: Validate inputs on frontend before sending to API
5. **Error Messages**: Don't expose sensitive information in error messages

---

## 📞 Support

For API issues or questions:
- Check error responses for detailed messages
- Verify authentication token is valid
- Ensure request format matches documentation
- Check network tab for actual request/response

---

**Happy Coding! 🚀**
