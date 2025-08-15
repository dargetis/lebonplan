import { Given, Then } from '@cucumber/cucumber';
import { expect } from 'chai';

// =============================================================================
// COMMON STEPS - Only include steps that are reused across multiple features
// =============================================================================

// Authentication steps - using existing patterns from archive
Given('I am authenticated as a {string}', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

Given('I ensure a {string} is authenticated for testing', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

// Common API response validation steps
Then('the response status should be {int}', function (expectedStatus: number) {
  expect(this.response.status).to.equal(expectedStatus);
});

Then('the response should have field {string}', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  const fieldValue = this.response.body[fieldName];
  expect(fieldValue).to.not.be.undefined;
  expect(fieldValue).to.not.be.null;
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