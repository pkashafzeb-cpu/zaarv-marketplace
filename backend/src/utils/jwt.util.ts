import jwt, { SignOptions } from 'jsonwebtoken';

// Fail-fast guard: In production, JWT_SECRET MUST be explicitly set.
// In test/dev, fall back to a local-only secret so tests and local dev still work.
export function resolveJwtSecret(nodeEnv: string, secret?: string): string {
  if (secret && secret.trim().length > 0) return secret.trim();

  if (nodeEnv === 'production') {
    // Critical: Stop the process immediately — never sign tokens with a known key in production
    throw new Error(
      'FATAL: JWT_SECRET environment variable is required in production. Server cannot start without it.'
    );
  }

  // Non-production fallback for local development and test runners
  return 'zaarv-local-dev-secret-DO-NOT-USE-IN-PROD';
}

const JWT_SECRET = resolveJwtSecret(process.env.NODE_ENV || 'development', process.env.JWT_SECRET);
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn'];

export interface JwtPayload {
  userId: string;
  role: string;
}

export const generateToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

export const verifyToken = (token: string): JwtPayload => {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
};

// Exported for testing only
export { JWT_SECRET as _JWT_SECRET_FOR_TESTING, JWT_EXPIRES_IN as _JWT_EXPIRES_IN_FOR_TESTING };
