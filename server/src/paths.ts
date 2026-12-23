import { resolve } from 'node:path';

// Файл лежит в server/dist (или в server/src под vitest), корень репозитория двумя уровнями выше.
const ROOT = resolve(__dirname, '../..');

export const CLIENT_DIST = resolve(ROOT, 'client/dist');
export const DEFAULT_DB_PATH = resolve(ROOT, 'data/expim.sqlite');
