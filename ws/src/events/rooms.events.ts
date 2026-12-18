export const ROOM_EVENTS = {
    list: 'room:list',
    listed: 'room:list:result',
    create: 'room:create',
    configure: 'room:configure',
    delete: 'room:delete',
    join: 'room:join',
    quit: 'room:quit',
    kick: 'room:kick',
    ban: 'room:ban',
    snapshot: 'room:snapshot',
    playerJoined: 'room:player:joined',
    playerLeft: 'room:player:left',
    matchStart: 'match:start',
    matchStarted: 'match:started',
    matchEnd: 'match:end',
    matchEnded: 'match:ended',
    error: 'error'
} as const;

export type RoomMode = 'race' | 'deathmatch';

export interface RoomSettings {
    name: string;
    questionsSetCode: string | null;
    password: string | null;
    maxPlayers: number;
    notebooksPerFloor: number;
    floors: number;
    timeLimitSeconds: number | null;
    mode: RoomMode;
}
