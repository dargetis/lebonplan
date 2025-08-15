import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import request from 'supertest';

// Variables globales pour stocker les données de test
let totalRelayPointsWithoutFilter: number;

// =============================================================================
// WHEN STEPS - Actions API
// =============================================================================

When('I call GET {string}', async function (endpoint: string) {
  const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');

  try {
    this.response = await app
      .get(endpoint)
      .set('Authorization', `Bearer ${this.token}`);

    console.log(`🌐 GET ${endpoint} response status: ${this.response.status}`);
    if (this.response.status >= 400) {
      console.log('❌ GET error:', this.response.body);
    }
  } catch (error: any) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ GET request failed: ${error.message}`);
  }
});

// Step supprimé - maintenant dans common.steps.ts pour éviter les conflits

// =============================================================================
// THEN STEPS - Assertions spécifiques aux relay points
// =============================================================================

Then('the response should be an array', function () {
  expect(this.response.body).to.be.an('array');
});

Then('the response should contain at least {int} relay points', function (minCount: number) {
  expect(this.response.body).to.be.an('array');
  expect(this.response.body.length).to.be.at.least(minCount,
    `Expected at least ${minCount} relay points but got ${this.response.body.length}`
  );

  // Stocker le nombre total pour comparaisons futures
  if (!this.queryParams) {
    totalRelayPointsWithoutFilter = this.response.body.length;
  }
});

// Step removed - now handled by universal DataTable step in common.steps.ts

// Step supprimé - maintenant dans common.steps.ts pour éviter les conflits

Then('the response should contain fewer relay points than without filter', function () {
  expect(this.response.body).to.be.an('array');
  expect(totalRelayPointsWithoutFilter).to.be.a('number').and.to.be.above(0);

  expect(this.response.body.length).to.be.below(totalRelayPointsWithoutFilter,
    `Expected filtered results (${this.response.body.length}) to be fewer than unfiltered results (${totalRelayPointsWithoutFilter})`
  );
});