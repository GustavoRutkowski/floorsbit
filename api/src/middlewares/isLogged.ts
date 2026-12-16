import type { NextFunction, Response } from 'express';
import type AuthRequest from '../types/AuthRequest.js';
import ApiError from '../utils/ApiError.js';
import Token from '../utils/Token.js';

export default function isLogged(req: AuthRequest, res: Response, next: NextFunction) {
    const authorization = req.headers.authorization;
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        return res.status(401).json({
            success: false,
            errors: { global: ['A valid Bearer token is required.'] }
        });
    }

    try {
        const userId = Token.verify(match[1]).sub;
        if (!userId) {
            return res.status(401).json({
                success: false,
                errors: { global: ['Invalid or expired token.'] }
            });
        }
        req.userId = userId;
    } catch (error) {
        if (!(error instanceof ApiError) || error.getStatus() !== 401) {
            return next(error);
        }
        return res.status(401).json({
            success: false,
            errors: { global: ['Invalid or expired token.'] }
        });
    }

    next();
}
