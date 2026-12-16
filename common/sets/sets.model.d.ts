export type SetVisibility = 'public' | 'private' | 'hidden';

export interface QuestionSetModel {
    id: string;
    code: string;
    ownerId: string;
    name: string;
    visibility: SetVisibility;
}
