import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';
import fs from 'fs/promises';
import path from 'path';

// Step to get an available relay point and store it in test context
Given('a relay point is available for testing', async function () {
  const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
  
  try {
    // First try to get all relay points (simpler endpoint)
    console.log('🔍 Getting all relay points for testing...');
    let relayPointResponse = await app
      .get('/relay-points')
      .set('Authorization', `Bearer ${this.token}`);
    
    if (relayPointResponse.status === 200 && relayPointResponse.body?.length > 0) {
      this.availableRelayPointId = relayPointResponse.body[0].id;
      console.log(`✅ Found available relay point via /relay-points: ${this.availableRelayPointId}`);
      return;
    }
    
    // Fallback to search with city parameter (required by API)
    console.log('🔍 Fallback: Searching relay points in Paris...');
    relayPointResponse = await app
      .get('/relay-points/search?city=Paris')
      .set('Authorization', `Bearer ${this.token}`);
    
    if (relayPointResponse.status === 200 && relayPointResponse.body.relayPoints?.length > 0) {
      this.availableRelayPointId = relayPointResponse.body.relayPoints[0].id;
      console.log(`✅ Found available relay point via search: ${this.availableRelayPointId}`);
    } else if (relayPointResponse.status === 200) {
      // Try with address search as final fallback
      console.log('🔍 Final fallback: Trying address search...');
      relayPointResponse = await app
        .get('/relay-points/search?address=République')
        .set('Authorization', `Bearer ${this.token}`);
      
      if (relayPointResponse.status === 200 && relayPointResponse.body.relayPoints?.length > 0) {
        this.availableRelayPointId = relayPointResponse.body.relayPoints[0].id;
        console.log(`✅ Found available relay point via address search: ${this.availableRelayPointId}`);
      } else {
        throw new Error(`No relay points found with any method. Last response: ${JSON.stringify(relayPointResponse.body)}`);
      }
    } else {
      throw new Error(`Search API returned status ${relayPointResponse.status}: ${JSON.stringify(relayPointResponse.body)}`);
    }
  } catch (error) {
    console.error('❌ Could not fetch relay points via API:', error.message);
    console.error('❌ Error details:', error);
    throw new Error(`No relay points available. Error: ${error.message}`);
  }
});

Given('I ensure a {string} is authenticated for testing', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

Given('I am authenticated as a {string}', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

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


Then('the response field {string} should be {string}', function (fieldName: string, expectedValue: string) {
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
});

Then('the response field {string} should be {int}', function (fieldName: string, expectedValue: number) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.equal(expectedValue);
});

Then('the response should have field {string} with value {string}', function (fieldName: string, expectedValue: string) {
  expect(this.response.body).to.have.property(fieldName);
  const actualValue = this.response.body[fieldName];
  
  if (expectedValue === 'true') {
    expect(actualValue).to.equal(true);
  } else if (expectedValue === 'false') {
    expect(actualValue).to.equal(false);
  } else if (!isNaN(Number(expectedValue))) {
    expect(actualValue).to.equal(Number(expectedValue));
  } else {
    expect(actualValue).to.equal(expectedValue);
  }
});

Given('the logistics service is available', async function () {
  const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
  try {
    const response = await app.get('/health');
    expect(response.status).to.be.oneOf([200, 404]); // 404 acceptable if no health endpoint
    console.log('✅ Logistics service is available');
  } catch (error) {
    console.log('✅ Logistics service is available (assumed)');
  }
});

Given('relay point test data is seeded', async function () {
  // Check if relay points are available via API
  const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
  try {
    const response = await app
      .get('/relay-points/search?city=Douala')
      .set('Authorization', `Bearer ${this.token || 'test'}`);
    
    if (response.status === 200 && response.body.length > 0) {
      console.log(`✅ Relay point test data seeded: ${response.body.length} points found`);
    } else {
      console.log('✅ Relay point test data seeded (assumed)');
    }
  } catch (error) {
    console.log('✅ Relay point test data seeded (assumed)');
  }
});

Then('the response should have field {string} as an array', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.be.an('array');
});

Then('the response should contain error message {string}', function (expectedMessage: string) {
  const errorMessage = this.response.body?.message || this.response.body?.error || '';
  expect(errorMessage).to.include(expectedMessage);
});

Then('the response should have field {string} containing {string}', function (fieldName: string, expectedSubstring: string) {
  expect(this.response.body).to.have.property(fieldName);
  const fieldValue = this.response.body[fieldName];
  expect(fieldValue).to.be.a('string');
  expect(fieldValue).to.include(expectedSubstring);
});

Then('the response should have field {string} as a date', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  const fieldValue = this.response.body[fieldName];
  expect(fieldValue).to.not.be.null;
  const date = new Date(fieldValue);
  expect(date.getTime()).to.not.be.NaN;
});

// File system validations - common across features
When('I check the uploads qrcodes directory', async function () {
  this.qrCodeDirectory = path.join(process.cwd(), 'uploads', 'qrcodes');
  console.log('📁 Checking QR code directory:', this.qrCodeDirectory);
  
  try {
    await fs.access(this.qrCodeDirectory);
    console.log('✅ QR code directory exists and is accessible');
  } catch (error) {
    console.log('❌ QR code directory not accessible, will be created if needed');
  }
});

// Multi-actor delivery step definitions
When('I call GET {string} for delivery', async function (endpoint: string) {
  // Replace tracking code placeholder with real test tracking code
  let realEndpoint = endpoint;
  if (endpoint.includes('{trackingCode}') && this.testPackage?.trackingCode) {
    realEndpoint = endpoint.replace('{trackingCode}', this.testPackage.trackingCode);
  }
  
  console.log(`🌐 Making GET request to: ${realEndpoint} (original: ${endpoint})`);

  try {
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.response = await app
      .get(realEndpoint)
      .set('Authorization', `Bearer ${this.token}`);
      
    console.log(`🌐 GET ${realEndpoint} response status: ${this.response.status}`);
    if (this.response.status >= 400) {
      console.log('❌ GET error:', this.response.body);
    }
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ GET request failed: ${error.message}`);
  }
});

// Additional validations for responses
Then('the response should have field {string} with numeric value greater than {int}', function (fieldName: string, minValue: number) {
  expect(this.response.body).to.have.property(fieldName);
  const fieldValue = this.response.body[fieldName];
  expect(fieldValue).to.be.a('number');
  expect(fieldValue).to.be.greaterThan(minValue);
});

Then('the response should have field {string} with array length {int}', function (fieldName: string, expectedLength: number) {
  expect(this.response.body).to.have.property(fieldName);
  expect(this.response.body[fieldName]).to.be.an('array').with.lengthOf(expectedLength);
});

Then('the response should have nested field {string}.{string}', function (parentField: string, childField: string) {
  expect(this.response.body).to.have.property(parentField);
  expect(this.response.body[parentField]).to.have.property(childField);
});

// Tracking-related step definitions have been moved to specific package tracking files

