import type { Response } from 'express';
import type AuthRequest from '../types/AuthRequest.js';
import { QuestionIdSchema, QuestionInputSchema } from '../schemas/questions.schemas.js';
import { SetCodeSchema } from '../schemas/sets.schemas.js';
import QuestionsService from '../services/questions.service.js';

function parse<T>(
    schema: {
        safeParse: (
            input: unknown
        ) => { success: true; data: T } | { success: false; error: Error };
    },
    input: unknown
): T {
    const result = schema.safeParse(input);
    if (!result.success) throw result.error;
    return result.data;
}

function authenticatedUserId(req: AuthRequest): string {
    if (!req.userId) throw new Error('Authenticated user is missing.');
    return req.userId;
}

export default class QuestionsController {
    constructor(private readonly service: QuestionsService = new QuestionsService()) {}

    async list(req: AuthRequest, res: Response) {
        const code = parse(SetCodeSchema, req.params.code);
        const questions = await this.service.list(code, req.userId);
        return res.status(200).json({ success: true, questions });
    }

    async create(req: AuthRequest, res: Response) {
        const code = parse(SetCodeSchema, req.params.code);
        const data = parse(QuestionInputSchema, req.body);
        const question = await this.service.create(code, authenticatedUserId(req), data);
        return res.status(201).json({ success: true, question });
    }

    async update(req: AuthRequest, res: Response) {
        const code = parse(SetCodeSchema, req.params.code);
        const id = parse(QuestionIdSchema, req.params.id);
        const data = parse(QuestionInputSchema, req.body);
        const question = await this.service.update(code, authenticatedUserId(req), id, data);
        return res.status(200).json({ success: true, question });
    }

    async delete(req: AuthRequest, res: Response) {
        const code = parse(SetCodeSchema, req.params.code);
        const id = parse(QuestionIdSchema, req.params.id);
        await this.service.delete(code, authenticatedUserId(req), id);
        return res.status(204).send();
    }
}
