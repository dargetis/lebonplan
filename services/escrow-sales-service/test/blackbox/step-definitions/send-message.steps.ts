import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Steps spécifiques pour l'envoi de messages - avec noms sémantiquement différents

When('I POST to messages endpoint with valid conversation payload:', async function (docString: string) {
  let data: any;

  try {
    data = JSON.parse(docString);
    
    // Remplacer les valeurs dynamiques si nécessaire
    if (data.conversationId === 'my_conversation_id' && this.conversationId) {
      data.conversationId = this.conversationId;
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Invalid JSON payload: ${errorMessage}`);
  }

  console.log('🚀 Sending valid message payload:', JSON.stringify(data, null, 2));
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');
  console.log('👤 Current user ID:', this.userId);

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let req = api.post('/v1/messages').send(data);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in POST message request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I POST to messages endpoint with empty message payload:', async function (docString: string) {
  let data: any;

  try {
    data = JSON.parse(docString);
    
    if (data.conversationId === 'my_conversation_id' && this.conversationId) {
      data.conversationId = this.conversationId;
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Invalid JSON payload: ${errorMessage}`);
  }

  console.log('🚀 Sending empty message payload:', JSON.stringify(data, null, 2));

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let req = api.post('/v1/messages').send(data);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in POST message request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I POST to messages endpoint with missing conversationId payload:', async function (docString: string) {
  let data: any;

  try {
    data = JSON.parse(docString);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Invalid JSON payload: ${errorMessage}`);
  }

  console.log('🚀 Sending payload without conversationId:', JSON.stringify(data, null, 2));

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let req = api.post('/v1/messages').send(data);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in POST message request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I POST to messages endpoint without authentication with payload:', async function (docString: string) {
  let data: any;

  try {
    data = JSON.parse(docString);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Invalid JSON payload: ${errorMessage}`);
  }

  console.log('🚀 Sending payload without authentication:', JSON.stringify(data, null, 2));

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  // Pas d'authentification
  try {
    this.response = await api.post('/v1/messages').send(data).timeout(10000);
  } catch (error) {
    console.error('❌ Error in POST message request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I POST to messages endpoint with other user conversation payload:', async function (docString: string) {
  let data: any;

  try {
    data = JSON.parse(docString);
    
    if (data.conversationId === 'my_conversation_id' && this.conversationId) {
      data.conversationId = this.conversationId;
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Invalid JSON payload: ${errorMessage}`);
  }

  console.log('🚀 Sending payload to other user conversation:', JSON.stringify(data, null, 2));

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let req = api.post('/v1/messages').send(data);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in POST message request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I POST to messages endpoint with non-existent conversation payload:', async function (docString: string) {
  let data: any;

  try {
    data = JSON.parse(docString);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Invalid JSON payload: ${errorMessage}`);
  }

  console.log('🚀 Sending payload to non-existent conversation:', JSON.stringify(data, null, 2));

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  let req = api.post('/v1/messages').send(data);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in POST message request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Note: Response assertions are handled by common.steps.ts