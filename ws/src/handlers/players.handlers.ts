import type { WebSocket } from 'ws';
import { PLAYER_EVENTS, type MovementDirection } from '../events/players.events.js';
import PlayersService from '../services/players.service.js';
import RoomsService, { RoomServiceError } from '../services/rooms.service.js';

type Send = (socket: WebSocket, type: string, payload: unknown, requestId?: string) => void;
type BroadcastRoom = (roomId: string, type: string, payload: unknown) => void;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export default class PlayersHandlers {
    constructor(
        private readonly players: PlayersService,
        private readonly rooms: RoomsService,
        private readonly send: Send,
        private readonly broadcastRoom: BroadcastRoom,
        private readonly broadcastRanking: (roomId: string) => void,
        private readonly finishMatch: (roomId: string, reason: string) => void
    ) {}

    async hello(socket: WebSocket, payload: unknown, requestId?: string): Promise<void> {
        if (
            !isRecord(payload) ||
            Object.keys(payload).some(
                key => !['protocol_version', 'token', 'character_id'].includes(key)
            ) ||
            payload.protocol_version !== 1 ||
            typeof payload.token !== 'string' ||
            payload.token.trim().length < 20 ||
            typeof payload.character_id !== 'string' ||
            payload.character_id.trim() === ''
        ) {
            throw new RoomServiceError('Dados de sessão inválidos.', 'INVALID_MESSAGE');
        }
        const existing = this.players.getBySocket(socket);
        if (existing && existing.characterId !== payload.character_id) {
            throw new RoomServiceError('Esta conexão já possui uma sessão.', 'ACTION_NOT_ALLOWED');
        }
        const player = await this.players.connect(payload.token, payload.character_id, socket);
        this.send(
            socket,
            PLAYER_EVENTS.sessionReady,
            {
                protocol_version: 1,
                user_id: player.userId,
                username: player.username
            },
            requestId
        );
        if (player.roomId) {
            this.send(socket, 'room:snapshot', this.rooms.snapshot(player.roomId));
            const room = this.rooms.get(player.roomId);
            if (room?.status === 'playing') {
                for (const question of this.rooms.questionsFor(player)) {
                    this.send(socket, PLAYER_EVENTS.questionPresented, question);
                }
            }
            this.broadcastRoom(player.roomId, 'room:snapshot', this.rooms.snapshot(player.roomId));
        }
    }

    move(socket: WebSocket, payload: unknown, requestId?: string): void {
        const player = this.requirePlayer(socket);
        if (
            !isRecord(payload) ||
            Object.keys(payload).some(key => !['sequence', 'direction'].includes(key)) ||
            !Number.isSafeInteger(payload.sequence) ||
            typeof payload.direction !== 'string'
        ) {
            throw new RoomServiceError('Intenção de movimento inválida.', 'INVALID_MESSAGE');
        }
        const { room, floorChanged, finished } = this.rooms.move(
            player,
            payload.direction as MovementDirection,
            payload.sequence as number
        );
        const update = {
            user_id: player.userId,
            username: player.username,
            character_id: player.characterId,
            sequence: player.lastMovementSequence,
            direction: payload.direction,
            x: player.x,
            y: player.y,
            floor: player.floor,
            status: player.status
        };
        this.broadcastRoom(room.id, PLAYER_EVENTS.moved, update);
        if (floorChanged) {
            for (const question of this.rooms.questionsFor(player)) {
                this.send(socket, PLAYER_EVENTS.questionPresented, question);
            }
        }
        this.broadcastRanking(room.id);
        if (finished) this.finishIfComplete(room.id);
        if (requestId) this.send(socket, PLAYER_EVENTS.moved, update, requestId);
    }

    answer(socket: WebSocket, payload: unknown, requestId?: string): void {
        const player = this.requirePlayer(socket);
        if (
            !isRecord(payload) ||
            Object.keys(payload).some(key => !['question_id', 'option_index'].includes(key)) ||
            typeof payload.question_id !== 'string' ||
            !Number.isSafeInteger(payload.option_index) ||
            (payload.option_index as number) < 0
        ) {
            throw new RoomServiceError('Resposta inválida.', 'INVALID_MESSAGE');
        }
        const { room, result } = this.rooms.answer(
            player,
            payload.question_id,
            payload.option_index as number
        );
        this.send(socket, PLAYER_EVENTS.answerResult, result, requestId);
        if (player.status === 'eliminated') {
            this.broadcastRoom(room.id, PLAYER_EVENTS.eliminated, {
                user_id: player.userId,
                reason: 'wrong_answer'
            });
        }
        this.broadcastRanking(room.id);
        this.finishIfComplete(room.id);
    }

    disconnect(socket: WebSocket): void {
        const player = this.players.disconnect(socket);
        if (player?.roomId) {
            this.broadcastRoom(player.roomId, 'room:snapshot', this.rooms.snapshot(player.roomId));
        }
    }

    private requirePlayer(socket: WebSocket) {
        const player = this.players.getBySocket(socket);
        if (!player)
            throw new RoomServiceError(
                'Autentique-se antes de enviar comandos.',
                'SESSION_REQUIRED'
            );
        return player;
    }

    private finishIfComplete(roomId: string): void {
        const room = this.rooms.get(roomId);
        if (!room || room.status !== 'playing') return;
        const active = [...room.participants]
            .map(userId => this.players.get(userId))
            .filter(player => player?.status === 'playing');
        const everyoneDone = [...room.participants]
            .map(userId => this.players.get(userId))
            .every(player => player?.status === 'finished' || player?.status === 'eliminated');
        if (everyoneDone || (room.mode === 'deathmatch' && active.length <= 1)) {
            this.broadcastRanking(roomId);
            this.finishMatch(roomId, 'players_finished');
        }
    }
}
