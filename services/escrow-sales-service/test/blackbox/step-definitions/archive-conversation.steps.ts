import { Given, When, Then } from '@cucumber/cucumber';
const { expect } = require('chai');


Then('the response should contain message about {string}', function (keyword: string) {
  expect(this.response.body).to.have.property('message');
  const message = this.response.body.message;
  expect(typeof message).to.equal('string');
  expect((message as string).toLowerCase()).to.include(keyword.toLowerCase());
});
