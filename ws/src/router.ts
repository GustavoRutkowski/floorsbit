import { WebSocket, type RawData } from 'ws';
import PlayersHandlers from './handlers/players.handlers.js';
import RoomsHandlers from './handlers/rooms.handlers.js';
import PlayersService, { PlayerServiceError } from './services/players.service.js';
import RoomsService, { RoomServiceError } from './services/rooms.service.js';

interface Envelope {
    type: string;
    payload: Record<string, unknown>;
    request_id?: string;
}

interface Logger {
    error(message: string, detail?: unknown): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseMessage(data: RawData, isBinary: boolean): Envelope {
    if (isBinary)
        throw new RoomServiceError('Mensagens binárias não são suportadas.', 'INVALID_MESSAGE');
    let value: unknown;
    try {
        value = JSON.parse(data.toString());
    } catch {
        throw new RoomServiceError('A mensagem deve conter JSON válido.', 'INVALID_MESSAGE');
    }
    if (
        !isRecord(value) ||
        typeof value.type !== 'string' ||
        value.type.length > 80 ||
        !isRecord(value.payload) ||
        (value.request_id !== undefined &&
            (typeof value.request_id !== 'string' ||
                value.request_id.trim() === '' ||
                value.request_id.length > 128))
    ) {
        throw new RoomServiceError('Envelope da mensagem inválido.', 'INVALID_MESSAGE');
    }
    const envelope: Envelope = { type: value.type, payload: value.payload };
    if (typeof value.request_id === 'string') envelope.request_id = value.request_id;
    return envelope;
}

function send(socket: WebSocket, type: string, payload: unknown, requestId?: string): void {
    if (socket.readyState !== WebSocket.OPEN) return;
    const message = requestId ? { type, payload, request_id: requestId } : { type, payload };
    socket.send(JSON.stringify(message));
}

function errorCode(error: unknown): string {
    if (error instanceof RoomServiceError) return error.code;
    if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof error.code === 'string'
    ) {
        return error.code;
    }
    return 'INTERNAL_ERROR';
}

export default class WsRouter {
    private readonly playersHandlers: PlayersHandlers;
    private readonly roomsHandlers: RoomsHandlers;
    private readonly lobbySubscribers = new Set<WebSocket>();
    private readonly rateWindows = new Map<WebSocket, { startedAt: number; count: number }>();

    constructor(
        private readonly players: PlayersService,
        private readonly rooms: RoomsService,
        private readonly logger: Logger = console
    ) {
        const broadcastRoom = (roomId: string, type: string, payload: unknown) => {
            const room = this.rooms.get(roomId);
            if (!room) return;
            for (const userId of room.participants) {
                const player = this.players.get(userId);
                if (player?.socket) send(player.socket, type, payload);
            }
        };
        const broadcastLobby = (type: string, payload: unknown) => {
            for (const socket of this.lobbySubscribers) send(socket, type, payload);
        };
        const broadcastRanking = (roomId: string) => {
            broadcastRoom(roomId, 'ranking:updated', {
                entries: this.rooms.ranking(roomId)
            });
        };
        this.roomsHandlers = new RoomsHandlers(
            players,
            rooms,
            send,
            broadcastRoom,
            broadcastLobby,
            broadcastRanking,
            socket => this.lobbySubscribers.add(socket),
            socket => this.lobbySubscribers.delete(socket)
        );
        this.playersHandlers = new PlayersHandlers(
            players,
            rooms,
            send,
            broadcastRoom,
            broadcastRanking,
            (roomId, reason) => this.roomsHandlers.finish(roomId, reason)
        );
    }

    attach(socket: WebSocket): void {
        socket.on('message', (data, isBinary) => {
            if (!this.allowMessage(socket)) {
                send(socket, 'error', {
                    code: 'RATE_LIMITED',
                    message: 'Muitas mensagens em pouco tempo.',
                    retryable: true
                });
                socket.close(1008, 'Rate limit exceeded');
                return;
            }
            void this.dispatch(socket, data, isBinary);
        });
        socket.on('close', () => {
            this.playersHandlers.disconnect(socket);
            this.lobbySubscribers.delete(socket);
            this.rateWindows.delete(socket);
        });
        socket.on('error', error => this.logger.error('Erro em conexão WS.', error.message));
    }

    private async dispatch(socket: WebSocket, data: RawData, isBinary: boolean): Promise<void> {
        let message: Envelope | undefined;
        try {
            message = parseMessage(data, isBinary);
            if (message.type !== 'session.hello' && !this.players.getBySocket(socket)) {
                throw new RoomServiceError(
                    'Envie session.hello antes deste comando.',
                    'SESSION_REQUIRED'
                );
            }
            switch (message.type) {
                case 'session.hello':
                    await this.playersHandlers.hello(socket, message.payload, message.request_id);
                    break;
                case 'room:list':
                    this.roomsHandlers.list(socket, message.payload, message.request_id);
                    break;
                case 'room:create':
                    this.roomsHandlers.create(socket, message.payload, message.request_id);
                    break;
                case 'room:configure':
                    this.roomsHandlers.configure(socket, message.payload, message.request_id);
                    break;
                case 'room:delete':
                    this.roomsHandlers.delete(socket, message.payload, message.request_id);
                    break;
                case 'room:join':
                    this.roomsHandlers.join(socket, message.payload, message.request_id);
                    break;
                case 'room:quit':
                    this.roomsHandlers.quit(socket, message.payload, message.request_id);
                    break;
                case 'room:kick':
                    this.roomsHandlers.moderate(socket, message.payload, false, message.request_id);
                    break;
                case 'room:ban':
                    this.roomsHandlers.moderate(socket, message.payload, true, message.request_id);
                    break;
                case 'match:start':
                    await this.roomsHandlers.start(socket, message.payload, message.request_id);
                    break;
                case 'match:end':
                    this.roomsHandlers.rejectClientEnd();
                    break;
                case 'player:move':
                    this.playersHandlers.move(socket, message.payload, message.request_id);
                    break;
                case 'player:answer':
                    this.playersHandlers.answer(socket, message.payload, message.request_id);
                    break;
                default:
                    throw new RoomServiceError('Tipo de evento desconhecido.', 'INVALID_MESSAGE');
            }
        } catch (error) {
            const code = errorCode(error);
            if (code === 'INTERNAL_ERROR')
                this.logger.error('Falha ao processar mensagem WS.', error);
            send(
                socket,
                'error',
                {
                    code,
                    message:
                        error instanceof RoomServiceError || error instanceof PlayerServiceError
                            ? error.message
                            : 'Não foi possível processar a mensagem.',
                    retryable:
                        code === 'API_UNAVAILABLE' ||
                        code === 'AUTH_SERVICE_UNAVAILABLE' ||
                        code === 'INTERNAL_ERROR'
                },
                message?.request_id
            );
        }
    }

    private allowMessage(socket: WebSocket): boolean {
        const now = Date.now();
        const window = this.rateWindows.get(socket);
        if (!window || now - window.startedAt >= 1000) {
            this.rateWindows.set(socket, { startedAt: now, count: 1 });
            return true;
        }
        window.count += 1;
        return window.count <= 40;
    }
}
