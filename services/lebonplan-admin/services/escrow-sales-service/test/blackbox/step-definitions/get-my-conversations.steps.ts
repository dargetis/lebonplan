import { Given, When, Then } from '@cucumber/cucumber';
const request = require('supertest');
const { expect } = require('chai');

// Steps spécifiques pour récupérer mes conversations

When('I get my conversations list', async function () {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = '/v1/conversations';

  console.log('📋 Getting my conversations');
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get my conversations request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});

When('I get my conversations list with parameters {string}', async function (queryParams: string) {
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);
  
  const endpoint = `/v1/conversations?${queryParams}`;

  console.log('📋 Getting my conversations with params:', queryParams);
  console.log('🚀 Sending GET request to:', endpoint);
  console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');

  let req = api.get(endpoint);
  
  if (this.token) {
    req = req.set('Authorization', `Bearer ${this.token}`);
  }

  try {
    this.response = await req.timeout(10000);
  } catch (error) {
    console.error('❌ Error in get my conversations request:', error);
    this.response = error.response || { status: 500, body: { message: 'Request failed' } };
  }

  console.log('✅ Response status:', this.response.status);
  console.log('📄 Response body:', JSON.stringify(this.response.body, null, 2));
});


Then('the response field {string} should be an array with at least {int} items', function (fieldName: string, minCount: number) {
  const fieldValue = this.response.body[fieldName];
  expect(fieldValue).to.be.an('array');
  expect(fieldValue.length).to.be.at.least(minCount);
});

Then('the response field {string} should be an array with {int} items', function (fieldName: string, exactCount: number) {
  const fieldValue = this.response.body[fieldName];
  expect(fieldValue).to.be.an('array');
  expect(fieldValue.length).to.equal(exactCount);
});


Given('I have archived the conversation', async function () {
  if (!this.conversationId) {
    throw new Error('No conversation ID available. Make sure to start a conversation first.');
  }

  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('🗄️ Archiving conversation with ID:', this.conversationId);

  try {
    const response = await api
      .put(`/v1/conversations/${this.conversationId}/archive`)
      .set('Authorization', `Bearer ${this.token}`)
      .timeout(10000);

    if (response.status !== 200) {
      throw new Error(`Failed to archive conversation: ${response.body?.message || 'Unknown error'}`);
    }
  } catch (error) {
    console.error('❌ Error archiving conversation:', error);
    throw error;
  }

  console.log('✅ Conversation archived successfully');
});

Given('I ensure the conversation is not archived', async function () {
  if (!this.conversationId) {
    return; // Pas de conversation à restaurer
  }

  // Vérifier si la conversation est archivée et la restaurer si nécessaire
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
  const api = request(apiBaseUrl);

  console.log('🔄 Checking conversation archive status:', this.conversationId);

  try {
    const getResponse = await api
      .get(`/v1/conversations/${this.conversationId}`)
      .set('Authorization', `Bearer ${this.token}`);

    if (getResponse.status === 200 && getResponse.body.isArchivedByUser) {
      console.log('🔄 Conversation is archived, attempting to restore by starting new conversation...');
      
      // Pour restaurer, on peut simplement redémarrer la conversation
      const sellerId = this.getUserIdFromCache('seller1');
      if (sellerId) {
        await api
          .post('/v1/conversations')
          .set('Authorization', `Bearer ${this.token}`)
          .send({
            sellerId: sellerId,
            initialMessage: 'Restore conversation for testing'
          });
        
        console.log('✅ Conversation restored by restarting');
      }
    }
  } catch (error) {
    // Ignorer les erreurs - la conversation pourrait ne pas exister
    console.log('ℹ️ Could not check/restore conversation status');
  }
});

