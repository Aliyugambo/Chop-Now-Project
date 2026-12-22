export default () => ({
  app: {
    port: parseInt(process.env.APP_PORT || '3000', 10),
    apiPrefix: process.env.APP_API_PREFIX || 'api/v1',
    corsOrigin: process.env.APP_CORS_ORIGIN
      ? process.env.APP_CORS_ORIGIN.split(',').map((origin) => origin.trim())
      : ['http://localhost:3000'],
    swaggerPath: process.env.APP_SWAGGER_PATH || 'api/docs',
    serviceFeeRate: parseFloat(process.env.SERVICE_FEE_RATE || '0.05'),
    maxCartQuantityPerItem: parseInt(process.env.MAX_CART_QUANTITY_PER_ITEM || '99', 10),
    platformFeeRate: parseFloat(process.env.PLATFORM_FEE_RATE || '0.02'),
    taxRate: parseFloat(process.env.TAX_RATE || '0.075'),
    minScheduledLeadMinutes: parseInt(process.env.MIN_SCHEDULED_LEAD_MINUTES || '30', 10),
    maxScheduledAdvanceHours: parseInt(process.env.MAX_SCHEDULED_ADVANCE_HOURS || '72', 10),
  },
  database: {
    url: process.env.DATABASE_URL,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: process.env.REFRESH_JWT_SECRET,
    refreshExpiresIn: process.env.REFRESH_JWT_EXPIRES_IN || '7d',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  verification: {
    codeLength: parseInt(process.env.VERIFICATION_CODE_LENGTH || '6', 10),
    codeExpirationMinutes: parseInt(process.env.VERIFICATION_CODE_EXPIRATION || '10', 10),
    maxAttempts: parseInt(process.env.VERIFICATION_MAX_ATTEMPTS || '5', 10),
    attemptWindowMinutes: parseInt(process.env.VERIFICATION_ATTEMPT_WINDOW || '15', 10),
    maxResendAttempts: parseInt(process.env.VERIFICATION_MAX_RESEND || '3', 10),
    resendWindowMinutes: parseInt(process.env.VERIFICATION_RESEND_WINDOW || '10', 10),
    maxResetAttempts: parseInt(process.env.PASSWORD_RESET_MAX_ATTEMPTS || '3', 10),
    resetTokenExpirationMinutes: parseInt(process.env.PASSWORD_RESET_TOKEN_EXPIRATION || '15', 10),
  },
  paystack: {
    secretKey: process.env.PAYSTACK_SECRET_KEY,
    publicKey: process.env.PAYSTACK_PUBLIC_KEY,
    webhookSecret: process.env.PAYSTACK_WEBHOOK_SECRET,
    callbackUrl: process.env.PAYSTACK_CALLBACK_URL || 'chopnow://payment/callback',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  bcrypt: {
    rounds: parseInt(process.env.BCRYPT_ROUNDS || '10', 10),
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
});
