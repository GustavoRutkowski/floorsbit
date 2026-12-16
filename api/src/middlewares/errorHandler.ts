import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import ApiError from '../utils/ApiError.js';
import { formatErrors } from '../utils/formatErrors.js';

function getErrorCode(error: unknown): string | undefined {
    if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
    return typeof error.code === 'string' ? error.code : undefined;
}

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) {
        return res.status(400).json({ success: false, errors: formatErrors(error) });
    }

    if (error instanceof ApiError) {
        return res.status(error.getStatus()).json({
            success: false,
            errors: { global: [error.message] }
        });
    }

    const code = getErrorCode(error);
    if (code === 'P2002') {
        return res.status(409).json({
            success: false,
            errors: { global: ['A resource with these values already exists.'] }
        });
    }
    if (code === 'P2003') {
        return res.status(409).json({
            success: false,
            errors: { global: ['The operation conflicts with related resources.'] }
        });
    }
    if (code === 'P2025') {
        return res
            .status(404)
            .json({ success: false, errors: { global: ['Resource not found.'] } });
    }

    if (typeof error === 'object' && error !== null && 'status' in error && error.status === 400) {
        return res.status(400).json({
            success: false,
            errors: { global: ['Invalid JSON request body.'] }
        });
    }

    return res.status(500).json({
        success: false,
        errors: { global: ['Internal server error.'] }
    });
};

export default errorHandler;
