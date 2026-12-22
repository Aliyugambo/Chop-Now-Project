# CHOP-Now Backend - API Foundation

## Files Created

### Configuration
- `package.json` - Project dependencies and scripts
- `tsconfig.json` - TypeScript configuration with strict mode
- `tsconfig.build.json` - Build-specific TypeScript config
- `nest-cli.json` - NestJS CLI configuration
- `.eslintrc.js` - ESLint configuration
- `.prettierrc` - Prettier formatting configuration
- `.env` - Environment configuration (secrets)
- `.env.example` - Environment template

### Core Application
- `src/main.ts` - Application bootstrap with global configuration
- `src/app.module.ts` - Root application module

### Database
- `src/database/database.module.ts` - Global Prisma module
- `src/database/prisma.service.ts` - Global Prisma service with health checks

### Health
- `src/health/health.controller.ts` - Health check endpoint
- `src/health/health.service.ts` - Database connectivity check service
- `src/health/health.module.ts` - Health module

### Config
- `src/config/configuration.ts` - Environment variable configuration
- `src/config/database.config.ts` - Database-specific config
- `src/config/configuration.spec.ts` - Config tests

### Common Utilities (for future modules)
- `src/common/filters/http-exception.filter.ts` - Global exception filter with consistent error format
- `src/common/interceptors/logging.interceptor.ts` - Request/response logging
- `src/common/interceptors/transform-response.interceptor.ts` - Response transformation to consistent format
- `src/common/decorators/roles.decorator.ts` - RBAC role decorators
- `src/common/decorators/public.decorator.ts` - Public route marker
- `src/common/decorators/current-user.decorator.ts` - Current user decorator
- `src/common/decorators/filter.decorator.ts` - Filter input interface
- `src/common/decorators/index.ts` - Barrel exports
- `src/common/enums/index.ts` - Domain enums (UserRole, OrderStatus, etc.)
- `src/common/dto/index.ts` - Common DTOs for users
- `src/common/interfaces/index.ts` - Response interface types
- `src/common/utils/logger.service.ts` - Custom logger service

### Prisma
- `prisma/schema.prisma` - Empty schema (to be extended with models)
- `prisma/seed.ts` - Seed script placeholder

### Tests
- `src/common/filters/http-exception.filter.spec.ts`
- `src/common/interceptors/logging.interceptor.spec.ts`
- `src/common/interceptors/transform-response.interceptor.spec.ts`
- `src/config/configuration.spec.ts`
- `src/database/prisma.service.spec.ts`
- `src/health/health.controller.spec.ts`
- `src/health/health.service.spec.ts`
- `test/health.e2e-spec.ts` - E2E test for health endpoint
- `test/jest-e2e.json` - E2E Jest configuration

## Commands to Run

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run development server
npm run start:dev

# Build project
npm run build

# Run unit tests
npm test

# Run e2e tests (requires PostgreSQL running)
npm run test:e2e
```

## Database Migration (requires PostgreSQL)

```bash
# Ensure PostgreSQL is running, then:
npx prisma migrate dev --name init
npx prisma db seed
```

## Health Endpoint

`GET /api/v1/health`

Returns application and database health status:

```json
{
  "success": true,
  "message": "CHOP-Now backend is healthy",
  "data": {
    "status": "healthy",
    "database": "connected",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

When database is disconnected:

```json
{
  "success": false,
  "message": "Database connection failed",
  "data": {
    "status": "unhealthy",
    "database": "disconnected",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

## Swagger Documentation

URL: `/api/docs`

## Test Results

```
Test Suites: 7 passed, 7 total
Tests:       22 passed, 22 total
```

## Build Result

```
Build: SUCCESS - No errors
Prisma: SUCCESS - Schema validation passed, client generated
```
