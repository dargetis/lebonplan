import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

// Start payment specific step definitions

When('I start payment for current order', async function () {
  if (!this.orderId) {
    throw new Error('No current order ID available. Make sure an order was created first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const endpoint = `/v1/orders/${this.orderId}/start-payment`;

  console.log('💳 Starting payment for current order');
  console.log('🚀 Sending POST request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.post(endpoint);

  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(15000);
  } catch (error) {
    console.error('❌ Error in start payment request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));

  // Store payment data for later use
  if (this.response.status === 200 && this.response.body.paymentRequestId) {
    this.paymentRequestId = this.response.body.paymentRequestId;
    this.paymentDetails = this.response.body;
  }
});

When('I start payment for order {string}', async function (orderId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const endpoint = `/v1/orders/${orderId}/start-payment`;

  console.log('💳 Starting payment for specific order');
  console.log('🚀 Sending POST request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.post(endpoint);

  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(15000);
  } catch (error) {
    console.error('❌ Error in start payment for specific order request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Setup step for payment testing
Given('I have started payment for current order', async function () {
  if (!this.orderId) {
    throw new Error('No current order ID available. Make sure an order was created first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('💳 Setting up payment for current order');

  try {
    const response = await api
      .post(`/v1/orders/${this.orderId}/start-payment`)
      .set('Authorization', `Bearer ${this.token}`)
      .timeout(15000);

    if (response.status !== 200) {
      throw new Error(`Failed to start payment for setup: ${response.body?.message || 'Unknown error'}`);
    }

    // Store payment data for later use
    this.paymentRequestId = response.body.paymentRequestId;
    this.paymentDetails = response.body;

  } catch (error) {
    console.error('❌ Error setting up payment for order:', error);
    throw error;
  }

  console.log('✅ Payment setup completed, paymentRequestId:', this.paymentRequestId);
});