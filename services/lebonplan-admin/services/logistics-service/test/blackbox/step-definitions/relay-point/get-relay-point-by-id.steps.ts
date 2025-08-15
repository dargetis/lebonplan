import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

When('I send a GET request to {string}', async function (endpoint: string) {
  // Remplacer les variables dans l'endpoint
  const resolvedEndpoint = endpoint
    .replace('{relayPointFullId}', this.testData.relayPointFullId)
    .replace('{relayPointMinimalId}', this.testData.relayPointMinimalId);

  console.log(`🌐 Making GET request to: ${resolvedEndpoint}`);
  
  try {
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.response = await app
      .get(resolvedEndpoint)
      .set('Authorization', `Bearer ${this.token}`);

    console.log(`📥 Response status: ${this.response.status}`);
    if (this.response.body) {
      console.log(`📥 Response body:`, JSON.stringify(this.response.body, null, 2));
    }
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ GET request failed: ${error.message}`);
  }
});

Then('the response should contain all relay point fields', function () {
  // Vérifier les champs obligatoires (toujours présents)
  expect(this.response.body).to.have.property('id');
  expect(this.response.body).to.have.property('representantId');
  expect(this.response.body).to.have.property('name');
  expect(this.response.body).to.have.property('address');
  expect(this.response.body).to.have.property('capacityWeightGrams');
  expect(this.response.body).to.have.property('capacityHeightCm');
  expect(this.response.body).to.have.property('capacityWidthCm');
  expect(this.response.body).to.have.property('status');
  
  // Note: Les champs optionnels peuvent être absents si undefined (pas sérialisés en JSON)
});

Then('the response should have relay point with id {string}', function (expectedId: string) {
  const resolvedId = expectedId
    .replace('{relayPointFullId}', this.testData.relayPointFullId)
    .replace('{relayPointMinimalId}', this.testData.relayPointMinimalId);

  expect(this.response.body.id).to.equal(resolvedId);
});

Then('the response should have name {string}', function (expectedName: string) {
  expect(this.response.body.name).to.equal(expectedName);
});

Then('the response should have status {string}', function (expectedStatus: string) {
  expect(this.response.body.status).to.equal(expectedStatus);
});

Then('the response should have all optional fields populated', function () {
  // Vérifier que tous les champs optionnels sont remplis pour le point relais complet
  expect(this.response.body.latitude).to.not.be.undefined;
  expect(this.response.body.longitude).to.not.be.undefined;
  expect(this.response.body.contactPerson).to.not.be.undefined;
  expect(this.response.body.contactPhone).to.not.be.undefined;
  expect(this.response.body.contactEmail).to.not.be.undefined;
  expect(this.response.body.openingHours).to.not.be.undefined;
  expect(this.response.body.specialInstructions).to.not.be.undefined;

  // Vérifier les valeurs attendues
  expect(this.response.body.latitude).to.equal('48.85660000');
  expect(this.response.body.longitude).to.equal('2.35220000');
  expect(this.response.body.contactPerson).to.equal('Jean Dupont');
  expect(this.response.body.contactPhone).to.equal('+33123456789');
  expect(this.response.body.contactEmail).to.equal('jean.dupont@example.com');
  expect(this.response.body.openingHours).to.equal('Lun-Ven: 9h-18h, Sam: 9h-12h');
  expect(this.response.body.specialInstructions).to.equal('Entrée par l\'arrière du bâtiment');
});

Then('the response should have minimal optional fields', function () {
  // Pour le point relais minimal, les champs optionnels undefined ne sont pas sérialisés en JSON
  // Donc ils n'apparaissent pas du tout dans la réponse
  expect(this.response.body).to.not.have.property('latitude');
  expect(this.response.body).to.not.have.property('longitude');
  expect(this.response.body).to.not.have.property('contactPerson');
  expect(this.response.body).to.not.have.property('contactPhone');
  expect(this.response.body).to.not.have.property('contactEmail');
  expect(this.response.body).to.not.have.property('openingHours');
  expect(this.response.body).to.not.have.property('specialInstructions');
});

Then('the response should contain an error message about point relais not found', function () {
  expect(this.response.body).to.have.property('message');
  expect(this.response.body.message).to.include('non trouvé');
});

Then('the response should contain an error message about invalid UUID format', function () {
  expect(this.response.body).to.have.property('message');
  expect(this.response.body.message).to.include('invalide');
  expect(this.response.body.message).to.include('UUID');
});