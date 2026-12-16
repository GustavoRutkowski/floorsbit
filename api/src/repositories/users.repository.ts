import type { NewUser, User } from '../../../common/users/users.model.js';
import prisma from '../prisma/prisma.js';

type UserCredentials = User & { passwordHash: string };

const publicUserSelection = {
    id: true,
    username: true,
    email: true
} as const;

export default class UserRepository {
    static async findByUsernameOrEmail(
        username: string,
        email: string
    ): Promise<UserCredentials | null> {
        return prisma.user.findFirst({
            where: {
                OR: [{ username }, { email }]
            }
        });
    }

    static async findById(id: string): Promise<User | null> {
        return prisma.user.findUnique({
            where: { id },
            select: publicUserSelection
        });
    }

    static async create(data: NewUser): Promise<User> {
        return prisma.user.create({
            data,
            select: publicUserSelection
        });
    }
}
