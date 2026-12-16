import { randomBytes } from 'crypto';
import type { z } from 'zod';
import type { SetImportSchema, SetInputSchema } from '../schemas/sets.schemas.js';
import SetRepository from '../repositories/sets.repository.js';
import ApiError from '../utils/ApiError.js';
import QuestionsService from './questions.service.js';

type SetInput = z.infer<typeof SetInputSchema>;
type SetImportInput = z.infer<typeof SetImportSchema>;

function generateSetCode(): string {
    return randomBytes(6).toString('base64url').toUpperCase();
}

function isUniqueConstraintError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

export default class SetService {
    constructor(
        private readonly setRepository: SetRepository = new SetRepository(),
        private readonly questionsService: QuestionsService = new QuestionsService()
    ) {}

    private async createWithCode(
        data: SetInput,
        ownerId: string,
        codeFactory: () => string = generateSetCode
    ) {
        for (let attempt = 0; attempt < 5; attempt++) {
            try {
                return await this.setRepository.create(data, ownerId, codeFactory());
            } catch (error) {
                if (!isUniqueConstraintError(error)) throw error;
            }
        }
        throw new ApiError('Could not generate a unique set code.', 409);
    }

    async create(data: SetInput, ownerId: string, codeFactory: () => string = generateSetCode) {
        return this.createWithCode(data, ownerId, codeFactory);
    }

    async import(data: SetImportInput, ownerId: string) {
        const { questions, ...setData } = data;
        const set = await this.createWithCode(setData, ownerId);
        const importedQuestions = await this.questionsService.createMany(
            set.code,
            ownerId,
            questions
        );
        return { ...set, questions: importedQuestions };
    }

    async listPublic(search?: string) {
        const sets = await this.setRepository.listPublic(search);
        const questionCounts = await this.questionsService.countBySetIds(sets.map(set => set.id));
        return sets.map(set => ({ ...set, questionCount: questionCounts.get(set.id) ?? 0 }));
    }

    async listOwned(ownerId: string, search?: string) {
        const sets = await this.setRepository.listOwned(ownerId, search);
        const questionCounts = await this.questionsService.countBySetIds(sets.map(set => set.id));
        return sets.map(set => ({ ...set, questionCount: questionCounts.get(set.id) ?? 0 }));
    }

    private async getAccessibleSet(code: string, userId?: string) {
        const set = await this.setRepository.findByCode(code);
        if (!set || (set.visibility === 'private' && set.owner.id !== userId)) {
            throw new ApiError('Question set not found.', 404);
        }
        return set;
    }

    private async getOwnedSet(code: string, ownerId: string) {
        const set = await this.setRepository.findByCode(code);
        if (!set) throw new ApiError('Question set not found.', 404);
        if (set.owner.id !== ownerId) throw new ApiError('You do not own this question set.', 403);
        return set;
    }

    async get(code: string, userId?: string) {
        return this.getAccessibleSet(code, userId);
    }

    async export(code: string, userId?: string) {
        const set = await this.getAccessibleSet(code, userId);
        return {
            name: set.name,
            visibility: set.visibility,
            questions: (await this.questionsService.listForSet(code, userId)).map(question => ({
                statement: question.statement,
                answer_options: question.answerOptions,
                correct_answer_index: question.correctAnswerIndex
            }))
        };
    }

    async update(code: string, ownerId: string, data: SetInput) {
        await this.getOwnedSet(code, ownerId);
        return this.setRepository.update(code, data);
    }

    async delete(code: string, ownerId: string) {
        await this.getOwnedSet(code, ownerId);
        await this.setRepository.delete(code);
    }
}
