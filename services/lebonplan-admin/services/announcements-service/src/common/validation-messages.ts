// src/common/validation-messages.ts

export interface ValidationMessages {
  // ----------- Types simples -----------
  isString(field: string): string;
  isBoolean(field: string): string;
  isNumber(field: string): string;
  isInt(field: string): string;
  isDate(field: string): string;
  isArray(field: string): string;
  isEnum(values: readonly string[]): string;
  isMongoId(field?: string): string;

  // ----------- Présence -----------
  isNotEmpty(field?: string): string;
  isDefined(field?: string): string;

  // ----------- Format / Pattern -----------
  isEmail(field?: string): string;
  isUrl(field?: string): string;
  isUUID(field?: string): string;
  isPhoneNumber(field?: string): string;
  matches(patternDescription: string): string;

  // ----------- Longueurs -----------
  minLength(field?: string, min?: number): string;
  maxLength(field?: string, max?: number): string;
  length(field?: string, min?: number, max?: number): string;

  // ----------- Valeurs numériques -----------
  min(field?: string, min?: number): string;
  max(field?: string, max?: number): string;

  // ----------- Unicité / comparaison -----------
  isEqualTo(field: string): string;
  isDifferentFrom(field: string): string;

  // ----------- Tableaux -----------
  arrayMinSize(min: number): string;
  arrayMaxSize(max: number): string;
  arrayNotEmpty(field?: string): string;

  // ----------- Auth / Sécurité -----------
  passwordWeak(field?: string): string;
  passwordsDontMatch(field?: string): string;
}

export const validationMessages: ValidationMessages = {
  // ----------- Types simples -----------
  isString: (field) => `${field} doit être une chaîne de caractères.`,
  isBoolean: (field) => `${field} doit être un booléen (true/false).`,
  isNumber: (field) => `${field} doit être un nombre.`,
  isInt: (field) => `${field} doit être un entier.`,
  isDate: (field) => `${field} doit être une date valide.`,
  isArray: (field) => `${field} doit être un tableau.`,
  isEnum: (values) =>
    `Ce champ doit être l’une des valeurs suivantes : ${values.join(', ')}.`,
  isMongoId: (field = 'ID') => `${field} doit être un ObjectId MongoDB valide.`,

  // ----------- Présence -----------
  isNotEmpty: (field = 'Ce champ') => `${field} ne doit pas être vide.`,
  isDefined: (field = 'Ce champ') => `${field} est requis.`,

  // ----------- Format / Pattern -----------
  isEmail: (field = 'Adresse email') => `${field} invalide.`,
  isUrl: (field = 'URL') => `${field} invalide.`,
  isUUID: (field = 'UUID') => `${field} invalide.`,
  isPhoneNumber: (field = 'Numéro de téléphone') => `${field} invalide.`,
  matches: (patternDesc) =>
    `Ce champ ne correspond pas au format attendu : ${patternDesc}.`,

  // ----------- Longueurs -----------
  minLength: (field = 'Ce champ', min = 1) =>
    `${field} doit contenir au moins ${min} caractères.`,
  maxLength: (field = 'Ce champ', max = 255) =>
    `${field} doit contenir au plus ${max} caractères.`,
  length: (field = 'Ce champ', min = 1, max = 255) =>
    `${field} doit contenir entre ${min} et ${max} caractères.`,

  // ----------- Valeurs numériques -----------
  min: (field = 'Ce champ', min = 0) =>
    `${field} doit être supérieur ou égal à ${min}.`,
  max: (field = 'Ce champ', max = 100) =>
    `${field} doit être inférieur ou égal à ${max}.`,

  // ----------- Unicité / comparaison -----------
  isEqualTo: (field) => `Ce champ doit être égal à ${field}.`,
  isDifferentFrom: (field) => `Ce champ doit être différent de ${field}.`,

  // ----------- Tableaux -----------
  arrayMinSize: (min) => `Le tableau doit contenir au moins ${min} éléments.`,
  arrayMaxSize: (max) => `Le tableau doit contenir au plus ${max} éléments.`,
  arrayNotEmpty: (field = 'Le tableau') => `${field} ne doit pas être vide.`,

  // ----------- Auth / Sécurité -----------
  passwordWeak: (field = 'Le mot de passe') => `${field} est trop faible.`,
  passwordsDontMatch: (field = 'Les mots de passe') =>
    `${field} ne correspondent pas.`,
};
