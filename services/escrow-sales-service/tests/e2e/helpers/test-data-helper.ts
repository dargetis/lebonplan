/**
 * Test Data Helper for E2E Tests
 * 
 * Manages test data creation, cleanup, and cross-service data consistency
 */

import * as request from 'supertest';
import { SERVICE_URLS } from './service-urls';
import { TestUser, AuthHelper } from './auth-helper';

export interface TestAnnouncement {
  id: string;
  title: string;
  description: string;
  price: number;
  sellerId: string;
  category: string;
  location: string;
}

export interface TestCart {
  cartId: string;
  buyerId: string;
  items: TestCartItem[];
  totalAmount: number;
  totalItems: number;
}

export interface TestCartItem {
  itemId: string;
  announceId: string;
  quantity: number;
  unitPrice: number;
  couponId?: string;
}

export interface TestNegotiation {
  negotiationId: string;
  conversationId: string;
  announceId: string;
  proposedPrice: number;
  status: string;
}

export interface TestCoupon {
  couponId: string;
  code: string;
  negotiationId: string;
  finalPrice: number;
  discountPercentage: number;
}

export class TestDataHelper {
  private static announcements: TestAnnouncement[] = [];
  private static carts: TestCart[] = [];
  private static negotiations: TestNegotiation[] = [];
  private static coupons: TestCoupon[] = [];

  /**
   * Create test announcement via announcements-service
   */
  static async createTestAnnouncement(seller: TestUser, overrides?: Partial<TestAnnouncement>): Promise<TestAnnouncement> {
    const timestamp = Date.now();
    const announcementData = {
      title: `E2E Test Product ${timestamp}`,
      description: `Test product for e2e testing - ${timestamp}`,
      price: 15000000, // 150,000 FCFA in centimes
      category: 'electronics',
      location: 'Dakar, Senegal',
      images: [],
      tags: ['e2e', 'test'],
      ...overrides,
    };

    try {
      const response = await request(SERVICE_URLS.announcements)
        .post('/v1/announcements')
        .set(AuthHelper.getAuthHeader(seller))
        .send(announcementData)
        .timeout(10000);

      if (response.status !== 201) {
        throw new Error(`Failed to create announcement: ${response.status} - ${JSON.stringify(response.body)}`);
      }

      const announcement: TestAnnouncement = {
        id: response.body.announceId || response.body.id,
        title: announcementData.title,
        description: announcementData.description,
        price: announcementData.price,
        sellerId: seller.id,
        category: announcementData.category,
        location: announcementData.location,
      };

      this.announcements.push(announcement);
      console.log(`📢 Created test announcement: ${announcement.title} (${announcement.id})`);
      
      return announcement;
    } catch (error) {
      console.error(`❌ Failed to create announcement:`, error);
      throw error;
    }
  }

  /**
   * Create multiple announcements for multi-seller scenarios
   */
  static async createMultiSellerAnnouncements(sellers: TestUser[]): Promise<TestAnnouncement[]> {
    console.log(`📢 Creating announcements for ${sellers.length} sellers...`);
    
    const announcements = await Promise.all(
      sellers.map(async (seller, index) => {
        return this.createTestAnnouncement(seller, {
          title: `Multi-Seller Product ${index + 1}`,
          price: (10 + index * 2) * 1000000, // 100k, 120k, 140k FCFA
          category: index % 2 === 0 ? 'electronics' : 'clothing',
        });
      })
    );

    console.log('✅ Multi-seller announcements created');
    return announcements;
  }

  /**
   * Start conversation via escrow-sales-service
   */
  static async startConversation(buyer: TestUser, seller: TestUser): Promise<string> {
    try {
      const response = await request(SERVICE_URLS.escrow)
        .post('/v1/conversations')
        .set(AuthHelper.getAuthHeader(buyer))
        .send({
          buyerId: buyer.id,
          sellerId: seller.id,
        })
        .timeout(10000);

      if (response.status !== 201) {
        throw new Error(`Failed to start conversation: ${response.status} - ${JSON.stringify(response.body)}`);
      }

      const conversationId = response.body.conversationId;
      console.log(`💬 Started conversation: ${conversationId}`);
      
      return conversationId;
    } catch (error) {
      console.error(`❌ Failed to start conversation:`, error);
      throw error;
    }
  }

  /**
   * Start negotiation for announcement
   */
  static async startNegotiation(
    buyer: TestUser,
    announcement: TestAnnouncement,
    proposedPrice?: number
  ): Promise<TestNegotiation> {
    try {
      const response = await request(SERVICE_URLS.escrow)
        .post('/v1/negotiations')
        .set(AuthHelper.getAuthHeader(buyer))
        .send({
          buyerId: buyer.id,
          announceId: announcement.id,
          proposedPrice: proposedPrice || Math.floor(announcement.price * 0.8), // 20% discount
        })
        .timeout(10000);

      if (response.status !== 201) {
        throw new Error(`Failed to start negotiation: ${response.status} - ${JSON.stringify(response.body)}`);
      }

      const negotiation: TestNegotiation = {
        negotiationId: response.body.negotiationId,
        conversationId: response.body.conversationId,
        announceId: announcement.id,
        proposedPrice: response.body.proposedPrice,
        status: response.body.status,
      };

      this.negotiations.push(negotiation);
      console.log(`🤝 Started negotiation: ${negotiation.negotiationId}`);
      
      return negotiation;
    } catch (error) {
      console.error(`❌ Failed to start negotiation:`, error);
      throw error;
    }
  }

  /**
   * Create negotiation coupon
   */
  static async createCoupon(
    seller: TestUser,
    negotiation: TestNegotiation,
    finalPrice?: number
  ): Promise<TestCoupon> {
    try {
      const response = await request(SERVICE_URLS.escrow)
        .post(`/v1/negotiations/${negotiation.negotiationId}/coupons`)
        .set(AuthHelper.getAuthHeader(seller))
        .send({
          negotiationId: negotiation.negotiationId,
          sellerId: seller.id,
          finalPrice: finalPrice || negotiation.proposedPrice,
        })
        .timeout(10000);

      if (response.status !== 201) {
        throw new Error(`Failed to create coupon: ${response.status} - ${JSON.stringify(response.body)}`);
      }

      const coupon: TestCoupon = {
        couponId: response.body.couponId,
        code: response.body.code,
        negotiationId: negotiation.negotiationId,
        finalPrice: response.body.finalPrice,
        discountPercentage: response.body.discountPercentage,
      };

      this.coupons.push(coupon);
      console.log(`🎫 Created coupon: ${coupon.code} (${coupon.discountPercentage}% off)`);
      
      return coupon;
    } catch (error) {
      console.error(`❌ Failed to create coupon:`, error);
      throw error;
    }
  }

  /**
   * Add item to cart
   */
  static async addToCart(
    buyer: TestUser,
    announcement: TestAnnouncement,
    coupon?: TestCoupon,
    quantity: number = 1
  ): Promise<TestCartItem> {
    try {
      const response = await request(SERVICE_URLS.escrow)
        .post('/v1/carts/items')
        .set(AuthHelper.getAuthHeader(buyer))
        .send({
          buyerId: buyer.id,
          announceId: announcement.id,
          quantity: quantity,
          ...(coupon && { couponId: coupon.couponId }),
        })
        .timeout(10000);

      if (response.status !== 201) {
        throw new Error(`Failed to add to cart: ${response.status} - ${JSON.stringify(response.body)}`);
      }

      const cartItem: TestCartItem = {
        itemId: response.body.itemId,
        announceId: announcement.id,
        quantity: quantity,
        unitPrice: coupon ? coupon.finalPrice : announcement.price,
        couponId: coupon?.couponId,
      };

      console.log(`🛒 Added to cart: ${announcement.title}${coupon ? ` (with coupon ${coupon.code})` : ''}`);
      
      return cartItem;
    } catch (error) {
      console.error(`❌ Failed to add to cart:`, error);
      throw error;
    }
  }

  /**
   * Get user's cart
   */
  static async getCart(buyer: TestUser): Promise<TestCart> {
    try {
      const response = await request(SERVICE_URLS.escrow)
        .get('/v1/carts/my')
        .set(AuthHelper.getAuthHeader(buyer))
        .timeout(10000);

      if (response.status !== 200) {
        throw new Error(`Failed to get cart: ${response.status} - ${JSON.stringify(response.body)}`);
      }

      const cart: TestCart = {
        cartId: response.body.cartId,
        buyerId: buyer.id,
        items: response.body.items || [],
        totalAmount: response.body.totalAmount,
        totalItems: response.body.totalItems,
      };

      console.log(`🛒 Retrieved cart: ${cart.totalItems} items, ${cart.totalAmount / 100} FCFA`);
      
      return cart;
    } catch (error) {
      console.error(`❌ Failed to get cart:`, error);
      throw error;
    }
  }

  /**
   * Create complete shopping scenario data
   */
  static async createShoppingScenario(): Promise<{
    buyer: TestUser;
    seller: TestUser;
    announcement: TestAnnouncement;
    negotiation: TestNegotiation;
    coupon: TestCoupon;
  }> {
    console.log('🛍️ Creating complete shopping scenario...');
    
    const buyer = await AuthHelper.createAuthenticatedUser('buyer');
    const seller = await AuthHelper.createAuthenticatedUser('seller');
    const announcement = await this.createTestAnnouncement(seller);
    const negotiation = await this.startNegotiation(buyer, announcement);
    const coupon = await this.createCoupon(seller, negotiation);

    console.log('✅ Shopping scenario created successfully');
    return { buyer, seller, announcement, negotiation, coupon };
  }

  /**
   * Create multi-seller cart scenario
   */
  static async createMultiSellerCartScenario(): Promise<{
    buyer: TestUser;
    sellers: TestUser[];
    announcements: TestAnnouncement[];
    negotiations: TestNegotiation[];
    coupons: TestCoupon[];
  }> {
    console.log('🏪 Creating multi-seller cart scenario...');
    
    const buyer = await AuthHelper.createAuthenticatedUser('buyer');
    const sellers = await Promise.all([
      AuthHelper.createAuthenticatedUser('seller'),
      AuthHelper.createAuthenticatedUser('seller'),
    ]);
    
    const announcements = await this.createMultiSellerAnnouncements(sellers);
    
    const negotiations = await Promise.all(
      announcements.map(announcement => 
        this.startNegotiation(buyer, announcement)
      )
    );
    
    const coupons = await Promise.all(
      negotiations.map((negotiation, index) => 
        this.createCoupon(sellers[index], negotiation)
      )
    );

    console.log('✅ Multi-seller cart scenario created successfully');
    return { buyer, sellers, announcements, negotiations, coupons };
  }

  /**
   * Cleanup all created test data
   */
  static async cleanup(): Promise<void> {
    console.log(`🧹 Cleaning up test data...`);
    
    // Note: Most cleanup is handled by foreign key constraints
    // and service-specific cleanup procedures
    
    this.announcements = [];
    this.carts = [];
    this.negotiations = [];
    this.coupons = [];
    
    console.log('✅ Test data cleanup completed');
  }

  /**
   * Get all created data (for debugging)
   */
  static getCreatedData() {
    return {
      announcements: [...this.announcements],
      carts: [...this.carts],
      negotiations: [...this.negotiations],
      coupons: [...this.coupons],
    };
  }
}