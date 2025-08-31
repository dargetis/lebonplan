import { Before, After } from '@cucumber/cucumber';

Before({ tags: '@webhook-capture' }, async function () {
  console.log('🔄 Setting up webhook capture test environment...');
  
  // Variables dynamiques pour résolution {{timestamp}}
  this.testData = {
    ...this.testData,
    timestamp: Date.now().toString(),
    validSecret: process.env.YNOTE_MTN_CUSTOMER_SECRET || process.env.YNOTE_ORANGE_CUSTOMER_SECRET || 'test-secret',
    invalidSecret: 'invalid-signature-12345'
  };
  
  console.log('✅ Webhook capture test data initialized:', {
    timestamp: this.testData.timestamp,
    hasValidSecret: !!this.testData.validSecret
  });
});

Before({ tags: '@webhook-mtn-payment' }, async function () {
  console.log('🔧 MTN Payment webhook test setup');
  this.testData.provider = 'mtn_payment';
  this.testData.endpoint = '/webhooks/ynote/mtn/payment';
});

Before({ tags: '@webhook-orange-payment' }, async function () {
  console.log('🍊 Orange Payment webhook test setup');
  this.testData.provider = 'orange_payment';
  this.testData.endpoint = '/webhooks/ynote/orange/payment';
});

Before({ tags: '@webhook-orange-cashout' }, async function () {
  console.log('💰 Orange Cashout webhook test setup');
  this.testData.provider = 'orange_cashout';
  this.testData.endpoint = '/webhooks/ynote/orange/cashout';
});

Before({ tags: '@webhook-mtn-cashout' }, async function () {
  console.log('💸 MTN Cashout webhook test setup');
  this.testData.provider = 'mtn_cashout';
  this.testData.endpoint = '/webhooks/ynote/mtn/cashout';
});

Before({ tags: '@webhook-generic' }, async function () {
  console.log('🌐 Generic webhook test setup');
  this.testData.provider = 'custom-provider';
  this.testData.endpoint = '/webhooks/generic/custom-provider';
});

After({ tags: '@webhook-capture' }, async function () {
  console.log('🧹 Cleaning up webhook capture test data...');
  
  // Nettoyage des variables de test webhook
  if (this.testData) {
    delete this.testData.webhookPayload;
    delete this.testData.webhookSignature;
    delete this.testData.provider;
    delete this.testData.endpoint;
  }
  
  console.log('✅ Webhook capture cleanup completed');
});