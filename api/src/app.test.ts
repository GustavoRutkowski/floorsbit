import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { createServer, type Server } from 'node:http';
import { createApp } from './app.js';

let server: Server;
let baseUrl: string;

describe('HTTP app with injected services', () => {
    beforeAll(async () => {
        server = createServer(createApp());
        await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('HTTP server did not start.');
        baseUrl = `http://127.0.0.1:${address.port}`;
    });

    afterAll(async () => {
        await new Promise<void>((resolve, reject) =>
            server.close(error => (error ? reject(error) : resolve()))
        );
    });

    it('serves the generated OpenAPI paths', async () => {
        const response = await fetch(`${baseUrl}/docs`);

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toContain('text/html');
    });

    it('requires authentication on the singleton routers', async () => {
        const [authResponse, setsResponse] = await Promise.all([
            fetch(`${baseUrl}/auth/me`),
            fetch(`${baseUrl}/sets/me`)
        ]);

        expect(authResponse.status).toBe(401);
        expect(setsResponse.status).toBe(401);
    });

    it('mounts nested question routes on the sets singleton', async () => {
        const response = await fetch(`${baseUrl}/sets/SETCODE1/questions`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                statement: 'Question',
                answer_options: ['A', 'B'],
                correct_answer_index: 0
            })
        });

        expect(response.status).toBe(401);
    });
});
