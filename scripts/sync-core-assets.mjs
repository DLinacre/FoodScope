#!/usr/bin/env node
/**
 * Syncs canonical @foodscope/core JSON methodology, datasets, and parity fixtures
 * into the Android app's assets and unit-test resources so web and Android never diverge.
 */
import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const mappings = [
  {
    src: 'packages/core/methodology/scoring-v1.json',
    dests: [
      'android/app/src/main/assets/core/scoring-v1.json',
      'android/app/src/test/resources/core/scoring-v1.json',
    ],
  },
  {
    src: 'packages/core/data/additives-gb-efsa.json',
    dests: [
      'android/app/src/main/assets/core/additives-gb-efsa.json',
      'android/app/src/test/resources/core/additives-gb-efsa.json',
    ],
  },
  {
    src: 'packages/core/data/ingredients-intelligence.json',
    dests: [
      'android/app/src/main/assets/core/ingredients-intelligence.json',
      'android/app/src/test/resources/core/ingredients-intelligence.json',
    ],
  },
  {
    src: 'packages/core/data/contaminants-research.json',
    dests: [
      'android/app/src/main/assets/core/contaminants-research.json',
      'android/app/src/test/resources/core/contaminants-research.json',
    ],
  },
  {
    src: 'packages/core/data/sources-manifest.json',
    dests: [
      'android/app/src/main/assets/core/sources-manifest.json',
      'android/app/src/test/resources/core/sources-manifest.json',
    ],
  },
  {
    src: 'packages/core/tests/parity-fixtures.json',
    dests: ['android/app/src/test/resources/core/parity-fixtures.json'],
  },
];

for (const item of mappings) {
  const srcPath = resolve(rootDir, item.src);
  if (!existsSync(srcPath)) {
    throw new Error(`Missing source core file: ${srcPath}`);
  }
  for (const destRel of item.dests) {
    const destPath = resolve(rootDir, destRel);
    mkdirSync(dirname(destPath), { recursive: true });
    copyFileSync(srcPath, destPath);
    console.log(`Synced ${item.src} -> ${destRel}`);
  }
}
