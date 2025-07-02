import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Common step definitions pour éviter les doublons
Given('I have started a conversation with seller {string} with message {string}', async function (sellerKey: string, message: string) {
  const sellerId = this.getUserIdFromCache(sellerKey);
  if (!sellerId) {
    throw new Error(`User not found in cache for key: ${sellerKey}. Make sure user is authenticated first.`);
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const payload = {
    sellerId: sellerId,
    initialMessage: message
  };

  console.log('🔄 Starting conversation with payload:', JSON.stringify(payload, null, 2));

  try {
    const response = await api
      .post('/v1/conversations')
      .set('Authorization', `Bearer ${this.token}`)
      .send(payload)
      .timeout(10000);

    if (response.status !== 201) {
      throw new Error(`Failed to start conversation: ${response.body?.message || 'Unknown error'}`);
    }

    this.conversationId = response.body.conversationId;
    console.log('✅ Conversation started with ID:', this.conversationId);
  } catch (error) {
    console.error('❌ Error starting conversation:', error);
    throw error;
  }
});

When('I GET to {string}', async function (endpoint: string) {
  let finalEndpoint = endpoint;
  
  if (endpoint.includes('{conversationId}') && this.conversationId) {
    finalEndpoint = endpoint.replace('{conversationId}', this.conversationId);
  }
  
  console.log('🚀 Sending GET request to:', finalEndpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');
  console.log('👤 Current user ID:', this.userId);

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let req = api.get(finalEndpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in GET request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

Given('I PUT to {string}', async function (endpoint: string) {
  let finalEndpoint = endpoint;
  
  if (endpoint.includes('{conversationId}') && this.conversationId) {
    finalEndpoint = endpoint.replace('{conversationId}', this.conversationId);
  }
  
  console.log('🚀 Sending PUT request to:', finalEndpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');
  console.log('👤 Current user ID:', this.userId);

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let req = api.put(finalEndpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in PUT request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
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