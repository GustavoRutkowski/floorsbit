import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

extendZodWithOpenApi(z);

export const ResponseSchema = z
    .object({
        success: z.boolean()
    })
    .openapi('Response');

export const SuccessResponseSchema = ResponseSchema.extend({
    success: z.literal(true)
}).openapi('SuccessResponse');

export const ErrorResponseSchema = ResponseSchema.extend({
    success: z.literal(false),
    errors: z
        .object({
            global: z.array(z.string())
        })
        .catchall(z.array(z.string()))
}).openapi('ErrorResponse');
