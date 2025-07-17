import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Get negotiation specific step definitions

When('I get negotiation details for current negotiation', async function () {
  if (!this.negotiationId) {
    throw new Error('No negotiation ID available. Make sure a negotiation was started first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/negotiations/${this.negotiationId}`;

  console.log('🔍 Getting negotiation details for:', this.negotiationId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get negotiation request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get negotiation details for negotiation {string}', async function (negotiationId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/negotiations/${negotiationId}`;

  console.log('🔍 Getting negotiation details for specific ID:', negotiationId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get negotiation request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Assertions for negotiation details
Then('the response field {string} should have field {string}', function (parentField: string, childField: string) {
  expect(this.response.body).to.have.property(parentField);
  expect(this.response.body[parentField]).to.be.an('object');
  expect(this.response.body[parentField]).to.have.property(childField);
});