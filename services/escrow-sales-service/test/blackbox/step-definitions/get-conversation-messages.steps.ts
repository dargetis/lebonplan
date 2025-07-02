import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Steps spécifiques pour récupérer les messages d'une conversation

When('I get messages from current conversation', async function () {
  if (!this.conversationId) {
    throw new Error('No conversation ID available. Make sure a conversation was started first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/messages/conversation/${this.conversationId}`;

  console.log('📬 Getting messages from conversation:', this.conversationId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get conversation messages request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get messages from current conversation with parameters {string}', async function (queryParams: string) {
  if (!this.conversationId) {
    throw new Error('No conversation ID available. Make sure a conversation was started first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/messages/conversation/${this.conversationId}?${queryParams}`;

  console.log('📬 Getting messages with params:', queryParams);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get conversation messages request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get messages from conversation with ID {string}', async function (conversationId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/messages/conversation/${conversationId}`;

  console.log('📬 Getting messages from specific conversation:', conversationId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get conversation messages request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get messages from empty conversation endpoint', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = '/v1/messages/conversation/';

  console.log('📬 Getting messages from empty endpoint');
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get conversation messages request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Step definitions spécifiques aux assertions sur les messages
Then('the response field {string} should be an array', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  expect(Array.isArray(this.response.body[fieldName])).to.be.true;
});

Then('the messages array should contain at least {int} message', function (minCount: number) {
  expect(this.response.body).to.have.property('messages');
  expect(Array.isArray(this.response.body.messages)).to.be.true;
  expect(this.response.body.messages.length).to.be.at.least(minCount);
});

Then('the pagination should have field {string} with value {int}', function (fieldName: string, expectedValue: number) {
  expect(this.response.body).to.have.property('pagination');
  expect(this.response.body.pagination).to.have.property(fieldName);
  expect(this.response.body.pagination[fieldName]).to.equal(expectedValue);
});