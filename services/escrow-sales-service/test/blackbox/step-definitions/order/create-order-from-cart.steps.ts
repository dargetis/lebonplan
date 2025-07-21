import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

// Create order from cart specific step definitions

When('I create an order from cart with payload:', async function (payloadStr: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const endpoint = '/v1/orders/from-cart';
  let payload;

  try {
    payload = JSON.parse(payloadStr);
  } catch (error) {
    throw new Error(`Invalid JSON payload: ${error.message}`);
  }

  console.log('📦 Creating order from cart');
  console.log('🚀 Sending POST request to:', endpoint);
  console.log('📦 Payload:', JSON.stringify(payload, null, 2));
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.post(endpoint);

  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.send(payload).timeout(15000);
  } catch (error) {
    console.error('❌ Error in create order from cart request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));

  // Store order data for later use
  if (this.response.status === 201 && this.response.body.orderId) {
    this.orderId = this.response.body.orderId;
    this.orderDetails = this.response.body;
  }
});

// Setup step for order testing
Given('I have created an order from my cart', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('📦 Setting up order from cart');

  // First ensure we have items in cart
  try {
    const addItemResponse = await api
      .post('/v1/carts/items')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        announceId: 'seller1_order_setup_test',
        quantity: 1
      })
      .timeout(15000);

    if (addItemResponse.status !== 201) {
      console.log('⚠️ Could not add item to cart for order setup');
    }
  } catch (error) {
    console.log('⚠️ Error adding item to cart for order setup:', error.message);
  }

  // Create order from cart
  try {
    const response = await api
      .post('/v1/orders/from-cart')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        buyerPhone: '+237670123456',
        relayPointId: 'relay_point_test'
      })
      .timeout(15000);

    if (response.status !== 201) {
      throw new Error(`Failed to create order from cart for setup: ${response.body?.message || 'Unknown error'}`);
    }

    // Store order data for later use
    this.orderId = response.body.orderId;
    this.orderDetails = response.body;

  } catch (error) {
    console.error('❌ Error setting up order from cart:', error);
    throw error;
  }

  console.log('✅ Order from cart setup completed, orderId:', this.orderId);
});