import type { PrismaClient } from '@prisma/client';
import type { QuestionInput } from '../../../common/questions/questions.model.js';
import type { SetVisibility } from '../../../common/sets/sets.model.js';
import prismaConnection from '../prisma/prisma.js';

const questionSelection = {
    id: true,
    statement: true,
    answerOptions: true,
    correctAnswerIndex: true
} as const;

export interface SetAccessRecord {
    id: string;
    ownerId: string;
    visibility: SetVisibility;
}

export default class QuestionsRepository {
    constructor(private readonly prisma: PrismaClient = prismaConnection) {}

    async findSetAccessByCode(code: string): Promise<SetAccessRecord | null> {
        return this.prisma.questionSet.findUnique({
            where: { code },
            select: { id: true, ownerId: true, visibility: true }
        });
    }

    async listBySetId(setId: string) {
        return this.prisma.question.findMany({
            where: { setId },
            select: questionSelection,
            orderBy: { id: 'asc' }
        });
    }

    async countBySetIds(setIds: string[]) {
        if (setIds.length === 0) return new Map<string, number>();

        const counts = await this.prisma.question.groupBy({
            by: ['setId'],
            where: { setId: { in: setIds } },
            _count: { _all: true }
        });
        return new Map(counts.map(({ setId, _count }) => [setId, _count._all]));
    }

    async create(setId: string, data: QuestionInput) {
        return this.prisma.question.create({
            data: {
                setId,
                statement: data.statement,
                answerOptions: data.answer_options,
                correctAnswerIndex: data.correct_answer_index
            },
            select: questionSelection
        });
    }

    async createMany(setId: string, questions: QuestionInput[]) {
        const createdQuestions = [];
        for (const question of questions) {
            createdQuestions.push(await this.create(setId, question));
        }
        return createdQuestions;
    }

    async update(setId: string, id: string, data: QuestionInput) {
        const result = await this.prisma.question.updateMany({
            where: { id, setId },
            data: {
                statement: data.statement,
                answerOptions: data.answer_options,
                correctAnswerIndex: data.correct_answer_index
            }
        });
        if (result.count === 0) return null;

        return this.prisma.question.findUnique({ where: { id }, select: questionSelection });
    }

    async delete(setId: string, id: string) {
        return this.prisma.question.deleteMany({ where: { id, setId } });
    }
}
