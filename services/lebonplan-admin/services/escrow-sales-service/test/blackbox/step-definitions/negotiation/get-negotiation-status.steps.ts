import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Get negotiation status step definitions

When('I check negotiation status for announce {string}', async function (announceId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/negotiations/announce/${announceId}/status`;

  console.log('📊 Checking negotiation status for announce:', announceId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in check negotiation status request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get negotiation status for current negotiation', async function () {
  if (!this.negotiationId) {
    throw new Error('No negotiation ID available. Make sure a negotiation was started first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/negotiations/${this.negotiationId}/status`;

  console.log('📊 Getting negotiation status for:', this.negotiationId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get negotiation status request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get negotiation status for negotiation {string}', async function (negotiationId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/negotiations/${negotiationId}/status`;

  console.log('📊 Getting negotiation status for specific ID:', negotiationId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get negotiation status request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Removed duplicate step definition - using common.steps.ts version

Then('the status should include conversation details', function () {
  expect(this.response.body).to.have.property('conversationId');
  expect(this.response.body).to.have.property('participants');
  expect(this.response.body.participants).to.be.an('array');
});

Then('the status should include negotiation timeline', function () {
  expect(this.response.body).to.have.property('createdAt');
  expect(this.response.body).to.have.property('updatedAt');
  expect(this.response.body).to.have.property('status');
});