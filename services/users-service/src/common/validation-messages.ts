export const validationMessages = {
  // ----------- Types simples -----------
  isString: 'Ce champ doit être une chaîne de caractères',
  isBoolean: 'Ce champ doit être un booléen (true / false)',
  isNumber: 'Ce champ doit être un nombre',
  isInt: 'Ce champ doit être un entier',
  isDate: 'Ce champ doit être une date valide',
  isArray: 'Ce champ doit être un tableau',
  isEnum: (values: string[]) =>
    `Ce champ doit être l’une des valeurs suivantes : ${values.join(', ')}`,

  // ----------- Présence -----------
  isNotEmpty: (field = 'Ce champ') => `${field} ne doit pas être vide`,
  isDefined: (field = 'Ce champ') => `${field} est requis`,

  // ----------- Format / Pattern -----------
  isEmail: 'Adresse email invalide',
  isUrl: 'URL invalide',
  isUUID: 'UUID invalide',
  isPhoneNumber: 'Numéro de téléphone invalide',
  matches: (patternDescription: string) =>
    `Ce champ ne correspond pas au format attendu : ${patternDescription}`,

  // ----------- Longueurs -----------
  minLength: (field = 'Ce champ', min = 1) =>
    `${field} doit contenir au moins ${min} caractères`,
  maxLength: (field = 'Ce champ', max = 255) =>
    `${field} doit contenir au plus ${max} caractères`,
  length: (field = 'Ce champ', min = 1, max = 255) =>
    `${field} doit contenir entre ${min} et ${max} caractères`,

  // ----------- Valeurs numériques -----------
  min: (field = 'Ce champ', min = 0) =>
    `${field} doit être supérieur ou égal à ${min}`,
  max: (field = 'Ce champ', max = 100) =>
    `${field} doit être inférieur ou égal à ${max}`,

  // ----------- Unicité / comparaison -----------
  isEqualTo: (field: string) => `Ce champ doit être égal à ${field}`,
  isDifferentFrom: (field: string) =>
    `Ce champ doit être différent de ${field}`,

  // ----------- Tableaux -----------
  arrayMinSize: (min: number) =>
    `Le tableau doit contenir au moins ${min} éléments`,
  arrayMaxSize: (max: number) =>
    `Le tableau doit contenir au plus ${max} éléments`,
  arrayNotEmpty: 'Le tableau ne doit pas être vide',

  // ----------- Spécifique auth / sécurité -----------
  passwordWeak: 'Le mot de passe est trop faible',
  passwordsDontMatch: 'Les mots de passe ne correspondent pas',
};
