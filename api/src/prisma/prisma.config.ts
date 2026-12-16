import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';
import { fileURLToPath } from 'url';

config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });

export default defineConfig({
    schema: 'schema.prisma',
    datasource: {
        url: process.env['DATABASE_URL']
    }
});
