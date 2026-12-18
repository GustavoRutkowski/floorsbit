import { describe, expect, it } from '@jest/globals';
import { WebSocket } from 'ws';
import PlayersService from './players.service.js';

describe('PlayersService', () => {
    it('impede alternar para outra identidade autenticada na mesma conexão', async () => {
        let activeUser = { id: 'user-one', username: 'One' };
        const fetcher: typeof fetch = async () =>
            new Response(JSON.stringify({ success: true, user: activeUser }), { status: 200 });
        const players = new PlayersService('http://api.test', new Set(['bobabao']), fetcher);
        const socket = { close: () => {} } as unknown as WebSocket;

        const authenticated = await players.connect('token-one', 'bobabao', socket);
        expect(authenticated.userId).toBe('user-one');

        activeUser = { id: 'user-two', username: 'Two' };
        await expect(players.connect('token-two', 'bobabao', socket)).rejects.toMatchObject({
            code: 'SESSION_ALREADY_BOUND'
        });
        expect(players.getBySocket(socket)?.userId).toBe('user-one');
    });
});
