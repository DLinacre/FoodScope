import {
  FoodScopeScoreResult,
  NormalizedProduct,
  PersonalFoodProfile,
  ProfileCompatibilityResult,
} from './types';

export const DEFAULT_PERSONAL_PROFILE: PersonalFoodProfile = {
  excludedAllergens: [],
  excludedIngredients: [],
  vegetarianOnly: false,
  veganOnly: false,
  avoidSeedOils: false,
  avoidPalmOil: false,
  avoidArtificialSweeteners: false,
  maxSugarsPer100g: null,
  maxSaltPer100g: null,
};

const NON_VEGETARIAN_KEYWORDS = [
  'beef',
  'pork',
  'chicken',
  'turkey',
  'lamb',
  'bacon',
  'ham',
  'gelatin',
  'gelatine',
  'rennet',
  'anchovy',
  'fish',
  'salmon',
  'tuna',
  'prawn',
  'shrimp',
  'lard',
  'tallow',
  'suet',
  'carmine',
  'cochineal',
  'e120',
  'isinglass',
];

const NON_VEGAN_EXTRA_KEYWORDS = [
  'milk',
  'whey',
  'casein',
  'lactose',
  'butter',
  'cream',
  'cheese',
  'egg',
  'honey',
  'beeswax',
  'e901',
  'shellac',
  'e904',
];

export function evaluateProfileCompatibility(
  product: NormalizedProduct,
  analysis: FoodScopeScoreResult,
  profile: PersonalFoodProfile,
): ProfileCompatibilityResult {
  const flags: ProfileCompatibilityResult['flags'] = [];
  const lowerIngredients = (product.ingredientsText ?? '').toLowerCase();
  const hasIngredients = Boolean(product.ingredientsText && product.ingredientsText.trim().length > 0);

  // 1. Allergens
  for (const allergenId of profile.excludedAllergens) {
    const declaredHit = analysis.allergens.declared.find((a) => a.id === allergenId);
    const inferredHit = analysis.allergens.inferred.find((a) => a.id === allergenId);
    const palHit = analysis.allergens.precautionary.find((a) => a.id === allergenId);

    if (declaredHit) {
      flags.push({
        type: 'allergen',
        severity: 'high',
        message: `Declared allergen match: ${declaredHit.name} (${declaredHit.evidence.join('; ')}).`,
      });
    } else if (inferredHit) {
      flags.push({
        type: 'allergen',
        severity: 'high',
        message: `Inferred allergen match: ${inferredHit.name} (${inferredHit.evidence.join('; ')}).`,
      });
    } else if (palHit) {
      flags.push({
        type: 'allergen',
        severity: 'medium',
        message: `Precautionary allergen warning ("may contain"): ${palHit.name}.`,
      });
    }
  }

  if (profile.excludedAllergens.length > 0 && !analysis.allergens.hasIngredientsOrAllergenData) {
    flags.push({
      type: 'missing_data',
      severity: 'medium',
      message: 'Cannot confirm allergen exclusions because ingredients and allergen tags are missing.',
    });
  }

  // 2. Vegetarian / Vegan
  if (profile.vegetarianOnly || profile.veganOnly) {
    if (!hasIngredients && product.labelsTags.length === 0) {
      flags.push({
        type: 'missing_data',
        severity: 'medium',
        message: 'Cannot verify vegetarian/vegan suitability: ingredients and dietary labels are missing.',
      });
    } else {
      const isMarkedVegan = product.labelsTags.some((t) => t.includes('vegan'));
      const isMarkedVeg = product.labelsTags.some((t) => t.includes('vegetarian')) || isMarkedVegan;
      const nonVegHit = NON_VEGETARIAN_KEYWORDS.find((kw) => lowerIngredients.includes(kw));
      if (nonVegHit) {
        flags.push({
          type: 'dietary',
          severity: 'high',
          message: `Contains animal-derived ingredient "${nonVegHit}" (conflicts with vegetarian/vegan preference).`,
        });
      } else if (profile.veganOnly && !isMarkedVegan) {
        const nonVeganHit = NON_VEGAN_EXTRA_KEYWORDS.find((kw) => lowerIngredients.includes(kw));
        if (nonVeganHit) {
          flags.push({
            type: 'dietary',
            severity: 'high',
            message: `Contains non-vegan ingredient "${nonVeganHit}".`,
          });
        } else if (lowerIngredients.includes('e471')) {
          flags.push({
            type: 'dietary',
            severity: 'medium',
            message: 'Contains E471 (mono- and diglycerides), which can be plant or animal derived without a vegan label.',
          });
        }
      } else if (profile.vegetarianOnly && !isMarkedVeg && !hasIngredients) {
        flags.push({
          type: 'missing_data',
          severity: 'info',
          message: 'No vegetarian label or ingredient text available to confirm.',
        });
      }
    }
  }

  // 3. Seed oils & palm oil (Personal preferences, kept separate from scientific score)
  if (profile.avoidSeedOils) {
    const seedOils = analysis.oils.filter((o) => o.isSeedOil);
    if (seedOils.length > 0) {
      flags.push({
        type: 'oil_preference',
        severity: 'info',
        message: `Contains preferred-excluded seed oil(s): ${seedOils.map((o) => o.name).join(', ')}.`,
      });
    } else if (!hasIngredients) {
      flags.push({
        type: 'missing_data',
        severity: 'info',
        message: 'Cannot verify seed-oil exclusion because ingredients text is missing.',
      });
    }
  }

  if (profile.avoidPalmOil) {
    const palm = analysis.oils.find((o) => o.id === 'palm_oil');
    if (palm) {
      flags.push({
        type: 'oil_preference',
        severity: 'info',
        message: `Contains palm oil (${palm.matchedKeyword}).`,
      });
    }
  }

  // 4. Artificial sweeteners
  if (profile.avoidArtificialSweeteners) {
    const sweeteners = analysis.additives.filter((a) => a.category === 'sweetener');
    if (sweeteners.length > 0) {
      flags.push({
        type: 'ingredient_exclusion',
        severity: 'info',
        message: `Contains sweetener additive(s): ${sweeteners.map((s) => `${s.code} ${s.name}`).join(', ')}.`,
      });
    }
  }

  // 5. Custom excluded ingredients
  for (const term of profile.excludedIngredients) {
    const clean = term.trim().toLowerCase();
    if (!clean) continue;
    if (lowerIngredients.includes(clean)) {
      flags.push({
        type: 'ingredient_exclusion',
        severity: 'medium',
        message: `Matches personal excluded ingredient: "${term}".`,
      });
    }
  }

  // 6. Sugar & salt limits
  if (profile.maxSugarsPer100g !== null) {
    if (product.nutriments.sugarsG === null) {
      flags.push({
        type: 'missing_data',
        severity: 'info',
        message: 'Cannot check personal sugar limit: sugars per 100g not provided.',
      });
    } else if (product.nutriments.sugarsG > profile.maxSugarsPer100g) {
      flags.push({
        type: 'nutrient_limit',
        severity: 'medium',
        message: `Sugars (${product.nutriments.sugarsG.toFixed(1)} g/100g) exceed your personal limit (${profile.maxSugarsPer100g} g/100g).`,
      });
    }
  }

  if (profile.maxSaltPer100g !== null) {
    if (product.nutriments.saltG === null) {
      flags.push({
        type: 'missing_data',
        severity: 'info',
        message: 'Cannot check personal salt limit: salt per 100g not provided.',
      });
    } else if (product.nutriments.saltG > profile.maxSaltPer100g) {
      flags.push({
        type: 'nutrient_limit',
        severity: 'medium',
        message: `Salt (${product.nutriments.saltG.toFixed(2)} g/100g) exceeds your personal limit (${profile.maxSaltPer100g} g/100g).`,
      });
    }
  }

  const hasConflict = flags.some((f) => f.severity === 'high' || f.severity === 'medium' && f.type !== 'missing_data') ||
    flags.some((f) => f.type === 'oil_preference' || f.type === 'ingredient_exclusion' || f.type === 'nutrient_limit');
  const hasMissing = flags.some((f) => f.type === 'missing_data');

  let status: ProfileCompatibilityResult['status'] = 'compatible';
  let headline = 'Matches your configured local preferences (based on available record data).';

  if (hasConflict) {
    status = 'caution_or_mismatch';
    headline = 'One or more ingredients or nutrients conflict with your personal food profile.';
  } else if (hasMissing) {
    status = 'cannot_confirm_missing_data';
    headline = 'Cannot confirm full compatibility due to missing ingredient or nutrition data.';
  }

  return {
    status,
    headline,
    flags,
    safetyNotice:
      'Never rely solely on a food scanner for severe or life-threatening allergies. Always verify physical packaging and manufacturer allergen warnings directly.',
  };
}
