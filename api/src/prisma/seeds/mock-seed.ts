import prisma from '../../lib/prisma.js';

const disconnect = async () => await prisma.$disconnect();

export default async function seed() {
    try {
        // Utilize este arquivo para mocks caso precise...
        // Está função é chamada como um script isolado via TS_NODE (db:mock)
    } catch (e) {
        console.error('Mock seed error:', e);
        process.exitCode = 1;
    } finally {
        await disconnect();
    }
}

await seed();
