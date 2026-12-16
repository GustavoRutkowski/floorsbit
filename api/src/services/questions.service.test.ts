import { beforeEach, describe, expect, it } from '@jest/globals';
import { mock, mockReset } from 'jest-mock-extended';
import QuestionsRepository from '../repositories/questions.repository.js';
import QuestionsService from './questions.service.js';

const repository = mock<QuestionsRepository>();
const service = new QuestionsService(repository);
const accessibleSet = { id: 'set-id', ownerId: 'owner-id', visibility: 'public' as const };
const question = {
    id: 'question-id',
    statement: 'Question',
    answerOptions: ['A', 'B'],
    correctAnswerIndex: 0
};

describe('QuestionsService', () => {
    beforeEach(() => {
        mockReset(repository);
    });

    it('conceals private sets from non-owners while listing questions', async () => {
        repository.findSetAccessByCode.mockResolvedValue({
            ...accessibleSet,
            visibility: 'private'
        });

        await expect(service.list('SETCODE1', 'other-id')).rejects.toThrow(
            'Question set not found.'
        );
        expect(repository.listBySetId).not.toHaveBeenCalled();
    });

    it('checks ownership before creating a question', async () => {
        repository.findSetAccessByCode.mockResolvedValue(accessibleSet);

        await expect(
            service.create('SETCODE1', 'other-id', {
                statement: 'Question',
                answer_options: ['A', 'B'],
                correct_answer_index: 0
            })
        ).rejects.toThrow('You do not own this question set.');
        expect(repository.create).not.toHaveBeenCalled();
    });

    it('creates a question in the resolved set', async () => {
        repository.findSetAccessByCode.mockResolvedValue(accessibleSet);
        repository.create.mockResolvedValue(question);
        const input = {
            statement: 'Question',
            answer_options: ['A', 'B'],
            correct_answer_index: 0
        };

        await expect(service.create('SETCODE1', 'owner-id', input)).resolves.toEqual(question);
        expect(repository.create).toHaveBeenCalledWith('set-id', input);
    });

    it('reports a missing question when a scoped update changes nothing', async () => {
        repository.findSetAccessByCode.mockResolvedValue(accessibleSet);
        repository.update.mockResolvedValue(null);

        await expect(
            service.update('SETCODE1', 'owner-id', 'question-id', {
                statement: 'Question',
                answer_options: ['A', 'B'],
                correct_answer_index: 0
            })
        ).rejects.toThrow('Question not found.');
    });
});
