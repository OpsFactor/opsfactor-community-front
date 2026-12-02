import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const environmentPath = resolve(process.env.CODEX_HOME || resolve(homedir(), '.codex'), 'environment.json');
const roots = existsSync(environmentPath) ? JSON.parse(readFileSync(environmentPath, 'utf8')).roots : undefined;
export const legacyFrontRoot = resolve(process.env.OPSFACTOR_LEGACY_FRONT
  ?? resolve(roots?.frontendRoot || roots?.sourceRoot || resolve(homedir(), 'IdeaProjects'), 'planning-front'));
export const legacyFrontFile = (path: string) => resolve(legacyFrontRoot, path);
