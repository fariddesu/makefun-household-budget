// RumahKas — Household Budget Site entrypoint for make.fun (Node 22, standard library only).
// Copies static site files (app/) and screenshots/ to the output directory and generates
// a deterministic dossier.json via the vendored makefun-frontend library.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-frontend.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function publishSite(sourceRoot: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  cpSync(join(sourceRoot, 'app'), join(targetDir, 'app'), { recursive: true });

  const targetShots = join(targetDir, 'screenshots');
  mkdirSync(targetShots, { recursive: true });
  const sourceShots = join(sourceRoot, 'screenshots');
  if (existsSync(sourceShots)) {
    cpSync(sourceShots, targetShots, { recursive: true });
  }

  try {
    const dossierPayload = buildDossier(targetDir, DOSSIER_CAPS);
    writeFileSync(join(targetDir, 'dossier.json'), dossierPayload);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`RumahKas buildDossier refused output: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

publishSite(rootDir, outputDir);
