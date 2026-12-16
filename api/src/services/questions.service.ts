import type { QuestionInput } from '../../../common/questions/questions.model.js';
import QuestionsRepository from '../repositories/questions.repository.js';
import ApiError from '../utils/ApiError.js';

export default class QuestionsService {
    constructor(private readonly repository: QuestionsRepository = new QuestionsRepository()) {}

    private async getAccessibleSet(code: string, userId?: string) {
        const set = await this.repository.findSetAccessByCode(code);
        if (!set || (set.visibility === 'private' && set.ownerId !== userId)) {
            throw new ApiError('Question set not found.', 404);
        }
        return set;
    }

    private async getOwnedSet(code: string, ownerId: string) {
        const set = await this.repository.findSetAccessByCode(code);
        if (!set) throw new ApiError('Question set not found.', 404);
        if (set.ownerId !== ownerId) throw new ApiError('You do not own this question set.', 403);
        return set;
    }

    async list(code: string, userId?: string) {
        const set = await this.getAccessibleSet(code, userId);
        return this.repository.listBySetId(set.id);
    }

    async listForSet(code: string, userId?: string) {
        return this.list(code, userId);
    }

    async countBySetIds(setIds: string[]) {
        return this.repository.countBySetIds(setIds);
    }

    async create(code: string, ownerId: string, data: QuestionInput) {
        const set = await this.getOwnedSet(code, ownerId);
        return this.repository.create(set.id, data);
    }

    async createMany(code: string, ownerId: string, questions: QuestionInput[]) {
        const set = await this.getOwnedSet(code, ownerId);
        return this.repository.createMany(set.id, questions);
    }

    async update(code: string, ownerId: string, id: string, data: QuestionInput) {
        const set = await this.getOwnedSet(code, ownerId);
        const question = await this.repository.update(set.id, id, data);
        if (!question) throw new ApiError('Question not found.', 404);
        return question;
    }

    async delete(code: string, ownerId: string, id: string) {
        const set = await this.getOwnedSet(code, ownerId);
        const result = await this.repository.delete(set.id, id);
        if (result.count === 0) throw new ApiError('Question not found.', 404);
    }
}
