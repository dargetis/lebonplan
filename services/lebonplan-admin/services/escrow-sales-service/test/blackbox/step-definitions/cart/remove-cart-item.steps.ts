import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Remove cart item specific step definitions

When('I remove item from cart with announceId {string}', async function (announceId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/carts/items/${announceId}`;

  console.log('🗑️ Removing item from cart');
  console.log('🚀 Sending DELETE request to:', endpoint);
  console.log('📦 AnnounceId:', announceId);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.delete(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in remove cart item request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I remove item from cart with announceId {string} and couponId {string}', async function (announceId: string, couponId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/carts/items/${announceId}?couponId=${couponId}`;

  console.log('🗑️ Removing item from cart with coupon');
  console.log('🚀 Sending DELETE request to:', endpoint);
  console.log('📦 AnnounceId:', announceId);
  console.log('🎟️ CouponId:', couponId);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.delete(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in remove cart item request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});