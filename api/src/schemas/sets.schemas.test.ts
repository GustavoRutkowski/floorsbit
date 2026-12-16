import { describe, expect, it } from '@jest/globals';
import { SetImportSchema, SetInputSchema } from './sets.schemas.js';

const validQuestion = {
    statement: 'Quanto e 2 + 2?',
    answer_options: ['3', '4'],
    correct_answer_index: 1
};

describe('set input schemas', () => {
    it('accepts supported visibility values and rejects unknown fields', () => {
        expect(SetInputSchema.safeParse({ name: '  Set  ', visibility: 'public' }).success).toBe(
            true
        );
        expect(SetInputSchema.safeParse({ name: 'Set', visibility: 'unlisted' }).success).toBe(
            false
        );
        expect(
            SetInputSchema.safeParse({ name: 'Set', visibility: 'public', ownerId: 'other' })
                .success
        ).toBe(false);
    });

    it('requires at least one valid question when importing', () => {
        expect(
            SetImportSchema.safeParse({
                name: 'Set',
                visibility: 'public',
                questions: [validQuestion]
            }).success
        ).toBe(true);
        expect(
            SetImportSchema.safeParse({ name: 'Set', visibility: 'public', questions: [] }).success
        ).toBe(false);
    });
});
