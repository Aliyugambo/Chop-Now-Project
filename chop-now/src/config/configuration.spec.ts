import configuration from './configuration';

describe('Configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('app config', () => {
    it('should return default port 3000', () => {
      delete process.env.APP_PORT;
      const config = configuration();
      expect(config.app.port).toBe(3000);
    });

    it('should return custom port from env', () => {
      process.env.APP_PORT = '8080';
      const config = configuration();
      expect(config.app.port).toBe(8080);
    });

    it('should return default api prefix', () => {
      delete process.env.APP_API_PREFIX;
      const config = configuration();
      expect(config.app.apiPrefix).toBe('api/v1');
    });

    it('should split cors origin into array', () => {
      process.env.APP_CORS_ORIGIN = 'http://localhost:3000,http://localhost:3001';
      const config = configuration();
      expect(config.app.corsOrigin).toEqual(['http://localhost:3000', 'http://localhost:3001']);
    });
  });

  describe('database config', () => {
    it('should return database url', () => {
      process.env.DATABASE_URL = 'postgresql://localhost:5432/test';
      const config = configuration();
      expect(config.database.url).toBe('postgresql://localhost:5432/test');
    });
  });

  describe('jwt config', () => {
    it('should return jwt settings', () => {
      process.env.JWT_SECRET = 'test-secret';
      process.env.JWT_EXPIRES_IN = '15m';
      const config = configuration();
      expect(config.jwt.secret).toBe('test-secret');
      expect(config.jwt.expiresIn).toBe('15m');
    });
  });
});
