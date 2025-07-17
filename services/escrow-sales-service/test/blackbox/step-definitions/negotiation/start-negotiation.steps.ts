import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Start negotiation specific step definitions

When('I start a negotiation with payload:', async function (payloadStr: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = '/v1/negotiations';
  let payload;
  
  try {
    payload = JSON.parse(payloadStr);
  } catch (error) {
    throw new Error(`Invalid JSON payload: ${error.message}`);
  }

  console.log('🤝 Starting negotiation');
  console.log('🚀 Sending POST request to:', endpoint);
  console.log('📦 Payload:', JSON.stringify(payload, null, 2));
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.post(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.send(payload).timeout(10000);
  } catch (error) {
    console.error('❌ Error in start negotiation request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));

  // Store negotiation data for later use
  if (this.response.status === 201 && this.response.body.negotiationId) {
    this.negotiationId = this.response.body.negotiationId;
    this.conversationId = this.response.body.conversationId;
  }
});

// Setup step for negotiation testing
Given('I have started a negotiation for announce {string} with price {int}', async function (announceId: string, proposedPrice: number) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  console.log('🤝 Setting up negotiation for announce:', announceId, 'with price:', proposedPrice);

  try {
    const response = await api
      .post('/v1/negotiations')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        announceId: announceId,
        proposedPrice: proposedPrice
      })
      .timeout(10000);

    if (response.status !== 201) {
      throw new Error(`Failed to start negotiation for setup: ${response.body?.message || 'Unknown error'}`);
    }

    // Store negotiation data for later use
    this.negotiationId = response.body.negotiationId;
    this.conversationId = response.body.conversationId;
    this.announceId = announceId;
    
  } catch (error) {
    console.error('❌ Error setting up negotiation:', error);
    throw error;
  }

  console.log('✅ Negotiation setup completed');
});

// Negotiation-specific assertions
// Removed duplicate step definition - using common.steps.ts version