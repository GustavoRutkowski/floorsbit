import { once } from 'node:events';
import { expect, it } from '@jest/globals';
import { WebSocket } from 'ws';
import { closeWebSocketServer, createWebSocketServer } from './app.js';

it('servidor inicializa com os personagens e exige sessão antes dos comandos', async () => {
    const server = createWebSocketServer({
        host: '127.0.0.1',
        port: 0,
        logger: { info: () => {}, error: () => {} }
    });
    let client: WebSocket | undefined;
    try {
        await once(server, 'listening');
        const address = server.address();
        if (!address || typeof address === 'string') {
            throw new Error('Servidor não informou um endereço TCP.');
        }
        client = new WebSocket(`ws://127.0.0.1:${address.port}`);
        await once(client, 'open');
        const message = once(client, 'message');
        client.send(JSON.stringify({ type: 'room:list', payload: {} }));
        const [raw] = await message;
        expect(JSON.parse(raw.toString())).toEqual({
            type: 'error',
            payload: {
                code: 'SESSION_REQUIRED',
                message: 'Envie session.hello antes deste comando.',
                retryable: false
            }
        });
    } finally {
        if (client?.readyState === WebSocket.OPEN) client.close();
        await closeWebSocketServer(server);
    }
}, 5000);
