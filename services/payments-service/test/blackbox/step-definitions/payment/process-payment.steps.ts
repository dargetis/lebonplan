import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

When('I process a payment with payload:', async function (payloadStr: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3006';
  const api = request(apiBaseUrl);

  const endpoint = '/payments';
  let payload;

  try {
    payload = JSON.parse(payloadStr);
  } catch (error) {
    throw new Error(`Invalid JSON payload: ${error.message}`);
  }

  console.log('💳 Processing payment');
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
    console.error('❌ Error in process payment request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});