// test/blackbox/extract-errors.js
const fs = require('fs');

// 1. Lire le JSON Cucumber
const data = JSON.parse(
  fs.readFileSync('test/blackbox/reports/cucumber-report.json', 'utf8')
);

// 2. Définir les statuts à considérer comme “erreur”
const errorStatuses = new Set([
  'failed',    // assertion échouée
  'broken',    // exception inattendue
  'undefined', // step non défini
  'pending',   // step marqué pending
  'ambiguous', // step matché plusieurs fois
]);

// 3. Extraire uniquement ces étapes
const errors = data.flatMap(feature =>
  feature.elements.flatMap(scenario =>
    scenario.steps
      .filter(step => errorStatuses.has(step.result.status))
      .map(step => ({
        feature: feature.name,
        scenario: scenario.name,
        step: step.name,
        status: step.result.status,
        error: step.result.error_message || step.result.exception || null,
        tags: scenario.tags.map(t => t.name),
      }))
  )
);

// 4. Afficher en JSON compact
console.log(JSON.stringify(errors, null, 0));