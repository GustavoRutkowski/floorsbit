import { z } from 'zod';
import { SuccessResponseSchema } from './global.schemas.js';
import { QuestionInputSchema } from './questions.schemas.js';

export const SetVisibilitySchema = z.enum(['public', 'private', 'hidden']);

export const SetInputSchema = z
    .object({
        name: z.string().trim().min(1).max(80),
        visibility: SetVisibilitySchema
    })
    .strict()
    .openapi('SetInput');

export const SetImportSchema = SetInputSchema.extend({
    questions: z.array(QuestionInputSchema).min(1).max(100)
})
    .strict()
    .openapi('SetImport');

export const SearchQuerySchema = z
    .object({ search: z.string().trim().max(100).optional() })
    .strict();

export const SetCodeSchema = z
    .string()
    .regex(/^[A-Za-z0-9_-]{8}$/)
    .transform(code => code.toUpperCase());

const OwnerSchema = z.object({ id: z.uuid(), username: z.string() }).openapi('SetOwner');

const SetSchema = z
    .object({
        id: z.uuid(),
        code: z.string(),
        name: z.string(),
        visibility: SetVisibilitySchema,
        owner: OwnerSchema
    })
    .openapi('QuestionSet');

export const SetListResponseSchema = SuccessResponseSchema.extend({
    sets: z.array(SetSchema.extend({ questionCount: z.number().int().nonnegative() }))
}).openapi('SetListResponse');

export const SetDetailResponseSchema = SuccessResponseSchema.extend({
    set: SetSchema
}).openapi('SetDetailResponse');
