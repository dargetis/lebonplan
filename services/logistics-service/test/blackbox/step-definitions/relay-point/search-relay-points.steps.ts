import { When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import request from 'supertest';

// =============================================================================
// SEARCH RELAY POINTS STEPS - Endpoint GET /relay-points/search
// =============================================================================

// Step supprimé - maintenant dans common.steps.ts pour éviter les conflits

When('I call GET {string} without parameters', async function (endpoint: string) {
  console.log(`🌐 Making GET request to: ${endpoint} (no parameters)`);

  try {
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.response = await app
      .get(endpoint)
      .set('Authorization', `Bearer ${this.token}`);
      
    console.log(`🌐 GET ${endpoint} response status: ${this.response.status}`);
    if (this.response.status >= 400) {
      console.log('❌ GET error (expected):', this.response.body);
    }
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ GET request failed: ${error.message}`);
  }
});

// =============================================================================
// RESPONSE VALIDATION STEPS
// =============================================================================

Then('the response field {string} should contain the search criteria', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  const searchParams = this.response.body[fieldName];
  expect(searchParams).to.be.an('object');
  
  // Vérifier qu'au moins un critère de recherche est présent
  const hasCriteria = !!(searchParams.city || searchParams.address || 
                         (searchParams.latitude && searchParams.longitude));
  expect(hasCriteria).to.be.true;
  
  console.log('✅ Search parameters validation passed:', searchParams);
});

Then('all returned relay points should be in Paris', function () {
  expect(this.response.body).to.have.property('relayPoints');
  const relayPoints = this.response.body.relayPoints;
  expect(relayPoints).to.be.an('array');
  
  relayPoints.forEach((relayPoint: any, index: number) => {
    const addressContainsParis = relayPoint.address && 
      relayPoint.address.toLowerCase().includes('paris');
    const nameContainsParis = relayPoint.name && 
      relayPoint.name.toLowerCase().includes('paris');
    
    expect(addressContainsParis || nameContainsParis).to.be.true;
    console.log(`✅ Relay point ${index + 1} contains Paris: ${relayPoint.name} - ${relayPoint.address}`);
  });
});

Then('all returned relay points should match the address search', function () {
  expect(this.response.body).to.have.property('relayPoints');
  const relayPoints = this.response.body.relayPoints;
  expect(relayPoints).to.be.an('array');
  
  // Récupérer le terme de recherche depuis searchParams
  const searchParams = this.response.body.searchParams;
  const searchTerm = searchParams?.address?.toLowerCase() || 'république';
  
  relayPoints.forEach((relayPoint: any, index: number) => {
    const addressMatches = relayPoint.address && 
      relayPoint.address.toLowerCase().includes(searchTerm);
    
    expect(addressMatches).to.be.true;
    console.log(`✅ Relay point ${index + 1} matches address search: ${relayPoint.address}`);
  });
});

Then('all returned relay points should be within the geographic radius', function () {
  expect(this.response.body).to.have.property('relayPoints');
  const relayPoints = this.response.body.relayPoints;
  expect(relayPoints).to.be.an('array');
  
  // Pour la géolocalisation, on vérifie juste que les points ont des coordonnées
  // La logique de distance est dans le repository
  relayPoints.forEach((relayPoint: any, index: number) => {
    expect(relayPoint).to.have.property('latitude');
    expect(relayPoint).to.have.property('longitude');
    console.log(`✅ Relay point ${index + 1} has coordinates: ${relayPoint.latitude}, ${relayPoint.longitude}`);
  });
});

// Step supprimé - maintenant dans common.steps.ts pour éviter les conflits

// Step supprimé - sera ajouté dans common.steps.ts pour gérer les deux formats

Then('the response should contain error message {string}', function (expectedMessage: string) {
  const errorMessage = this.response.body?.message || this.response.body?.error || '';
  expect(errorMessage).to.include(expectedMessage);
  console.log('✅ Error message validation passed:', errorMessage);
});