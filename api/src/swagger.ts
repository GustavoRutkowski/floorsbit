import swaggerJsDoc from 'swagger-jsdoc';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import { ErrorResponseSchema } from './schemas/global.schemas.js';
import {
    CurrentUserResponseSchema,
    LoginResponseSchema,
    LoginSchema,
    RegisterResponseSchema,
    RegisterSchema
} from './schemas/users.schemas.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const registry = new OpenAPIRegistry();

registry.register('Register', RegisterSchema);
registry.register('Login', LoginSchema);
registry.register('RegisterResponse', RegisterResponseSchema);
registry.register('LoginResponse', LoginResponseSchema);
registry.register('CurrentUserResponse', CurrentUserResponseSchema);
registry.register('ErrorResponse', ErrorResponseSchema);

const generator = new OpenApiGeneratorV3(registry.definitions);
const zodComponents = generator.generateComponents();

const options: swaggerJsDoc.Options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Floorsbit API',
            description: 'Documentação da API do Floorsbit.',
            version: '1.0.0'
        },
        servers: [{ url: '/' }],
        tags: [{ name: 'Autenticação', description: 'Cadastro e autenticação de usuários.' }],
        components: {
            schemas: { ...zodComponents.components?.schemas },
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'Token JWT obtido no login.'
                }
            }
        }
    },
    apis: [join(__dirname, './routers/*.js')]
};

export const swaggerSpec = swaggerJsDoc(options);
