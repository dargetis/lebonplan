import { Given, When, Then } from '@cucumber/cucumber';
import request from 'supertest';
import { CustomUserWorld } from '../support/CustomUserWorld';

const chai = require('chai');
const { expect } = chai;

let sharedConversationId: string;

Given('I have started a conversation with seller {string} with message {string}', 
async function (this: CustomUserWorld, sellerKey: string, message: string) {
    // Récupérer l'ID du seller depuis le cache
    const sellerId = this.getUserIdFromCache(sellerKey);
    
    if (!sellerId) {
        throw new Error(`No sellerId found for key: ${sellerKey}`);
    }
    
    const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
    const api = request(apiBaseUrl);
    
    const payload = {
        sellerId: sellerId,
        initialMessage: message
    };

    let req = api.post('/v1/conversations').send(payload);
    
    if (this.token) {
        req = req.set('Authorization', `Bearer ${this.token}`);
    }

    try {
        const response = await req;
        expect(response.status).to.equal(201);
        sharedConversationId = response.body.conversationId;
        
        // Stocker l'ID pour utilisation dans d'autres steps
        this.conversationId = sharedConversationId;
    } catch (error) {
        throw new Error(`Failed to create conversation: ${error.response?.text || error.message}`);
    }
});

When('I GET to {string}', async function (this: CustomUserWorld, endpoint: string) {
    const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
    const api = request(apiBaseUrl);
    
    // Remplacer {conversationId} par l'ID réel si présent
    const actualEndpoint = endpoint.replace('{conversationId}', this.conversationId || sharedConversationId || '');
    
    let req = api.get(actualEndpoint);
    
    if (this.token) {
        req = req.set('Authorization', `Bearer ${this.token}`);
    }

    try {
        this.response = await req;
    } catch (error) {
        this.response = error.response;
    }
});

