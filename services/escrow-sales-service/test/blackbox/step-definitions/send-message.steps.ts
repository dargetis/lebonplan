import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Reprend les step definitions communs pour l'authentification  
Given('I ensure a {string} is authenticated for testing', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

Given('I am authenticated as a {string}', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

// Utilise le step commun déjà défini dans common-conversation.steps.ts
// Given('I have started a conversation with seller {string} with message {string}')

When('I POST to {string} with payload:', async function (endpoint: string, docString: string) {
  let data: any;

  try {
    data = JSON.parse(docString);

    // Remplacer les valeurs dynamiques si nécessaire
    if (data.conversationId === 'my_conversation_id' && this.conversationId) {
      data.conversationId = this.conversationId;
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
  
  if (expectedValue === 'true') {
    expect(actualValue).to.equal(true);
  } else if (expectedValue === 'false') {
    expect(actualValue).to.equal(false);
  } else if (expectedValue === 'my_user_id') {
    expect(actualValue).to.equal(this.userId);
  } else if (!isNaN(Number(expectedValue))) {
    expect(actualValue).to.equal(Number(expectedValue));
  } else {
    expect(actualValue).to.equal(expectedValue);
  }
});