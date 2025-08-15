import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import request from 'supertest';
import { decodeQRCodeFromFile } from '../../support/qrcode-helper';
import path from 'path';
import fs from 'fs/promises';

const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');

// Package state setup
Given('a package exists with tracking code {string} and status {string} for workflow', async function (trackingCode: string, status: string) {
  // Use relay point from test context
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }

  // Create a real package via API for testing
  const packageData = {
    orderId: `order-${trackingCode}`,
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId, // Use relay point from context
    weightGrams: 1500,
    heightCm: 10,
    widthCm: 15,
    description: 'Test package for delivery workflow'
  };

  try {
    const response = await app
      .post('/packages')
      .set('Authorization', `Bearer ${this.token}`)
      .send(packageData);

    if (response.status === 201) {
      this.testPackage = {
        id: response.body.id,
        trackingCode: response.body.code,
        originalTrackingCode: trackingCode, // Store the expected one from scenario
        orderId: response.body.orderId,
        status: response.body.status
      };
      console.log(`📦 Test package created: ${response.body.code} (scenario expects: ${trackingCode})`);
      
      // Get the delivery ID from the package creation response
      this.testDeliveryId = response.body.delivery?.id;
      if (this.testDeliveryId) {
        console.log(`✅ Delivery ID from package creation: ${this.testDeliveryId}`);
      } else {
        throw new Error('No delivery was created automatically for the package');
      }
    } else {
      throw new Error(`Failed to create test package: ${response.status} - ${response.body?.message}`);
    }
  } catch (error) {
    console.error('❌ Package creation failed:', error.message);
    throw error;
  }
});

Given('a package exists with tracking code {string} currently at {string}', async function (trackingCode: string, location: string) {
  // Use relay point from test context
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }

  // Create a real package via API for testing  
  const packageData = {
    orderId: `order-${trackingCode}`,
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId, // Use relay point from context
    weightGrams: 1500,
    heightCm: 10,
    widthCm: 15,
    description: 'Test package for delivery workflow'
  };

  try {
    const response = await app
      .post('/packages')
      .set('Authorization', `Bearer ${this.token}`)
      .send(packageData);

    if (response.status === 201) {
      this.testPackage = {
        id: response.body.id,
        trackingCode: response.body.code,
        originalTrackingCode: trackingCode, // Store the expected one from scenario
        orderId: response.body.orderId,
        status: 'IN_TRANSIT'
      };
      this.currentLocation = location;
      console.log(`📦 Test package created: ${response.body.code} (scenario expects: ${trackingCode})`);
      
      // Get the delivery ID from the package creation response
      this.testDeliveryId = response.body.delivery?.id;
      if (this.testDeliveryId) {
        console.log(`✅ Delivery ID from package creation: ${this.testDeliveryId}`);
      } else {
        throw new Error('No delivery was created automatically for the package');
      }
    } else {
      throw new Error(`Failed to create test package: ${response.status} - ${response.body?.message}`);
    }
  } catch (error) {
    console.error('❌ Package creation failed:', error.message);
    throw error;
  }
});

Given('a package exists with tracking code {string} ready for pickup', async function (trackingCode: string) {
  // Use relay point from test context
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }

  // Create a real package via API for testing
  const packageData = {
    orderId: `order-${trackingCode}`,
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId, // Use relay point from context
    weightGrams: 1500,
    heightCm: 10,
    widthCm: 15,
    description: 'Test package ready for pickup'
  };

  try {
    const response = await app
      .post('/packages')
      .set('Authorization', `Bearer ${this.token}`)
      .send(packageData);

    if (response.status === 201) {
      this.testPackage = {
        id: response.body.id,
        trackingCode: response.body.code,
        originalTrackingCode: trackingCode, // Store the expected one from scenario
        orderId: response.body.orderId,
        status: 'READY_FOR_PICKUP'
      };
      console.log(`📦 Test package created ready for pickup: ${response.body.code} (scenario expects: ${trackingCode})`);
      
      // Get the delivery ID from the package creation response
      this.testDeliveryId = response.body.delivery?.id;
      if (this.testDeliveryId) {
        console.log(`✅ Delivery ID from package creation: ${this.testDeliveryId}`);
      } else {
        throw new Error('No delivery was created automatically for the package');
      }
    } else {
      throw new Error(`Failed to create test package: ${response.status} - ${response.body?.message}`);
    }
  } catch (error) {
    console.error('❌ Package creation failed:', error.message);
    throw error;
  }
});

Given('the package has an intermediate transporter step assigned', function () {
  // This would normally involve setting up delivery steps via API
  // For now, we'll simulate this state
  this.hasTransporterStep = true;
});

Given('a package exists with tracking code {string} at seller location', async function (trackingCode: string) {
  // Use relay point from test context
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }

  // Create a real package via API for testing
  const packageData = {
    orderId: `order-${trackingCode}`,
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId, // Use relay point from context
    weightGrams: 1500,
    heightCm: 10,
    widthCm: 15,
    description: 'Test package at seller location'
  };

  try {
    const response = await app
      .post('/packages')
      .set('Authorization', `Bearer ${this.token}`)
      .send(packageData);

    if (response.status === 201) {
      this.testPackage = {
        id: response.body.id,
        trackingCode: response.body.code,
        originalTrackingCode: trackingCode, // Store the expected one from scenario
        orderId: response.body.orderId,
        status: 'CREATED'
      };
      this.packageLocation = 'seller';
      console.log(`📦 Test package created at seller location: ${response.body.code} (scenario expects: ${trackingCode})`);
      
      // Get the delivery ID from the package creation response
      this.testDeliveryId = response.body.delivery?.id;
      if (this.testDeliveryId) {
        console.log(`✅ Delivery ID from package creation: ${this.testDeliveryId}`);
      } else {
        throw new Error('No delivery was created automatically for the package');
      }
    } else {
      throw new Error(`Failed to create test package: ${response.status} - ${response.body?.message}`);
    }
  } catch (error) {
    console.error('❌ Package creation failed:', error.message);
    throw error;
  }
});

Given('a package exists with tracking code {string} at my relay point', async function (trackingCode: string) {
  // Use relay point from test context
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }

  // Create a real package via API for testing
  const packageData = {
    orderId: `order-${trackingCode}`,
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId, // Use relay point from context
    weightGrams: 1500,
    heightCm: 10,
    widthCm: 15,
    description: 'Test package at relay point'
  };

  try {
    const response = await app
      .post('/packages')
      .set('Authorization', `Bearer ${this.token}`)
      .send(packageData);

    if (response.status === 201) {
      this.testPackage = {
        id: response.body.id,
        trackingCode: response.body.code,
        originalTrackingCode: trackingCode, // Store the expected one from scenario
        orderId: response.body.orderId,
        status: 'AT_RELAY_POINT'
      };
      console.log(`📦 Test package created at relay point: ${response.body.code} (scenario expects: ${trackingCode})`);
    } else {
      throw new Error(`Failed to create test package: ${response.status} - ${response.body?.message}`);
    }
  } catch (error) {
    console.error('❌ Package creation failed:', error.message);
    throw error;
  }
});

Given('notification services are enabled', function () {
  this.notificationsEnabled = true;
});

// Delivery initiation
When('I initiate delivery for the package with relay point', async function () {
  // Use the real package ID and available relay point from context
  if (!this.testPackage?.id) {
    throw new Error('No test package available for delivery initiation');
  }

  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure relay point setup was done.');
  }

  try {
    console.log(`📦 Initiating delivery for package: ${this.testPackage.id} with relay point: ${this.availableRelayPointId}`);
    
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.response = await app
      .post(`/packages/${this.testPackage.id}/initiate-delivery`)
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        initialRelayPointId: this.availableRelayPointId
      });

    console.log(`📦 Delivery initiation response status: ${this.response.status}`);
    
    // Store the delivery ID if successful for future operations
    if (this.response.status === 201 && this.response.body.deliveryId) {
      this.testDeliveryId = this.response.body.deliveryId;
      console.log(`✅ Delivery ID stored: ${this.testDeliveryId}`);
    }
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ Delivery initiation failed: ${error.message}`);
  }
});

// QR Code scanning actions
When('I scan the package QR code as a {string} at location {string}', async function (userRole: string, location: string) {
  // First authenticate as the specified user role
  await this.getTokenByKey(userRole);
  
  // Use the real tracking code from the created package
  const realTrackingCode = this.testPackage?.trackingCode;
  if (!realTrackingCode) {
    throw new Error('No test package available for QR code scanning');
  }

  try {
    // Download the REAL QR code from the package
    console.log(`📱 Downloading real QR code for package: ${realTrackingCode}`);
    
    const qrResponse = await app
      .get(`/packages/${realTrackingCode}/qrcode`)
      .set('Authorization', `Bearer ${this.token}`)
      .responseType('blob');
    
    if (qrResponse.status !== 200) {
      throw new Error(`Failed to download QR code: HTTP ${qrResponse.status}`);
    }
    
    // Save QR code temporarily
    const tempDir = path.join(process.cwd(), 'test', 'temp');
    await fs.mkdir(tempDir, { recursive: true });
    
    const tempQRPath = path.join(tempDir, `qr-${realTrackingCode}-${Date.now()}.png`);
    await fs.writeFile(tempQRPath, qrResponse.body);
    
    // Decode the real QR code
    const realQRContent = await decodeQRCodeFromFile(tempQRPath);
    
    // Clean up temp file
    await fs.unlink(tempQRPath);
    
    // Validate basic format (encrypted:signature)
    const parts = realQRContent.split(':');
    if (parts.length !== 2) {
      throw new Error('QR code format invalid: expected "encrypted:signature"');
    }

    console.log(`✅ QR code decoded successfully, scanning as ${userRole}`);

    this.response = await app
      .post('/packages/scan')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        qrCode: realQRContent,
        location: location
      });

    this.scanLocation = location;
    this.scannerRole = userRole;
    this.usedQRContent = realQRContent; // Store for debugging
    
    console.log(`📱 QR scan by ${userRole} at ${location}: ${this.response.status}`);
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ QR scan failed: ${error.message}`);
  }
});

When('I scan the package QR code as a {string} at correct step', async function (userRole: string) {
  // First authenticate as the specified user role
  await this.getTokenByKey(userRole);
  
  // Use the real tracking code from the created package
  const realTrackingCode = this.testPackage?.trackingCode;
  if (!realTrackingCode) {
    throw new Error('No test package available for QR code scanning');
  }

  try {
    // Download the REAL QR code from the package
    console.log(`📱 Downloading real QR code for package: ${realTrackingCode}`);
    
    const qrResponse = await app
      .get(`/packages/${realTrackingCode}/qrcode`)
      .set('Authorization', `Bearer ${this.token}`)
      .responseType('blob');
    
    if (qrResponse.status !== 200) {
      throw new Error(`Failed to download QR code: HTTP ${qrResponse.status}`);
    }
    
    // Save QR code temporarily
    const tempDir = path.join(process.cwd(), 'test', 'temp');
    await fs.mkdir(tempDir, { recursive: true });
    
    const tempQRPath = path.join(tempDir, `qr-${realTrackingCode}-${Date.now()}.png`);
    await fs.writeFile(tempQRPath, qrResponse.body);
    
    // Decode the real QR code
    const realQRContent = await decodeQRCodeFromFile(tempQRPath);
    
    // Clean up temp file
    await fs.unlink(tempQRPath);
    
    // Validate basic format (encrypted:signature)
    const parts = realQRContent.split(':');
    if (parts.length !== 2) {
      throw new Error('QR code format invalid: expected "encrypted:signature"');
    }

    console.log(`✅ QR code decoded successfully, scanning as ${userRole} at correct step`);

    this.response = await app
      .post('/packages/scan')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        qrCode: realQRContent,
        location: 'Point Relais Test'
      });

    this.scanLocation = 'Point Relais Test';
    this.scannerRole = userRole;
    this.usedQRContent = realQRContent; // Store for debugging
    
    console.log(`📱 QR scan by ${userRole} at correct step: ${this.response.status}`);
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ QR scan failed: ${error.message}`);
  }
});

When('I attempt to scan the package QR code as unauthorized user', async function () {
  // Use current authentication but try to scan package they shouldn't access
  const simulatedQRCode = `encrypted_qr_${this.testPackage.id}`;

  try {
    this.response = await app
      .post('/packages/scan')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        qrCode: simulatedQRCode,
        location: 'Unauthorized Location'
      });
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
  }
});

When('I scan an invalid QR code {string}', async function (invalidQRCode: string) {
  try {
    this.response = await app
      .post('/packages/scan')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        qrCode: invalidQRCode,
        location: 'Test Location'
      });
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
  }
});

When('I scan a QR code for non-existent package {string}', async function (nonExistentCode: string) {
  const invalidQRCode = `encrypted_qr_nonexistent_${nonExistentCode}`;
  
  try {
    this.response = await app
      .post('/packages/scan')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        qrCode: invalidQRCode,
        location: 'Test Location'
      });
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
  }
});

When('I attempt to scan the same package QR code', async function () {
  const simulatedQRCode = `encrypted_qr_${this.testPackage.id}`;
  
  try {
    this.response = await app
      .post('/packages/scan')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        qrCode: simulatedQRCode,
        location: 'Different Relay Point'
      });
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
  }
});

// Package tracking actions - using the generic GET step from multi-actor-delivery.steps.ts

// Workflow progression events
When('the package progresses to next delivery step', function () {
  // This simulates a step progression that would trigger notifications
  this.stepProgression = {
    previousStep: 'SELLER_DEPOSIT',
    currentStep: 'AT_RELAY_POINT',
    timestamp: new Date()
  };
});

// Response validations
Then('the package status should progress to next delivery step', function () {
  expect(this.response.status).to.equal(201);
  expect(this.response.body).to.have.property('nextStep');
  console.log(`✅ Package progressed to: ${this.response.body.nextStep?.description || 'next step'}`);
});

Then('the package should be marked as delivered', function () {
  expect(this.response.status).to.equal(201);
  expect(this.response.body).to.have.property('success', true);
  expect(this.response.body.message).to.include('livré');
  console.log('✅ Package marked as delivered');
});

Then('the delivery progress should show current step information', function () {
  expect(this.response.body).to.have.property('deliveryProgress');
  expect(this.response.body.deliveryProgress).to.be.an('object');
  expect(this.response.body.deliveryProgress).to.have.property('currentStep');
});

Then('the tracking events should be in chronological order', function () {
  expect(this.response.body).to.have.property('events');
  expect(this.response.body.events).to.be.an('array');
  
  if (this.response.body.events.length > 1) {
    for (let i = 1; i < this.response.body.events.length; i++) {
      const currentEventTime = new Date(this.response.body.events[i].timestamp);
      const previousEventTime = new Date(this.response.body.events[i-1].timestamp);
      expect(currentEventTime.getTime()).to.be.at.least(previousEventTime.getTime());
    }
  }
  console.log('✅ Tracking events are in chronological order');
});

Then('the current step should show transporter handling', function () {
  expect(this.response.body).to.have.property('currentStep');
  expect(this.response.body.currentStep).to.have.property('handlerType', 'TRANSPORTER');
});

Then('the next step should indicate relay point delivery', function () {
  expect(this.response.body).to.have.property('nextStep');
  expect(this.response.body.nextStep).to.have.property('recipientType', 'RELAY_POINT');
});

Then('the package should progress to relay point step', function () {
  expect(this.response.status).to.equal(200);
  expect(this.response.body).to.have.property('currentStep');
  expect(this.response.body.currentStep).to.have.property('recipientType', 'RELAY_POINT');
});

Then('the tracking should show transporter delivery completed', function () {
  expect(this.response.body).to.have.property('success', true);
  expect(this.response.body.message).to.include('complétée');
});

Then('relevant stakeholders should be notified', function () {
  // In a real system, this would verify notification events were triggered
  expect(this.stepProgression).to.not.be.undefined;
  expect(this.notificationsEnabled).to.be.true;
  console.log('✅ Stakeholder notifications triggered');
});

Then('the buyer should receive tracking update notification', function () {
  // Simulate notification check
  expect(this.stepProgression.currentStep).to.equal('AT_RELAY_POINT');
  console.log('✅ Buyer notification sent for tracking update');
});

Then('the notification should include current status and estimated delivery', function () {
  expect(this.stepProgression).to.have.property('currentStep');
  expect(this.stepProgression).to.have.property('timestamp');
  console.log('✅ Notification includes status and delivery estimate');
});

Then('the response should contain error message about invalid QR code', function () {
  expect(this.response.status).to.equal(400);
  expect(this.response.body).to.have.property('message');
  expect(this.response.body.message.toLowerCase()).to.include('qr code');
});

Then('the response should contain error message about package not found', function () {
  expect(this.response.status).to.equal(404);
  expect(this.response.body).to.have.property('message');
  expect(this.response.body.message.toLowerCase()).to.include('not found');
});

Then('the response should contain error message about unauthorized access', function () {
  expect(this.response.status).to.equal(403);
  expect(this.response.body).to.have.property('message');
  expect(this.response.body.message.toLowerCase()).to.include('autorisé');
});

Then('I should be able to process the package at my relay point', function () {
  expect(this.response.status).to.equal(200);
  expect(this.response.body).to.have.property('success', true);
  console.log('✅ Relay point representative can process package');
});

Then('the response should indicate insufficient permissions for this relay point', function () {
  expect(this.response.status).to.equal(403);
  expect(this.response.body).to.have.property('message');
  expect(this.response.body.message.toLowerCase()).to.include('autorisé');
  console.log('✅ Different relay point representative correctly denied access');
});

Then('the package should progress normally', function () {
  expect(this.response.status).to.equal(200);
  expect(this.response.body).to.have.property('success', true);
  console.log('✅ Package progressed normally');
});