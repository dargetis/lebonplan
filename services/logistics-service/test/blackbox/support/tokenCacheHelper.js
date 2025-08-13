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
    
    const existingUser = cache.users[profile][index];
    cache.users[profile][index] = {
      email,
      password: existingUser?.password,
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
      token: cache.users[profile][index]?.token,
      userId: cache.users[profile][index]?.userId,
      savedAt: cache.users[profile][index]?.savedAt || Date.now()
    };
    save();
  },

  parseUserKey(userKey) {
    if (userKey.includes('@')) {
      if (userKey.includes('seller') || userKey.includes('vendeur')) {
        return { profile: 'seller', email: userKey };
      } else if (userKey.includes('buyer') || userKey.includes('acheteur')) {
        return { profile: 'buyer', email: userKey };
      } else if (userKey.includes('transporter')) {
        return { profile: 'transporter', email: userKey };
      } else if (userKey.includes('relay_point_representative')) {
        return { profile: 'relay_point_representative', email: userKey };
      } else if (userKey.includes('admin')) {
        return { profile: 'admin', email: userKey };
      } else {
        // Search across all available profiles
        for (const profile of ['seller', 'buyer', 'transporter', 'relay_point_representative', 'admin']) {
          const list = cache.users[profile] ?? [];
          if (list.find(u => u.email === userKey)) {
            return { profile, email: userKey };
          }
        }
        throw new Error(`Cannot determine profile for email: ${userKey}`);
      }
    }
    
    // Support shorthand notation: buyer1, seller2, transporter1, relay_point_representative1, etc.
    if (userKey.match(/^(buyer|seller|transporter|relay_point_representative|admin)\d*$/)) {
      const profile = userKey.replace(/\d+$/, '');
      const email = userKey + '@lebonplan.cm';
      return { profile, email };
    }
    
    throw new Error(`Invalid user key format: ${userKey}. Use 'buyer1', 'seller2', 'transporter1', 'relay_point_representative1', or 'email@domain.com'`);
  },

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
      const existingUser = cache.users[profile][index];
      cache.users[profile][index] = {
        email,
        password: existingUser.password,
        token,
        userId,
        savedAt: Date.now()
      };
    } else {
      cache.users[profile].push({
        email,
        token,
        userId,
        savedAt: Date.now()
      });
    }
    save();
  },

  getCache() {
    return cache;
  }
};