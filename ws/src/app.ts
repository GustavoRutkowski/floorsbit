import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import WsRouter from './router.js';
import PlayersService from './services/players.service.js';
import RoomsService from './services/rooms.service.js';

const DEFAULT_HOST = '0.0.0.0';
const DEFAULT_PORT = 3001;
const SHUTDOWN_TIMEOUT_MS = 5000;

interface WebSocketOptions {
    host?: string;
    port?: number;
    apiBaseUrl?: string;
    logger?: Pick<Console, 'info' | 'error'>;
}

export function getWebSocketConfig(env: NodeJS.ProcessEnv = process.env) {
    const host = env.WS_HOST?.trim() || DEFAULT_HOST;
    const portText = env.WS_PORT?.trim() || String(DEFAULT_PORT);
    const port = Number(portText);
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
        throw new RangeError('WS_PORT deve ser um inteiro entre 0 e 65535.');
    }
    const apiBaseUrl = (env.API_BASE_URL?.trim() || 'http://localhost:4444').replace(/\/$/, '');
    return { host, port, apiBaseUrl };
}

function getCharacters(): ReadonlySet<string> {
    const charactersPath = new URL('../../common/characters.json', import.meta.url);
    const data: unknown = JSON.parse(readFileSync(charactersPath, 'utf8'));
    if (!Array.isArray(data)) throw new TypeError('characters.json deve conter uma lista.');
    const ids = data.flatMap((item): string[] => {
        if (
            typeof item === 'object' &&
            item !== null &&
            'id' in item &&
            typeof item.id === 'string' &&
            'name' in item &&
            typeof item.name === 'string' &&
            'sprite' in item &&
            typeof item.sprite === 'string'
        )
            return [item.id];
        return [];
    });
    if (ids.length !== data.length || new Set(ids).size !== ids.length) {
        throw new TypeError('characters.json contém personagens inválidos ou duplicados.');
    }
    return new Set(ids);
}

export function createWebSocketServer(options: WebSocketOptions = {}): WebSocketServer {
    const defaults = getWebSocketConfig();
    const host = options.host ?? defaults.host;
    const port = options.port ?? defaults.port;
    const apiBaseUrl = options.apiBaseUrl ?? defaults.apiBaseUrl;
    const logger = options.logger ?? console;
    const players = new PlayersService(apiBaseUrl, getCharacters());
    const rooms = new RoomsService(players, apiBaseUrl);
    const router = new WsRouter(players, rooms, logger);
    const server = new WebSocketServer({
        host,
        port,
        maxPayload: 64 * 1024,
        perMessageDeflate: false
    });

    server.on('connection', socket => router.attach(socket));
    server.on('error', error => logger.error('Erro no servidor WebSocket.', error.message));
    return server;
}

export async function startWebSocketServer(
    options: WebSocketOptions = {}
): Promise<WebSocketServer> {
    const config = getWebSocketConfig();
    const server = createWebSocketServer(options);
    await new Promise<void>((resolveListening, rejectListening) => {
        server.once('listening', resolveListening);
        server.once('error', rejectListening);
    });
    const address = server.address();
    const host = typeof address === 'object' && address !== null ? address.address : config.host;
    const port = typeof address === 'object' && address !== null ? address.port : config.port;
    (options.logger ?? console).info(`Servidor WS escutando em ws://${host}:${port}`);
    return server;
}

export function closeWebSocketServer(server: WebSocketServer): Promise<void> {
    if (server.address() === null) return Promise.resolve();
    return new Promise((resolveClose, rejectClose) => {
        const clients = [...server.clients];
        const timeout = setTimeout(() => {
            for (const client of clients) {
                if (client.readyState !== WebSocket.CLOSED) client.terminate();
            }
        }, SHUTDOWN_TIMEOUT_MS);
        timeout.unref();
        for (const client of clients) {
            if (client.readyState === WebSocket.OPEN) client.close(1001, 'Servidor encerrando');
        }
        server.close(error => {
            clearTimeout(timeout);
            if (error) rejectClose(error);
            else resolveClose();
        });
    });
}

async function runServer(): Promise<void> {
    const server = await startWebSocketServer();
    let closing = false;
    const shutdown = (signal: string) => {
        if (closing) return;
        closing = true;
        console.info(`Recebido ${signal}; encerrando servidor WS.`);
        void closeWebSocketServer(server).catch(error => {
            console.error('Falha ao encerrar servidor WS.', error);
            process.exitCode = 1;
        });
    };
    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    runServer().catch(error => {
        console.error('Falha ao iniciar servidor WS.', error);
        process.exitCode = 1;
    });
}
