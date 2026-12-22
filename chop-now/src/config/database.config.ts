export const databaseConfig = () => ({
  database: {
    url: process.env.DATABASE_URL,
  },
});

export default databaseConfig;
