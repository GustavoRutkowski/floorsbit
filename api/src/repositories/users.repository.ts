import type { NewUser, User } from '../../../common/users/users.model.js';
import type { PrismaClient } from '@prisma/client';
import prismaConnection from '../prisma/prisma.js';

type UserCredentials = User & { passwordHash: string };

const publicUserSelection = {
    id: true,
    username: true,
    email: true
} as const;

export default class UserRepository {
    constructor(private readonly prisma: PrismaClient = prismaConnection) {}

    async findByUsernameOrEmail(username: string, email: string): Promise<UserCredentials | null> {
        return this.prisma.user.findFirst({
            where: {
                OR: [{ username }, { email }]
            }
        });
    }

    async findById(id: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { id },
            select: publicUserSelection
        });
    }

    async create(data: NewUser): Promise<User> {
        return this.prisma.user.create({
            data,
            select: publicUserSelection
        });
    }
}
