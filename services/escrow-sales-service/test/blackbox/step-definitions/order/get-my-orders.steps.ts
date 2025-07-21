import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

// Get my orders specific step definitions

When('I get my orders list', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const endpoint = '/v1/orders';

  console.log('📦 Getting my orders list');
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);

  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(15000);
  } catch (error) {
    console.error('❌ Error in get my orders request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get my orders list with parameters {string}', async function (queryParams: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const endpoint = `/v1/orders?${queryParams}`;

  console.log('📦 Getting my orders list with parameters');
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);

  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(15000);
  } catch (error) {
    console.error('❌ Error in get my orders with parameters request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Order-specific assertions
Then('the order items should have field {string}', function (fieldName: string) {
  expect(this.response.body).to.have.property('items');
  expect(Array.isArray(this.response.body.items)).to.be.true;
  if (this.response.body.items.length > 0) {
    expect(this.response.body.items[0]).to.have.property(fieldName);
    const fieldValue = this.response.body.items[0][fieldName];
    expect(fieldValue).to.not.be.undefined;
    expect(fieldValue).to.not.be.null;
  }
});