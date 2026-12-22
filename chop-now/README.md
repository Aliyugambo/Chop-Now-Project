# CHOP-Now Backend

## Status
Build: `npm run build` ✅
Prisma Client: Generated ✅
Database: Requires PostgreSQL running locally

## Setup

1. Install dependencies: `npm install`
2. Configure `.env` with your database URL and secrets
3. Start PostgreSQL locally on `localhost:5432`
4. Run migration: `npx prisma migrate dev`
5. Seed admin user: `npx prisma db seed`
6. Start dev server: `npm run start:dev`

## API Base URL
`/api/v1`

## Image uploads

Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`
in the backend environment. Authenticated restaurant owners, managers, and admins
can upload JPEG, PNG, or WebP images (up to 5 MB) with
`POST /api/v1/uploads/images` using `multipart/form-data` and the file field `image`.
The response contains `data.secureUrl`.

Use the returned URL when creating records:

- Restaurant banner: `coverImage`
- Restaurant logo: `logo`
- Menu image: `imageUrl`
- Menu item photo: `imageUrl`

For example, the create restaurant request uses the returned URL along with the
address fields at the top level:

```json
{
  "name": "Burger Palace",
  "slug": "burger-palace-lagos",
  "addressLine": "123 Main Street, Lekki Phase 1",
  "city": "Lagos",
  "state": "Lagos",
  "coverImage": "https://res.cloudinary.com/example/image/upload/chop-now/banner.jpg"
}
```

## Swagger Docs
`/api/v1/docs`

## Endpoints

### Auth
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`

### Users
- `GET /api/v1/users` (Admin)
- `GET /api/v1/users/me`
- `PATCH /api/v1/users/me`
- `GET /api/v1/users/:id` (Admin)
- `PATCH /api/v1/users/:id/block` (Admin)
- `PATCH /api/v1/users/:id/unblock` (Admin)

### Restaurants
- `GET /api/v1/restaurants`
- `GET /api/v1/restaurants/:id`
- `POST /api/v1/restaurants` (Vendor/Admin)
- `PATCH /api/v1/restaurants/:id` (Vendor/Admin)
- `PATCH /api/v1/restaurants/:id/toggle-status` (Vendor/Admin)

### Menus
- `GET /api/v1/menus/vendor/:vendorId`
- `GET /api/v1/menus/:id`

### Cart
- `GET /api/v1/cart`
- `POST /api/v1/cart/items`
- `PATCH /api/v1/cart/items/:menuId`
- `DELETE /api/v1/cart/items/:menuId`
- `DELETE /api/v1/cart`

### Orders
- `GET /api/v1/orders`
- `GET /api/v1/orders/:id`
- `POST /api/v1/orders`
- `PATCH /api/v1/orders/:id/cancel`

### Payments
- `POST /api/v1/payments/initialize`
- `POST /api/v1/payments/webhook`
- `GET /api/v1/payments/:orderId/verify`

### Deliveries
- `GET /api/v1/deliveries/order/:orderId`
- `PATCH /api/v1/deliveries/:id/assign` (Admin)
- `PATCH /api/v1/deliveries/:id/status` (Rider/Admin)

### Riders
- `GET /api/v1/riders/me`
- `POST /api/v1/riders/me`
- `PATCH /api/v1/riders/me/status`
- `GET /api/v1/riders/available`

### Wallet
- `GET /api/v1/wallet`
- `POST /api/v1/wallet/fund`
- `POST /api/v1/wallet/withdraw`

### Loyalty
- `GET /api/v1/loyalty/points`
- `GET /api/v1/loyalty/history`

### Coupons
- `GET /api/v1/coupons`
- `POST /api/v1/coupons/validate`

### Reservations
- `POST /api/v1/reservations`
- `GET /api/v1/reservations/me`
- `GET /api/v1/reservations/vendor/:vendorId`

### Reviews
- `POST /api/v1/reviews`
- `GET /api/v1/reviews/vendor/:vendorId`

### Favorites
- `GET /api/v1/favorites`
- `POST /api/v1/favorites/:vendorId`
- `DELETE /api/v1/favorites/:vendorId`

### Notifications
- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/:id/read`
- `PATCH /api/v1/notifications/read-all`

### Support
- `POST /api/v1/support/tickets`
- `GET /api/v1/support/tickets`

### Admin
- `GET /api/v1/admin/dashboard`
- `GET /api/v1/admin/users`
- `PATCH /api/v1/admin/restaurants/:id/approve`
- `PATCH /api/v1/admin/restaurants/:id/reject`

### Audit
- `GET /api/v1/audit/logs` (Admin)

### Health
- `GET /api/v1/health`

## Database
Prisma schema: `prisma/schema.prisma`
Migrations: `prisma/migrations/`

## TODO
- [ ] Integrate Redis for caching and sessions
- [ ] Integrate Socket.IO for real-time notifications
- [ ] Integrate BullMQ for background jobs (emails, notifications)
- [ ] Implement Paystack API integration (initialize/verify)
- [ ] Add unit and integration tests
- [ ] Add rate limiting
- [ ] Add request idempotency for payments
- [ ] Add email/SMS notification templates
- [ ] Add comprehensive input validation DTOs
