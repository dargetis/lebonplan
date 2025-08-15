import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';

When('I send a GET request to {string}', async function (endpoint: string) {
  // Remplacer les variables dans l'endpoint
  const resolvedEndpoint = endpoint
    .replace('{relayPointFullId}', this.testData.relayPointFullId)
    .replace('{relayPointMinimalId}', this.testData.relayPointMinimalId);

  console.log(`🌐 Making GET request to: ${resolvedEndpoint}`);
  
  try {
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.response = await app
      .get(resolvedEndpoint)
      .set('Authorization', `Bearer ${this.token}`);

    console.log(`📥 Response status: ${this.response.status}`);
    if (this.response.body) {
      console.log(`📥 Response body:`, JSON.stringify(this.response.body, null, 2));
    }
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ GET request failed: ${error.message}`);
  }
});

// All steps removed - now handled by advanced 4-column DataTable pattern in common.steps.ts