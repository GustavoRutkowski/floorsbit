import { describe, expect, it } from '@jest/globals';
import { QuestionInputSchema } from './questions.schemas.js';

const validQuestion = {
    statement: 'Quanto e 2 + 2?',
    answer_options: ['3', '4'],
    correct_answer_index: 1
};

describe('question input schema', () => {
    it('accepts a valid question', () => {
        expect(QuestionInputSchema.safeParse(validQuestion).success).toBe(true);
    });

    it('rejects an answer index outside the options', () => {
        expect(
            QuestionInputSchema.safeParse({ ...validQuestion, correct_answer_index: 2 }).success
        ).toBe(false);
    });

    it('requires at least two answer options', () => {
        expect(
            QuestionInputSchema.safeParse({ ...validQuestion, answer_options: ['one'] }).success
        ).toBe(false);
    });
});
