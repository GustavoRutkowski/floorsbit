import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import type { PlayerState } from '../events/players.events.js';
import type { RoomSettings } from '../events/rooms.events.js';

interface Question {
    id: string;
    statement: string;
    answerOptions: string[];
    correctAnswerIndex: number;
}

interface RoomMatch {
    startedAt: number;
    deadline: number | null;
    ended: boolean;
    questions: Question[];
    questionsByFloor: Map<number, Question[]>;
    finishedAt: Map<string, number>;
}

interface RoomState extends RoomSettings {
    id: string;
    ownerId: string;
    status: 'waiting' | 'playing';
    createdAt: number;
    participants: Set<string>;
    bans: Set<string>;
    passwordSalt: Buffer | null;
    passwordHash: Buffer | null;
    match: RoomMatch | null;
}

export class RoomServiceError extends Error {
    constructor(
        message: string,
        public readonly code: string
    ) {
        super(message);
        this.name = 'RoomServiceError';
    }
}

function hashPassword(password: string, salt: Buffer): Buffer {
    return scryptSync(password, salt, 32);
}

function shuffle<T>(values: T[]): T[] {
    const result = [...values];
    for (let index = result.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
}

function isValidSettings(settings: RoomSettings): boolean {
    return (
        typeof settings.name === 'string' &&
        settings.name.trim().length > 0 &&
        settings.name.length <= 80 &&
        (settings.questionsSetCode === null ||
            /^[A-Za-z0-9_-]{8}$/.test(settings.questionsSetCode)) &&
        (settings.password === null ||
            (settings.password.length >= 4 && settings.password.length <= 64)) &&
        Number.isSafeInteger(settings.maxPlayers) &&
        settings.maxPlayers >= 2 &&
        settings.maxPlayers <= 64 &&
        Number.isSafeInteger(settings.floors) &&
        settings.floors >= 1 &&
        settings.floors <= 100 &&
        Number.isSafeInteger(settings.notebooksPerFloor) &&
        settings.notebooksPerFloor >= 1 &&
        settings.notebooksPerFloor <= 6 &&
        (settings.timeLimitSeconds === null ||
            (Number.isSafeInteger(settings.timeLimitSeconds) &&
                settings.timeLimitSeconds >= 60 &&
                settings.timeLimitSeconds <= 7200)) &&
        (settings.mode === 'race' || settings.mode === 'deathmatch') &&
        (settings.mode !== 'deathmatch' || settings.notebooksPerFloor === 1)
    );
}

function publicRoom(room: RoomState) {
    return {
        room_id: room.id,
        owner_id: room.ownerId,
        questions_set_code: room.questionsSetCode,
        name: room.name,
        private: room.passwordHash !== null,
        max_players: room.maxPlayers,
        player_count: room.participants.size,
        notebooks_per_floor: room.notebooksPerFloor,
        floors: room.floors,
        time_limit_seconds: room.timeLimitSeconds,
        mode: room.mode,
        status: room.status,
        created_at: room.createdAt
    };
}

export default class RoomsService {
    private readonly rooms = new Map<string, RoomState>();

    constructor(
        private readonly players: {
            get(userId: string): PlayerState | undefined;
        },
        private readonly apiBaseUrl: string,
        private readonly fetcher: typeof fetch = fetch,
        private readonly now: () => number = Date.now
    ) {}

    list(): ReturnType<typeof publicRoom>[] {
        return [...this.rooms.values()].filter(room => room.status === 'waiting').map(publicRoom);
    }

    get(roomId: string): RoomState | undefined {
        return this.rooms.get(roomId);
    }

    snapshot(roomId: string) {
        const room = this.rooms.get(roomId);
        if (!room) throw new RoomServiceError('Sala não encontrada.', 'ROOM_NOT_FOUND');
        const match = room.match;
        return {
            revision: room.createdAt,
            room: publicRoom(room),
            participants: [...room.participants].flatMap(userId => {
                const player = this.players.get(userId);
                return player
                    ? [
                          {
                              user_id: player.userId,
                              username: player.username,
                              character_id: player.characterId,
                              connected: player.socket !== null,
                              status: player.status,
                              floor: player.floor
                          }
                      ]
                    : [];
            }),
            match: match
                ? {
                      started_at: match.startedAt,
                      deadline: match.deadline,
                      ended: match.ended
                  }
                : null
        };
    }

    create(owner: PlayerState, settings: RoomSettings) {
        this.requireOutsideRoom(owner);
        if (!isValidSettings(settings)) {
            throw new RoomServiceError('Configuração da sala inválida.', 'INVALID_ROOM_SETTINGS');
        }

        const passwordSalt = settings.password ? randomBytes(16) : null;
        const room: RoomState = {
            ...settings,
            name: settings.name.trim(),
            password: null,
            id: randomUUID(),
            ownerId: owner.userId,
            status: 'waiting',
            createdAt: this.now(),
            participants: new Set([owner.userId]),
            bans: new Set(),
            passwordSalt,
            passwordHash:
                passwordSalt && settings.password
                    ? hashPassword(settings.password, passwordSalt)
                    : null,
            match: null
        };
        this.rooms.set(room.id, room);
        owner.roomId = room.id;
        owner.status = 'waiting';
        return room;
    }

    join(player: PlayerState, roomId: string, password?: string): RoomState {
        const room = this.requireRoom(roomId);
        this.requireOutsideRoom(player);
        if (room.status !== 'waiting') {
            throw new RoomServiceError('A partida já começou.', 'ROOM_IN_PROGRESS');
        }
        if (room.bans.has(player.userId)) {
            throw new RoomServiceError('Você não pode entrar nesta sala.', 'ROOM_BANNED');
        }
        if (room.passwordHash) {
            const supplied =
                password && room.passwordSalt
                    ? hashPassword(password, room.passwordSalt)
                    : Buffer.alloc(0);
            if (
                supplied.length !== room.passwordHash.length ||
                !timingSafeEqual(supplied, room.passwordHash)
            ) {
                throw new RoomServiceError('Senha da sala incorreta.', 'INVALID_ROOM_PASSWORD');
            }
        }
        if (room.participants.size >= room.maxPlayers) {
            throw new RoomServiceError('A sala está cheia.', 'ROOM_FULL');
        }
        room.participants.add(player.userId);
        player.roomId = room.id;
        player.status = 'waiting';
        return room;
    }

    leave(player: PlayerState): RoomState | null {
        if (!player.roomId) throw new RoomServiceError('Você não está em uma sala.', 'NOT_IN_ROOM');
        const room = this.requireRoom(player.roomId);
        room.participants.delete(player.userId);
        player.roomId = null;
        player.status = 'waiting';
        player.floor = 1;
        player.x = 50;
        player.y = 10;
        player.answeredQuestionIds.clear();
        if (room.ownerId === player.userId) {
            const successor = room.participants.values().next().value as string | undefined;
            if (successor) room.ownerId = successor;
        }
        if (room.participants.size === 0) {
            this.clearMatch(room);
            this.rooms.delete(room.id);
            return null;
        }
        return room;
    }

    configure(player: PlayerState, changes: Partial<RoomSettings>): RoomState {
        const room = this.requireOwnedRoom(player);
        if (room.status !== 'waiting') {
            throw new RoomServiceError(
                'A sala não pode ser alterada durante a partida.',
                'ROOM_IN_PROGRESS'
            );
        }
        const settings = { ...room, ...changes };
        if (!isValidSettings(settings) || settings.maxPlayers < room.participants.size) {
            throw new RoomServiceError('Configuração da sala inválida.', 'INVALID_ROOM_SETTINGS');
        }
        Object.assign(room, changes);
        if (changes.name) room.name = changes.name.trim();
        if (changes.password !== undefined) {
            room.passwordSalt = changes.password ? randomBytes(16) : null;
            room.passwordHash =
                room.passwordSalt && changes.password
                    ? hashPassword(changes.password, room.passwordSalt)
                    : null;
            room.password = null;
        }
        return room;
    }

    delete(player: PlayerState, roomId: string): PlayerState[] {
        const room = this.requireRoom(roomId);
        if (room.ownerId !== player.userId) {
            throw new RoomServiceError(
                'Somente o proprietário pode excluir a sala.',
                'NOT_ROOM_OWNER'
            );
        }
        const formerParticipants = [...room.participants]
            .map(userId => this.players.get(userId))
            .filter((member): member is PlayerState => member !== undefined);
        for (const member of formerParticipants) {
            member.roomId = null;
            member.status = 'waiting';
            member.answeredQuestionIds.clear();
        }
        this.clearMatch(room);
        this.rooms.delete(roomId);
        return formerParticipants;
    }

    moderate(owner: PlayerState, targetId: string, ban: boolean): RoomState {
        const room = this.requireOwnedRoom(owner);
        if (targetId === owner.userId || !room.participants.has(targetId)) {
            throw new RoomServiceError('Jogador não encontrado nesta sala.', 'PLAYER_NOT_FOUND');
        }
        const target = this.players.get(targetId);
        if (!target) throw new RoomServiceError('Jogador não encontrado.', 'PLAYER_NOT_FOUND');
        room.participants.delete(targetId);
        target.roomId = null;
        target.status = 'waiting';
        target.answeredQuestionIds.clear();
        if (ban) room.bans.add(targetId);
        return room;
    }

    async startMatch(owner: PlayerState): Promise<RoomState> {
        const room = this.requireOwnedRoom(owner);
        if (room.status !== 'waiting') {
            throw new RoomServiceError('A partida já está em andamento.', 'ROOM_IN_PROGRESS');
        }
        if (room.participants.size < 2) {
            throw new RoomServiceError(
                'São necessários dois jogadores para iniciar.',
                'INSUFFICIENT_PLAYERS'
            );
        }
        if (!room.questionsSetCode) {
            throw new RoomServiceError(
                'Configure um set de questões antes de iniciar.',
                'QUESTION_SET_REQUIRED'
            );
        }

        let response: Response;
        try {
            response = await this.fetcher(
                `${this.apiBaseUrl}/sets/${encodeURIComponent(room.questionsSetCode)}/questions`,
                {
                    headers: { authorization: `Bearer ${owner.token}` },
                    signal: AbortSignal.timeout(10000)
                }
            );
        } catch {
            throw new RoomServiceError('A API está indisponível.', 'API_UNAVAILABLE');
        }
        if (!response.ok) {
            throw new RoomServiceError(
                'Não foi possível carregar as questões do set.',
                'QUESTION_SET_UNAVAILABLE'
            );
        }
        const result = (await response.json()) as {
            success?: boolean;
            questions?: Question[];
        };
        const questions =
            result.questions?.filter(
                question =>
                    typeof question.id === 'string' &&
                    typeof question.statement === 'string' &&
                    Array.isArray(question.answerOptions) &&
                    Number.isInteger(question.correctAnswerIndex) &&
                    question.correctAnswerIndex >= 0 &&
                    question.correctAnswerIndex < question.answerOptions.length
            ) ?? [];
        const required = room.floors * room.notebooksPerFloor;
        if (!result.success || questions.length < required) {
            throw new RoomServiceError(
                'O set não contém questões distintas suficientes.',
                'INSUFFICIENT_QUESTIONS'
            );
        }

        const selected = shuffle(questions).slice(0, required);
        const questionsByFloor = new Map<number, Question[]>();
        for (let floor = 1; floor <= room.floors; floor += 1) {
            const start = (floor - 1) * room.notebooksPerFloor;
            questionsByFloor.set(floor, selected.slice(start, start + room.notebooksPerFloor));
        }

        const startedAt = this.now();
        room.status = 'playing';
        room.match = {
            startedAt,
            deadline:
                room.timeLimitSeconds === null ? null : startedAt + room.timeLimitSeconds * 1000,
            ended: false,
            questions: selected,
            questionsByFloor,
            finishedAt: new Map()
        };
        for (const userId of room.participants) {
            const player = this.players.get(userId);
            if (!player) continue;
            player.status = 'playing';
            player.floor = 1;
            player.x = 50;
            player.y = 10;
            player.lastMovementSequence = -1;
            player.answeredQuestionIds.clear();
        }
        return room;
    }

    questionsFor(player: PlayerState) {
        const room = this.requireRoom(player.roomId ?? '');
        const questions = room.match?.questionsByFloor.get(player.floor) ?? [];
        return questions
            .filter(question => !player.answeredQuestionIds.has(question.id))
            .map(({ id, statement, answerOptions }) => ({
                question_id: id,
                floor: player.floor,
                prompt: statement,
                options: answerOptions
            }));
    }

    answer(player: PlayerState, questionId: string, optionIndex: number) {
        const room = this.requirePlayingRoom(player);
        const match = room.match;
        const question = match?.questionsByFloor
            .get(player.floor)
            ?.find(item => item.id === questionId);
        if (
            !question ||
            player.answeredQuestionIds.has(questionId) ||
            optionIndex >= question.answerOptions.length
        ) {
            throw new RoomServiceError('Questão ou alternativa indisponível.', 'INVALID_ANSWER');
        }
        const correct = optionIndex === question.correctAnswerIndex;
        player.answeredQuestionIds.add(questionId);
        if (!correct && room.mode === 'deathmatch') player.status = 'eliminated';
        return {
            room,
            result: {
                question_id: question.id,
                correct,
                correct_option_index: question.correctAnswerIndex,
                floor: player.floor
            }
        };
    }

    move(player: PlayerState, direction: string, sequence: number) {
        const room = this.requirePlayingRoom(player);
        const vectors: Record<string, [number, number]> = {
            north: [0, -5],
            northeast: [3.5, -3.5],
            east: [5, 0],
            southeast: [3.5, 3.5],
            south: [0, 5],
            southwest: [-3.5, 3.5],
            west: [-5, 0],
            northwest: [-3.5, -3.5],
            stop: [0, 0]
        };
        if (
            !(direction in vectors) ||
            !Number.isSafeInteger(sequence) ||
            sequence <= player.lastMovementSequence
        ) {
            throw new RoomServiceError(
                'Intenção de movimento inválida ou repetida.',
                'STALE_INPUT'
            );
        }
        const [dx, dy] = vectors[direction];
        player.x = Math.min(100, Math.max(0, player.x + dx));
        player.y = Math.min(100, Math.max(0, player.y + dy));
        player.lastMovementSequence = sequence;
        let floorChanged = false;
        let finished = false;
        const floorQuestions = room.match?.questionsByFloor.get(player.floor) ?? [];
        const floorComplete =
            floorQuestions.length > 0 &&
            floorQuestions.every(question => player.answeredQuestionIds.has(question.id));
        if (player.y >= 100 && floorComplete) {
            if (player.floor < room.floors) {
                player.floor += 1;
                player.x = 50;
                player.y = 10;
                floorChanged = true;
            } else {
                player.status = 'finished';
                room.match?.finishedAt.set(player.userId, this.now());
                finished = true;
            }
        }
        return { room, floorChanged, finished };
    }

    endMatch(roomId: string, reason: string) {
        const room = this.rooms.get(roomId);
        const match = room?.match;
        if (!room || !match || match.ended) return null;
        match.ended = true;
        room.status = 'waiting';
        const ranking = [...room.participants]
            .map(userId => this.players.get(userId))
            .filter((player): player is PlayerState => player !== undefined)
            .sort((left, right) => {
                const floorOrder = right.floor - left.floor;
                if (floorOrder) return floorOrder;
                return (
                    (match.finishedAt.get(left.userId) ?? Number.MAX_SAFE_INTEGER) -
                    (match.finishedAt.get(right.userId) ?? Number.MAX_SAFE_INTEGER)
                );
            })
            .map((player, index) => ({
                rank: index + 1,
                user_id: player.userId,
                username: player.username,
                floor: player.floor,
                status: player.status
            }));
        for (const userId of room.participants) {
            const player = this.players.get(userId);
            if (player && player.status !== 'finished' && player.status !== 'eliminated') {
                player.status = 'waiting';
            }
        }
        return { room, reason, ranking };
    }

    expiredMatch(room: RoomState): boolean {
        return (
            room.match?.deadline !== null &&
            room.match?.deadline !== undefined &&
            this.now() >= room.match.deadline
        );
    }

    ranking(roomId: string) {
        const room = this.requireRoom(roomId);
        const match = room.match;
        return [...room.participants]
            .map(userId => this.players.get(userId))
            .filter((player): player is PlayerState => player !== undefined)
            .sort(
                (left, right) =>
                    right.floor - left.floor ||
                    (match?.finishedAt.get(left.userId) ?? Number.MAX_SAFE_INTEGER) -
                        (match?.finishedAt.get(right.userId) ?? Number.MAX_SAFE_INTEGER)
            )
            .map((player, index) => ({
                rank: index + 1,
                user_id: player.userId,
                username: player.username,
                floor: player.floor,
                status: player.status
            }));
    }

    private requireRoom(roomId: string): RoomState {
        const room = this.rooms.get(roomId);
        if (!room) throw new RoomServiceError('Sala não encontrada.', 'ROOM_NOT_FOUND');
        return room;
    }

    private requireOutsideRoom(player: PlayerState): void {
        if (player.roomId)
            throw new RoomServiceError(
                'Saia da sala atual antes de entrar em outra.',
                'ALREADY_IN_ROOM'
            );
    }

    private requireOwnedRoom(player: PlayerState): RoomState {
        const room = this.requireRoom(player.roomId ?? '');
        if (room.ownerId !== player.userId) {
            throw new RoomServiceError(
                'Somente o proprietário pode executar esta ação.',
                'NOT_ROOM_OWNER'
            );
        }
        return room;
    }

    private requirePlayingRoom(player: PlayerState): RoomState {
        const room = this.requireRoom(player.roomId ?? '');
        if (
            room.status !== 'playing' ||
            !room.match ||
            room.match.ended ||
            player.status !== 'playing'
        ) {
            throw new RoomServiceError(
                'A partida não está em andamento para este jogador.',
                'ACTION_NOT_ALLOWED'
            );
        }
        if (this.expiredMatch(room)) {
            throw new RoomServiceError('O tempo da partida terminou.', 'MATCH_ENDED');
        }
        return room;
    }

    private clearMatch(room: RoomState): void {
        if (room.match) room.match.ended = true;
        room.match = null;
    }
}
