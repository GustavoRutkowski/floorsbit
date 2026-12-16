import 'dotenv/config';
import express, { json } from 'express';
import cors from 'cors';
import usersRouter from './routers/users.router.js';
import setsRouter from './routers/sets.router.js';
import errorHandler from './middlewares/errorHandler.js';
import ApiError from './utils/ApiError.js';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './swagger.js';
import { fileURLToPath } from 'url';

export function createApp() {
    const app = express();
    const allowedOrigins = process.env.CORS_ORIGINS?.split(',')
        .map(origin => origin.trim())
        .filter(Boolean);

    app.use(json({ limit: '10mb' }));
    app.use(
        cors({
            origin: allowedOrigins?.length ? allowedOrigins : false,
            methods: ['GET', 'POST', 'PUT', 'DELETE']
        })
    );

    app.get('/', (_, res) => res.redirect('/docs'));

    app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
    app.use('/auth', usersRouter);
    app.use('/sets', setsRouter);
    app.use((_req, _res, next) => next(new ApiError('Route not found.', 404)));
    app.use(errorHandler);

    return app;
}

const app = createApp();
const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
    const API_PORT = Number(process.env.API_PORT) || 4444;
    const API_HOST = process.env.API_HOST || 'localhost';
    app.listen(API_PORT, API_HOST, () => {
        console.info(`API server running in port ${API_PORT}...`);
    });
}
