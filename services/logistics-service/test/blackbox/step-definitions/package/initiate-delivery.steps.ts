import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';

Given('the package {string} has already been initiated', async function (packageIdVar) {
  // Résoudre la variable du package ID
  const packageId = this.resolveDynamicVariables(packageIdVar);
  
  // Utiliser les données des hooks pour valider que le package est déjà initié
  const packageData = this.testData.initiatedPackage;
  expect(packageData, 'Package already initiated should be seeded in hooks').to.exist;
  expect(packageData.id, 'Package ID should match').to.equal(packageId);
  expect(packageData.initialRelayPointId, 'Package should have initial relay point').to.exist;
  
  console.log('✅ Package already initiated validation passed', {
    packageId: packageData.id,
    initialRelayPointId: packageData.initialRelayPointId
  });
});

// Note: Les autres steps (POST request, response validation) sont déjà dans common.steps.ts
// avec les patterns DataTable 4-colonnes établis pour la réutilisabilité