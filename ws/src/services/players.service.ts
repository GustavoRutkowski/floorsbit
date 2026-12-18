import type { WebSocket } from 'ws';
import type { PlayerState } from '../events/players.events.js';

interface ApiUserResponse {
    success: boolean;
    user?: { id: string; username: string };
}

export class PlayerServiceError extends Error {
    constructor(
        message: string,
        public readonly code: string
    ) {
        super(message);
        this.name = 'PlayerServiceError';
    }
}

export default class PlayersService {
    private readonly players = new Map<string, PlayerState>();
    private readonly socketOwners = new Map<WebSocket, string>();

    constructor(
        private readonly apiBaseUrl: string,
        private readonly characters: ReadonlySet<string>,
        private readonly fetcher: typeof fetch = fetch
    ) {}

    async connect(token: string, characterId: string, socket: WebSocket): Promise<PlayerState> {
        if (!this.characters.has(characterId)) {
            throw new PlayerServiceError('Personagem indisponível.', 'INVALID_CHARACTER');
        }

        let response: Response;
        try {
            response = await this.fetcher(`${this.apiBaseUrl}/auth/me`, {
                headers: { authorization: `Bearer ${token}` },
                signal: AbortSignal.timeout(5000)
            });
        } catch {
            throw new PlayerServiceError('A API está indisponível.', 'AUTH_SERVICE_UNAVAILABLE');
        }

        if (!response.ok) {
            throw new PlayerServiceError('Token inválido ou expirado.', 'UNAUTHORIZED');
        }

        const result = (await response.json()) as ApiUserResponse;
        if (!result.success || !result.user?.id || !result.user.username) {
            throw new PlayerServiceError(
                'Resposta inválida da API de autenticação.',
                'AUTH_FAILED'
            );
        }
        const boundUserId = this.socketOwners.get(socket);
        if (boundUserId && boundUserId !== result.user.id) {
            throw new PlayerServiceError(
                'Esta conexão já está vinculada a outra sessão.',
                'SESSION_ALREADY_BOUND'
            );
        }

        const previous = this.players.get(result.user.id);
        if (previous?.socket && previous.socket !== socket) {
            this.socketOwners.delete(previous.socket);
            previous.socket.close(4001, 'Sessão reconectada');
        }

        const player: PlayerState = previous ?? {
            userId: result.user.id,
            username: result.user.username,
            characterId,
            token,
            socket,
            roomId: null,
            status: 'waiting',
            floor: 1,
            x: 50,
            y: 10,
            lastMovementSequence: -1,
            answeredQuestionIds: new Set()
        };
        player.username = result.user.username;
        player.characterId = characterId;
        player.token = token;
        player.socket = socket;
        this.players.set(player.userId, player);
        this.socketOwners.set(socket, player.userId);
        return player;
    }

    getBySocket(socket: WebSocket): PlayerState | undefined {
        const userId = this.socketOwners.get(socket);
        return userId ? this.players.get(userId) : undefined;
    }

    get(userId: string): PlayerState | undefined {
        return this.players.get(userId);
    }

    connected(): PlayerState[] {
        return [...this.players.values()].filter(player => player.socket !== null);
    }

    disconnect(socket: WebSocket): PlayerState | undefined {
        const player = this.getBySocket(socket);
        this.socketOwners.delete(socket);
        if (!player || player.socket !== socket) return undefined;
        player.socket = null;
        return player;
    }
}
