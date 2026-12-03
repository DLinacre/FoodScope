import methodology from '../methodology/scoring-v1.json';

export * from './types';
export * from './barcode';
export * from './additives';
export * from './allergens';
export * from './nova';
export * from './scoring';
export * from './ingredients';
export * from './ocr-parser';
export * from './profile';
export * from './alternatives';
export * from './off-adapter';

export function getScoringMethodology() {
  return methodology;
}
