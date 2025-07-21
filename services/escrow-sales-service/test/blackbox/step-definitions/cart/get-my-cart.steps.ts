import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

// Get my cart specific step definitions

When('I get my cart', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const endpoint = '/v1/carts/my';

  console.log('🛒 Getting my cart');
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);

  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get cart request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Setup step for cart testing
Given('I have added an item to my cart with announceId {string}', async function (announceId: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('🛒 Setting up cart with item:', announceId);

  try {
    const response = await api
      .post('/v1/carts/items')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        announceId: announceId,
        quantity: 1
      })
      .timeout(15000);

    if (response.status !== 201) {
      throw new Error(`Failed to add item to cart for setup: ${response.body?.message || 'Unknown error'}`);
    }

    // Store cart data for later use
    this.cartId = response.body.cartId;
    this.itemId = response.body.itemId;

  } catch (error) {
    console.error('❌ Error setting up cart with item:', error);
    throw error;
  }

  console.log('✅ Cart setup completed');
});

// Removed duplicate step definitions - using common.steps.ts versions

Then('the cart items should have field {string}', function (fieldName: string) {
  expect(this.response.body).to.have.property('items');
  expect(Array.isArray(this.response.body.items)).to.be.true;
  if (this.response.body.items.length > 0) {
    expect(this.response.body.items[0]).to.have.property(fieldName);
  }
});

// Step for adding multiple items with quantity
Given('I have added an item to my cart with announceId {string} and quantity {int}', async function (announceId: string, quantity: number) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('🛒 Adding item to cart with specific quantity (setup)');
  console.log('📦 AnnounceId:', announceId);
  console.log('🔢 Quantity:', quantity);

  // First, clear any existing cart items for clean test
  try {
    await api
      .post('/v1/carts/clear')
      .set('Authorization', `Bearer ${this.token}`)
      .timeout(15000);
    console.log('✅ Cart cleared before adding item');
  } catch (error) {
    console.log('⚠️ Could not clear cart (might be empty)');
  }

  try {
    const response = await api
      .post('/v1/carts/items')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        announceId: announceId,
        quantity: quantity
      })
      .timeout(15000);

    if (response.status !== 201) {
      throw new Error(`Failed to add item to cart for setup: ${response.body?.message || 'Unknown error'}`);
    }

    // Store cart data for later use
    this.cartId = response.body.cartId;
    this.itemId = response.body.itemId;

  } catch (error) {
    console.error('❌ Error in cart setup:', error);
    throw error;
  }
});

// Step for adding 10 different items to cart
Given('I have 10 different items in my cart', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('🛒 Adding 10 different items to cart (setup)');

  // First, clear any existing cart items for clean test
  try {
    await api
      .post('/v1/carts/clear')
      .set('Authorization', `Bearer ${this.token}`)
      .timeout(15000);
    console.log('✅ Cart cleared before adding 10 items');
  } catch (error) {
    console.log('⚠️ Could not clear cart (might be empty)');
  }

  for (let i = 1; i <= 10; i++) {
    try {
      const response = await api
        .post('/v1/carts/items')
        .set('Authorization', `Bearer ${this.token}`)
        .send({
          announceId: `seller1_limit_test_item_${i}`,
          quantity: 1
        })
        .timeout(15000);

      if (response.status !== 201) {
        throw new Error(`Failed to add item ${i} to cart for setup: ${response.body?.message || 'Unknown error'}`);
      }

      console.log(`✅ Added item ${i}/10 to cart`);

    } catch (error) {
      console.error(`❌ Error adding item ${i} to cart:`, error);
      throw error;
    }
  }

  console.log('✅ Successfully added 10 items to cart');
});

// Step for checking cart contains specific item with quantity
Then('the cart should contain {string} with quantity {int}', async function (announceId: string, expectedQuantity: number) {
  // First get the cart to check its contents
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const cartResponse = await api
    .get('/v1/carts/my')
    .set('Authorization', `Bearer ${this.token}`)
    .timeout(10000);

  expect(cartResponse.status).to.equal(200);
  expect(cartResponse.body).to.have.property('items');
  expect(Array.isArray(cartResponse.body.items)).to.be.true;

  // Find the specific item
  const item = cartResponse.body.items.find((item: any) => item.announceId === announceId);
  expect(item).to.exist;
  expect(item.quantity).to.equal(expectedQuantity);

  console.log(`✅ Verified cart contains ${announceId} with quantity ${expectedQuantity}`);
});

// Step for checking cart item has specific coupon
Then('the cart item {string} should have coupon {string}', async function (announceId: string, expectedCouponId: string) {
  // First get the cart to check its contents
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const cartResponse = await api
    .get('/v1/carts/my')
    .set('Authorization', `Bearer ${this.token}`)
    .timeout(10000);

  expect(cartResponse.status).to.equal(200);
  expect(cartResponse.body).to.have.property('items');
  expect(Array.isArray(cartResponse.body.items)).to.be.true;

  // Find the specific item
  const item = cartResponse.body.items.find((item: any) => item.announceId === announceId);
  expect(item).to.exist;
  
  // Replace @currentCouponId with actual coupon ID from context
  let processedCouponId = expectedCouponId;
  if (expectedCouponId === '@currentCouponId' && this.couponId) {
    processedCouponId = this.couponId;
  }
  
  expect(item.couponId).to.equal(processedCouponId);

  console.log(`✅ Verified cart item ${announceId} has coupon ${processedCouponId}`);
});

// Step for checking cart item has specific unit price
Then('the cart item {string} should have unit price {int}', async function (announceId: string, expectedPrice: number) {
  // First get the cart to check its contents
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  const cartResponse = await api
    .get('/v1/carts/my')
    .set('Authorization', `Bearer ${this.token}`)
    .timeout(10000);

  expect(cartResponse.status).to.equal(200);
  expect(cartResponse.body).to.have.property('items');
  expect(Array.isArray(cartResponse.body.items)).to.be.true;

  // Find the specific item
  const item = cartResponse.body.items.find((item: any) => item.announceId === announceId);
  expect(item).to.exist;
  expect(item.unitPrice).to.equal(expectedPrice);

  console.log(`✅ Verified cart item ${announceId} has unit price ${expectedPrice}`);
});

// Step for adding 9 different items to cart (for limit fusion test)
Given('I have 9 different items in my cart', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('🛒 Adding 9 different items to cart (setup)');

  // First, clear any existing cart items for clean test
  try {
    await api
      .post('/v1/carts/clear')
      .set('Authorization', `Bearer ${this.token}`)
      .timeout(15000);
    console.log('✅ Cart cleared before adding 9 items');
  } catch (error) {
    console.log('⚠️ Could not clear cart (might be empty)');
  }

  for (let i = 1; i <= 9; i++) {
    try {
      const response = await api
        .post('/v1/carts/items')
        .set('Authorization', `Bearer ${this.token}`)
        .send({
          announceId: `seller1_limit_9_test_item_${i}`,
          quantity: 1
        })
        .timeout(15000);

      if (response.status !== 201) {
        throw new Error(`Failed to add item ${i} to cart for setup: ${response.body?.message || 'Unknown error'}`);
      }

      console.log(`✅ Added item ${i}/9 to cart`);

    } catch (error) {
      console.error(`❌ Error adding item ${i} to cart:`, error);
      throw error;
    }
  }

  console.log('✅ Successfully added 9 items to cart');
});

// Step for adding multiple items from different sellers
Given('I have multiple items in my cart from different sellers', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('🛒 Adding multiple items from different sellers to cart (setup)');

  // First, clear any existing cart items for clean test
  try {
    await api
      .post('/v1/carts/clear')
      .set('Authorization', `Bearer ${this.token}`)
      .timeout(15000);
    console.log('✅ Cart cleared before adding multiple items');
  } catch (error) {
    console.log('⚠️ Could not clear cart (might be empty)');
  }

  // Add items from different sellers
  const itemsToAdd = [
    { announceId: 'seller1_order_multi_test', quantity: 1 },
    { announceId: 'seller2_order_multi_test', quantity: 3 }
  ];

  for (const item of itemsToAdd) {
    try {
      const response = await api
        .post('/v1/carts/items')
        .set('Authorization', `Bearer ${this.token}`)
        .send(item)
        .timeout(15000);

      if (response.status !== 201) {
        throw new Error(`Failed to add item ${item.announceId} to cart for setup: ${response.body?.message || 'Unknown error'}`);
      }

      console.log(`✅ Added item ${item.announceId} with quantity ${item.quantity} to cart`);

    } catch (error) {
      console.error(`❌ Error adding item ${item.announceId} to cart:`, error);
      throw error;
    }
  }

  console.log('✅ Successfully added multiple items from different sellers to cart');
});

// Step for adding item WITHOUT clearing cart first
Given('I add another item to my cart with announceId {string} and quantity {int}', async function (announceId: string, quantity: number) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('🛒 Adding another item to cart (without clearing)');
  console.log('📦 AnnounceId:', announceId);
  console.log('🔢 Quantity:', quantity);

  try {
    const response = await api
      .post('/v1/carts/items')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        announceId: announceId,
        quantity: quantity
      })
      .timeout(15000);

    if (response.status !== 201) {
      throw new Error(`Failed to add item to cart: ${response.body?.message || 'Unknown error'}`);
    }

    console.log(`✅ Added item ${announceId} with quantity ${quantity} to cart`);

  } catch (error) {
    console.error('❌ Error adding item to cart:', error);
    throw error;
  }
});