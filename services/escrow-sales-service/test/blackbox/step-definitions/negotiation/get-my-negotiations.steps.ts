import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Get my negotiations step definitions

When('I get my negotiations', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = '/v1/negotiations/my/all';

  console.log('📋 Getting my negotiations');
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(15000);
  } catch (error) {
    console.error('❌ Error in get my negotiations request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

// Assertions for my negotiations
Then('the negotiations should contain my role as {string}', function (expectedRole: string) {
  expect(this.response.body).to.be.an('array');
  
  if (this.response.body.length > 0) {
    // Check that at least one negotiation has the expected role
    const hasExpectedRole = this.response.body.some((negotiation: any) => 
      negotiation.role === expectedRole
    );
    expect(hasExpectedRole).to.be.true;
  }
});

Then('the negotiations should be empty', function () {
  expect(this.response.body).to.be.an('array');
  expect(this.response.body).to.have.lengthOf(0);
});

Then('the negotiations should contain negotiation for announce {string}', function (announceId: string) {
  expect(this.response.body).to.be.an('array');
  
  const negotiationFound = this.response.body.some((negotiation: any) => 
    negotiation.announceId === announceId
  );
  expect(negotiationFound).to.be.true;
});

Then('the negotiations should contain both {string} and {string} roles', function (role1: string, role2: string) {
  expect(this.response.body).to.be.an('array');
  
  const roles = this.response.body.map((negotiation: any) => negotiation.role);
  expect(roles).to.include(role1);
  expect(roles).to.include(role2);
});

Then('the negotiations should have other participant information', function () {
  expect(this.response.body).to.be.an('array');
  
  if (this.response.body.length > 0) {
    this.response.body.forEach((negotiation: any) => {
      expect(negotiation).to.have.property('otherParticipantId');
      expect(negotiation.otherParticipantId).to.be.a('string');
    });
  }
});

Then('the negotiations should have announce details', function () {
  expect(this.response.body).to.be.an('array');
  
  if (this.response.body.length > 0) {
    this.response.body.forEach((negotiation: any) => {
      expect(negotiation).to.have.property('announceId');
      expect(negotiation).to.have.property('announceTitle');
      expect(negotiation).to.have.property('announceOriginalPrice');
    });
  }
});

Then('the negotiations should have status information', function () {
  expect(this.response.body).to.be.an('array');
  
  if (this.response.body.length > 0) {
    this.response.body.forEach((negotiation: any) => {
      expect(negotiation).to.have.property('status');
      expect(negotiation.status).to.be.a('string');
    });
  }
});

Then('the negotiations should show creation dates', function () {
  expect(this.response.body).to.be.an('array');
  
  if (this.response.body.length > 0) {
    this.response.body.forEach((negotiation: any) => {
      expect(negotiation).to.have.property('createdAt');
      expect(negotiation.createdAt).to.be.a('string');
    });
  }
});

Then('each negotiation should have field {string}', function (fieldName: string) {
  expect(this.response.body).to.be.an('array');
  
  if (this.response.body.length > 0) {
    this.response.body.forEach((negotiation: any) => {
      expect(negotiation).to.have.property(fieldName);
    });
  }
});

Then('the response should be an array with at least {int} items', function (expectedCount: number) {
  expect(this.response.body).to.be.an('array');
  expect(this.response.body.length).to.be.at.least(expectedCount);
});

Then('the response should be an array with {int} items', function (expectedCount: number) {
  expect(this.response.body).to.be.an('array');
  expect(this.response.body.length).to.equal(expectedCount);
});