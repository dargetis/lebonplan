import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

// Steps vraiment communs - utilisés dans TOUTES les features

Given('I ensure a {string} is authenticated for testing', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

Given('I am authenticated as a {string}', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

Given(
  'I have started a conversation with seller {string} with message {string}',
  async function (sellerKey: string, message: string) {
    const sellerId = this.getUserIdFromCache(sellerKey);
    if (!sellerId) {
      throw new Error(
        `User not found in cache for key: ${sellerKey}. Make sure user is authenticated first.`,
      );
    }

    const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
    const api = request(apiBaseUrl);

    const payload = {
      sellerId: sellerId,
      initialMessage: message,
    };

    console.log(
      '🔄 Starting conversation with payload:',
      JSON.stringify(payload, null, 2),
    );

    try {
      const response = await api
        .post('/v1/conversations')
        .set('Authorization', `Bearer ${this.token}`)
        .send(payload)
        .timeout(10000);

      if (response.status !== 201) {
        throw new Error(
          `Failed to start conversation: ${response.body?.message || 'Unknown error'}`,
        );
      }

      this.conversationId = response.body.conversationId;
      console.log('✅ Conversation started with ID:', this.conversationId);
    } catch (error) {
      console.error('❌ Error starting conversation:', error);
      throw error;
    }
  },
);

Then(
  'the response field {string} should be {string}',
  function (fieldName: string, expectedValue: string) {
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
  },
);

Then('the response status should be {int}', function (expectedStatus: number) {
  expect(this.response.status).to.equal(expectedStatus);
});

Then('the response should have field {string}', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  const fieldValue = this.response.body[fieldName];
  expect(fieldValue).to.not.be.undefined;
  expect(fieldValue).to.not.be.null;
});

Given('I have no authentication', function () {
  this.token = null;
  console.log('🚫 Authentication removed');
});

// Additional assertions for multi-message scenarios

Then('the response field {string} should be an array with {int} items', function (fieldName: string, expectedCount: number) {
  const actualArray = this.response.body[fieldName];
  expect(actualArray).to.be.an('array');
  expect(actualArray).to.have.lengthOf(expectedCount);
});

Then('the pagination should have field {string} with value {int}', function (fieldName: string, expectedValue: number) {
  expect(this.response.body.pagination).to.have.property(fieldName);
  expect(this.response.body.pagination[fieldName]).to.equal(expectedValue);
});

Then('the pagination should have field {string} with value {word}', function (fieldName: string, expectedValue: string) {
  expect(this.response.body.pagination).to.have.property(fieldName);
  if (expectedValue === 'true') {
    expect(this.response.body.pagination[fieldName]).to.equal(true);
  } else if (expectedValue === 'false') {
    expect(this.response.body.pagination[fieldName]).to.equal(false);
  } else {
    expect(this.response.body.pagination[fieldName]).to.equal(expectedValue);
  }
});

Then('the pagination should have field {string} with boolean value {word}', function (fieldName: string, expectedValue: string) {
  expect(this.response.body.pagination).to.have.property(fieldName);
  if (expectedValue === 'true') {
    expect(this.response.body.pagination[fieldName]).to.equal(true);
  } else if (expectedValue === 'false') {
    expect(this.response.body.pagination[fieldName]).to.equal(false);
  }
});

Then('the pagination should have field {string} with numeric value {int}', function (fieldName: string, expectedValue: number) {
  expect(this.response.body.pagination).to.have.property(fieldName);
  expect(this.response.body.pagination[fieldName]).to.equal(expectedValue);
});

Then('the messages should be in chronological order', function () {
  const messages = this.response.body.messages;
  expect(messages).to.be.an('array');

  // Check that messages are ordered chronologically (allow for equal timestamps)
  for (let i = 1; i < messages.length; i++) {
    const prevTimestamp = new Date(messages[i - 1].createdAt);
    const currentTimestamp = new Date(messages[i].createdAt);

    // Allow timestamps to be equal or increasing (within 1 second tolerance)
    const timeDiff = currentTimestamp.getTime() - prevTimestamp.getTime();
    expect(timeDiff).to.be.at.least(-1000, `Message ${i} timestamp should not be more than 1s before previous message`);
  }
});

// Additional assertions for unified coupon logic
Then('the response field {string} should be false', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.be.false;
});

Then('the response field {string} should be true', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.be.true;
});

Then('the response field {string} should contain {string}', function (fieldName: string, expectedSubstring: string) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.be.a('string');
  expect(this.response.body[fieldName]).to.include(expectedSubstring);
});

Then('the response field {string} should be {int}', function (fieldName: string, expectedValue: number) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.equal(expectedValue);
});

// Order-specific assertions for uniqueSellers and sellerItemsCount
Then('the unique sellers should contain {string}', function (sellerId: string) {
  expect(this.response.body).to.have.property('uniqueSellers');
  expect(Array.isArray(this.response.body.uniqueSellers)).to.be.true;
  expect(this.response.body.uniqueSellers).to.include(sellerId);
});

Then('the seller items count should have {string} with value {int}', function (sellerId: string, expectedCount: number) {
  expect(this.response.body).to.have.property('sellerItemsCount');
  expect(this.response.body.sellerItemsCount).to.have.property(sellerId);
  expect(this.response.body.sellerItemsCount[sellerId]).to.equal(expectedCount);
});



