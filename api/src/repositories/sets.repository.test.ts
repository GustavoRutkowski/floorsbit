import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { mockDeep } from 'jest-mock-extended';
import type { PrismaClient } from '@prisma/client';
import SetRepository from './sets.repository.js';

const prisma = mockDeep<PrismaClient>();

describe('SetRepository', () => {
    let repository: SetRepository;

    beforeEach(() => {
        jest.clearAllMocks();
        repository = new SetRepository(prisma);
    });

    it('lists only public sets and applies the optional search filter', async () => {
        prisma.questionSet.findMany.mockResolvedValue([]);

        await expect(repository.listPublic('math')).resolves.toEqual([]);
        expect(prisma.questionSet.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { visibility: 'public', name: { contains: 'math' } }
            })
        );
    });

    it('filters owned sets by the owner id', async () => {
        prisma.questionSet.findMany.mockResolvedValue([]);

        await repository.listOwned('owner-id');
        expect(prisma.questionSet.findMany).toHaveBeenCalledWith(
            expect.objectContaining({ where: { ownerId: 'owner-id' } })
        );
    });
});
