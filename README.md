# Grocery Ordering API

Backend API for a multi-restaurant grocery ordering app. Restaurant owners manage their menus and orders, customers browse and search restaurants, pay through **Stripe Checkout**, and orders update automatically when a **signed Stripe webhook** confirms payment.

TypeScript · Node.js · Express · MongoDB · Stripe · Auth0 · Cloudinary

---

## Features

- **Auth0 JWT authentication** — every protected route verifies the Auth0-issued RS256 token (`express-oauth2-jwt-bearer`) and resolves the local MongoDB user.
- **Users** — create, fetch and update the current user's profile.
- **Restaurants** — owners create and update their restaurant profile with image upload (Multer in-memory, 5 MB limit, Cloudinary), and fetch their own restaurant.
- **Menu items** — manage restaurant menu items as part of the restaurant document.
- **Search & discovery** — public restaurant lookup by ID and city search with free-text query, cuisine filter, sorting and pagination (10 per page).
- **Orders with Stripe Checkout** — creates an order, builds Stripe line items from menu items, opens a Checkout Session, and attaches the order ID to the session metadata.
- **Signed Stripe webhook** — `POST /api/order/checkout/webhook` mounts the raw request body, verifies the `stripe-signature` with `stripe.webhooks.constructEvent`, then marks the order `paid` and stores the paid amount.
- **Order fulfilment** — restaurant owners list their incoming orders and update status (`placed → paid → inProgress → outForDelivery → delivered`).
- **Redis read caching** — public restaurant details (5-min TTL) and search results (60-sec TTL) are served from Redis, with every `restaurant:*` key invalidated when an owner creates or updates their restaurant. Cache read/write errors are caught and logged so the API falls back to MongoDB instead of failing.
- **Tested** — Vitest suite covers cache get/set, TTLs, fail-open behaviour, key invalidation, restaurant detail/search controllers and the Stripe webhook handler (signature verification, paid transition, invalid signature, missing order).
- **API hardening** — request validation with `express-validator`, gzip compression, CORS scoped to the frontend origin.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Runtime / language | Node.js 22, TypeScript |
| Web framework | Express |
| Database | MongoDB with Mongoose |
| Payments | Stripe Checkout + webhooks |
| Auth | Auth0 JWT (`express-oauth2-jwt-bearer`) |
| File uploads | Multer + Cloudinary |
| Validation | express-validator |
| Cache | Redis (`redis` v6 client) for restaurant/search reads |
| Testing | Vitest |
| Deployment | Docker (`Dockerfile`) |

---

## Project Structure

```
src/
├── config/          # MongoDB connection
├── controllers/     # users, restaurants, my-restaurant, orders (Stripe)
├── middleware/      # JWT verification, validation, multer upload
├── models/          # User, Restaurant, Order (Mongoose schemas)
├── routes/          # /api/my/user, /api/my/restaurant, /api/restaurant, /api/order
├── utils/           # Redis client (lazy connect), cache helpers, Cloudinary config
└── index.ts         # app entry point
tests/               # Vitest unit tests (cache, restaurant controller, Stripe webhook)
```

---

## API Overview

Base URL: `/api`. All routes except restaurant browsing and the webhook are protected by `jwtCheck` + `jwtParse`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/my/user` | JWT | Create/sync current user |
| `GET` | `/api/my/user` | JWT | Get current user |
| `PUT` | `/api/my/user` | JWT | Update current user's profile |
| `POST` | `/api/my/restaurant` | JWT | Create restaurant (multipart `imageFile`) |
| `GET` | `/api/my/restaurant` | JWT | Get current owner's restaurant |
| `PUT` | `/api/my/restaurant` | JWT | Update restaurant (multipart `imageFile`) |
| `GET` | `/api/my/restaurant/order` | JWT | List orders for the owner's restaurant |
| `PATCH` | `/api/my/restaurant/order/:orderId/status` | JWT | Update an order's status |
| `GET` | `/api/restaurant/search/:city` | Public | Search restaurants (`searchQuery`, `selectedCuisines`, `sortOption`, `page`) |
| `GET` | `/api/restaurant/:restaurantId` | Public | Get a restaurant by ID |
| `GET` | `/api/order/` | JWT | Get current user's orders |
| `POST` | `/api/order/checkout/create-checkout` | JWT | Create order + Stripe Checkout Session |
| `POST` | `/api/order/checkout/webhook` | Stripe signature | Mark order paid |

Health check: `GET /health`.

### Order Lifecycle

```
placed ──(Stripe checkout.session.completed webhook)──▶ paid ──▶ inProgress ──▶ outForDelivery ──▶ delivered
```

The webhook handler receives the raw body (mounted before `express.json()`), verifies the Stripe signature, reads `orderId` from session metadata, then updates `status` and `totalAmount`.

---

## Getting Started

### Prerequisites

- Node.js 22+
- MongoDB database (local or Atlas)
- Stripe account + Stripe CLI (for local webhook forwarding)
- Auth0 tenant with an API (RS256)
- Cloudinary account

### Setup

```bash
git clone https://github.com/abdul-codes/mern-groceryOrderApp-backend.git
cd mern-groceryOrderApp-backend
npm install
npm run dev
```

The dev script starts the API on port `8000` and the Stripe CLI listener together. To run them separately:

```bash
npm run dev
stripe listen --forward-to localhost:8000/api/order/checkout/webhook
```

### Environment Variables

Create a `.env` file:

| Variable | Purpose |
| --- | --- |
| `PORT` | Server port (default `8000`) |
| `MONGODB_URL` | MongoDB connection string |
| `AUTH0_AUDIENCE` | Auth0 API audience |
| `AUTH0_ISSUER_BASE_URL` | Auth0 tenant issuer URL |
| `STRIPE_API_KEY` | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Signing secret from the Stripe CLI / dashboard endpoint |
| `FRONTEND_URL` | Frontend origin for CORS and Stripe redirect URLs |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `REDIS_URL` | Redis connection string (e.g. `redis://localhost:6379`). Alternatively set `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` — Redis is optional and the API falls back to MongoDB when unset |

### Caching

| Key | TTL | Invalidated by |
| --- | --- | --- |
| `restaurant:detail:<restaurantId>` | 300 s | `POST /api/my/restaurant`, `PUT /api/my/restaurant` |
| `restaurant:search:<city>:<query>:<cuisines>:<sort>:<page>` | 60 s | same — all `restaurant:*` keys are scanned and deleted |

The Redis client connects lazily on the first cache operation. Any connection or command error is logged and treated as a cache miss.

### Tests

```bash
npm test
```

Runs the Vitest suite in `tests/` — no database, Redis server or Stripe account needed (all external clients are mocked). Covers cache helpers (hit/miss, TTL, fail-open, invalidation), the restaurant controller (cached reads, DB miss, pagination, sort allow-list, empty city) and the Stripe webhook (valid signature marks an order paid, invalid signature → 400, unrelated events acknowledged, unknown order → 404).

### Docker

```bash
docker build -t grocery-order-api .
docker run --env-file .env -p 8000:8000 grocery-order-api
```

---

## Related

- Frontend client: `mern-groceryOrderApp-frontend`
