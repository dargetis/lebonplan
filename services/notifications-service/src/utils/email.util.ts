import * as nodemailer from 'nodemailer';
import * as fs from 'fs';
import * as path from 'path';
import * as handlebars from 'handlebars';
import { Logger } from '@nestjs/common';

const logger = new Logger('EmailUtil');

// ---- Transport SMTP ----
const host = process.env.EMAIL_HOST;
const port = Number(process.env.EMAIL_PORT) || 587;
const secure =
  (process.env.EMAIL_SECURE?.toLowerCase() === 'true') || port === 465; // SSL si 465 ou si EMAIL_SECURE=true

export const transporter = nodemailer.createTransport({
  host,
  port,
  secure,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ---- Résolution robuste du dossier de templates (dev + prod) ----
const templatesDir: string = (() => {
  const candidates = [
    path.resolve(__dirname, '..', '..', 'templates'), // prod: dist/templates
    path.resolve(__dirname, '..', 'templates'), // prod: dist/src/templates (si configuré ainsi)
    path.resolve(process.cwd(), 'dist', 'templates'), // fallback prod
    path.resolve(process.cwd(), 'src', 'templates'), // dev: ts-node / nest start
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error(
      `Dossier templates introuvable. Recherchés: ${candidates.join(' | ')}`,
    );
  }
  return found;
})();

/**
 * Charge et compile un template HTML avec Handlebars.
 *
 * @param templateName - Nom du fichier template (sans extension)
 * @param data - Données dynamiques à injecter dans le template
 * @returns Le HTML compilé
 */
const compileTemplate = (
  templateName: string,
  data: Record<string, any>,
): string => {
  const filePath = path.join(templatesDir, `${templateName}.html`);
  try {
    const source = fs.readFileSync(filePath, 'utf8');
    const template = handlebars.compile(source);
    return template(data);
  } catch (error: any) {
    throw new Error(
      `Erreur lors de la compilation du template "${templateName}" (chemin: ${filePath}) : ${error.message}`,
    );
  }
};

/**
 * Envoie un e-mail en utilisant un template HTML.
 *
 * @param to - Adresse e-mail du destinataire
 * @param subject - Objet de l'e-mail
 * @param templateName - Nom du fichier template (sans extension)
 * @param data - Données dynamiques à injecter dans le template
 */
export const sendEmailWithTemplate = async (
  to: string,
  subject: string,
  templateName: string,
  data: Record<string, any>,
): Promise<void> => {
  const from =
    process.env.EMAIL_FROM || '"Logonedigital" <noreply@votredomaine.com>';
  const html = compileTemplate(templateName, data);

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });
    logger.log(`E-mail envoyé à ${to} (messageId: ${info.messageId})`);
  } catch (error: any) {
    logger.error(
      `Erreur lors de l'envoi de l'e-mail : ${error?.message || error}`,
    );
    throw new Error('E-mail non envoyé');
  }
};
