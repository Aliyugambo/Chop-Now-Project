# Testing the Chop Now Backend with Postman

## Prerequisites

1. Install [Postman](https://www.postman.com/downloads/).
2. Import the collection: `chop-now/postman-collection.json` → **Import** → **Upload Files**.
3. Start the backend:
   ```bash
   cd chop-platform/chop-now
   npm install
   cp .env.example .env   # edit DATABASE_URL, JWT secrets, CLOUDINARY keys
   npx prisma migrate dev
   npx prisma db seed     # creates admin@chopnow.com / Admin123!
   npm run start:dev      # http://localhost:3000/api/v1
   ```
4. Swagger docs are also available at `http://localhost:3000/api/docs`.

## Collection variables

The collection uses these variables (set automatically by test scripts where noted):

| Variable | How it's set |
|---|---|
| `baseUrl` | `http://localhost:3000/api/v1` |
| `accessToken` | Auto-set from `POST /auth/login` response |
| `restaurantId` | Auto-set from `POST /restaurants` response |
| `menuId`, `categoryId`, `menuItemId` | Auto-set from create responses |
| `orderId` | Auto-set from `POST /orders` response |
| `secureUrl` | Auto-set from `POST /uploads/images` response |

## Recommended test order (end-to-end)

Run the requests in this order so each step has the IDs/tokens it needs:

### 1. Health
```
GET /health
```
Confirms the server is running. No auth required.

### 2. Register accounts
```
POST /auth/register   (customer)
POST /auth/register   (restaurant owner)
```
Example body:
```json
{
  "email": "customer@example.com",
  "phone": "+2348012345678",
  "password": "StrongP@ssw0!",
  "firstName": "Jane",
  "lastName": "Customer"
}
```

### 3. Login (customer → get access token)
```
POST /auth/login
```
Body:
```json
{
  "email": "customer@example.com",
  "password": "StrongP@ssw0!"
}
```
The collection's test script saves `accessToken` automatically. Use it for all authenticated requests:
```
Authorization: Bearer {{accessToken}}
```

### 4. Upload an image (Cloudinary) — optional
```
POST /uploads/images
```
Auth: Bearer token. Body: `multipart/form-data`, key `image` (file), type File.  
Choose any JPEG/PNG/WebP ≤ 5 MB. The test script saves `secureUrl` (e.g. `https://res.cloudinary.com/.../chop-now/...jpg`).  
**Optional:** You can now upload logo and banner directly during restaurant registration (step 5), so this step is only needed if you want pre-uploaded image URLs.  
> **Note:** You need `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` in `.env` for this to work.

### 5. Create a restaurant (owner) — form-data with file uploads
```
POST /restaurants
```
Auth: Bearer token (logged in as owner). Body type: **`form-data`** (not JSON).  
Text fields: `name`, `slug`, `description`, `addressLine`, `city`, `state`, `phone`, `email`, `deliveryFee`, `minimumOrder`, `preparationTime`, `isDeliveryAvailable`, `isPickupAvailable`.  
File fields: `logo` (file), `coverImage` (file) — choose JPEG/PNG/WebP ≤ 5 MB each.

Example form-data body:
```
name: Burger Palace
slug: burger-palace-lagos
description: Best burgers in Lagos
addressLine: 123 Main Street, Lekki Phase 1
city: Lagos
state: Lagos
phone: +2348012345679
email: info@burgerpalace.com
deliveryFee: 500
minimumOrder: 2000
preparationTime: 30
isDeliveryAvailable: true
isPickupAvailable: true
logo: [select file]
coverImage: [select file]
```

The test script saves `restaurantId`.

### 6. Create a menu
```
POST /restaurants/{{restaurantId}}/menus
```
Body:
```json
{
  "name": "Main Menu",
  "description": "Our full menu",
  "imageUrl": "{{secureUrl}}",
  "displayOrder": 0,
  "status": "ACTIVE",
  "isDeliveryOnly": false
}
```
Saves `menuId`.

### 7. Create a menu category
```
POST /restaurants/{{restaurantId}}/menus/{{menuId}}/categories
```
Body:
```json
{
  "name": "Burgers",
  "description": "Beef and chicken burgers",
  "imageUrl": "{{secureUrl}}",
  "displayOrder": 0,
  "isAvailable": true
}
```
Saves `categoryId`.

### 8. Create a menu item
```
POST /restaurants/{{restaurantId}}/categories/{{categoryId}}/items
```
Body:
```json
{
  "name": "Classic Cheeseburger",
  "description": "Beef patty, cheddar, lettuce, tomato",
  "price": 4500,
  "imageUrl": "{{secureUrl}}",
  "status": "AVAILABLE",
  "isPopular": true,
  "displayOrder": 0,
  "isAvailable": true
}
```
Saves `menuItemId`.

### 9. Add to cart
```
POST /cart/items
```
Body:
```json
{
  "menuItemId": "{{menuItemId}}",
  "quantity": 2,
  "modifiers": []
}
```

### 10. Create an order
```
POST /orders
```
Body:
```json
{
  "restaurantId": "{{restaurantId}}",
  "addressLine": "123 Main Street, Lekki Phase 1",
  "city": "Lagos",
  "state": "Lagos",
  "latitude": 6.4541,
  "longitude": 3.4763,
  "orderType": "DELIVERY",
  "couponCode": "",
  "items": [
    {
      "menuItemId": "{{menuItemId}}",
      "quantity": 2,
      "modifiers": []
    }
  ]
}
```
Saves `orderId`.

### 11. View your orders
```
GET /orders
GET /orders/{{orderId}}
```

### 12. Payments (test placeholders)
```
POST /payments/initialize        # body: { "orderId": "{{orderId}}" }
GET /payments/{{orderId}}/verify
POST /payments/webhook           # body: { "event": "charge.success", "data": {} }
```
Paystack integration is a TODO, so these are currently stubs/placeholders.

### 13. Admin flows (use SUPER_ADMIN token)
Log in as `admin@chopnow.com` / `Admin123!` (from the seed) and use that token:

```
GET /admin/dashboard
GET /admin/users?page=1&limit=20
PATCH /admin/restaurants/{{restaurantId}}/approve   # body: { "status": "ACTIVE", "reason": "..." }
PATCH /admin/restaurants/{{restaurantId}}/reject    # body: { "status": "REJECTED", "reason": "..." }
```

## Role-based access notes

| Role | Can do |
|---|---|
| `CUSTOMER` | register, login, cart, orders, wallet, favorites, reviews, reservations, coupons |
| `RESTAURANT_OWNER` / `RESTAURANT_MANAGER` | create/update own restaurants, menus, categories, items; vendor dashboard |
| `ADMIN` / `SUPER_ADMIN` | approve/reject restaurants, list/block/unblock users, audit logs |

If you get `403 Forbidden`, log in with an account that has the required role and retry.

## Other endpoints covered

The collection also includes requests for:
- **Users** — `GET /users/me`, `PATCH /users/me`
- **Wallet** — `GET /wallet`, `POST /wallet/fund`, `POST /wallet/withdraw`
- **Coupons** — `GET /coupons`, `POST /coupons/validate`
- **Favorites** — `GET /favorites`, `POST /favorites/:vendorId`, `DELETE /favorites/:vendorId`
- **Reservations** — `POST /reservations`, `GET /reservations/me`
- **Reviews** — `POST /reviews`, `GET /reviews/vendor/:vendorId`
- **Notifications** — `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- **Support** — `POST /support/tickets`, `GET /support/tickets`
- **Vendor Dashboard** — `GET /vendor/dashboard/summary|orders|revenue|top-items|customers` (pass `?restaurantId=...&filter=today`)
- **Audit** — `GET /audit/logs` (admin only)

## Troubleshooting

- `401 Unauthorized` — include `Authorization: Bearer {{accessToken}}` and make sure the token isn't expired (access tokens last 15m; re-login to refresh).
- `403 Forbidden` — your account role doesn't have permission for that endpoint.
- `409` on restaurant create — the slug already exists; change `slug` in the body.
- Image upload fails — confirm Cloudinary env vars are set in `.env` and restart the server.
- Full endpoint list is also in `chop-now/README.md` and Swagger at `/api/docs`.
