import { z } from 'zod';
import { SuccessResponseSchema } from './global.schemas.js';

export const QuestionInputSchema = z
    .object({
        statement: z.string().trim().min(1).max(2000),
        answer_options: z.array(z.string().trim().min(1).max(500)).min(2).max(6),
        correct_answer_index: z.number().int().min(0)
    })
    .strict()
    .superRefine((question, context) => {
        if (question.correct_answer_index >= question.answer_options.length) {
            context.addIssue({
                code: 'custom',
                path: ['correct_answer_index'],
                message: 'The correct answer index must reference an answer option.'
            });
        }
    })
    .openapi('QuestionInput');

export const QuestionIdSchema = z.uuid();

export const QuestionSchema = z
    .object({
        id: z.uuid(),
        statement: z.string(),
        answerOptions: z.array(z.string()),
        correctAnswerIndex: z.number().int()
    })
    .openapi('Question');

export const QuestionResponseSchema = SuccessResponseSchema.extend({
    question: QuestionSchema
}).openapi('QuestionResponse');

export const QuestionsResponseSchema = SuccessResponseSchema.extend({
    questions: z.array(QuestionSchema)
}).openapi('QuestionsResponse');
