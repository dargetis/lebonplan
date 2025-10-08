const { setWorldConstructor } = require('@cucumber/cucumber');
const request = require('supertest');
const tokenCache = require('./tokenCacheHelper');

class CustomUserWorld {
  constructor() {
    this.token = null;
    this.userId = null;
    this.userInfo = null;
    this.authBaseUrl = process.env.AUTH_BASE_URL || 'http://localhost:3001';
    this.authApi = request(this.authBaseUrl);
    this.request = request(process.env.PAYMENTS_SERVICE_BASE_URL || 'http://localhost:3006');
    this.testData = {}; // Store dynamic test data
  }

  /**
   * Resolve dynamic variables in strings using {{variableName}} pattern
   * @param {string} value - String containing variables like "{{paymentId}}"
   * @param {object} testData - Object containing variable values
   * @returns {string} - String with variables resolved
   */
  resolveDynamicVariables(value, testData = null) {
    if (!value || typeof value !== 'string') {
      return value;
    }
    
    const dataSource = testData || this.testData;
    
    return value.replace(/\{\{([^}]+)\}\}/g, (match, variableName) => {
      const resolvedValue = dataSource[variableName];
      if (resolvedValue !== undefined) {
        console.log(`🔄 Resolved variable: ${match} → ${resolvedValue}`);
        return resolvedValue;
      }
      console.warn(`⚠️ Variable not found: ${match} (keeping original)`);
      return match;
    });
  }

  async getToken(profile, index = 0) {
    const cachedToken = await tokenCache.getValidToken(profile, index);
    const cachedUserId = tokenCache.getUserId(profile, index);
    
    if (cachedToken) {
      this.token = cachedToken;
      this.userId = cachedUserId;
      return cachedToken;
    }

    const userConfig = tokenCache.getUserConfig(profile, index);
    if (!userConfig) {
      throw new Error(`Profile '${profile}' with index ${index} not configured in userCache.json`);
    }

    return this.authenticateWithCredentials(userConfig.email, userConfig.password, profile, index);
  }

  async getTokenWithEmail(profile, email) {
    const cachedToken = await tokenCache.getValidTokenByEmail(profile, email);
    const cachedUserId = tokenCache.getUserIdByEmail(profile, email);
    
    if (cachedToken) {
      this.token = cachedToken;
      this.userId = cachedUserId;
      return cachedToken;
    }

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

  isAdmin() {
    return this.userInfo?.roles?.includes('admin') || false;
  }

  isUser() {
    return this.userInfo?.roles?.includes('user') || false;
  }

  async getOtherUserId(profile, index = 0) {
    return tokenCache.getUserId(profile, index);
  }

  getUserIdFromCache(userKey) {
    return tokenCache.getUserIdByKey(userKey);
  }

  async getTokenByKey(userKey) {
    const { profile, email } = tokenCache.parseUserKey(userKey);
    return await this.getTokenWithEmail(profile, email);
  }
}

setWorldConstructor(CustomUserWorld);