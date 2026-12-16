import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { SuccessResponseSchema } from './global.schemas.js';

extendZodWithOpenApi(z);

const UsernameSchema = z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(20, 'Username must be at most 20 characters.')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may contain only letters, numbers, and underscores.')
    .openapi({ example: 'joao_silva' });

const EmailSchema = z
    .email('Enter a valid email address.')
    .trim()
    .toLowerCase()
    .openapi({ example: 'joao_silva@example.com' });

const RegistrationPasswordSchema = z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(72, 'Password must be at most 72 characters.')
    .regex(/[a-z]/, 'Password must contain a lowercase letter.')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter.')
    .regex(/[0-9]/, 'Password must contain a number.')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain a special character.')
    .refine(password => new TextEncoder().encode(password).length <= 72, {
        message: 'Password must be at most 72 bytes.'
    });

const CredentialPasswordSchema = z
    .string()
    .min(1, 'Password is required.')
    .refine(password => new TextEncoder().encode(password).length <= 72, {
        message: 'Password must be at most 72 bytes.'
    });

export const RegisterSchema = z
    .object({
        username: UsernameSchema,
        email: EmailSchema,
        password: RegistrationPasswordSchema
    })
    .strict()
    .openapi('Register');

export const LoginSchema = z
    .union([
        z.object({ username: UsernameSchema, password: CredentialPasswordSchema }).strict(),
        z.object({ email: EmailSchema, password: CredentialPasswordSchema }).strict()
    ])
    .openapi('Login');

const PublicUserSchema = z
    .object({
        id: z.uuid().openapi({ example: 'c1ab5b04-3342-4c28-9df5-8de55b6fdac6' }),
        username: UsernameSchema,
        email: EmailSchema
    })
    .openapi('User');

export const RegisterResponseSchema = SuccessResponseSchema.extend({
    user: PublicUserSchema
}).openapi('RegisterResponse');

export const LoginResponseSchema = SuccessResponseSchema.extend({
    token: z.jwt().openapi({ description: 'JWT access token.' }),
    user: PublicUserSchema
}).openapi('LoginResponse');

export const CurrentUserResponseSchema = SuccessResponseSchema.extend({
    user: PublicUserSchema
}).openapi('CurrentUserResponse');
