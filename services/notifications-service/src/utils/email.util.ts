import * as nodemailer from 'nodemailer';
import * as fs from 'fs';
import * as path from 'path';
import * as handlebars from 'handlebars';
import { Logger } from '@nestjs/common';

const logger = new Logger('EmailUtil');

// Configurer le transporteur Nodemailer avec des variables d'environnement
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT) || 587,
  secure: Number(process.env.EMAIL_PORT) === 465, // true si le port est 465
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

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
  const filePath = path.join(
    __dirname,
    '..',
    'templates',
    `${templateName}.html`,
  );
  try {
    const source = fs.readFileSync(filePath, 'utf8');
    const template = handlebars.compile(source);
    return template(data);
  } catch (error: any) {
    throw new Error(
      `Erreur lors de la compilation du template "${templateName}": ${error.message}`,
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
 * @returns Promise<void> qui se résout une fois l'e-mail envoyé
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
    await transporter.sendMail({
      from,
      to,
      subject,
      html,
    });
    console.log(`E-mail envoyé à ${to}`);
  } catch (error: any) {
    console.error("Erreur lors de l'envoi de l'e-mail :", error);
    throw new Error('E-mail non envoyé');
  }
};
