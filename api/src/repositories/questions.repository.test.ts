import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { mockDeep } from 'jest-mock-extended';
import type { PrismaClient } from '@prisma/client';
import QuestionsRepository from './questions.repository.js';

const prisma = mockDeep<PrismaClient>();

describe('QuestionsRepository', () => {
    let repository: QuestionsRepository;

    beforeEach(() => {
        jest.clearAllMocks();
        repository = new QuestionsRepository(prisma);
    });

    it('looks up only the set access metadata needed for question authorization', async () => {
        prisma.questionSet.findUnique.mockResolvedValue({
            id: 'set-id',
            code: 'SETCODE1',
            name: 'Algebra',
            ownerId: 'owner-id',
            visibility: 'private'
        });

        await repository.findSetAccessByCode('SETCODE1');
        expect(prisma.questionSet.findUnique).toHaveBeenCalledWith({
            where: { code: 'SETCODE1' },
            select: { id: true, ownerId: true, visibility: true }
        });
    });

    it('scopes question updates to the requested set', async () => {
        prisma.question.updateMany.mockResolvedValue({ count: 0 });

        await expect(
            repository.update('set-id', 'question-id', {
                statement: 'Question',
                answer_options: ['A', 'B'],
                correct_answer_index: 0
            })
        ).resolves.toBeNull();
        expect(prisma.question.updateMany).toHaveBeenCalledWith(
            expect.objectContaining({ where: { id: 'question-id', setId: 'set-id' } })
        );
        expect(prisma.question.findUnique).not.toHaveBeenCalled();
    });

    it('returns an empty count map without querying for no set ids', async () => {
        await expect(repository.countBySetIds([])).resolves.toEqual(new Map());
        expect(prisma.question.groupBy).not.toHaveBeenCalled();
    });

    it('groups question counts by set id', async () => {
        const groupBy = jest
            .fn<() => Promise<{ setId: string; _count: { _all: number } }[]>>()
            .mockResolvedValue([{ setId: 'set-id', _count: { _all: 4 } }]);
        Object.defineProperty(prisma.question, 'groupBy', { configurable: true, value: groupBy });

        await expect(repository.countBySetIds(['set-id'])).resolves.toEqual(
            new Map([['set-id', 4]])
        );
        expect(groupBy).toHaveBeenCalledWith({
            by: ['setId'],
            where: { setId: { in: ['set-id'] } },
            _count: { _all: true }
        });
    });

    it('scopes question deletion to the requested set', async () => {
        prisma.question.deleteMany.mockResolvedValue({ count: 1 });

        await repository.delete('set-id', 'question-id');
        expect(prisma.question.deleteMany).toHaveBeenCalledWith({
            where: { id: 'question-id', setId: 'set-id' }
        });
    });
});
