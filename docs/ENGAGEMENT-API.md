# Engagement Module — Reviews, Ratings, Favorites

Requires the authentication module (uses `requireAuth` from `backend/middleware/auth.js`, which sets
`req.user = { id, name, email, role }`) and the frontend `AuthProvider` / `services/session.js`.

## Hook it up (one-time)
Add these two lines to `backend/server.js`, next to the other `app.use('/api/...')` lines:
```js
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/favorites', require('./routes/favoriteRoutes'));
```

## Reviews  (`/api/reviews`)
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| GET | `/api/reviews?attraction=<id>&sort=newest\|highest\|lowest&page=&limit=` | public | `items`, `summary {average,count,distribution}`, `pagination` |
| GET | `/api/reviews/my[?attraction=<id>]` | logged in | the caller's own reviews |
| POST | `/api/reviews` `{attractionId, rating 1-5, text?}` | logged in | 409 `DUPLICATE_REVIEW` if already reviewed |
| PUT | `/api/reviews/:id` `{rating?, text?}` | owner only | 403 otherwise (admins cannot edit others' words) |
| DELETE | `/api/reviews/:id` | owner or admin | admin = moderation |

One review per user per attraction (unique index). Rating is a whole number 1–5, text ≤ 1000 characters, only
approved attractions can be reviewed. Every change recalculates `Attraction.averageRating` / `ratingCount`
(used by discovery cards and "Highest rated" sorting). The reviewer name is taken from the account, not the request.

## Favorites / wishlist  (`/api/favorites`, login required)
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/api/favorites` | saved attractions (approved only), newest first |
| GET | `/api/favorites/ids` | ids only, to fill the heart icons |
| POST | `/api/favorites` `{attractionId}` | 409 `ALREADY_FAVORITED` on duplicates (unique index) |
| DELETE | `/api/favorites/:attractionId` | 404 if not saved |

"Favorites" and "wishlist" are the same list ("Saved" in the Figma design).

## Frontend
`<ReviewSection attractionId={id} />` can be dropped into any attraction page. The details dialog, hearts on the
cards (`useFavorites`) and the `/saved` page (`FavoritesPage`) are included.

## Tests
`cd backend && npm test` — 8 engagement tests (login required, validation, one review per user, owner-only edit,
admin delete, rating recalculation, no duplicate favorites, approved-only) run against in-memory models.
