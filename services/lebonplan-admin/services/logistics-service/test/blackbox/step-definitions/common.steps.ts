// =============================================================================
// COMMON API STEPS - Shared between relay-point features
// =============================================================================

import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

// =============================================================================
// AUTHENTICATION STEPS
// =============================================================================

Given('I am authenticated as a {string}', async function (userKey: string) {
  // Utiliser le Custom World pour récupérer le token
  await this.getTokenByKey(userKey);
  expect(this.token).to.exist;
  console.log(`🔐 Using authentication token for ${userKey}`);
});

Given('I ensure a {string} is authenticated for testing', async function (userKey: string) {
  // Cette step s'assure que l'utilisateur est authentifié et prêt
  await this.getTokenByKey(userKey);
  console.log(`🔐 Ensuring ${userKey} is authenticated`);
});

// =============================================================================
// STATUS VALIDATION STEPS
// =============================================================================

Then('the response status should be {int}', function (expectedStatus: number) {
  expect(this.response.status).to.equal(expectedStatus,
    `Expected status ${expectedStatus} but got ${this.response.status}. Response: ${JSON.stringify(this.response.body)}`
  );
});

// =============================================================================
// FIELD VALIDATION STEPS
// =============================================================================

Then('the response should have field {string}', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
});

Then('all relay points should have status {string}', function (expectedStatus: string) {
  // Support both response formats: { relayPoints: [] } and direct array []
  const relayPoints = this.response.body.relayPoints || this.response.body;
  expect(relayPoints).to.be.an('array');

  relayPoints.forEach((relayPoint: any, index: number) => {
    expect(relayPoint.status).to.equal(expectedStatus,
      `Relay point at index ${index} (${relayPoint.name}) has status "${relayPoint.status}" instead of "${expectedStatus}"`
    );
  });
  
  console.log(`✅ All ${relayPoints.length} relay points have status "${expectedStatus}"`);
});

When('I call GET {string} with query parameters:', async function (endpoint: string, dataTable: any) {
  console.log(`🌐 Making GET request to: ${endpoint}`);

  // Parser les paramètres de la dataTable
  const rows = dataTable.raw();
  const queryParams = new URLSearchParams();
  const queryParamsObj: Record<string, string> = {};

  rows.forEach((row: string[]) => {
    if (row.length >= 2) {
      const paramName = row[0];
      const paramValue = row[1];
      if (paramValue && paramValue.trim() !== '') {
        queryParamsObj[paramName] = paramValue;
        queryParams.append(paramName, paramValue);
      }
    }
  });

  console.log('🔍 Query parameters:', queryParamsObj);

  const fullUrl = queryParams.toString() ? `${endpoint}?${queryParams.toString()}` : endpoint;
  console.log(`🌐 Full URL: ${fullUrl}`);

  try {
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.response = await app
      .get(fullUrl)
      .set('Authorization', `Bearer ${this.token}`);

    console.log(`🌐 GET ${fullUrl} response status: ${this.response.status}`);
    if (this.response.status >= 400) {
      console.log('❌ GET error:', this.response.body);
    } else {
      console.log(`✅ Request returned ${this.response.body?.relayPoints?.length || this.response.body?.length || 'unknown'} items`);
    }
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ GET request failed: ${error.message}`);
  }
});

Then('all returned relay points should be compatible with package dimensions', function () {
  // Support both response formats: { relayPoints: [] } and direct array []
  const relayPoints = this.response.body.relayPoints || this.response.body;
  expect(relayPoints).to.be.an('array');

  // Get package dimensions from various sources with fallbacks
  let packageWeight, packageHeight, packageWidth;
  
  // Try to get from searchParams in response body (search endpoint)
  const searchParams = this.response.body.searchParams || {};
  if (searchParams.packageWeightGrams) {
    packageWeight = parseInt(searchParams.packageWeightGrams);
    packageHeight = parseInt(searchParams.packageHeightCm);
    packageWidth = parseInt(searchParams.packageWidthCm);
  }
  // Try to get from queryParams context (active endpoint)
  else if (this.queryParams) {
    packageWeight = parseInt(this.queryParams.packageWeightGrams || this.queryParams.packageWeight);
    packageHeight = parseInt(this.queryParams.packageHeightCm || this.queryParams.packageHeight);
    packageWidth = parseInt(this.queryParams.packageWidthCm || this.queryParams.packageWidth);
  }
  // Use defaults if nothing found
  else {
    packageWeight = 1000;
    packageHeight = 20;
    packageWidth = 15;
  }

  relayPoints.forEach((relayPoint: any, index: number) => {
    // Verify relay point can accept the package
    if (packageWeight) {
      expect(relayPoint.capacityWeightGrams).to.be.at.least(packageWeight,
        `Relay point at index ${index} (${relayPoint.name}) has insufficient weight capacity: ${relayPoint.capacityWeightGrams}g < ${packageWeight}g`
      );
    }
    if (packageHeight) {
      expect(relayPoint.capacityHeightCm).to.be.at.least(packageHeight,
        `Relay point at index ${index} (${relayPoint.name}) has insufficient height capacity: ${relayPoint.capacityHeightCm}cm < ${packageHeight}cm`
      );
    }
    if (packageWidth) {
      expect(relayPoint.capacityWidthCm).to.be.at.least(packageWidth,
        `Relay point at index ${index} (${relayPoint.name}) has insufficient width capacity: ${relayPoint.capacityWidthCm}cm < ${packageWidth}cm`
      );
    }

    console.log(`✅ Relay point ${index + 1} is compatible:`, {
      name: relayPoint.name,
      capacity: `${relayPoint.capacityWeightGrams}g/${relayPoint.capacityHeightCm}cm/${relayPoint.capacityWidthCm}cm`,
      package: `${packageWeight}g/${packageHeight}cm/${packageWidth}cm`
    });
  });
});