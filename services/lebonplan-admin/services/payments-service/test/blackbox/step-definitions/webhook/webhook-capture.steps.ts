import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import { createHmac } from 'crypto';

When('I send a Y-Note MTN webhook with payment data', async function (payloadString: string) {
  const payload = JSON.parse(payloadString);
  this.webhookPayload = payload;
  this.webhookProvider = 'ynote-mtn';
  this.webhookEndpoint = '/webhooks/ynote/mtn';
});

When('I send a Y-Note Orange Cashout webhook with payment data', async function (payloadString: string) {
  const payload = JSON.parse(payloadString);
  this.webhookPayload = payload;
  this.webhookProvider = 'ynote-orange-cashout';
  this.webhookEndpoint = '/webhooks/ynote/orange/cashout';
});

When('I send a generic webhook to provider {string} with data', async function (provider: string, payloadString: string) {
  const payload = JSON.parse(payloadString);
  this.webhookPayload = payload;
  this.webhookProvider = provider;
  this.webhookEndpoint = `/webhooks/generic/${provider}`;
});

When('the webhook has valid signature', async function () {
  // Generate valid HMAC signature using the configured secret
  const secret = process.env.YNOTE_MTN_CUSTOMER_SECRET || 'test-secret';
  const payloadString = JSON.stringify(this.webhookPayload);
  this.webhookSignature = createHmac('sha256', secret).update(payloadString).digest('hex');
});

When('the webhook has invalid signature', async function () {
  this.webhookSignature = 'invalid-signature-12345';
});

When('the webhook has no signature', async function () {
  this.webhookSignature = undefined;
});

Then('the webhook should be captured successfully', async function () {
  const headers: any = {};
  if (this.webhookSignature) {
    headers['x-signature'] = this.webhookSignature;
  }

  this.response = await this.request
    .post(this.webhookEndpoint)
    .send(this.webhookPayload)
    .set(headers);

  expect(this.response.status).to.equal(200);
  expect(this.response.body).to.have.property('webhookId');
  expect(this.response.body).to.have.property('message', 'Webhook captured successfully');
  
  this.webhookId = this.response.body.webhookId;
});

Then('the webhook should be stored in database', async function () {
  // Query database to verify webhook was stored
  const webhookResponse = await this.request
    .get(`/webhooks/${this.webhookId}`)
    .expect(200);

  expect(webhookResponse.body).to.have.property('id', this.webhookId);
  expect(webhookResponse.body).to.have.property('provider');
  expect(webhookResponse.body).to.have.property('rawPayload');
  
  const storedPayload = JSON.parse(webhookResponse.body.rawPayload);
  expect(storedPayload).to.deep.equal(this.webhookPayload);
});

Then('the webhook should be marked as valid', async function () {
  expect(this.response.body).to.have.property('isValid', true);
});

Then('the webhook should be marked as invalid', async function () {
  expect(this.response.body).to.have.property('isValid', false);
});

Then('the webhook should be stored with provider {string}', async function (expectedProvider: string) {
  // Query database to verify provider
  const webhookResponse = await this.request
    .get(`/webhooks/${this.webhookId}`)
    .expect(200);

  expect(webhookResponse.body).to.have.property('provider', expectedProvider);
});