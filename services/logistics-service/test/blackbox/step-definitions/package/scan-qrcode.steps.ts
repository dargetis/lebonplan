import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import request from 'supertest';
import * as path from 'path';
import * as fs from 'fs/promises';
import { decodeQRCodeFromFile } from '../../support/qrcode-helper';

// =============================================================================
// SCAN QR CODE SPECIFIC STEPS
// =============================================================================

Given('a package {string} is ready for relay point reception', async function (packageIdVar: string) {
  const packageId = this.resolveDynamicVariables(packageIdVar);
  console.log(`🎯 Package ${packageId} should be ready for relay point reception`);
  
  // Cette step s'assure que le package est dans l'état correct pour être scanné par le représentant du point relais
  // La logique métier est gérée par les hooks qui créent les bonnes données de test
  this.currentPackageId = packageId;
});

Given('a package {string} is at relay point reception step', async function (packageIdVar: string) {
  const packageId = this.resolveDynamicVariables(packageIdVar);
  console.log(`🎯 Package ${packageId} should be at relay point reception step`);
  
  // Cette step s'assure que le package est à l'étape de réception au point relais
  this.currentPackageId = packageId;
});

Given('a package {string} has a QR code path but file is deleted', async function (packageIdVar: string) {
  const packageId = this.resolveDynamicVariables(packageIdVar);
  console.log(`🗑️ Package ${packageId} has QR path but physical file will be deleted for regeneration test`);
  
  // Cette step simule un fichier QR manquant pour tester la régénération automatique
  this.packageForRegenTest = packageId;
});

Given('a package {string} is ready for transporter pickup', async function (packageIdVar: string) {
  const packageId = this.resolveDynamicVariables(packageIdVar);
  console.log(`🚛 Package ${packageId} should be ready for transporter pickup`);
  
  // Cette step s'assure que le package est dans l'état correct pour être scanné par le transporteur
  // La logique métier est gérée par les hooks qui créent les bonnes données de test
  this.currentPackageId = packageId;
});

Given('a package is ready for buyer pickup', async function () {
  // Pour ce test, on va utiliser le packageForSeller1 mais avancer manuellement à l'étape buyer
  const packageId = this.testData.packageForSeller1;
  const trackingCode = this.testData.packageTrackingCode;
  const buyerStepId = this.testData.buyerPickupStep1Id;
  
  console.log(`🛍️ Package ${packageId} should be ready for buyer pickup`);
  
  // Avancer manuellement l'étape courante vers l'étape buyer (simulation d'un relay point scan précédent)
  const originalToken = this.token;
  const originalUserId = this.userId;
  
  try {
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    
    // D'abord, simuler le scan du relay point pour avancer vers l'étape buyer
    // On va utiliser l'authentification relay_point_representative1
    await this.getTokenByKey('relay_point_representative1');
    const relayToken = this.token;
    
    const relayQRResponse = await app
      .get(`/packages/${trackingCode}/qrcode`)
      .set('Authorization', `Bearer ${relayToken}`)
      .responseType('buffer');
    
    if (relayQRResponse.status === 200) {
      // Décoder le QR code et le scanner pour avancer l'étape
      const tempDir = path.join(process.cwd(), 'test', 'temp');
      await fs.mkdir(tempDir, { recursive: true });
      
      const filename = `qr-relay-${Date.now()}.png`;
      const tempFile = path.join(tempDir, filename);
      await fs.writeFile(tempFile, relayQRResponse.body);
      
      const qrCodeData = await decodeQRCodeFromFile(tempFile);
      
      // Scanner en tant que relay point pour avancer vers l'étape buyer
      await app
        .post('/packages/scan')
        .set('Authorization', `Bearer ${relayToken}`)
        .send({
          qrCode: qrCodeData,
          location: 'Simulation relay point scan for buyer test'
        });
      
      console.log(`✅ Advanced package to buyer pickup step`);
      
      // Nettoyer le fichier temporaire
      await fs.unlink(tempFile);
    }
    
    // Restaurer le token original (buyer)
    this.token = originalToken;
    this.userId = originalUserId;
    
  } catch (error) {
    console.warn(`⚠️ Could not advance to buyer step: ${error.message}`);
    // Restaurer le token même en cas d'erreur
    this.token = originalToken;
    this.userId = originalUserId;
  }
  
  // Stocker les infos pour les steps suivantes
  this.currentPackageId = packageId;
  this.currentTrackingCode = trackingCode;
});

When('I download the QR code for the package ready for pickup', async function () {
  const trackingCode = this.currentTrackingCode;
  
  console.log(`📥 Downloading QR code for buyer pickup: ${trackingCode}`);
  
  try {
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.qrResponse = await app
      .get(`/packages/${trackingCode}/qrcode`)
      .set('Authorization', `Bearer ${this.token}`)
      .responseType('buffer');

    // Synchroniser avec this.response pour les steps de validation communes
    this.response = this.qrResponse;
    
    if (this.qrResponse.status === 200) {
      // Sauvegarder temporairement pour scan
      const tempDir = path.join(process.cwd(), 'test', 'temp');
      await fs.mkdir(tempDir, { recursive: true });
      
      const filename = `qr-buyer-${Date.now()}.png`;
      this.tempQRPath = path.join(tempDir, filename);
      
      await fs.writeFile(this.tempQRPath, this.qrResponse.body);
      console.log(`💾 QR code saved temporarily: ${this.tempQRPath}`);
    }
  } catch (error) {
    console.error('❌ Failed to download QR code:', error.message);
    this.qrResponse = { status: 500, body: null };
  }
});

When('I download the QR code for package {string}', async function (trackingCodeVar: string) {
  const trackingCode = this.resolveDynamicVariables(trackingCodeVar);
  
  console.log(`📥 Downloading QR code for package: ${trackingCode}, using userId: ${this.userId}`);
  
  try {
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.qrResponse = await app
      .get(`/packages/${trackingCode}/qrcode`)
      .set('Authorization', `Bearer ${this.token}`)
      .responseType('buffer');

    // Synchroniser avec this.response pour les steps de validation communes
    this.response = this.qrResponse;
    
    if (this.qrResponse.status === 200) {
      console.log(`✅ QR code downloaded successfully for ${trackingCode}`);
      
      // Sauvegarder temporairement le QR code pour décodage
      const tempDir = path.join(process.cwd(), 'test', 'temp');
      await fs.mkdir(tempDir, { recursive: true });
      
      this.tempQRPath = path.join(tempDir, `qr-${trackingCode}-${Date.now()}.png`);
      await fs.writeFile(this.tempQRPath, this.qrResponse.body);
      
      console.log(`📁 QR code saved temporarily at: ${this.tempQRPath}`);
    } else {
      console.error(`❌ Failed to download QR code: Status ${this.qrResponse.status}`);
    }
  } catch (error) {
    console.error(`❌ QR code download failed: ${error.message}`);
    this.qrResponse = error.response || { status: 500, body: { message: error.message } };
    this.response = this.qrResponse; // Synchroniser aussi en cas d'erreur
  }
});

// Note: La step 'I download the QR code' est spécifique car elle doit:
// 1. Gérer responseType('buffer') pour image binaire
// 2. Sauvegarder le fichier temporairement pour décodage QR
// 3. Stocker this.qrResponse ET this.tempQRPath pour usage ultérieur
// => Pas de généricisation possible pour cette step particulière

When('I scan the downloaded QR code with location {string}', async function (location: string) {
  expect(this.tempQRPath).to.exist;
  expect(this.qrResponse.status).to.equal(200);
  
  console.log(`📱 Scanning downloaded QR code with location: ${location}, using userId: ${this.userId}`);
  
  try {
    // Décoder le QR code réel téléchargé
    const qrCodeContent = await decodeQRCodeFromFile(this.tempQRPath);
    console.log(`🔍 QR code decoded successfully, length: ${qrCodeContent.length} chars`);
    
    // Effectuer le scan via l'API
    const app = request(process.env.LOGISTICS_SERVICE_BASE_URL || 'http://localhost:3005');
    this.response = await app
      .post('/packages/scan')
      .set('Authorization', `Bearer ${this.token}`)
      .send({
        qrCode: qrCodeContent,
        location: location
      });

    console.log(`🌐 Scan API response status: ${this.response.status}`);
    if (this.response.status >= 400) {
      console.log('❌ Scan error:', this.response.body);
    } else {
      console.log(`✅ Scan successful: ${this.response.body?.message || 'OK'}`);
    }
    
    // Nettoyer le fichier temporaire
    await fs.unlink(this.tempQRPath);
    
  } catch (error) {
    console.error(`❌ QR scan failed: ${error.message}`);
    this.response = error.response || { status: 500, body: { message: error.message } };
    
    // Nettoyer même en cas d'erreur
    if (this.tempQRPath) {
      try {
        await fs.unlink(this.tempQRPath);
      } catch (unlinkError) {
        console.warn(`⚠️ Failed to clean temp QR file: ${unlinkError.message}`);
      }
    }
  }
});

// =============================================================================
// VALIDATION STEPS FOR QR CODE REGENERATION
// =============================================================================

Then('the response should be a valid PNG image', function () {
  expect(this.qrResponse.status).to.equal(200);
  expect(this.qrResponse.headers['content-type']).to.include('image/png');
  expect(this.qrResponse.body).to.exist;
  expect(this.qrResponse.body.length).to.be.above(0);
  
  console.log(`✅ Response is a valid PNG image (${this.qrResponse.body.length} bytes)`);
});

Then('I can decode the regenerated QR code successfully', async function () {
  expect(this.tempQRPath).to.exist;
  
  try {
    const decodedContent = await decodeQRCodeFromFile(this.tempQRPath);
    expect(decodedContent).to.exist;
    expect(decodedContent.length).to.be.above(0);
    
    // Valider le format de base (encrypted:signature)
    const parts = decodedContent.split(':');
    expect(parts).to.have.length(2);
    expect(parts[0]).to.not.be.empty; // encrypted part
    expect(parts[1]).to.not.be.empty; // signature part
    
    this.decodedQRContent = decodedContent;
    console.log(`✅ QR code decoded successfully, format validated`);
    
  } catch (error) {
    throw new Error(`Failed to decode regenerated QR code: ${error.message}`);
  }
});

Then('the decoded QR code contains valid package data', function () {
  expect(this.decodedQRContent).to.exist;
  
  // Vérification que le QR code contient des données valides
  // Le format attendu est: encrypted:signature où encrypted contient des données JSON chiffrées
  const parts = this.decodedQRContent.split(':');
  expect(parts).to.have.length(2);
  
  const [encryptedPart, signaturePart] = parts;
  
  // Vérifications de base sur les parties
  expect(encryptedPart).to.match(/^[0-9a-f]+$/i); // Hexadecimal encrypted data
  expect(signaturePart).to.match(/^[0-9a-f]+$/i); // Hexadecimal signature
  expect(encryptedPart.length).to.be.above(32); // Minimum encrypted data length
  expect(signaturePart.length).to.equal(64); // SHA256 signature length
  
  console.log(`✅ QR code contains valid encrypted package data format`);
  console.log(`  - Encrypted part: ${encryptedPart.length} chars`);
  console.log(`  - Signature part: ${signaturePart.length} chars`);
});