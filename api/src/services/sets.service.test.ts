import { beforeEach, describe, expect, it } from '@jest/globals';
import { mock, mockReset } from 'jest-mock-extended';
import SetRepository from '../repositories/sets.repository.js';
import QuestionsService from './questions.service.js';
import SetService from './sets.service.js';

const setRepository = mock<SetRepository>();
const questionsService = mock<QuestionsService>();
const setService = new SetService(setRepository, questionsService);
const ownedSet = {
    id: 'set-id',
    code: 'SETCODE1',
    name: 'Algebra',
    visibility: 'public' as const,
    owner: { id: 'owner-id', username: 'owner' }
};

describe('SetService', () => {
    beforeEach(() => {
        mockReset(setRepository);
        mockReset(questionsService);
    });

    it('retries a unique-code collision when creating a set', async () => {
        setRepository.create.mockRejectedValueOnce({ code: 'P2002' });
        setRepository.create.mockResolvedValueOnce(ownedSet);

        await expect(
            setService.create(
                { name: 'Algebra', visibility: 'public' },
                'owner-id',
                () => 'SETCODE1'
            )
        ).resolves.toEqual(ownedSet);
        expect(setRepository.create).toHaveBeenCalledTimes(2);
    });

    it('maps question counts without exposing Prisma count objects', async () => {
        setRepository.listPublic.mockResolvedValue([ownedSet]);
        questionsService.countBySetIds.mockResolvedValue(new Map([['set-id', 3]]));

        await expect(setService.listPublic('Algebra')).resolves.toEqual([
            { ...ownedSet, questionCount: 3 }
        ]);
        expect(setRepository.listPublic).toHaveBeenCalledWith('Algebra');
        expect(questionsService.countBySetIds).toHaveBeenCalledWith(['set-id']);
    });

    it('conceals private sets from non-owners', async () => {
        setRepository.findByCode.mockResolvedValue({ ...ownedSet, visibility: 'private' });

        await expect(setService.get(ownedSet.code, 'other-user')).rejects.toThrow(
            'Question set not found.'
        );
    });

    it('checks ownership before mutating a set', async () => {
        setRepository.findByCode.mockResolvedValue(ownedSet);

        await expect(
            setService.update(ownedSet.code, 'other-user', {
                name: 'Changed',
                visibility: 'hidden'
            })
        ).rejects.toThrow('You do not own this question set.');
        expect(setRepository.update).not.toHaveBeenCalled();
    });

    it('creates imported questions through QuestionsService', async () => {
        setRepository.create.mockResolvedValue(ownedSet);
        questionsService.createMany.mockResolvedValue([]);
        const question = {
            statement: 'Quanto e 2 + 2?',
            answer_options: ['3', '4'],
            correct_answer_index: 1
        };

        await setService.import(
            { name: 'Algebra', visibility: 'public', questions: [question] },
            'owner-id'
        );

        expect(setRepository.create).toHaveBeenCalledWith(
            { name: 'Algebra', visibility: 'public' },
            'owner-id',
            expect.any(String)
        );
        expect(questionsService.createMany).toHaveBeenCalledWith('SETCODE1', 'owner-id', [
            question
        ]);
    });

    it('exports questions through QuestionsService', async () => {
        setRepository.findByCode.mockResolvedValue(ownedSet);
        questionsService.listForSet.mockResolvedValue([
            {
                id: 'question-id',
                statement: 'Quanto e 2 + 2?',
                answerOptions: ['3', '4'],
                correctAnswerIndex: 1
            }
        ]);

        await expect(setService.export('SETCODE1', 'owner-id')).resolves.toEqual({
            name: 'Algebra',
            visibility: 'public',
            questions: [
                {
                    statement: 'Quanto e 2 + 2?',
                    answer_options: ['3', '4'],
                    correct_answer_index: 1
                }
            ]
        });
        expect(questionsService.listForSet).toHaveBeenCalledWith('SETCODE1', 'owner-id');
    });
});
