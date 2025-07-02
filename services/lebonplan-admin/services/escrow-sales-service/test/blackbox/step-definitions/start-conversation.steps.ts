import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Steps spécifiques pour démarrer une conversation

When('I start a new conversation with payload:', async function (docString: string) {
  let data: any;

  try {
    data = JSON.parse(docString);

    // Remplacer les valeurs dynamiques pour start-conversation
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

  const endpoint = '/v1/conversations';
  console.log('🚀 Starting conversation with payload:', JSON.stringify(data, null, 2));
  console.log('🔗 Endpoint:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');
  console.log('👤 Current user ID:', this.userId);

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let req = api.post(endpoint).send(data);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in start conversation request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Step spécifique pour les erreurs de start-conversation
Then('the response should contain error about {string}', function (errorKeyword: string) {
  expect(this.response.body).to.have.property('message');
  const message = this.response.body.message;
  expect(typeof message).to.equal('string');
  expect((message as string).toLowerCase()).to.include(errorKeyword.toLowerCase());
});

