import 'dotenv/config';
import express, { json } from 'express';
import cors from 'cors';
import authRouter from './routers/users.router.js';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './swagger.js';

const app = express();

app.use(json({ limit: '10mb' }));
app.use(cors({ methods: ['GET', 'POST'] }));

app.get('/', (_, res) => res.redirect('/docs'));

// Routers:
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/auth', authRouter);

// Server:
const API_PORT: number = Number(process.env.API_PORT) || 4444;
const API_HOST: string = process.env.API_HOST || 'localhost';

app.listen(API_PORT, API_HOST, () => {
    console.info(`API server running in port ${API_PORT}...`);
});
