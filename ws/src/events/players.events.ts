export const PLAYER_EVENTS = {
    sessionHello: 'session.hello',
    sessionReady: 'session.ready',
    move: 'player:move',
    moved: 'player:moved',
    answer: 'player:answer',
    answerResult: 'answer.result',
    questionPresented: 'question.presented',
    doorOpened: 'door.opened',
    eliminated: 'player.eliminated'
} as const;

export type MovementDirection =
    | 'north'
    | 'northeast'
    | 'east'
    | 'southeast'
    | 'south'
    | 'southwest'
    | 'west'
    | 'northwest'
    | 'stop';

export interface PlayerProfile {
    userId: string;
    username: string;
    characterId: string;
}

export interface PlayerState extends PlayerProfile {
    token: string;
    socket: import('ws').WebSocket | null;
    roomId: string | null;
    status: 'waiting' | 'playing' | 'finished' | 'eliminated';
    floor: number;
    x: number;
    y: number;
    lastMovementSequence: number;
    answeredQuestionIds: Set<string>;
}
