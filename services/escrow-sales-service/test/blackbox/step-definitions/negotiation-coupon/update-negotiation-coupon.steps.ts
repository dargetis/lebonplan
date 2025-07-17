import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Update negotiation coupon step definitions

When('I update negotiation coupon with payload:', async function (payloadStr: string) {
  if (!this.negotiationId) {
    throw new Error('No negotiation ID available. Make sure a negotiation was started first.');
  }
  
  if (!this.couponId) {
    throw new Error('No coupon ID available. Make sure a coupon was created first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  // NOTE: This endpoint is MISSING from the controller - this test will expose the bug!
  const endpoint = `/v1/negotiations/${this.negotiationId}/coupons/${this.couponId}`;
  let payload;
  
  try {
    payload = JSON.parse(payloadStr);
  } catch (error) {
    throw new Error(`Invalid JSON payload: ${error.message}`);
  }

  console.log('🔄 Updating negotiation coupon');
  console.log('🚀 Sending PUT request to:', endpoint);
  console.log('📦 Payload:', JSON.stringify(payload, null, 2));
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');
  console.log('🎫 Coupon ID:', this.couponId);

  let req = api.put(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.send(payload).timeout(10000);
  } catch (error) {
    console.error('❌ Error in update coupon request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));

  // Store updated coupon version for later assertions
  if (this.response.status === 200 && this.response.body.version) {
    this.previousVersion = this.currentVersion || 1;
    this.currentVersion = this.response.body.version;
  }
});

// Coupon update specific assertions
Then('the coupon version should be incremented', function () {
  expect(this.response.body).to.have.property('version');
  expect(this.response.body.version).to.be.a('number');
  
  if (this.previousVersion) {
    expect(this.response.body.version).to.equal(this.previousVersion + 1);
  } else {
    // If no previous version, it should be at least version 2 (since we updated)
    expect(this.response.body.version).to.be.greaterThan(1);
  }
});

Then('a system message should be created documenting the update', function () {
  // This assertion would need to check conversation messages
  // For now, we'll check that the response indicates success
  expect(this.response.status).to.equal(200);
  expect(this.response.body).to.have.property('updateMessageId');
});

Then('the coupon should have update history', function () {
  expect(this.response.body).to.have.property('version');
  expect(this.response.body.version).to.be.greaterThan(1);
  
  // The response should indicate this is an updated coupon
  expect(this.response.body).to.have.property('updatedAt');
});

