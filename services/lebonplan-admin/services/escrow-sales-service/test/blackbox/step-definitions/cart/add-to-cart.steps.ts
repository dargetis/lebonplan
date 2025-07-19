import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

// Add to cart specific step definitions

When('I add an item to cart with payload:', async function (payloadStr: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const endpoint = '/v1/carts/items';
  let payload;

  try {
    // Replace dynamic values in payload
    let processedPayload = payloadStr;
    
    // Replace @currentCouponId with actual coupon ID from context
    if (this.couponId) {
      processedPayload = processedPayload.replace('"@currentCouponId"', `"${this.couponId}"`);
    }
    
    // Replace @firstCoupon and other stored coupon variables
    if (this.storedCoupons) {
      Object.keys(this.storedCoupons).forEach(variableName => {
        const pattern = `"@${variableName}"`;
        const replacement = `"${this.storedCoupons[variableName]}"`;
        processedPayload = processedPayload.replace(pattern, replacement);
      });
    }
    
    payload = JSON.parse(processedPayload);
  } catch (error) {
    throw new Error(`Invalid JSON payload: ${error.message}`);
  }

  console.log('🛒 Adding item to cart');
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
    console.error('❌ Error in add to cart request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});