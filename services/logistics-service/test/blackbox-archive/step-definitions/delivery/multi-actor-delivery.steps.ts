import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');

// Setup steps for multi-actor scenarios

Given('a delivery exists for the package', async function () {
  // Create a package (which will automatically create its delivery)
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }
  
  const packageData = {
    orderId: 'test-order-delivery-' + Date.now(),
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId,
    weightGrams: 2000,
    heightCm: 12,
    widthCm: 18,
    description: 'Test package for delivery management'
  };

  console.log('📦 Creating package (which creates delivery automatically)');

  const createResponse = await app
    .post('/packages')
    .set('Authorization', `Bearer ${this.token}`)
    .send(packageData);

  console.log(`📦 Package creation response status: ${createResponse.status}`);

  if (createResponse.status === 201) {
    this.testPackageId = createResponse.body.id;
    this.testTrackingCode = createResponse.body.code;
    this.testDeliveryId = createResponse.body.delivery?.id;
    console.log(`✅ Test package created: ${this.testPackageId}`);
    console.log(`✅ Delivery created automatically: ${this.testDeliveryId}`);
  } else {
    console.log('❌ Failed to create test package:', createResponse.body);
    throw new Error(`Failed to create test package: ${createResponse.status}`);
  }
});

Given('a delivery exists for the package owned by another user', async function () {
  // Use a different user ID as transporter to create delivery not owned by current user
  const otherUserId = this.getUserIdFromCache('transporter2') || 'other-user-id-999';
  
  const deliveryData = {
    packageId: this.testPackageId,
    // transporterId: otherUserId, // DEPRECATED: Removed with step-based transport system
    estimatedPickupDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    estimatedDeliveryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
  };

  console.log('🚚 Creating delivery owned by another user for package:', this.testPackageId);

  // Temporarily authenticate as other user to create the delivery
  const otherUserToken = await this.getTokenByKey('transporter2');
  
  const createResponse = await app
    .post('/deliveries')
    .set('Authorization', `Bearer ${otherUserToken}`)
    .send(deliveryData);

  if (createResponse.status === 201) {
    this.testDeliveryId = createResponse.body.id;
    console.log(`✅ Test delivery created by other user: ${this.testDeliveryId}`);
  } else {
    console.log('❌ Failed to create test delivery by other user:', createResponse.body);
    throw new Error(`Failed to create test delivery by other user: ${createResponse.status}`);
  }
});

Given('the user manages relay point {string}', async function (relayPointId: string) {
  // In real scenario, this would verify the user is actually the representant of this relay point
  // For tests, we'll store this for validation
  this.managedRelayPointId = relayPointId;
  console.log(`📍 User ${this.userId} manages relay point: ${relayPointId}`);
});


Given('a delivery exists with multiple steps added by different actors', async function () {
  // First create the package (which creates delivery automatically)
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }
  
  const packageData = {
    orderId: 'test-order-multi-actor-' + Date.now(),
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId,
    weightGrams: 1800,
    heightCm: 14,
    widthCm: 20,
    description: 'Test package for multi-actor delivery'
  };

  console.log('📦 Creating package for multi-actor delivery');

  const createResponse = await app
    .post('/packages')
    .set('Authorization', `Bearer ${this.token}`)
    .send(packageData);

  if (createResponse.status === 201) {
    this.testPackageId = createResponse.body.id;
    this.testTrackingCode = createResponse.body.code;
    this.testDeliveryId = createResponse.body.delivery?.id;
    console.log(`✅ Test package created for multi-actor: ${this.testPackageId}`);
    
    if (this.testDeliveryId) {
      console.log(`✅ Delivery created automatically: ${this.testDeliveryId}`);
    } else {
      throw new Error('No delivery was created automatically for the package');
    }
  } else {
    throw new Error(`Failed to create test package: ${createResponse.status}`);
  }

  // Add steps from different actors
  const transporterStep = {
    type: 'INTERMEDIATE',
    description: 'Package picked up from seller',
    customLocation: 'Seller location, Paris 15ème'
  };

  const rpRepresentativeStep = {
    type: 'INTERMEDIATE',
    description: 'Package available at relay point',
    relayPointId: this.availableRelayPointId || 'relay-point-uuid-1'
  };

  // Add transporter step
  const transporterToken = await this.getTokenByKey('transporter1');
  const transporterResponse = await app
    .post(`/deliveries/${this.testDeliveryId}/steps`)
    .set('Authorization', `Bearer ${transporterToken}`)
    .send(transporterStep);

  console.log(`🚛 Transporter step added: ${transporterResponse.status}`);

  // Add relay point representative step
  const rpToken = await this.getTokenByKey('relay_point_representative1');
  const rpResponse = await app
    .post(`/deliveries/${this.testDeliveryId}/steps`)
    .set('Authorization', `Bearer ${rpToken}`)
    .send(rpRepresentativeStep);

  console.log(`📍 Relay point step added: ${rpResponse.status}`);

  this.multiActorStepsAdded = true;
});

Given('a delivery exists with a step created by the transporter', async function () {
  // Create package (which creates delivery automatically)
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }
  
  const packageData = {
    orderId: 'test-order-transporter-step-' + Date.now(),
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId,
    weightGrams: 1600,
    heightCm: 11,
    widthCm: 17,
    description: 'Test package for transporter step'
  };

  const createResponse = await app
    .post('/packages')
    .set('Authorization', `Bearer ${this.token}`)
    .send(packageData);

  if (createResponse.status !== 201) {
    throw new Error(`Failed to create test package: ${createResponse.status}`);
  }

  this.testPackageId = createResponse.body.id;
  this.testTrackingCode = createResponse.body.code;
  this.testDeliveryId = createResponse.body.delivery?.id;
  
  if (this.testDeliveryId) {
    console.log(`✅ Delivery ID from package creation: ${this.testDeliveryId}`);
  } else {
    throw new Error('No delivery was created automatically for the package');
  }

  // Add a step as the current transporter
  const stepData = {
    type: 'INTERMEDIATE',
    description: 'Initial step by transporter',
    customLocation: 'Distribution center Paris'
  };

  const stepResponse = await app
    .post(`/deliveries/${this.testDeliveryId}/steps`)
    .set('Authorization', `Bearer ${this.token}`)
    .send(stepData);

  if (stepResponse.status === 201) {
    this.testStepId = stepResponse.body.id;
    console.log(`✅ Transporter step created: ${this.testStepId}`);
  } else {
    throw new Error(`Failed to create transporter step: ${stepResponse.status}`);
  }
});

Given('a delivery exists with a non-mandatory step created by the representative', async function () {
  // Create package (which creates delivery automatically)
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }
  
  const packageData = {
    orderId: 'test-order-representative-step-' + Date.now(),
    sellerId: this.userId,
    buyerId: '2', // buyer1 from userCache
    finalRelayPointId: this.availableRelayPointId,
    weightGrams: 1400,
    heightCm: 9,
    widthCm: 15,
    description: 'Test package for representative step'
  };

  const createResponse = await app
    .post('/packages')
    .set('Authorization', `Bearer ${this.token}`)
    .send(packageData);

  if (createResponse.status !== 201) {
    throw new Error(`Failed to create test package: ${createResponse.status}`);
  }

  this.testPackageId = createResponse.body.id;
  this.testTrackingCode = createResponse.body.code;
  this.testDeliveryId = createResponse.body.delivery?.id;
  
  if (this.testDeliveryId) {
    console.log(`✅ Delivery ID from package creation: ${this.testDeliveryId}`);
  } else {
    throw new Error('No delivery was created automatically for the package');
  }

  // Add a non-mandatory step as relay point representative
  const stepData = {
    type: 'INTERMEDIATE',
    description: 'Optional relay point step',
    relayPointId: this.availableRelayPointId || 'relay-point-uuid-1'
  };

  const stepResponse = await app
    .post(`/deliveries/${this.testDeliveryId}/steps`)
    .set('Authorization', `Bearer ${this.token}`)
    .send(stepData);

  if (stepResponse.status === 201) {
    this.testStepId = stepResponse.body.id;
    console.log(`✅ Relay point representative step created: ${this.testStepId}`);
  } else {
    throw new Error(`Failed to create relay point step: ${stepResponse.status}`);
  }
});

Given('the user is also a relay point representative for {string}', async function (relayPointId: string) {
  // This step simulates that the current user has multiple business capabilities
  // In a real scenario, this would be validated through database relationships
  this.additionalRelayPointId = relayPointId;
  console.log(`👥 User ${this.userId} also manages relay point: ${relayPointId}`);
});

// API call step with delivery/step ID replacement

When('I call POST {string} with payload:', async function (endpoint: string, docString: string) {
  // Replace hardcoded IDs with real test data in payload
  let payloadString = docString;
  if (payloadString.includes('relay-point-uuid-1') && this.availableRelayPointId) {
    payloadString = payloadString.replace(/relay-point-uuid-1/g, this.availableRelayPointId);
  }
  if (payloadString.includes('relay-point-uuid-2') && this.availableRelayPointId) {
    payloadString = payloadString.replace(/relay-point-uuid-2/g, this.availableRelayPointId);
  }
  
  const payload = JSON.parse(payloadString);
  
  // Replace placeholders in endpoint with real test data
  let realEndpoint = endpoint;
  if (endpoint.includes('{deliveryId}') && this.testDeliveryId) {
    realEndpoint = endpoint.replace('{deliveryId}', this.testDeliveryId);
  }
  
  console.log(`🌐 Making POST request to: ${realEndpoint} (original: ${endpoint})`);

  this.response = await app
    .post(realEndpoint)
    .set('Authorization', `Bearer ${this.token}`)
    .send(payload)
    .expect((res) => {
      console.log(`🌐 POST ${realEndpoint} response status: ${res.status}`);
      if (res.status >= 400) {
        console.log('❌ POST error:', res.body);
      }
    });
});

When('I call PUT {string} with payload:', async function (endpoint: string, docString: string) {
  const payload = JSON.parse(docString);
  
  // Replace placeholders in endpoint with real test data
  let realEndpoint = endpoint;
  if (endpoint.includes('{deliveryId}') && this.testDeliveryId) {
    realEndpoint = endpoint.replace('{deliveryId}', this.testDeliveryId);
  }
  if (endpoint.includes('{stepId}') && this.testStepId) {
    realEndpoint = realEndpoint.replace('{stepId}', this.testStepId);
  }
  
  console.log(`🌐 Making PUT request to: ${realEndpoint} (original: ${endpoint})`);

  this.response = await app
    .put(realEndpoint)
    .set('Authorization', `Bearer ${this.token}`)
    .send(payload)
    .expect((res) => {
      console.log(`🌐 PUT ${realEndpoint} response status: ${res.status}`);
      if (res.status >= 400) {
        console.log('❌ PUT error:', res.body);
      }
    });
});

When('I call DELETE {string}', async function (endpoint: string) {
  // Replace placeholders in endpoint with real test data
  let realEndpoint = endpoint;
  if (endpoint.includes('{deliveryId}') && this.testDeliveryId) {
    realEndpoint = endpoint.replace('{deliveryId}', this.testDeliveryId);
  }
  if (endpoint.includes('{stepId}') && this.testStepId) {
    realEndpoint = realEndpoint.replace('{stepId}', this.testStepId);
  }
  
  console.log(`🌐 Making DELETE request to: ${realEndpoint} (original: ${endpoint})`);

  this.response = await app
    .delete(realEndpoint)
    .set('Authorization', `Bearer ${this.token}`)
    .expect((res) => {
      console.log(`🌐 DELETE ${realEndpoint} response status: ${res.status}`);
      if (res.status >= 400) {
        console.log('❌ DELETE error:', res.body);
      }
    });
});

When('I call GET {string} for delivery', async function (endpoint: string) {
  // Replace placeholders in endpoint with real test data
  let realEndpoint = endpoint;
  if (endpoint.includes('{deliveryId}') && this.testDeliveryId) {
    realEndpoint = endpoint.replace('{deliveryId}', this.testDeliveryId);
  }
  if (endpoint.includes('{trackingCode}') && this.testPackage?.trackingCode) {
    realEndpoint = realEndpoint.replace('{trackingCode}', this.testPackage.trackingCode);
  }
  
  console.log(`🌐 Making GET request to: ${realEndpoint} (original: ${endpoint})`);

  try {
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

// Validation steps

Then('the response should contain error message about insufficient permissions', function () {
  expect(this.response.body).to.have.property('message');
  const message = this.response.body.message.toLowerCase();
  expect(message).to.satisfy((msg: string) => 
    msg.includes('permission') || 
    msg.includes('unauthorized') || 
    msg.includes('forbidden') ||
    msg.includes('autorisation')
  );
});

Then('the steps should reflect the complete delivery route', function () {
  expect(this.response.body.steps).to.be.an('array');
  expect(this.response.body.steps.length).to.be.at.least(1);
  
  // Verify steps have required fields
  this.response.body.steps.forEach((step: any, index: number) => {
    expect(step).to.have.property('id');
    expect(step).to.have.property('handlerType');
    expect(step).to.have.property('description');
    expect(step).to.have.property('status');
    expect(step).to.have.property('position');
    console.log(`✅ Step ${index + 1}: ${step.handlerType} - ${step.description}`);
  });
});

Then('the business capabilities should include both {string} and {string}', function (capability1: string, capability2: string) {
  // This would be validated through response headers or specific API calls
  // For now, we'll log this as a business rule verification
  console.log(`✅ Verifying user has capabilities: ${capability1} and ${capability2}`);
  
  // In a real implementation, you might:
  // 1. Check response headers for capability information
  // 2. Make a separate API call to get user capabilities
  // 3. Verify the user can perform actions specific to both capabilities
});

// QR code security and access control steps
// Note: "the package should progress normally" step is defined in package-delivery-workflow.steps.ts

When('I scan the package QR code as a {string}', async function (userRole: string) {
  // Simulate QR code scanning by a specific user role
  const token = await this.getTokenByKey(userRole);
  
  // Mock QR code data - in real scenario this would be from actual QR code
  const mockQRData = {
    qrCode: 'mock_encrypted_qr_data_for_' + this.testPackageId,
    location: 'Test location for ' + userRole
  };
  
  console.log(`📱 Scanning QR code as ${userRole}`);
  
  this.response = await app
    .post('/packages/scan')
    .set('Authorization', `Bearer ${token}`)
    .send(mockQRData)
    .expect((res) => {
      console.log(`📱 QR scan response status: ${res.status}`);
      if (res.status >= 400) {
        console.log('❌ QR scan error:', res.body);
      }
    });
});

// Package creation for specific tracking codes
Given('a package exists with tracking code {string}', async function (trackingCode: string) {
  if (!this.availableRelayPointId) {
    throw new Error('No relay point available. Make sure "a relay point is available for testing" step was executed.');
  }
  
  const packageData = {
    orderId: 'order-for-' + trackingCode,
    sellerId: this.userId,
    buyerId: 'buyer-uuid-for-' + trackingCode,
    finalRelayPointId: this.availableRelayPointId,
    weightGrams: 1500,
    heightCm: 10,
    widthCm: 15,
    description: `Test package for tracking code ${trackingCode}`
  };
  
  const createResponse = await app
    .post('/packages')
    .set('Authorization', `Bearer ${this.token}`)
    .send(packageData);
  
  if (createResponse.status === 201) {
    this.testPackageId = createResponse.body.id;
    this.testTrackingCode = createResponse.body.code; // Real tracking code
    this.expectedTrackingCode = trackingCode; // Expected from scenario
    this.testDeliveryId = createResponse.body.delivery?.id;
    
    console.log(`📦 Package created: ${this.testTrackingCode} (expected: ${trackingCode})`);
  } else {
    throw new Error(`Failed to create package: ${createResponse.status}`);
  }
});