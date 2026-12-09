import { createContext, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import useAuth from '../hooks/useAuth';
import useUsers from '../hooks/useUsers';
import { User } from '../services/users.service';

interface IUserContext {
    user: User | null;
    refreshUser: () => Promise<void>;
}

export const UserContext = createContext<IUserContext | null>(null);

interface Props {
    children: ReactNode;
}

export function UserInfosProvider({ children }: Props) {
    const { token } = useAuth();
    const { getUser } = useUsers();
    const [user, setUser] = useState<User | null>(null);

    const refreshUser = useCallback(async () => {
        if (!token) {
            setUser(null);
            return;
        }

        try {
            const currentUser = await getUser(token);
            setUser(currentUser);
        } catch (error) {
            console.error('Falha ao carregar usuário!', error);
            setUser(null);
        }
    }, [getUser, token]);

    useEffect(() => {
        void refreshUser();
    }, [refreshUser]);

    const value = useMemo(() => ({ user, refreshUser }), [user, refreshUser]);

    return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}
