import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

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
