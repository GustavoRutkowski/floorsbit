import { expect, it } from '@jest/globals';
import type { PlayerState } from '../events/players.events.js';
import type { RoomSettings } from '../events/rooms.events.js';
import RoomsService, { RoomServiceError } from './rooms.service.js';

function makePlayer(userId: string, username: string): PlayerState {
    return {
        userId,
        username,
        characterId: 'bobabao',
        token: 'test-token',
        socket: null,
        roomId: null,
        status: 'waiting',
        floor: 1,
        x: 50,
        y: 10,
        lastMovementSequence: -1,
        answeredQuestionIds: new Set()
    };
}

function makeSettings(overrides: Partial<RoomSettings> = {}): RoomSettings {
    return {
        name: 'Sala de teste',
        questionsSetCode: 'TESTCODE',
        password: null,
        maxPlayers: 4,
        notebooksPerFloor: 1,
        floors: 2,
        timeLimitSeconds: null,
        mode: 'race',
        ...overrides
    };
}

function expectServiceError(action: () => unknown, code: string): void {
    let thrown: unknown;
    try {
        action();
    } catch (error) {
        thrown = error;
    }
    expect(thrown).toBeInstanceOf(RoomServiceError);
    expect(thrown).toHaveProperty('code', code);
}

it('salas protegidas não expõem senha e validam a entrada', () => {
    const owner = makePlayer('owner', 'Owner');
    const guest = makePlayer('guest', 'Guest');
    const players = new Map([
        [owner.userId, owner],
        [guest.userId, guest]
    ]);
    const rooms = new RoomsService({ get: id => players.get(id) }, 'http://api.test');
    const room = rooms.create(owner, makeSettings({ password: 'secret-pass' }));

    expect(room.password).toBeNull();
    expect(rooms.snapshot(room.id).room.private).toBe(true);
    expectServiceError(() => rooms.join(guest, room.id, 'incorrect'), 'INVALID_ROOM_PASSWORD');
    expect(rooms.join(guest, room.id, 'secret-pass').participants.size).toBe(2);
});

it('somente o proprietário configura a sala', () => {
    const owner = makePlayer('owner', 'Owner');
    const guest = makePlayer('guest', 'Guest');
    const players = new Map([
        [owner.userId, owner],
        [guest.userId, guest]
    ]);
    const rooms = new RoomsService({ get: id => players.get(id) }, 'http://api.test');
    const room = rooms.create(owner, makeSettings());
    rooms.join(guest, room.id);

    expectServiceError(() => rooms.configure(guest, { name: 'Alterada' }), 'NOT_ROOM_OWNER');
    expect(room.name).toBe('Sala de teste');
});

it('a progressão exige respostas do andar e chegada à saída', async () => {
    const owner = makePlayer('owner', 'Owner');
    const guest = makePlayer('guest', 'Guest');
    const players = new Map([
        [owner.userId, owner],
        [guest.userId, guest]
    ]);
    const questions = [1, 2].map(id => ({
        id: `question-${id}`,
        statement: `Questão ${id}`,
        answerOptions: ['A', 'B'],
        correctAnswerIndex: 0
    }));
    const fetcher: typeof fetch = async () =>
        new Response(JSON.stringify({ success: true, questions }), { status: 200 });
    const rooms = new RoomsService({ get: id => players.get(id) }, 'http://api.test', fetcher);
    const room = rooms.create(owner, makeSettings());
    rooms.join(guest, room.id);
    await rooms.startMatch(owner);

    const [question] = rooms.questionsFor(owner);
    if (!question) throw new Error('A partida não apresentou a questão esperada.');
    for (let sequence = 0; sequence < 18; sequence += 1) {
        expect(rooms.move(owner, 'south', sequence).floorChanged).toBe(false);
    }
    expect(owner.floor).toBe(1);
    rooms.answer(owner, question.question_id, 0);
    expect(rooms.move(owner, 'south', 18).floorChanged).toBe(true);
    expect(owner.floor).toBe(2);
});
