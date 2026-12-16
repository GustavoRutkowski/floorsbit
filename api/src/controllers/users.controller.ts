import type { Request, Response } from 'express';
import type AuthRequest from '../types/AuthRequest.js';
import UserService from '../services/users.service.js';
import { LoginSchema, RegisterSchema } from '../schemas/users.schemas.js';
import UnknownError from '../utils/UnknownError.js';
import { formatErrors } from '../utils/formatErrors.js';

export default class UserController {
    static async register({ body }: Request, res: Response) {
        const result = RegisterSchema.safeParse(body);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                errors: formatErrors(result.error)
            });
        }

        try {
            const user = await UserService.register(result.data);
            return res.status(201).json({ success: true, user });
        } catch (error) {
            return res.status(UnknownError.getHttpStatus(error)).json({
                success: false,
                errors: { global: [UnknownError.getMessage(error)] }
            });
        }
    }

    static async login({ body }: Request, res: Response) {
        const result = LoginSchema.safeParse(body);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                errors: formatErrors(result.error)
            });
        }

        try {
            const data = await UserService.login(result.data);
            return res.status(200).json({ success: true, ...data });
        } catch (error) {
            return res.status(UnknownError.getHttpStatus(error)).json({
                success: false,
                errors: { global: [UnknownError.getMessage(error)] }
            });
        }
    }

    static async getCurrentUser({ userId }: AuthRequest, res: Response) {
        if (!userId) {
            return res.status(401).json({
                success: false,
                errors: { global: ['Authentication is required.'] }
            });
        }

        try {
            const user = await UserService.getCurrentUser(userId);
            return res.status(200).json({ success: true, user });
        } catch (error) {
            return res.status(UnknownError.getHttpStatus(error)).json({
                success: false,
                errors: { global: [UnknownError.getMessage(error)] }
            });
        }
    }
}
