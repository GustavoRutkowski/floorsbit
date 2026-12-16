export interface User {
    id: string;
    username: string;
    email: string;
}

export type NewUser = Pick<User, 'username' | 'email'> & {
    passwordHash: string;
};
