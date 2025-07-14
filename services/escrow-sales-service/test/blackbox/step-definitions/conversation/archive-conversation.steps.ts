import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Steps spécifiques pour l'archivage de conversations

When('I archive the current conversation', async function () {
  if (!this.conversationId) {
    throw new Error('No conversation ID available. Make sure a conversation was started first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/conversations/${this.conversationId}/archive`;

  console.log('🗃️ Archiving conversation:', this.conversationId);
  console.log('🚀 Sending PUT request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');
  console.log('👤 Current user ID:', this.userId);

  let req = api.put(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in archive conversation request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I archive non-existent conversation with ID {string}', async function (conversationId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/conversations/${conversationId}/archive`;

  console.log('🗃️ Archiving non-existent conversation:', conversationId);
  console.log('🚀 Sending PUT request to:', endpoint);

  let req = api.put(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in archive conversation request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I archive conversation without authentication with ID {string}', async function (conversationId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/conversations/${conversationId}/archive`;

  console.log('🗃️ Archiving conversation without auth:', conversationId);
  console.log('🚀 Sending PUT request to:', endpoint);

  // Pas d'authentification
  try {
    this.response = await api.put(endpoint).timeout(10000);
  } catch (error) {
    console.error('❌ Error in archive conversation request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get details of current conversation', async function () {
  if (!this.conversationId) {
    throw new Error('No conversation ID available. Make sure a conversation was started first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/conversations/${this.conversationId}`;

  console.log('📋 Getting conversation details:', this.conversationId);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get conversation request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});


// Step pour vérifier le contenu de la réponse
Then('the response should contain message about {string}', function (keyword: string) {
  expect(this.response.body).to.have.property('message');
  const message = this.response.body.message;
  expect(typeof message).to.equal('string');
  expect((message as string).toLowerCase()).to.include(keyword.toLowerCase());
});
