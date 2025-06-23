import { BadRequestException } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';

function getReadableMime(mime: string): string {
  const mapping: Record<string, string> = {
    'image/jpeg': 'Image JPEG',
    'image/png': 'Image PNG',
    'image/gif': 'Image GIF',
    'application/pdf': 'Document PDF',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Document Word (.docx)',
    'application/msword': 'Document Word (.doc)',
  };

  return mapping[mime] || `Fichier de type inconnu : ${mime}`;
}

export function ImageFilesInterceptor(field = 'images', maxCount = 5) {
  return FilesInterceptor(field, maxCount, {
    fileFilter: (req, file, cb) => {
      const allowedMime = [
        'image/jpeg',
        'image/png',
        'image/jpg',
        'image/gif',
        'image/svg+xml',
      ];

      if (allowedMime.includes(file.mimetype)) {
        cb(null, true);
      } else {
        const typeLabel = getReadableMime(file.mimetype);
        cb(
          new BadRequestException(
            `Type de fichier non autorisé : ${typeLabel}`,
          ),
          false,
        );
      }
    },
  });
}
