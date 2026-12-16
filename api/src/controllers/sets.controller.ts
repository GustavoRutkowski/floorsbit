import type { Request, Response } from 'express';
import type AuthRequest from '../types/AuthRequest.js';
import {
    SearchQuerySchema,
    SetCodeSchema,
    SetImportSchema,
    SetInputSchema
} from '../schemas/sets.schemas.js';
import SetService from '../services/sets.service.js';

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

export default class SetController {
    constructor(private readonly setService: SetService = new SetService()) {}

    async import(req: AuthRequest, res: Response) {
        const { body } = req;
        const data = parse(SetImportSchema, body);
        const set = await this.setService.import(data, authenticatedUserId(req));
        return res.status(201).json({ success: true, set });
    }

    async create(req: AuthRequest, res: Response) {
        const { body } = req;
        const data = parse(SetInputSchema, body);
        const set = await this.setService.create(data, authenticatedUserId(req));
        return res.status(201).json({ success: true, set });
    }

    async list({ query }: Request, res: Response) {
        const { search } = parse(SearchQuerySchema, query);
        const sets = await this.setService.listPublic(search);
        return res.status(200).json({ success: true, sets });
    }

    async listOwned(req: AuthRequest, res: Response) {
        const { search } = parse(SearchQuerySchema, req.query);
        const sets = await this.setService.listOwned(authenticatedUserId(req), search);
        return res.status(200).json({ success: true, sets });
    }

    async get(req: AuthRequest, res: Response) {
        const code = parse(SetCodeSchema, req.params.code);
        const set = await this.setService.get(code, req.userId);
        return res.status(200).json({ success: true, set });
    }

    async export(req: AuthRequest, res: Response) {
        const code = parse(SetCodeSchema, req.params.code);
        const set = await this.setService.export(code, req.userId);
        res.type('application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${code}.json"`);
        return res.status(200).json(set);
    }

    async update(req: AuthRequest, res: Response) {
        const code = parse(SetCodeSchema, req.params.code);
        const data = parse(SetInputSchema, req.body);
        const set = await this.setService.update(code, authenticatedUserId(req), data);
        return res.status(200).json({ success: true, set });
    }

    async delete(req: AuthRequest, res: Response) {
        const code = parse(SetCodeSchema, req.params.code);
        await this.setService.delete(code, authenticatedUserId(req));
        return res.status(204).send();
    }
}
