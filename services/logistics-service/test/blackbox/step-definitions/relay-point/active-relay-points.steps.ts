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

When('I call GET {string} with query parameters:', async function (endpoint: string, dataTable: any) {
  const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
  const queryParams = new URLSearchParams();

  // Convertir la table Gherkin en paramètres de requête
  // Format Gherkin: chaque ligne = | paramName | paramValue |
  const rows = dataTable.raw();
  const queryParamsObj: Record<string, string> = {};
  
  rows.forEach((row: string[]) => {
    if (row.length >= 2) {
      const paramName = row[0];   // première colonne
      const paramValue = row[1];  // deuxième colonne
      if (paramValue && paramValue.trim() !== '') {
        queryParamsObj[paramName] = paramValue;
        queryParams.append(paramName, paramValue);
      }
    }
  });

  const fullUrl = `${endpoint}?${queryParams.toString()}`;

  try {
    this.response = await app
      .get(fullUrl)
      .set('Authorization', `Bearer ${this.token}`);

    // Stocker les paramètres de requête pour validation ultérieure
    this.queryParams = queryParamsObj;

    console.log(`🌐 GET ${fullUrl} response status: ${this.response.status}`);
    if (this.response.status >= 400) {
      console.log('❌ GET error:', this.response.body);
    }
  } catch (error: any) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    this.queryParams = queryParamsObj;
    console.error(`❌ GET request failed: ${error.message}`);
  }
});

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

Then('all relay points should have status {string}', function (expectedStatus: string) {
  expect(this.response.body).to.be.an('array');

  this.response.body.forEach((relayPoint: any, index: number) => {
    expect(relayPoint.status).to.equal(expectedStatus,
      `Relay point at index ${index} (${relayPoint.name}) has status "${relayPoint.status}" instead of "${expectedStatus}"`
    );
  });
});

Then('each relay point should have required fields', function () {
  expect(this.response.body).to.be.an('array');

  const requiredFields = [
    'id', 'representantId', 'name', 'address', 'status',
    'capacityWeightGrams', 'capacityHeightCm', 'capacityWidthCm'
  ];

  this.response.body.forEach((relayPoint: any, index: number) => {
    requiredFields.forEach(field => {
      expect(relayPoint).to.have.property(field);
      expect(relayPoint[field]).to.not.be.null;
      expect(relayPoint[field]).to.not.be.undefined;
    });

    // Vérifier que les capacités sont des nombres positifs
    expect(relayPoint.capacityWeightGrams).to.be.a('number').and.to.be.above(0);
    expect(relayPoint.capacityHeightCm).to.be.a('number').and.to.be.above(0);
    expect(relayPoint.capacityWidthCm).to.be.a('number').and.to.be.above(0);
  });
});

Then('all returned relay points should be compatible with package dimensions', function () {
  expect(this.response.body).to.be.an('array');
  expect(this.queryParams).to.exist;

  const packageWeight = parseInt(this.queryParams.packageWeightGrams || this.queryParams.packageWeight);
  const packageHeight = parseInt(this.queryParams.packageHeightCm || this.queryParams.packageHeight);
  const packageWidth = parseInt(this.queryParams.packageWidthCm || this.queryParams.packageWidth);

  this.response.body.forEach((relayPoint: any, index: number) => {
    // Vérifier la compatibilité de poids
    if (packageWeight) {
      expect(relayPoint.capacityWeightGrams).to.be.at.least(packageWeight,
        `Relay point at index ${index} (${relayPoint.name}) has insufficient weight capacity: ${relayPoint.capacityWeightGrams}g < ${packageWeight}g`
      );
    }

    // Vérifier la compatibilité de hauteur
    if (packageHeight) {
      expect(relayPoint.capacityHeightCm).to.be.at.least(packageHeight,
        `Relay point at index ${index} (${relayPoint.name}) has insufficient height capacity: ${relayPoint.capacityHeightCm}cm < ${packageHeight}cm`
      );
    }

    // Vérifier la compatibilité de largeur
    if (packageWidth) {
      expect(relayPoint.capacityWidthCm).to.be.at.least(packageWidth,
        `Relay point at index ${index} (${relayPoint.name}) has insufficient width capacity: ${relayPoint.capacityWidthCm}cm < ${packageWidth}cm`
      );
    }
  });
});

Then('the response should contain fewer relay points than without filter', function () {
  expect(this.response.body).to.be.an('array');
  expect(totalRelayPointsWithoutFilter).to.be.a('number').and.to.be.above(0);

  expect(this.response.body.length).to.be.below(totalRelayPointsWithoutFilter,
    `Expected filtered results (${this.response.body.length}) to be fewer than unfiltered results (${totalRelayPointsWithoutFilter})`
  );
});