// =============================================================================
// ADD-STEP SPECIFIC STEPS - Delivery Add Step Feature
// =============================================================================

import { Given } from '@cucumber/cucumber';
import { expect } from 'chai';

// =============================================================================
// DELIVERY SETUP STEPS (specific to add-step feature)
// =============================================================================

Given('I have a delivery with a completed step {string}', function (stepVariableName: string) {
  // Ce step valide que les données de test ont bien été créées par les hooks
  // La variable stepVariableName sera résolue automatiquement par le système de variables
  const resolvedStepId = this.resolveDynamicVariables(stepVariableName);
  expect(resolvedStepId).to.exist;
  expect(resolvedStepId).to.not.equal(stepVariableName); // Vérifie que la résolution a bien eu lieu
  console.log(`✅ Delivery setup validated with completed step: ${resolvedStepId}`);
});

