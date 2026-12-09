import ResourceCreated from '../types/ResourceCreated';
import Email from '../types/Email';
import Api from '../utils/Api';

export interface User {
    id?: number;
    username?: string;
    email?: Email;
    password?: string;
    photo?: string | null;
}

const api = new Api('/api/users');

export async function createUser({ username, email, password }: User): Promise<ResourceCreated> {
    return await api.post<ResourceCreated>('/', {
        body: { username, email, password }
    });
}

interface LoginResponse {
    token: string;
}

export async function loginUser({ email, password }: User): Promise<LoginResponse> {
    return await api.post<LoginResponse>('/login', {
        body: { email, password }
    });
}

export async function getUser(token: string): Promise<User | null> {
    const res = await api.get<{ data?: User }>('/', {
        headers: new Headers({ authorization: `Bearer ${token}` })
    });

    return res?.data || null;
}

export async function changeUserInfos(token: string, body: Partial<User>): Promise<void> {
    await api.patch<{ success: boolean }>('/', {
        headers: new Headers({ authorization: `Bearer ${token}` }),
        body
    });
}
