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
| Cache client | Redis client helper (`src/utils/redis.ts`) |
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
├── utils/           # Redis client, Cloudinary config
└── index.ts         # app entry point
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
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Optional Redis connection for the client helper |

### Docker

```bash
docker build -t grocery-order-api .
docker run --env-file .env -p 8000:8000 grocery-order-api
```

---

## Related

- Frontend client: `mern-groceryOrderApp-frontend`
