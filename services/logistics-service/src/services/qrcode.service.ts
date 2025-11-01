import { Injectable } from '@nestjs/common';
import { PackageRepositoryService } from '../repositories/package.repository';
import { LoggerService } from '@lebonplan/shared-logging';
import * as crypto from 'crypto';
import * as QRCode from 'qrcode';
import * as path from 'path';
import * as fs from 'fs/promises';

@Injectable()
export class QRCodeService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads', 'qrcodes');

  constructor(
    private readonly packageRepo: PackageRepositoryService,
    private readonly logger: LoggerService
  ) {
    this.ensureUploadDirectory();
  }

  private async ensureUploadDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
    } catch (error) {
      this.logger.warn('Failed to create QR upload directory', { error });
    }
  }

  /**
   * Génère et sauvegarde automatiquement un QR code sécurisé pour un package
   * @param packageId ID du package
   * @returns Chemin vers l'image QR générée
   */
  async generateAndSaveQRCode(packageId: string): Promise<string> {
    this.logger.info('Generating QR code for package', { packageId });

    const packageData = await this.packageRepo.findById(packageId);
    if (!packageData) {
      throw new Error('Package not found');
    }

    // Create secure QR data with AES-256 encryption
    const qrData = this.createSecureQRData(packageData.code, packageId);
    
    // Generate QR code image
    const filename = `qr-${packageData.code}.png`;
    const filepath = path.join(this.uploadDir, filename);

    await QRCode.toFile(filepath, qrData, {
      errorCorrectionLevel: 'M',
      type: 'png',
      width: 256
    });

    // Update package with QR code path
    const relativePath = `uploads/qrcodes/${filename}`;
    await this.packageRepo.updateQRCodePath(packageId, relativePath);

    this.logger.info('QR code generated and saved', { 
      packageId, 
      filepath: relativePath 
    });

    return relativePath;
  }

  /**
   * Crée des données QR sécurisées avec chiffrement AES-256 + HMAC-SHA256
   */
  private createSecureQRData(trackingCode: string, packageId: string): string {
    const secretKey = process.env.QR_SECRET_KEY || 'lebonplan-qr-secret-2025';
    
    // Data to encrypt
    const data = JSON.stringify({
      trackingCode,
      packageId,
      timestamp: Date.now()
    });

    // AES-256-CBC encryption
    const iv = Buffer.alloc(16); // Using zero IV for simplicity
    const key = crypto.scryptSync(secretKey, 'salt', 32);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    // HMAC-SHA256 signature
    const hmac = crypto.createHmac('sha256', secretKey);
    hmac.update(encrypted);
    const signature = hmac.digest('hex');

    return `${encrypted}:${signature}`;
  }

  /**
   * Récupère le chemin du QR code pour un package donné
   */
  async getQRCodePath(trackingCode: string): Promise<string | null> {
    const packageData = await this.packageRepo.findByCode(trackingCode);
    if (!packageData || !packageData.qrCodePath) {
      return null;
    }

    return packageData.qrCodePath;
  }

  /**
   * Récupère ou régénère automatiquement le QR code si le fichier physique est manquant
   * @param trackingCode Code de tracking du package
   * @returns Chemin vers le fichier QR code (existant ou régénéré)
   */
  async getOrRegenerateQRCodePath(trackingCode: string): Promise<string | null> {
    this.logger.info('Getting or regenerating QR code path', { trackingCode });

    const packageData = await this.packageRepo.findByCode(trackingCode);
    if (!packageData) {
      this.logger.warn('Package not found for QR code request', { trackingCode });
      return null;
    }

    // Si le package n'a pas de qrCodePath, le générer
    if (!packageData.qrCodePath) {
      this.logger.info('Package has no QR code path, generating new one', { trackingCode, packageId: packageData.id });
      return await this.generateAndSaveQRCode(packageData.id);
    }

    // Vérifier si le fichier physique existe
    const fullPath = path.join(process.cwd(), packageData.qrCodePath);
    try {
      await fs.access(fullPath);
      this.logger.info('QR code file exists, returning existing path', { trackingCode, path: packageData.qrCodePath });
      return packageData.qrCodePath;
    } catch (error) {
      // Le fichier physique est manquant, régénérer
      this.logger.warn('QR code file missing, regenerating', { 
        trackingCode, 
        packageId: packageData.id,
        missingPath: packageData.qrCodePath 
      });
      return await this.generateAndSaveQRCode(packageData.id);
    }
  }

  /**
   * Vérifie et déchiffre les données d'un QR code scanné
   */
  async verifyAndDecryptQRData(encryptedData: string): Promise<{ valid: boolean; trackingCode?: string; packageId?: string }> {
    try {
      const [encrypted, signature] = encryptedData.split(':');
      if (!encrypted || !signature) {
        return { valid: false };
      }

      const secretKey = process.env.QR_SECRET_KEY || 'lebonplan-qr-secret-2025';
      
      // Verify HMAC signature
      const hmac = crypto.createHmac('sha256', secretKey);
      hmac.update(encrypted);
      const expectedSignature = hmac.digest('hex');
      
      if (signature !== expectedSignature) {
        return { valid: false };
      }

      // Decrypt data
      const key = crypto.scryptSync(secretKey, 'salt', 32);
      const iv = Buffer.alloc(16); // Using zero IV for simplicity
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
      
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      const data = JSON.parse(decrypted);
      
      return {
        valid: true,
        trackingCode: data.trackingCode,
        packageId: data.packageId
      };
    } catch (error) {
      this.logger.error('QR verification failed with error',
        error instanceof Error ? error : new Error(String(error))
      );
      return { valid: false };
    }
  }

  /**
   * Valide et déchiffre un QR code, retourne l'ID du package si valide
   */
  async validateAndDecryptQRCode(qrCodeData: string): Promise<string | null> {
    const result = await this.verifyAndDecryptQRData(qrCodeData);
    
    if (!result.valid || !result.packageId) {
      return null;
    }

    // Vérifier que le package existe toujours
    const packageExists = await this.packageRepo.findById(result.packageId);
    if (!packageExists) {
      return null;
    }

    this.logger.info('QR code validated successfully', { 
      packageId: result.packageId,
      trackingCode: result.trackingCode 
    });

    return result.packageId;
  }
}