import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';

// =============================================================================
// PACKAGE-SPECIFIC VALIDATION STEPS
// =============================================================================

// Note: Generic field validation moved to common.steps.ts
// This file now only contains package-specific business logic validations

Then('the tracking code should have format {string}', function (format: string) {
  console.log(`✅ Validating tracking code format: ${format}`);
  
  expect(this.response).to.exist;
  expect(this.response.body).to.exist;
  expect(this.response.body.code).to.exist;
  
  const trackingCode = this.response.body.code;
  
  // Convert format pattern to regex
  // "LBP-YYYYMMDD-XXXXXX" -> /^LBP-\d{8}-[A-Z0-9]{6}$/
  const regex = /^LBP-\d{8}-[A-Z0-9]{6}$/;
  
  expect(trackingCode).to.match(regex, `Tracking code "${trackingCode}" should match format "${format}"`);
  console.log(`✅ Tracking code format valid: ${trackingCode}`);
});

Then('the delivery should be created automatically', function () {
  console.log('✅ Validating automatic delivery creation...');
  
  expect(this.response).to.exist;
  expect(this.response.body).to.exist;
  expect(this.response.body.delivery).to.exist;
  
  const delivery = this.response.body.delivery;
  
  // Validate delivery structure
  expect(delivery).to.have.property('id');
  expect(delivery).to.have.property('status');
  expect(delivery).to.have.property('steps');
  expect(delivery).to.have.property('createdAt');
  
  expect(delivery.status).to.equal('pending');
  expect(delivery.steps).to.be.an('array');
  
  console.log(`✅ Delivery created with ID: ${delivery.id}`);
  console.log(`✅ Delivery status: ${delivery.status}`);
  console.log(`✅ Delivery steps count: ${delivery.steps.length}`);
});

Then('the delivery steps should be generated automatically', function () {
  console.log('✅ Validating automatic delivery steps generation...');
  
  expect(this.response).to.exist;
  expect(this.response.body).to.exist;
  expect(this.response.body.delivery).to.exist;
  expect(this.response.body.delivery.steps).to.exist;
  
  const steps = this.response.body.delivery.steps;
  
  // According to createMandatorySteps, only final step (RELAY_POINT → BUYER) should be created
  expect(steps).to.be.an('array');
  expect(steps.length).to.be.greaterThan(0, 'At least one step should be generated');
  
  // Validate final step structure
  const finalStep = steps.find((step: any) => step.recipientType === 'BUYER');
  expect(finalStep).to.exist;
  expect(finalStep).to.have.property('id');
  expect(finalStep).to.have.property('handlerType');
  expect(finalStep).to.have.property('recipientType');
  expect(finalStep).to.have.property('status');
  expect(finalStep).to.have.property('isMandatory');
  
  expect(finalStep.handlerType).to.equal('RELAY_POINT');
  expect(finalStep.recipientType).to.equal('BUYER');
  expect(finalStep.status).to.equal('pending');
  expect(finalStep.isMandatory).to.be.true;
  
  console.log(`✅ Steps generated: ${steps.length}`);
  console.log(`✅ Final step (RELAY_POINT → BUYER) found with ID: ${finalStep.id}`);
});