import type { PrismaClient } from '@prisma/client';
import type { SetVisibility } from '../../../common/sets/sets.model.js';
import prismaConnection from '../prisma/prisma.js';

const ownerSelection = { id: true, username: true } as const;

const setDetailsSelection = {
    id: true,
    code: true,
    name: true,
    visibility: true,
    owner: { select: ownerSelection }
} as const;

export default class SetRepository {
    constructor(private readonly prisma: PrismaClient = prismaConnection) {}

    async listPublic(search?: string) {
        return this.prisma.questionSet.findMany({
            where: {
                visibility: 'public',
                ...(search ? { name: { contains: search } } : {})
            },
            select: {
                id: true,
                code: true,
                name: true,
                visibility: true,
                owner: { select: ownerSelection }
            },
            orderBy: { name: 'asc' }
        });
    }

    async listOwned(ownerId: string, search?: string) {
        return this.prisma.questionSet.findMany({
            where: {
                ownerId,
                ...(search ? { name: { contains: search } } : {})
            },
            select: {
                id: true,
                code: true,
                name: true,
                visibility: true,
                owner: { select: ownerSelection }
            },
            orderBy: { name: 'asc' }
        });
    }

    async findByCode(code: string) {
        return this.prisma.questionSet.findUnique({
            where: { code },
            select: setDetailsSelection
        });
    }

    async create(data: { name: string; visibility: SetVisibility }, ownerId: string, code: string) {
        return this.prisma.questionSet.create({
            data: {
                ...data,
                code,
                ownerId
            },
            select: setDetailsSelection
        });
    }

    async update(code: string, data: { name: string; visibility: SetVisibility }) {
        return this.prisma.questionSet.update({
            where: { code },
            data,
            select: setDetailsSelection
        });
    }

    async delete(code: string) {
        return this.prisma.questionSet.delete({ where: { code }, select: { id: true } });
    }
}
