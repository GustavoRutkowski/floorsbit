import type { WebSocket } from 'ws';
import type { PlayerState } from '../events/players.events.js';
import type { RoomSettings } from '../events/rooms.events.js';
import PlayersService from '../services/players.service.js';
import RoomsService, { RoomServiceError } from '../services/rooms.service.js';

type Send = (socket: WebSocket, type: string, payload: unknown, requestId?: string) => void;
type BroadcastRoom = (roomId: string, type: string, payload: unknown) => void;
type BroadcastLobby = (type: string, payload: unknown) => void;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const ROOM_SETTING_FIELDS = new Set([
    'name',
    'questions_set_code',
    'password',
    'max_players',
    'notebooks_per_floor',
    'floors',
    'time_limit_seconds',
    'mode'
]);

function parseSettings(payload: Record<string, unknown>, partial = false): Partial<RoomSettings> {
    if (Object.keys(payload).some(key => !ROOM_SETTING_FIELDS.has(key))) {
        throw new RoomServiceError(
            'Configuração da sala contém campos desconhecidos.',
            'INVALID_ROOM_SETTINGS'
        );
    }
    const parsed: Partial<RoomSettings> = {};
    if (payload.name !== undefined) {
        if (typeof payload.name !== 'string')
            throw new RoomServiceError('Nome inválido.', 'INVALID_ROOM_SETTINGS');
        parsed.name = payload.name;
    }
    if (payload.questions_set_code !== undefined) {
        if (payload.questions_set_code !== null && typeof payload.questions_set_code !== 'string') {
            throw new RoomServiceError('Código do set inválido.', 'INVALID_ROOM_SETTINGS');
        }
        parsed.questionsSetCode = payload.questions_set_code as string | null;
    }
    if (payload.password !== undefined) {
        if (payload.password !== null && typeof payload.password !== 'string') {
            throw new RoomServiceError('Senha inválida.', 'INVALID_ROOM_SETTINGS');
        }
        parsed.password = payload.password as string | null;
    }
    if (payload.max_players !== undefined) parsed.maxPlayers = payload.max_players as number;
    if (payload.notebooks_per_floor !== undefined)
        parsed.notebooksPerFloor = payload.notebooks_per_floor as number;
    if (payload.floors !== undefined) parsed.floors = payload.floors as number;
    if (payload.time_limit_seconds !== undefined)
        parsed.timeLimitSeconds = payload.time_limit_seconds as number | null;
    if (payload.mode !== undefined) parsed.mode = payload.mode as RoomSettings['mode'];
    if (!partial) {
        parsed.questionsSetCode ??= null;
        parsed.password ??= null;
        parsed.timeLimitSeconds ??= null;
    }
    if (
        !partial &&
        ['name', 'max_players', 'notebooks_per_floor', 'floors', 'mode'].some(
            key => payload[key] === undefined
        )
    ) {
        throw new RoomServiceError('Configuração da sala incompleta.', 'INVALID_ROOM_SETTINGS');
    }
    return parsed;
}

export default class RoomsHandlers {
    private readonly matchTimers = new Map<string, NodeJS.Timeout>();

    constructor(
        private readonly players: PlayersService,
        private readonly rooms: RoomsService,
        private readonly send: Send,
        private readonly broadcastRoom: BroadcastRoom,
        private readonly broadcastLobby: BroadcastLobby,
        private readonly broadcastRanking: (roomId: string) => void,
        private readonly subscribeLobby: (socket: WebSocket) => void,
        private readonly unsubscribeLobby: (socket: WebSocket) => void
    ) {}

    list(socket: WebSocket, payload: unknown, requestId?: string): void {
        if (!isRecord(payload) || Object.keys(payload).length > 0) {
            throw new RoomServiceError('room:list não aceita parâmetros.', 'INVALID_MESSAGE');
        }
        this.subscribeLobby(socket);
        this.send(socket, 'room:list:result', { rooms: this.rooms.list() }, requestId);
    }

    create(socket: WebSocket, payload: unknown, requestId?: string): void {
        const player = this.requirePlayer(socket);
        if (!isRecord(payload)) throw new RoomServiceError('Payload inválido.', 'INVALID_MESSAGE');
        const room = this.rooms.create(player, parseSettings(payload) as RoomSettings);
        this.unsubscribeLobby(socket);
        const snapshot = this.rooms.snapshot(room.id);
        this.send(socket, 'room:snapshot', snapshot, requestId);
        this.broadcastLobby('room:created', {
            room: this.rooms.list().find(item => item.room_id === room.id)
        });
    }

    join(socket: WebSocket, payload: unknown, requestId?: string): void {
        const player = this.requirePlayer(socket);
        if (
            !isRecord(payload) ||
            Object.keys(payload).some(key => !['room_id', 'password'].includes(key)) ||
            typeof payload.room_id !== 'string' ||
            (payload.password !== undefined && typeof payload.password !== 'string')
        ) {
            throw new RoomServiceError('Dados para entrar na sala inválidos.', 'INVALID_MESSAGE');
        }
        const room = this.rooms.join(
            player,
            payload.room_id,
            payload.password as string | undefined
        );
        this.unsubscribeLobby(socket);
        const snapshot = this.rooms.snapshot(room.id);
        this.send(socket, 'room:snapshot', snapshot, requestId);
        this.broadcastRoom(room.id, 'room:player:joined', {
            user_id: player.userId,
            username: player.username,
            character_id: player.characterId
        });
        this.broadcastRoom(room.id, 'room:snapshot', snapshot);
        this.broadcastLobby('room:updated', this.rooms.list());
    }

    configure(socket: WebSocket, payload: unknown, requestId?: string): void {
        const player = this.requirePlayer(socket);
        if (!isRecord(payload) || Object.keys(payload).length === 0) {
            throw new RoomServiceError('Configuração vazia ou inválida.', 'INVALID_ROOM_SETTINGS');
        }
        const room = this.rooms.configure(player, parseSettings(payload, true));
        const snapshot = this.rooms.snapshot(room.id);
        this.broadcastRoom(room.id, 'room:snapshot', snapshot);
        this.send(socket, 'room:snapshot', snapshot, requestId);
        this.broadcastLobby('room:updated', this.rooms.list());
    }

    delete(socket: WebSocket, payload: unknown, requestId?: string): void {
        const player = this.requirePlayer(socket);
        const roomId = player.roomId;
        if (!roomId) throw new RoomServiceError('Você não está em uma sala.', 'NOT_IN_ROOM');
        if (!isRecord(payload) || Object.keys(payload).length > 0) {
            throw new RoomServiceError('room:delete não aceita parâmetros.', 'INVALID_MESSAGE');
        }
        const formerParticipants = this.rooms.delete(player, roomId);
        for (const member of formerParticipants) {
            if (member.socket) this.subscribeLobby(member.socket);
            if (member.socket)
                this.send(
                    member.socket,
                    'room:deleted',
                    { room_id: roomId },
                    member === player ? requestId : undefined
                );
        }
        this.broadcastLobby('room:deleted', { room_id: roomId });
    }

    quit(socket: WebSocket, payload: unknown, requestId?: string): void {
        const player = this.requirePlayer(socket);
        if (!isRecord(payload) || Object.keys(payload).length > 0) {
            throw new RoomServiceError('room:quit não aceita parâmetros.', 'INVALID_MESSAGE');
        }
        const roomId = player.roomId;
        const room = this.rooms.leave(player);
        this.subscribeLobby(socket);
        this.send(
            socket,
            'room:player:left',
            { room_id: roomId, user_id: player.userId },
            requestId
        );
        if (room) {
            this.broadcastRoom(room.id, 'room:player:left', { user_id: player.userId });
            this.broadcastRoom(room.id, 'room:snapshot', this.rooms.snapshot(room.id));
        }
        this.broadcastLobby('room:updated', this.rooms.list());
    }

    moderate(socket: WebSocket, payload: unknown, ban: boolean, requestId?: string): void {
        const owner = this.requirePlayer(socket);
        if (
            !isRecord(payload) ||
            Object.keys(payload).some(key => key !== 'user_id') ||
            typeof payload.user_id !== 'string'
        ) {
            throw new RoomServiceError('Jogador-alvo inválido.', 'INVALID_MESSAGE');
        }
        const roomId = owner.roomId;
        const room = this.rooms.moderate(owner, payload.user_id, ban);
        const target = this.players.get(payload.user_id);
        if (target?.socket) {
            this.subscribeLobby(target.socket);
            this.send(target.socket, ban ? 'room:banned' : 'room:kicked', { room_id: room.id });
        }
        this.broadcastRoom(room.id, 'room:player:left', {
            user_id: payload.user_id,
            reason: ban ? 'ban' : 'kick'
        });
        this.broadcastRoom(room.id, 'room:snapshot', this.rooms.snapshot(room.id));
        this.send(
            socket,
            ban ? 'room:ban:result' : 'room:kick:result',
            { room_id: roomId, user_id: payload.user_id },
            requestId
        );
        this.broadcastLobby('room:updated', this.rooms.list());
    }

    async start(socket: WebSocket, payload: unknown, requestId?: string): Promise<void> {
        const player = this.requirePlayer(socket);
        if (!isRecord(payload) || Object.keys(payload).length > 0) {
            throw new RoomServiceError('match:start não aceita parâmetros.', 'INVALID_MESSAGE');
        }
        const room = await this.rooms.startMatch(player);
        const match = room.match;
        if (!match)
            throw new RoomServiceError('Não foi possível iniciar a partida.', 'INTERNAL_ERROR');
        const started = {
            room_id: room.id,
            started_at: match.startedAt,
            deadline: match.deadline
        };
        this.broadcastRoom(room.id, 'match:started', started);
        this.send(socket, 'match:started', started, requestId);
        this.broadcastRoom(room.id, 'room:snapshot', this.rooms.snapshot(room.id));
        this.broadcastRanking(room.id);
        for (const userId of room.participants) {
            const participant = this.players.get(userId);
            if (!participant?.socket) continue;
            for (const question of this.rooms.questionsFor(participant)) {
                this.send(participant.socket, 'question.presented', question);
            }
        }
        if (match.deadline !== null) {
            const timer = setTimeout(
                () => this.finish(room.id, 'time_limit_reached'),
                Math.max(0, match.deadline - Date.now())
            );
            timer.unref();
            this.matchTimers.set(room.id, timer);
        }
    }

    rejectClientEnd(): never {
        throw new RoomServiceError(
            'match:end é um evento exclusivo do servidor.',
            'ACTION_NOT_ALLOWED'
        );
    }

    finish(roomId: string, reason: string): void {
        const ended = this.rooms.endMatch(roomId, reason);
        if (!ended) return;
        const timer = this.matchTimers.get(roomId);
        if (timer) clearTimeout(timer);
        this.matchTimers.delete(roomId);
        this.broadcastRoom(roomId, 'match:ended', {
            room_id: roomId,
            reason,
            entries: ended.ranking
        });
        this.broadcastRoom(roomId, 'room:snapshot', this.rooms.snapshot(roomId));
        this.broadcastRanking(roomId);
        this.broadcastLobby('room:updated', this.rooms.list());
    }

    private requirePlayer(socket: WebSocket): PlayerState {
        const player = this.players.getBySocket(socket);
        if (!player)
            throw new RoomServiceError(
                'Autentique-se antes de enviar comandos.',
                'SESSION_REQUIRED'
            );
        return player;
    }
}
