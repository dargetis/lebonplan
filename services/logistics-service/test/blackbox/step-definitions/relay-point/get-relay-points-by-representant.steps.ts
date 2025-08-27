import { When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

When('I request relay points for representant {string}', async function (representantId: string) {
  const endpoint = `/relay-points/by-representant/${representantId}`;
  console.log(`🌐 Making GET request to: ${endpoint}`);
  
  try {
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.response = await app
      .get(endpoint)
      .set('Authorization', `Bearer ${this.token}`);

    console.log(`📥 Response status: ${this.response.status}`);
    if (this.response.body) {
      console.log(`📥 Response body:`, JSON.stringify(this.response.body, null, 2));
    }
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ GET request failed: ${error.message}`);
  }
});

Then('the response should contain {int} relay points', function (expectedCount: number) {
  expect(this.response.body).to.be.an('array');
  expect(this.response.body.length).to.equal(expectedCount,
    `Expected ${expectedCount} relay points but got ${this.response.body.length}`
  );
  console.log(`✅ Response contains ${expectedCount} relay points`);
});


Then('all relay points should have representantId {string}', function (expectedRepresentantId: string) {
  expect(this.response.body).to.be.an('array');
  
  this.response.body.forEach((relayPoint: any, index: number) => {
    expect(relayPoint.representantId).to.equal(expectedRepresentantId,
      `Relay point at index ${index} (${relayPoint.name}) has representantId "${relayPoint.representantId}" instead of "${expectedRepresentantId}"`
    );
  });
  
  console.log(`✅ All ${this.response.body.length} relay points have representantId "${expectedRepresentantId}"`);
});

Then('the response should be an empty array', function () {
  expect(this.response.body).to.be.an('array');
  expect(this.response.body.length).to.equal(0);
  console.log('✅ Response is an empty array as expected');
});

Then('the response should contain an error message', function () {
  expect(this.response.body).to.have.property('message');
  expect(this.response.body.message).to.be.a('string');
  console.log('✅ Response contains an error message:', this.response.body.message);
});