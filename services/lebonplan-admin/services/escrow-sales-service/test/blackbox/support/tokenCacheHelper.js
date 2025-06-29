const fs = require('fs');
const path = require('path');

const CACHE_FILE = path.resolve(__dirname, 'userCache.json');

let cache = { ttl: 3600, users: {} };
if (fs.existsSync(CACHE_FILE)) {
  try {
    cache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
  } catch (e) {
    console.warn('Failed to load cache, using default:', e.message);
    cache = { ttl: 3600, users: {} };
  }
}

function save() {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
  } catch (e) {
    console.error('Failed to save cache:', e.message);
  }
}

function isExpired(entry) {
  const age = (Date.now() - entry.savedAt) / 1000;
  return age > cache.ttl;
}

module.exports = {
  getGlobalTTL() {
    return cache.ttl;
  },

  setGlobalTTL(newTtl) {
    cache.ttl = newTtl;
    save();
  },

  async getValidToken(profile, index = 0) {
    const list = cache.users[profile] ?? [];
    const user = list[index];
    if (user && !isExpired(user)) {
      return user.token;
    }
    return null;
  },

  async setToken(profile, index, email, token, userId = null) {
    cache.users[profile] ??= [];
    
    // Garder les credentials s'ils existent déjà
    const existingUser = cache.users[profile][index];
    cache.users[profile][index] = {
      email,
      password: existingUser?.password, // Garder le password
      token,
      userId,
      savedAt: Date.now()
    };
    save();
  },

  getEmail(profile, index = 0) {
    return cache.users[profile]?.[index]?.email;
  },

  getUserId(profile, index = 0) {
    return cache.users[profile]?.[index]?.userId;
  },

  getUserConfig(profile, index = 0) {
    const user = cache.users[profile]?.[index];
    if (user && user.email && user.password) {
      return {
        email: user.email,
        password: user.password
      };
    }
    return null;
  },

  setUserConfig(profile, index, email, password) {
    cache.users[profile] ??= [];
    cache.users[profile][index] = {
      email,
      password,
      token: cache.users[profile][index]?.token, // Garder le token s'il existe
      userId: cache.users[profile][index]?.userId, // Garder l'userId s'il existe
      savedAt: cache.users[profile][index]?.savedAt || Date.now()
    };
    save();
  },

  // Helper pour déterminer le profil et l'email à partir d'une clé
  parseUserKey(userKey) {
    // Si c'est déjà un email complet
    if (userKey.includes('@')) {
      // Déterminer le profil à partir de l'email
      if (userKey.includes('seller') || userKey.includes('vendeur')) {
        return { profile: 'seller', email: userKey };
      } else if (userKey.includes('buyer') || userKey.includes('acheteur')) {
        return { profile: 'buyer', email: userKey };
      } else {
        // Fallback - chercher dans tous les profils
        for (const profile of ['seller', 'buyer']) {
          const list = cache.users[profile] ?? [];
          if (list.find(u => u.email === userKey)) {
            return { profile, email: userKey };
          }
        }
        throw new Error(`Cannot determine profile for email: ${userKey}`);
      }
    }
    
    // Format: buyer1, seller2, etc.
    if (userKey.match(/^(buyer|seller)\d*$/)) {
      const profile = userKey.replace(/\d+$/, ''); // buyer1 -> buyer
      const email = userKey + '@lebonplan.cm'; // buyer1 -> buyer1@lebonplan.cm
      return { profile, email };
    }
    
    throw new Error(`Invalid user key format: ${userKey}. Use 'buyer1', 'seller2', or 'email@domain.com'`);
  },

  // Helper pour récupérer userId par clé
  getUserIdByKey(userKey) {
    const { profile, email } = this.parseUserKey(userKey);
    return this.getUserIdByEmail(profile, email);
  },

  clearAll() {
    cache.users = {};
    save();
  },

  clearProfile(profile) {
    delete cache.users[profile];
    save();
  },

  // Méthodes par email
  async getValidTokenByEmail(profile, email) {
    const list = cache.users[profile] ?? [];
    const user = list.find(u => u.email === email);
    if (user && !isExpired(user)) {
      return user.token;
    }
    return null;
  },

  getUserIdByEmail(profile, email) {
    const list = cache.users[profile] ?? [];
    const user = list.find(u => u.email === email);
    return user?.userId;
  },

  getUserConfigByEmail(profile, email) {
    const list = cache.users[profile] ?? [];
    const user = list.find(u => u.email === email);
    if (user && user.email && user.password) {
      return {
        email: user.email,
        password: user.password
      };
    }
    return null;
  },

  async setTokenByEmail(profile, email, token, userId = null) {
    cache.users[profile] ??= [];
    const index = cache.users[profile].findIndex(u => u.email === email);
    
    if (index >= 0) {
      // Mettre à jour l'utilisateur existant
      const existingUser = cache.users[profile][index];
      cache.users[profile][index] = {
        email,
        password: existingUser.password,
        token,
        userId,
        savedAt: Date.now()
      };
    } else {
      // Ajouter un nouvel utilisateur (sans password, car on ne l'a pas)
      cache.users[profile].push({
        email,
        token,
        userId,
        savedAt: Date.now()
      });
    }
    save();
  },

  // Debug
  getCache() {
    return cache;
  }
};