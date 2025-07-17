import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Create negotiation coupon step definitions

When('I create a negotiation coupon with payload:', async function (payloadStr: string) {
  if (!this.negotiationId) {
    throw new Error('No negotiation ID available. Make sure a negotiation was started first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/negotiations/${this.negotiationId}/coupons`;
  let payload;
  
  try {
    payload = JSON.parse(payloadStr);
    // Add negotiationId to payload to match the expected format
    payload.negotiationId = this.negotiationId;
  } catch (error) {
    throw new Error(`Invalid JSON payload: ${error.message}`);
  }

  console.log('🎫 Creating negotiation coupon');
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
    console.error('❌ Error in create coupon request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));

  // Store coupon data for later use
  if (this.response.status === 201 && this.response.body.couponId) {
    this.couponId = this.response.body.couponId;
    this.couponCode = this.response.body.code;
  }
});

When('I create a negotiation coupon for negotiation {string} with payload:', async function (negotiationId: string, payloadStr: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/negotiations/${negotiationId}/coupons`;
  let payload;
  
  try {
    payload = JSON.parse(payloadStr);
    payload.negotiationId = negotiationId;
  } catch (error) {
    throw new Error(`Invalid JSON payload: ${error.message}`);
  }

  console.log('🎫 Creating negotiation coupon for specific negotiation:', negotiationId);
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
    console.error('❌ Error in create coupon request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Setup step for coupon testing
Given('I have created a coupon for current negotiation with price {int}', async function (finalPrice: number) {
  if (!this.negotiationId) {
    throw new Error('No negotiation ID available. Make sure a negotiation was started first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  console.log('🎫 Setting up coupon for negotiation:', this.negotiationId, 'with price:', finalPrice);

  try {
    const response = await api
      .post(`/v1/negotiations/${this.negotiationId}/coupons`)
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        negotiationId: this.negotiationId,
        finalPrice: finalPrice
      })
      .timeout(10000);

    if (response.status !== 201) {
      throw new Error(`Failed to create coupon for setup: ${response.body?.message || 'Unknown error'}`);
    }

    // Store coupon data for later use
    this.couponId = response.body.couponId;
    this.couponCode = response.body.code;
    this.finalPrice = finalPrice;
    
  } catch (error) {
    console.error('❌ Error setting up coupon:', error);
    throw error;
  }

  console.log('✅ Coupon setup completed');
});

// Coupon-specific assertions
Then('the coupon code should match pattern {string}', function (pattern: string) {
  expect(this.response.body).to.have.property('code');
  expect(this.response.body.code).to.be.a('string');
  expect(this.response.body.code).to.include(pattern);
});

Then('the coupon should expire in {int} days', function (days: number) {
  expect(this.response.body).to.have.property('expiresAt');
  
  const expiresAt = new Date(this.response.body.expiresAt);
  const expectedDate = new Date();
  expectedDate.setDate(expectedDate.getDate() + days);
  
  // Allow for some time difference (within 1 hour)
  const timeDiff = Math.abs(expiresAt.getTime() - expectedDate.getTime());
  expect(timeDiff).to.be.lessThan(60 * 60 * 1000); // 1 hour in milliseconds
});

When('I create a negotiation coupon for negotiation {string} with payload:', async function (negotiationId: string, payloadStr: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let payload;
  try {
    payload = JSON.parse(payloadStr);
  } catch (error) {
    throw new Error(`Invalid JSON payload: ${error.message}`);
  }

  const endpoint = `/v1/negotiations/${negotiationId}/coupons`;
  payload.negotiationId = negotiationId;

  console.log('🎫 Creating negotiation coupon for specific negotiation');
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
    console.error('❌ Error in create coupon request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});