import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

Given('I ensure a {string} is authenticated for testing', async function (userKey: string) {
  // S'assurer qu'un utilisateur avec cette clé est authentifié dans le cache
  await this.getTokenByKey(userKey);
});

Given('I am authenticated as a {string}', async function (userKey: string) {
  // Utiliser le nouveau système basé sur l'email
  await this.getTokenByKey(userKey);
});

Given('I am authenticated as a {string} with email {string}', async function (profile: string, email: string) {
  await this.getTokenWithEmail(profile, email);
});

Given('I have no authentication', function () {
  this.token = null;
});

When('I POST to {string} with payload:', async function (endpoint: string, docString: string) {
  let data: any;

  try {
    data = JSON.parse(docString);

    // Remplacer les valeurs dynamiques si nécessaire
    if (data.sellerId === 'my_user_id') {
      data.sellerId = this.userId;
    } else if (data.sellerId && typeof data.sellerId === 'string') {
      // Utiliser le nouveau système de clés (seller1, buyer2, etc.)
      const sellerId = this.getUserIdFromCache(data.sellerId);
      if (!sellerId) {
        throw new Error(`User not found in cache for key: ${data.sellerId}. Make sure user is authenticated first.`);
      }
      data.sellerId = sellerId;
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Invalid JSON payload: ${errorMessage}`);
  }

  console.log('🚀 Sending request to:', endpoint);
  console.log('📦 Data:', JSON.stringify(data, null, 2));
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');
  console.log('👤 Current user ID:', this.userId);

  // Utiliser Supertest directement
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let req = api.post(endpoint).send(data);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req;
  } catch (error) {
    // Supertest lance une erreur pour les status >= 400, on capture la response
    this.response = error.response;
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

Then('the response status should be {int}', function (expectedStatus: number) {
  expect(this.response.status).to.equal(expectedStatus);
});

Then('the response should have field {string}', function (fieldName: string) {
  // Chai pour vérifier les propriétés d'objet (Supertest ne le fait pas directement)
  expect(this.response.body).to.have.property(fieldName);
  const fieldValue = this.response.body[fieldName];
  expect(fieldValue).to.not.be.undefined;
  expect(fieldValue).to.not.be.null;
});

Then('the response field {string} should be {string}', function (fieldName: string, expectedValue: string) {
  const actualValue = this.response.body[fieldName];
  if (expectedValue === 'my_user_id') {
    expect(actualValue).to.equal(this.userId);
  } else {
    expect(actualValue).to.equal(expectedValue);
  }
});

Then('the response should contain error about {string}', function (errorKeyword: string) {
  expect(this.response.body).to.have.property('message');
  const message = this.response.body.message;
  expect(typeof message).to.equal('string');
  expect((message as string).toLowerCase()).to.include(
    errorKeyword.toLowerCase(),
  );
});
