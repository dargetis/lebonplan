import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Get my cart specific step definitions

When('I get my cart', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = '/v1/carts/my';

  console.log('🛒 Getting my cart');
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get cart request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Setup step for cart testing
Given('I have added an item to my cart with announceId {string}', async function (announceId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  console.log('🛒 Setting up cart with item:', announceId);

  try {
    const response = await api
      .post('/v1/carts/items')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        announceId: announceId,
        quantity: 1
      })
      .timeout(10000);

    if (response.status !== 201) {
      throw new Error(`Failed to add item to cart for setup: ${response.body?.message || 'Unknown error'}`);
    }

    // Store cart data for later use
    this.cartId = response.body.cartId;
    this.itemId = response.body.itemId;
    
  } catch (error) {
    console.error('❌ Error setting up cart with item:', error);
    throw error;
  }

  console.log('✅ Cart setup completed');
});

// Cart-specific assertions
Then('the response field {string} should be true', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.be.true;
});

Then('the response field {string} should be false', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.be.false;
});

Then('the response field {string} should be {int}', function (fieldName: string, expectedValue: number) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.equal(expectedValue);
});

Then('the cart items should have field {string}', function (fieldName: string) {
  expect(this.response.body).to.have.property('items');
  expect(Array.isArray(this.response.body.items)).to.be.true;
  if (this.response.body.items.length > 0) {
    expect(this.response.body.items[0]).to.have.property(fieldName);
  }
});