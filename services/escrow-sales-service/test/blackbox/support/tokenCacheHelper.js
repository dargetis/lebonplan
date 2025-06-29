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