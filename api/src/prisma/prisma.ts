import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { resolve } from 'path';

const databaseUrl = process.env.DATABASE_URL || 'file:./dev.db';
const databaseFile = databaseUrl.startsWith('file:')
    ? databaseUrl.slice('file:'.length)
    : databaseUrl;
const databasePath = resolve(process.cwd(), 'api/src/prisma', databaseFile);

const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: databasePath })
});

export default prisma;
