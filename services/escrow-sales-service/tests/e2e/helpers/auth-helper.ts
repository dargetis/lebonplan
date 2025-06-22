/**
 * Authentication Helper for Multi-Service E2E Tests
 * 
 * Handles user creation, JWT token management, and authentication
 * across all microservices (users, announcements, notifications, escrow)
 */

import * as request from 'supertest';
import { SERVICE_URLS } from './service-urls';

export interface TestUser {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'buyer' | 'seller' | 'admin';
  token?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class AuthHelper {
  private static userCounter = 0;
  private static createdUsers: TestUser[] = [];

  /**
   * Create a test user via users-service
   */
  static async createTestUser(role: 'buyer' | 'seller' | 'admin' = 'buyer'): Promise<TestUser> {
    this.userCounter++;
    const timestamp = Date.now();
    
    const userData = {
      email: `e2e_${role}_${this.userCounter}_${timestamp}@test.com`,
      password: 'TestPassword123!',
      firstName: `TestUser${this.userCounter}`,
      lastName: role.charAt(0).toUpperCase() + role.slice(1),
      role: role,
      phone: `+33700000${String(this.userCounter).padStart(3, '0')}`,
    };

    try {
      const response = await request(SERVICE_URLS.users)
        .post('/v1/users/register')
        .send(userData)
        .timeout(10000);

      if (response.status !== 201) {
        throw new Error(`Failed to create user: ${response.status} - ${JSON.stringify(response.body)}`);
      }

      const user: TestUser = {
        id: response.body.userId || response.body.id,
        email: userData.email,
        password: userData.password,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: role,
      };

      this.createdUsers.push(user);
      console.log(`✅ Created test user: ${user.email} (${user.role})`);
      
      return user;
    } catch (error) {
      console.error(`❌ Failed to create test user:`, error);
      throw error;
    }
  }

  /**
   * Authenticate user and get JWT tokens
   */
  static async authenticateUser(user: TestUser): Promise<AuthTokens> {
    try {
      const response = await request(SERVICE_URLS.users)
        .post('/v1/auth/login')
        .send({
          email: user.email,
          password: user.password,
        })
        .timeout(10000);

      if (response.status !== 200) {
        throw new Error(`Authentication failed: ${response.status} - ${JSON.stringify(response.body)}`);
      }

      const tokens: AuthTokens = {
        accessToken: response.body.accessToken || response.body.token,
        refreshToken: response.body.refreshToken,
        expiresIn: response.body.expiresIn || 3600,
      };

      user.token = tokens.accessToken;
      console.log(`🔐 Authenticated user: ${user.email}`);
      
      return tokens;
    } catch (error) {
      console.error(`❌ Failed to authenticate user ${user.email}:`, error);
      throw error;
    }
  }

  /**
   * Create and authenticate a user in one step
   */
  static async createAuthenticatedUser(role: 'buyer' | 'seller' | 'admin' = 'buyer'): Promise<TestUser> {
    const user = await this.createTestUser(role);
    await this.authenticateUser(user);
    return user;
  }

  /**
   * Create multiple users for complex scenarios
   */
  static async createUserSet(): Promise<{
    buyer1: TestUser;
    buyer2: TestUser;
    seller1: TestUser;
    seller2: TestUser;
    admin: TestUser;
  }> {
    console.log('🏭 Creating complete user set for e2e tests...');
    
    const [buyer1, buyer2, seller1, seller2, admin] = await Promise.all([
      this.createAuthenticatedUser('buyer'),
      this.createAuthenticatedUser('buyer'),
      this.createAuthenticatedUser('seller'),
      this.createAuthenticatedUser('seller'),
      this.createAuthenticatedUser('admin'),
    ]);

    console.log('✅ User set created successfully');
    return { buyer1, buyer2, seller1, seller2, admin };
  }

  /**
   * Get authorization header for requests
   */
  static getAuthHeader(user: TestUser): Record<string, string> {
    if (!user.token) {
      throw new Error(`User ${user.email} is not authenticated`);
    }
    
    return {
      'Authorization': `Bearer ${user.token}`,
    };
  }

  /**
   * Validate token across all services
   */
  static async validateTokenAcrossServices(user: TestUser): Promise<boolean> {
    const services = [
      { name: 'escrow', url: SERVICE_URLS.escrow, endpoint: '/v1/health' },
      { name: 'users', url: SERVICE_URLS.users, endpoint: '/v1/users/profile' },
      { name: 'announcements', url: SERVICE_URLS.announcements, endpoint: '/v1/health' },
    ];

    const results = await Promise.allSettled(
      services.map(async (service) => {
        try {
          const response = await request(service.url)
            .get(service.endpoint)
            .set(this.getAuthHeader(user))
            .timeout(5000);
          
          return { service: service.name, success: response.status < 400 };
        } catch (error) {
          return { service: service.name, success: false, error };
        }
      })
    );

    const validationResults = results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return { service: services[index].name, success: false, error: result.reason };
      }
    });

    const allValid = validationResults.every(r => r.success);
    
    if (allValid) {
      console.log(`✅ Token valid across all services for ${user.email}`);
    } else {
      console.warn(`⚠️ Token validation issues for ${user.email}:`, 
        validationResults.filter(r => !r.success));
    }

    return allValid;
  }

  /**
   * Cleanup all created test users
   */
  static async cleanup(): Promise<void> {
    console.log(`🧹 Cleaning up ${this.createdUsers.length} test users...`);
    
    const cleanupPromises = this.createdUsers.map(async (user) => {
      try {
        if (user.token) {
          await request(SERVICE_URLS.users)
            .delete(`/v1/users/${user.id}`)
            .set(this.getAuthHeader(user))
            .timeout(5000);
        }
        console.log(`🗑️ Cleaned up user: ${user.email}`);
      } catch (error) {
        console.warn(`⚠️ Failed to cleanup user ${user.email}:`, error.message);
      }
    });

    await Promise.allSettled(cleanupPromises);
    this.createdUsers = [];
    this.userCounter = 0;
    console.log('✅ User cleanup completed');
  }

  /**
   * Get all created users (for debugging)
   */
  static getCreatedUsers(): TestUser[] {
    return [...this.createdUsers];
  }
}