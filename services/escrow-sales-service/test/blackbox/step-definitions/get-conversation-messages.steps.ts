import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Reprend les step definitions communs pour l'authentification
Given('I ensure a {string} is authenticated for testing', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

Given('I am authenticated as a {string}', async function (userKey: string) {
  await this.getTokenByKey(userKey);
});

// Step definitions spécifiques aux assertions sur les messages
Then('the response field {string} should be an array', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
  expect(Array.isArray(this.response.body[fieldName])).to.be.true;
});

Then('the messages array should contain at least {int} message', function (minCount: number) {
  expect(this.response.body).to.have.property('messages');
  expect(Array.isArray(this.response.body.messages)).to.be.true;
  expect(this.response.body.messages.length).to.be.at.least(minCount);
});

Then('the pagination should have field {string} with value {int}', function (fieldName: string, expectedValue: number) {
  expect(this.response.body).to.have.property('pagination');
  expect(this.response.body.pagination).to.have.property(fieldName);
  expect(this.response.body.pagination[fieldName]).to.equal(expectedValue);
});