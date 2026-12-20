/**
 * Runs before any store module is evaluated (it is the first import in main.tsx and imports no stores):
 * wipes stored data from an older schema version so the stores re-seed from JSON.
 */
import { ensureSchemaVersion } from './lib/storage';

ensureSchemaVersion();
