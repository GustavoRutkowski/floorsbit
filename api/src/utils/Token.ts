import jwt, { type JwtPayload, type Secret } from 'jsonwebtoken';
import ApiError from './ApiError.js';

const TOKEN_LIFETIME_SECONDS = 60 * 60;

function getSecret(): Secret {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new ApiError('JWT_SECRET is not configured.', 500);
    return secret;
}

class Token {
    public static encode(userId: string): string {
        return jwt.sign({}, getSecret(), {
            subject: userId,
            expiresIn: TOKEN_LIFETIME_SECONDS
        });
    }

    public static verify(token: string): JwtPayload {
        const secret = getSecret();
        try {
            const decoded = jwt.verify(token, secret);
            if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
                throw new Error('Invalid token payload');
            }
            return decoded;
        } catch {
            throw new ApiError('Invalid or expired token.', 401);
        }
    }
}

export default Token;
