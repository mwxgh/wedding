function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  webOrigins: (process.env.WEB_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim()),
  databaseUrl: () => required('DATABASE_URL'),
  /** Public URL of this api: Google sends the browser back to <it>/admin/auth/google/callback */
  publicApiUrl: (process.env.PUBLIC_API_URL ?? 'http://localhost:3001').replace(
    /\/$/,
    '',
  ),
  /** Sign in with Google: on when both are set */
  google: {
    clientId: process.env.OAUTH_GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.OAUTH_GOOGLE_CLIENT_SECRET ?? '',
  },
  jwt: {
    secret: () => required('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },
  s3: {
    endpoint: () => required('S3_ENDPOINT'),
    region: process.env.S3_REGION ?? 'us-east-1',
    accessKey: () => required('S3_ACCESS_KEY'),
    secretKey: () => required('S3_SECRET_KEY'),
    bucket: process.env.S3_BUCKET ?? 'wedding',
  },
  /** Encrypts secrets kept in the database (payOS keys) */
  settingsSecret: () => required('SETTINGS_SECRET'),
  payos: {
    /** Public site, where payOS sends the guest back after checkout */
    siteUrl: (process.env.PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(
      /\/$/,
      '',
    ),
    /** How long a gift QR stays valid */
    ttlMinutes: Number(process.env.PAYOS_TTL_MINUTES ?? 15),
  },
  uploadMaxBytes: Number(process.env.UPLOAD_MAX_MB ?? 15) * 1024 * 1024,
  /** AI moderation of check-ins (BytePlus ModelArk, OpenAI-compatible): on when key and model are set */
  ark: {
    apiKey: process.env.ARK_API_KEY ?? '',
    model: process.env.ARK_MODEL ?? '',
    baseUrl: (
      process.env.ARK_BASE_URL ??
      'https://ark.ap-southeast.bytepluses.com/api/v3'
    ).replace(/\/$/, ''),
  },
};
