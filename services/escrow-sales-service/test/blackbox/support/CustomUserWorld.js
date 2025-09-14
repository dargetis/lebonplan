const { setWorldConstructor } = require('@cucumber/cucumber');
const request = require('supertest');
const tokenCache = require('./tokenCacheHelper');

class CustomUserWorld {
  constructor() {
    this.token = null;
    this.userId = null;
    this.userInfo = null;
    // Configuration basée sur les variables d'environnement ou par défaut
    this.authBaseUrl = process.env.AUTH_BASE_URL || 'http://localhost:3001';
    this.authApi = request(this.authBaseUrl);
  }

  async getToken(profile, index = 0) {
    const cachedToken = await tokenCache.getValidToken(profile, index);
    const cachedUserId = tokenCache.getUserId(profile, index);
    
    if (cachedToken) {
      this.token = cachedToken;
      this.userId = cachedUserId;
      return cachedToken;
    }

    // Lire la configuration depuis le cache/JSON
    const userConfig = tokenCache.getUserConfig(profile, index);
    if (!userConfig) {
      throw new Error(`Profile '${profile}' with index ${index} not configured in userCache.json`);
    }

    return this.authenticateWithCredentials(userConfig.email, userConfig.password, profile, index);
  }

  async getTokenWithEmail(profile, email) {
    // Chercher dans le cache par email
    const cachedToken = await tokenCache.getValidTokenByEmail(profile, email);
    const cachedUserId = tokenCache.getUserIdByEmail(profile, email);
    
    if (cachedToken) {
      this.token = cachedToken;
      this.userId = cachedUserId;
      return cachedToken;
    }

    // Chercher le password pour cet email
    const userConfig = tokenCache.getUserConfigByEmail(profile, email);
    if (!userConfig) {
      throw new Error(`Email '${email}' not found in ${profile} profile in userCache.json`);
    }

    return this.authenticateWithCredentials(email, userConfig.password, profile);
  }

  async authenticateWithCredentials(email, password, profile, index = null) {
    try {
      console.log(`🔐 Authenticating ${profile} user: ${email}`);
      
      const authResponse = await this.authApi
        .post('/auth/login')
        .send({ email, password });

      if (authResponse.status !== 201) {
        throw new Error(`Auth failed: ${authResponse.body?.message || 'Unknown error'}`);
      }

      const { data } = authResponse.body;
      const token = data.token;
      const user = data.user;

      console.log(`✅ Auth successful for ${email}, userId: ${user.id}, roles: ${user.roles.join(', ')}`);

      // Sauvegarder en cache
      if (index !== null) {
        await tokenCache.setToken(profile, index, email, token, user.id.toString());
      } else {
        await tokenCache.setTokenByEmail(profile, email, token, user.id.toString());
      }
      
      this.token = token;
      this.userId = user.id.toString();
      this.userInfo = user;
      
      return token;

    } catch (error) {
      console.error(`❌ Auth failed for ${email}:`, error.message);
      throw new Error(`Authentication failed for ${profile}: ${error.message}`);
    }
  }

  // Helper pour vérifier le rôle de l'utilisateur
  isAdmin() {
    return this.userInfo?.roles?.includes('admin') || false;
  }

  isUser() {
    return this.userInfo?.roles?.includes('user') || false;
  }

  // Helper pour récupérer l'ID d'un autre utilisateur depuis le cache
  async getOtherUserId(profile, index = 0) {
    return tokenCache.getUserId(profile, index);
  }

  // Helper pour récupérer l'ID d'un utilisateur depuis le cache par clé
  getUserIdFromCache(userKey) {
    return tokenCache.getUserIdByKey(userKey);
  }

  // Helper pour s'authentifier avec une clé (buyer1, seller2, ou email complet)
  async getTokenByKey(userKey) {
    const { profile, email } = tokenCache.parseUserKey(userKey);
    return await this.getTokenWithEmail(profile, email);
  }
}

setWorldConstructor(CustomUserWorld);