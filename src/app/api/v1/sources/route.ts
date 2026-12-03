import { NextResponse } from 'next/server';
import {
  getAllContaminantsResearch,
  getContaminantsPolicy,
  getSourcesManifest,
} from '@foodscope/core';

export async function GET() {
  return NextResponse.json({
    manifest: getSourcesManifest(),
    contaminantsPolicy: getContaminantsPolicy(),
    contaminantsResearchCount: getAllContaminantsResearch().length,
  });
}
