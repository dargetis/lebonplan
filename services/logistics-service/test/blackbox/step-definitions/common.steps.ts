import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';
import fs from 'fs/promises';
import path from 'path';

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