import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

// Get negotiation coupon step definitions

When('I get negotiation coupon for current negotiation', async function () {
  if (!this.negotiationId) {
    throw new Error('No negotiation ID available. Make sure a negotiation was started first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const endpoint = `/v1/negotiations/${this.negotiationId}/coupons`;

  console.log('🎫 Getting negotiation coupon for:', this.negotiationId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);

  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get coupon request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get negotiation coupon for negotiation {string}', async function (negotiationId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const endpoint = `/v1/negotiations/${negotiationId}/coupons`;

  console.log('🎫 Getting negotiation coupon for specific ID:', negotiationId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);

  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get coupon request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Coupon-specific assertions
Then('the response body should be null', function () {
  // NestJS can serialize null as {} empty object
  const body = this.response.body;
  const isNullOrEmpty = body === null || (typeof body === 'object' && Object.keys(body).length === 0);
  expect(isNullOrEmpty).to.be.true;
});

// Removed duplicate step definition - using common.steps.ts version