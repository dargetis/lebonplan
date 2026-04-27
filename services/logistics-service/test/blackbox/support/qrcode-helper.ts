import { Jimp } from 'jimp';
import jsQR from 'jsqr';
import path from 'path';
import fs from 'fs/promises';

/**
 * Helper QR code decoder - UNE SEULE RESPONSABILITÉ
 * Décode uniquement un QR code PNG → contenu texte
 */

/**
 * Décode un QR code à partir d'un fichier image PNG
 * @param qrCodeFilePath Chemin vers le fichier QR code PNG
 * @returns Contenu décodé du QR code (données brutes)
 */
export async function decodeQRCodeFromFile(qrCodeFilePath: string): Promise<string> {
  try {
    // Vérifier que le fichier existe
    await fs.access(qrCodeFilePath);
    
    // Charger l'image avec Jimp
    const image = await Jimp.read(qrCodeFilePath);
    
    // Obtenir les données de l'image pour jsQR
    const imageData = {
      data: new Uint8ClampedArray(image.bitmap.data),
      width: image.bitmap.width,
      height: image.bitmap.height,
    };
    
    // Décoder le QR code avec jsQR
    const decodedQR = jsQR(imageData.data, imageData.width, imageData.height);
    
    if (!decodedQR) {
      throw new Error('QR code not found in the image');
    }
    
    return decodedQR.data;
    
  } catch (error) {
    throw new Error(`Failed to decode QR code from ${qrCodeFilePath}: ${error.message}`);
  }
}

/**
 * Décode un QR code depuis un chemin stocké dans les données package
 * @param packageData Données du package contenant qrCodePath
 * @returns Contenu décodé du QR code
 */
export async function decodeStoredPackageQRCode(packageData: { qrCodePath?: string }): Promise<string> {
  if (!packageData.qrCodePath) {
    throw new Error('Package does not have a QR code path');
  }

  const isStorageReference = packageData.qrCodePath.includes(':');
  const fullQRPath = isStorageReference
    ? path.join(process.cwd(), 'uploads', 'qrcodes', packageData.qrCodePath.split(':', 2)[1])
    : path.join(process.cwd(), packageData.qrCodePath);
  
  return await decodeQRCodeFromFile(fullQRPath);
}
