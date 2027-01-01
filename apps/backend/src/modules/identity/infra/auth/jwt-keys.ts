import { env } from '@/infra/config/env';

export const JWT_ALGORITHM = 'RS256' as const;

export const jwtPrivateKey = Buffer.from(env.JWT_PRIVATE_KEY, 'base64');
export const jwtPublicKey = Buffer.from(env.JWT_PUBLIC_KEY, 'base64');
