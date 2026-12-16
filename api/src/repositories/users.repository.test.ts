import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { mockDeep } from 'jest-mock-extended';
import type { PrismaClient } from '@prisma/client';
import UserRepository from './users.repository.js';

const prisma = mockDeep<PrismaClient>();
const publicUser = {
    id: 'user-id',
    username: 'joao_silva',
    email: 'joao@example.com'
};
const storedUser = { ...publicUser, passwordHash: 'stored-hash' };

describe('UserRepository', () => {
    let repository: UserRepository;

    beforeEach(() => {
        jest.clearAllMocks();
        repository = new UserRepository(prisma);
    });

    it('finds a user by username or email', async () => {
        prisma.user.findFirst.mockResolvedValue({ ...publicUser, passwordHash: 'stored-hash' });

        await expect(
            repository.findByUsernameOrEmail('joao_silva', 'joao@example.com')
        ).resolves.toEqual({ ...publicUser, passwordHash: 'stored-hash' });
        expect(prisma.user.findFirst).toHaveBeenCalledWith({
            where: { OR: [{ username: 'joao_silva' }, { email: 'joao@example.com' }] }
        });
    });

    it('selects only public fields when finding by id', async () => {
        prisma.user.findUnique.mockResolvedValue(storedUser);

        await repository.findById(publicUser.id);
        expect(prisma.user.findUnique).toHaveBeenCalledWith({
            where: { id: publicUser.id },
            select: { id: true, username: true, email: true }
        });
    });

    it('does not return password hashes when creating a user', async () => {
        prisma.user.create.mockResolvedValue(storedUser);

        await repository.create({
            username: publicUser.username,
            email: publicUser.email,
            passwordHash: 'stored-hash'
        });
        expect(prisma.user.create).toHaveBeenCalledWith({
            data: {
                username: publicUser.username,
                email: publicUser.email,
                passwordHash: 'stored-hash'
            },
            select: { id: true, username: true, email: true }
        });
    });
});
