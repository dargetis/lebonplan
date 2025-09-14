// =============================================================================
// COMMON API STEPS - Shared between payment features
// =============================================================================

import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { expect } from 'chai';
import { createHmac } from 'crypto';

// =============================================================================
// AUTHENTICATION STEPS
// =============================================================================

Given('I am authenticated as a {string}', async function (userKey: string) {
  // Utiliser le Custom World pour récupérer le token
  await this.getTokenByKey(userKey);
  expect(this.token).to.exist;
  console.log(`🔐 Using authentication token for ${userKey}, userId: ${this.userId}`);
});

Given('I ensure a {string} is authenticated for testing', async function (userKey: string) {
  // Cette step s'assure que l'utilisateur est authentifié et prêt
  await this.getTokenByKey(userKey);
  console.log(`🔐 Ensuring ${userKey} is authenticated`);
});

// =============================================================================
// SERVICE AVAILABILITY
// =============================================================================

Given('the service is running and database is available', async function () {
  // Check service health
  const app = request(process.env.PAYMENTS_SERVICE_BASE_URL || 'http://localhost:3006');
  const healthResponse = await app.get('/health').timeout(5000);
  expect(healthResponse.status).to.equal(200);
  console.log('✅ Payments service is running and healthy');
});

// =============================================================================
// STATUS VALIDATION STEPS
// =============================================================================

Then('the response status should be {int}', function (expectedStatus: number) {
  expect(this.response.status).to.equal(expectedStatus,
    `Expected status ${expectedStatus} but got ${this.response.status}. Response: ${JSON.stringify(this.response.body)}`
  );
});

// =============================================================================
// FIELD VALIDATION STEPS
// =============================================================================

Then('the response should have field {string}', function (fieldName: string) {
  expect(this.response.body).to.have.property(fieldName);
});

Then('the response should not have field {string}', function (fieldName: string) {
  expect(this.response.body).to.not.have.property(fieldName);
});

When('I call GET {string} with query parameters:', async function (endpoint: string, dataTable: any) {
  console.log(`🌐 Making GET request to: ${endpoint}`);

  // Parser les paramètres de la dataTable
  const rows = dataTable.raw();
  const queryParams = new URLSearchParams();
  const queryParamsObj: Record<string, string> = {};

  rows.forEach((row: string[]) => {
    if (row.length >= 2) {
      const paramName = row[0];
      const paramValue = row[1];
      if (paramValue && paramValue.trim() !== '') {
        queryParamsObj[paramName] = paramValue;
        queryParams.append(paramName, paramValue);
      }
    }
  });

  console.log('🔍 Query parameters:', queryParamsObj);

  const fullUrl = queryParams.toString() ? `${endpoint}?${queryParams.toString()}` : endpoint;
  console.log(`🌐 Full URL: ${fullUrl}`);

  try {
    const app = request(process.env.PAYMENTS_SERVICE_BASE_URL || 'http://localhost:3006');
    this.response = await app
      .get(fullUrl)
      .set('Authorization', `Bearer ${this.token}`);

    console.log(`🌐 GET ${fullUrl} response status: ${this.response.status}`);
    if (this.response.status >= 400) {
      console.log('❌ GET error:', this.response.body);
    } else {
      console.log(`✅ Request returned ${this.response.body?.payments?.length || this.response.body?.length || 'unknown'} items`);
    }
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ GET request failed: ${error.message}`);
  }
});

When('I send a POST request to {string} with data:', async function (endpoint: string, dataTable: any) {
  // Resolve dynamic variables in endpoint URL
  const resolvedEndpoint = this.resolveDynamicVariables(endpoint);
  console.log(`🌐 Making POST request to: ${resolvedEndpoint}`);

  // Parse data table into object with webhook signature handling
  const requestData: any = {};
  const headers: any = {};
  
  dataTable.hashes().forEach((row: any) => {
    let value = row.value;
    
    // Use existing CustomWorld helper for variable resolution
    value = this.resolveDynamicVariables(value);
    
    // Handle special webhook signature generation
    if (row.field === 'signature' && value === 'VALID') {
      // Store payload for signature generation
      this.webhookPayload = requestData;
      const secret = process.env.YNOTE_MTN_CUSTOMER_SECRET || process.env.YNOTE_ORANGE_CUSTOMER_SECRET || 'test-secret';
      value = createHmac('sha256', secret).update(JSON.stringify(requestData)).digest('hex');
      headers['x-signature'] = value;
      console.log('🔐 Generated valid HMAC signature');
    } else if (row.field === 'signature' && value === 'INVALID') {
      value = 'invalid-signature-12345';
      headers['x-signature'] = value;
      console.log('🔓 Using invalid signature');
    }
    
    // Handle header fields
    if (row.field.startsWith('header_')) {
      const headerName = row.field.replace('header_', '').replace('_', '-');
      headers[headerName] = value;
      return;
    }
    
    // Auto-detect and convert numeric fields
    const stringIdFields = ['userId', 'paymentId', 'transactionId', 'externalPaymentId', 'payment_id'];
    if (typeof value === 'string' && /^-?\d+$/.test(value) && !stringIdFields.includes(row.field)) {
      value = parseInt(value, 10);
    }
    
    requestData[row.field] = value;
  });

  console.log('📦 Request data:', JSON.stringify(requestData, null, 2));
  console.log('📋 Headers:', JSON.stringify(headers, null, 2));

  try {
    const app = request(process.env.PAYMENTS_SERVICE_BASE_URL || 'http://localhost:3006');
    let requestBuilder = app
      .post(resolvedEndpoint);
    
    // Add headers
    Object.keys(headers).forEach(key => {
      requestBuilder = requestBuilder.set(key, headers[key]);
    });
    
    // Add auth if token exists
    if (this.token) {
      requestBuilder = requestBuilder.set('Authorization', `Bearer ${this.token}`);
    }
    
    this.response = await requestBuilder.send(requestData);

    console.log(`🌐 POST ${resolvedEndpoint} response status: ${this.response.status}`);
    if (this.response.status >= 400) {
      console.log('❌ POST error:', this.response.body);
    } else {
      console.log(`✅ POST request successful`);
    }
  } catch (error) {
    this.response = error.response || { status: 500, body: { message: error.message } };
    console.error(`❌ POST request failed: ${error.message}`);
  }
});

// =============================================================================
// UNIVERSAL FIELD VALIDATION STEPS WITH DATATABLE
// =============================================================================

Then('each {string} should have the following fields:', function (entityType: string, dataTable: any) {
  expect(this.response.body).to.be.an('array');
  
  // Parse DataTable to get list of expected fields
  const expectedFields = dataTable.raw().map((row: string[]) => row[0]); // Each row contains one field name
  console.log(`🔍 Validating ${expectedFields.length} fields for each ${entityType}:`, expectedFields);
  
  this.response.body.forEach((entity: any, index: number) => {
    expectedFields.forEach(field => {
      expect(entity).to.have.property(field);
      expect(entity[field]).to.not.be.null;
      expect(entity[field]).to.not.be.undefined;
    });
    
    // Specific validations for monetary fields (if present)
    if (expectedFields.includes('amount')) {
      expect(entity.amount).to.be.a('number').and.to.be.above(0,
        `${entityType} at index ${index}: amount must be a positive number (in centimes)`
      );
    }
    
    console.log(`✅ ${entityType} ${index + 1} has all ${expectedFields.length} required fields:`, {
      id: entity.id,
      amount: entity.amount || 'N/A',
      status: entity.status || 'N/A'
    });
  });
  
  console.log(`🎯 All ${this.response.body.length} ${entityType}(s) validated successfully`);
});

// =============================================================================  
// ADVANCED RESPONSE VALIDATION WITH CONTEXT AND 4-COLUMN DATATABLE
// =============================================================================

Then('the response should contain the following {string} properties:', function (context: string, dataTable: any) {
  const rows = dataTable.hashes(); // [{ field: 'message', value: 'payment created', match_type: 'includes', data_type: 'string' }]
  
  console.log(`🔍 Validating ${rows.length} ${context} properties...`);
  
  rows.forEach((row: any) => {
    const field = row.field;
    let expectedValue = row.value;
    const matchType = row.match_type || 'exact';
    const dataType = row.data_type || 'string';
    
    // Resolve dynamic variables with {{variableName}} pattern
    if (expectedValue && this.testData) {
      expectedValue = this.resolveDynamicVariables(expectedValue, this.testData);
    }
    
    // Check if field exists
    expect(this.response.body).to.have.property(field);
    const actualValue = this.response.body[field];
    
    // Validate data type if specified
    if (dataType && dataType !== '') {
      switch (dataType) {
        case 'string':
          expect(actualValue).to.be.a('string');
          break;
        case 'number':
          expect(actualValue).to.be.a('number');
          break;
        case 'boolean':
          expect(actualValue).to.be.a('boolean');
          break;
        case 'array':
          expect(actualValue).to.be.an('array');
          break;
        case 'object':
          expect(actualValue).to.be.an('object');
          break;
        case 'uuid':
          expect(actualValue).to.be.a('string');
          expect(actualValue).to.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
          break;
      }
    }
    
    // Validate value if provided
    if (expectedValue && expectedValue.trim() !== '') {
      switch (matchType) {
        case 'includes':
          expect(actualValue.toString()).to.include(expectedValue);
          console.log(`✅ ${context} property '${field}' includes '${expectedValue}'`);
          break;
        case 'exact':
          // Convert expectedValue to correct type based on dataType
          let convertedValue = expectedValue;
          if (dataType === 'number') {
            convertedValue = Number(expectedValue);
          } else if (dataType === 'boolean') {
            convertedValue = expectedValue.toLowerCase() === 'true';
          }
          expect(actualValue).to.equal(convertedValue);
          console.log(`✅ ${context} property '${field}' exactly matches '${expectedValue}'`);
          break;
        case 'starts_with':
          expect(actualValue.toString()).to.match(new RegExp(`^${expectedValue}`));
          console.log(`✅ ${context} property '${field}' starts with '${expectedValue}'`);
          break;
        case 'ends_with':
          expect(actualValue.toString()).to.match(new RegExp(`${expectedValue}$`));
          console.log(`✅ ${context} property '${field}' ends with '${expectedValue}'`);
          break;
        case 'greater_than':
          expect(Number(actualValue)).to.be.above(Number(expectedValue));
          console.log(`✅ ${context} property '${field}' (${actualValue}) is greater than ${expectedValue}`);
          break;
        case 'less_than':
          expect(Number(actualValue)).to.be.below(Number(expectedValue));
          console.log(`✅ ${context} property '${field}' (${actualValue}) is less than ${expectedValue}`);
          break;
        case 'is_null':
          expect(actualValue).to.be.null;
          console.log(`✅ ${context} property '${field}' is null`);
          break;
        case 'exists':
          expect(actualValue).to.exist;
          console.log(`✅ ${context} property '${field}' exists: ${actualValue}`);
          break;
        case 'includes_in_array':
          expect(actualValue).to.be.an('array');
          expect(actualValue.join(' ')).to.include(expectedValue);
          console.log(`✅ ${context} property '${field}' array includes '${expectedValue}'`);
          break;
        default:
          throw new Error(`Unknown match_type: ${matchType}`);
      }
    } else {
      console.log(`✅ ${context} property '${field}' exists with type ${dataType}: ${actualValue}`);
    }
  });
  
  console.log(`🎯 All ${rows.length} ${context} properties validated successfully`);
});