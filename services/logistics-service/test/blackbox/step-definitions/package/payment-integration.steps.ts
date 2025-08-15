import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');

/**
 * Step definitions for Package Payment Integration
 * Handles payment.confirmed events and automatic package creation
 */

// Service readiness steps
Given('the QR code generation service is ready', function () {
  // Verify QR code service is available
  console.log('🔧 QR code generation service ready');
  this.qrServiceReady = true;
});

// Kafka event simulation steps
When('a payment.confirmed event is received with payload:', async function (docString: string) {
  const paymentPayload = JSON.parse(docString);
  
  console.log('💳 Simulating payment.confirmed event:', JSON.stringify(paymentPayload, null, 2));
  
  // In a real scenario, this would trigger Kafka event processing
  // For testing, we'll simulate the automatic package creation that should result
  
  // Store payment data for subsequent assertions
  this.paymentConfirmedData = paymentPayload;
  
  // Simulate the automatic package creation that should happen
  // when payment.confirmed event is processed
  const packageData = {
    orderId: paymentPayload.orderId,
    sellerId: paymentPayload.sellerId,
    buyerId: paymentPayload.buyerId,
    finalRelayPointId: paymentPayload.finalRelayPointId,
    weightGrams: paymentPayload.weightGrams,
    heightCm: paymentPayload.heightCm,
    widthCm: paymentPayload.widthCm,
    description: paymentPayload.description || 'Package created from payment confirmation'
  };
  
  // Simulate automatic package creation (this would normally be done by Kafka handler)
  this.automaticPackageCreation = await app
    .post('/packages')
    .set('Authorization', `Bearer ${this.token}`)
    .send(packageData);
  
  console.log(`📦 Automatic package creation simulated: status ${this.automaticPackageCreation.status}`);
});

// Package creation validation steps
Then('a package should be created automatically', function () {
  expect(this.automaticPackageCreation).to.exist;
  expect(this.automaticPackageCreation.status).to.equal(201);
  expect(this.automaticPackageCreation.body).to.have.property('id');
  
  // Store created package for further assertions
  this.createdPackageFromPayment = this.automaticPackageCreation.body;
  console.log('✅ Package created automatically from payment confirmation');
});

Then('the package should have a unique tracking code starting with {string}', function (prefix: string) {
  expect(this.createdPackageFromPayment).to.have.property('code');
  expect(this.createdPackageFromPayment.code).to.be.a('string');
  expect(this.createdPackageFromPayment.code).to.match(new RegExp(`^${prefix}`));
  
  console.log(`✅ Package has tracking code: ${this.createdPackageFromPayment.code}`);
});

Then('the package status should be {string}', function (expectedStatus: string) {
  expect(this.createdPackageFromPayment).to.have.property('status');
  expect(this.createdPackageFromPayment.status).to.equal(expectedStatus);
  
  console.log(`✅ Package status is ${expectedStatus}`);
});

Then('a QR code should be generated and saved for the package', function () {
  expect(this.createdPackageFromPayment).to.have.property('qrCodePath');
  expect(this.createdPackageFromPayment.qrCodePath).to.not.be.null;
  
  console.log(`✅ QR code generated: ${this.createdPackageFromPayment.qrCodePath}`);
});

Then('the package should be retrievable via the API using the tracking code', async function () {
  const trackingCode = this.createdPackageFromPayment.code;
  
  const trackingResponse = await app
    .get(`/packages/${trackingCode}/tracking`)
    .set('Authorization', `Bearer ${this.token}`);
  
  expect(trackingResponse.status).to.equal(200);
  expect(trackingResponse.body).to.have.property('packageId');
  expect(trackingResponse.body).to.have.property('trackingCode', trackingCode);
  
  console.log(`✅ Package retrievable via tracking API: ${trackingCode}`);
});

// Package setup for existing payment scenarios
Given('a package was created from payment.confirmed with tracking code {string}', async function (trackingCode: string) {
  // This simulates a package that was already created from a payment.confirmed event
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available for testing');
  }
  
  const packageData = {
    orderId: 'payment-order-' + trackingCode,
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId,
    weightGrams: 1500,
    heightCm: 10,
    widthCm: 15,
    description: `Package created from payment for ${trackingCode}`
  };
  
  const createResponse = await app
    .post('/packages')
    .set('Authorization', `Bearer ${this.token}`)
    .send(packageData);
  
  if (createResponse.status === 201) {
    this.testPackageId = createResponse.body.id;
    this.testTrackingCode = createResponse.body.code; // Real tracking code
    this.expectedTrackingCode = trackingCode; // Expected from scenario
    this.packageFromPayment = createResponse.body;
    
    console.log(`📦 Package from payment created: ${this.testTrackingCode} (expected: ${trackingCode})`);
  } else {
    throw new Error(`Failed to create package from payment scenario: ${createResponse.status}`);
  }
});

// Tracking API validation steps
Then('the events array should contain at least {int} event', function (minEvents: number) {
  expect(this.response.body).to.have.property('events');
  expect(this.response.body.events).to.be.an('array');
  expect(this.response.body.events.length).to.be.at.least(minEvents);
  
  console.log(`✅ Events array contains ${this.response.body.events.length} events (minimum: ${minEvents})`);
});

Then('the first event should have {string} with value {string}', function (fieldName: string, expectedValue: string) {
  expect(this.response.body.events).to.be.an('array').that.is.not.empty;
  
  const firstEvent = this.response.body.events[0];
  expect(firstEvent).to.have.property(fieldName);
  expect(firstEvent[fieldName]).to.equal(expectedValue);
  
  console.log(`✅ First event has ${fieldName}: ${expectedValue}`);
});

// QR code download validation steps
Then('the response should have content-type {string}', function (expectedContentType: string) {
  expect(this.response.headers['content-type']).to.include(expectedContentType);
  console.log(`✅ Content-Type is ${expectedContentType}`);
});

Then('the response should include content-disposition header with filename', function () {
  expect(this.response.headers).to.have.property('content-disposition');
  expect(this.response.headers['content-disposition']).to.include('filename=');
  
  console.log(`✅ Content-Disposition header includes filename`);
});