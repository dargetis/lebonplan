import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import request from 'supertest';

// ================================
// SEMANTIC STEP DEFINITIONS FOR GET MY SALES
// ================================

When('I get my sales list', async function () {
    const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
    const api = request(apiBaseUrl);
    
    console.log('💰 Getting my sales list');
    console.log('🚀 Sending GET request to: /v1/orders/sales');
    console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');
    
    let req = api.get('/v1/orders/sales');
    
    if (this.token) {
        req = req.set('Authorization', `Bearer ${this.token}`);
    }
    
    this.response = await req.timeout(10000);
});

When('I get my sales list with parameters {string}', async function (parameters: string) {
    const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3004';
    const api = request(apiBaseUrl);
    const url = `/v1/orders/sales?${parameters}`;
    
    console.log('💰 Getting my sales list with parameters');
    console.log('🚀 Sending GET request to:', url);
    console.log('🔐 Auth token:', this.token ? 'Present' : 'Missing');
    
    let req = api.get(url);
    
    if (this.token) {
        req = req.set('Authorization', `Bearer ${this.token}`);
    }
    
    this.response = await req.timeout(10000);
});

// ================================
// UTILITY STEPS FOR SALES TESTING
// ================================

Then('I store the order ID as {string}', function (variableName: string) {
    expect(this.response.body).to.have.property('orderId');
    if (!this.storedVariables) {
        this.storedVariables = {};
    }
    this.storedVariables[variableName] = this.response.body.orderId;
    console.log(`📋 Stored order ID "${this.response.body.orderId}" as variable "${variableName}"`);
});

// ================================
// SALES-SPECIFIC ASSERTIONS
// ================================

Then('the sales list should contain {int} sales', function (expectedCount: number) {
    expect(this.response.body).to.have.property('sales');
    expect(Array.isArray(this.response.body.sales)).to.be.true;
    expect(this.response.body.sales).to.have.lengthOf(expectedCount);
});

Then('the sales should be ordered by most recent first', function () {
    const sales = this.response.body.sales;
    expect(sales).to.be.an('array');
    
    if (sales.length > 1) {
        for (let i = 1; i < sales.length; i++) {
            const prevDate = new Date(sales[i - 1].saleDate || sales[i - 1].order?.createdAt);
            const currentDate = new Date(sales[i].saleDate || sales[i].order?.createdAt);
            expect(prevDate.getTime()).to.be.at.least(currentDate.getTime());
        }
    }
});

Then('the first sale should have field {string} with value {string}', function (fieldName: string, expectedValue: string) {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    
    // Handle user ID resolution
    if (expectedValue.includes('seller') || expectedValue.includes('buyer')) {
        const resolvedValue = this.getUserId(expectedValue);
        expect(firstSale).to.have.property(fieldName);
        expect(firstSale[fieldName]).to.equal(resolvedValue);
    } else {
        expect(firstSale).to.have.property(fieldName);
        expect(firstSale[fieldName]).to.equal(expectedValue);
    }
});

Then('the first sale should have field {string} with value {int}', function (fieldName: string, expectedValue: number) {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    expect(firstSale).to.have.property(fieldName);
    expect(firstSale[fieldName]).to.equal(expectedValue);
});

Then('the first sale should have field {string}', function (fieldName: string) {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    expect(firstSale).to.have.property(fieldName);
});

Then('the first sale should have nested field {string}', function (fieldName: string) {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    expect(firstSale).to.have.property(fieldName);
    expect(firstSale[fieldName]).to.be.an('object');
});

Then('the first sale should have order status {string}', function (expectedStatus: string) {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    expect(firstSale).to.have.property('order');
    expect(firstSale.order).to.have.property('status');
    expect(firstSale.order.status).to.equal(expectedStatus);
});

Then('the first sale should have order status not equal to {string}', function (excludedStatus: string) {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    expect(firstSale).to.have.property('order');
    expect(firstSale.order).to.have.property('status');
    expect(firstSale.order.status).to.not.equal(excludedStatus);
});

Then('the sale order should contain only seller items', function () {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    expect(firstSale).to.have.property('order');
    expect(firstSale.order).to.have.property('items');
    expect(Array.isArray(firstSale.order.items)).to.be.true;
    
    const sellerId = firstSale.sellerId;
    for (const item of firstSale.order.items) {
        expect(item.sellerId).to.equal(sellerId);
    }
});

Then('the sale escrow should belong to seller', function () {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    expect(firstSale).to.have.property('escrow');
    expect(firstSale).to.have.property('sellerId');
    expect(firstSale.escrow.sellerId || firstSale.escrow.id.includes(firstSale.sellerId)).to.be.true;
});

Then('the sale order items should contain only {string} items', function (sellerKey: string) {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    const expectedSellerId = this.getUserId(sellerKey);
    
    expect(firstSale).to.have.property('order');
    expect(firstSale.order).to.have.property('items');
    expect(Array.isArray(firstSale.order.items)).to.be.true;
    
    for (const item of firstSale.order.items) {
        expect(item.sellerId).to.equal(expectedSellerId);
    }
});

Then('the sale order items should not contain {string} items', function (sellerKey: string) {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(1);
    const firstSale = this.response.body.sales[0];
    const excludedSellerId = this.getUserId(sellerKey);
    
    expect(firstSale).to.have.property('order');
    expect(firstSale.order).to.have.property('items');
    expect(Array.isArray(firstSale.order.items)).to.be.true;
    
    for (const item of firstSale.order.items) {
        expect(item.sellerId).to.not.equal(excludedSellerId);
    }
});

Then('the first sale should be more recent than the second sale', function () {
    expect(this.response.body.sales).to.be.an('array');
    expect(this.response.body.sales.length).to.be.at.least(2);
    
    const firstSale = this.response.body.sales[0];
    const secondSale = this.response.body.sales[1];
    
    const firstDate = new Date(firstSale.saleDate || firstSale.order?.createdAt);
    const secondDate = new Date(secondSale.saleDate || secondSale.order?.createdAt);
    
    expect(firstDate.getTime()).to.be.at.least(secondDate.getTime());
});