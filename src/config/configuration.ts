export default () => ({
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  database: {
    url: process.env.DATABASE_URL,
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD || '',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  sms: {
    accessKey: process.env.SMS_ACCESS_KEY,
    secretKey: process.env.SMS_SECRET_KEY,
    signName: process.env.SMS_SIGN_NAME || '智慧水务',
  },
  appMessage: {
    url: process.env.APP_MESSAGE_URL,
    appKey: process.env.APP_MESSAGE_APP_KEY,
  },
});
