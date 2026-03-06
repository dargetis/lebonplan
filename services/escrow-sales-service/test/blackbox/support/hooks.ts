import { Before, After, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { PrismaClient } from '@generated/prisma';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

// Set default timeout for all steps
setDefaultTimeout(30000);

let prisma: PrismaClient;
let prismaPool: Pool;

BeforeAll(async function () {
  console.log('🔧 Initializing test database connection...');

  // Use PostgreSQL test database
  const databaseUrl =
    process.env.POSTGRES_DATABASE_URL || 'postgresql://lebonplan:lebonplan@127.0.0.1:5432/lebonplan_escrow?schema=public';

  prismaPool = new Pool({ connectionString: databaseUrl });
  const adapter = new PrismaPg(prismaPool);

  prisma = new PrismaClient({
    adapter,
  });

  // Test the connection
  try {
    await prisma.$connect();
    console.log('✅ Test SQLite database connected successfully');
    console.log('📄 Database URL:', databaseUrl);
  } catch (error) {
    console.error('❌ Failed to connect to test SQLite database:', error);
    throw error;
  }
});

AfterAll(async function () {
  console.log('🔧 Closing test database connection...');
  if (prisma) {
    await prisma.$disconnect();
    console.log('✅ Test database disconnected');
  }
  if (prismaPool) {
    await prismaPool.end();
  }
});

// Utility function to avoid code duplication
async function cleanupConversationData() {
  try {
    // Delete all messages first (due to foreign key constraints)
    await prisma.message.deleteMany({});

    // Delete all conversations to ensure clean test isolation
    await prisma.conversation.deleteMany({});

    console.log('✅ Conversation data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up conversation data:', error);
    // Don't throw - let the test continue but warn
  }
}

// Cart cleanup function
async function cleanupCartData() {
  try {
    // Delete all cart items first (due to foreign key constraints)
    await prisma.cartItem.deleteMany({});

    // Delete all carts to ensure clean test isolation
    await prisma.cart.deleteMany({});

    console.log('✅ Cart data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up cart data:', error);
    // Don't throw - let the test continue but warn
  }
}

// Clean up before archive-specific tests
Before({ tags: '@archive' }, async function () {
  console.log('🧹 Cleaning up conversations before archive test...');
  await cleanupConversationData();
});

// Clean up before critical tests that need clean state
Before({ tags: '@critical' }, async function () {
  console.log('🧹 Cleaning up conversation data before critical test...');
  await cleanupConversationData();
  // Note: Cart cleanup is handled separately by '@cart and @critical' hook
});

// Clean up before conversation-related tests
Before({ tags: '@conversation' }, async function () {
  console.log('🧹 Cleaning up conversation data before test...');
  await cleanupConversationData();
});

// Clean up before get-conversations tests specifically
Before({ tags: '@get-conversations' }, async function () {
  console.log('🧹 Cleaning up conversations before get-conversations test...');
  await cleanupConversationData();
});

// Clean up before cart-related tests (only for setup-heavy scenarios)
Before({ tags: '@cart and @critical' }, async function () {
  console.log('🧹 Cleaning up cart data before critical cart test...');
  await cleanupCartData();
});

// Clean up before edge case tests that use negotiations and coupons
Before({ tags: '@edge-case' }, async function () {
  console.log('🧹 Cleaning up for edge case test...');

  try {
    // Clean up negotiations and related data
    await prisma.negotiationCoupon.deleteMany({});
    await prisma.messageNegotiation.deleteMany({});
    await prisma.messageCoupon.deleteMany({});
    await prisma.negotiation.deleteMany({});

    // Clean up cart data
    await prisma.cartItem.deleteMany({});
    await prisma.cart.deleteMany({});

    console.log('✅ Edge case test cleanup completed');
  } catch (error) {
    console.error('❌ Failed to perform edge case cleanup:', error);
  }
});

// Clean up before order tests
Before({ tags: '@order' }, async function () {
  console.log('🧹 Cleaning up for order test...');

  try {
    // Clean up order data
    await prisma.orderItem.deleteMany({});
    await prisma.order.deleteMany({});

    // Clean up cart data for fresh setup
    await prisma.cartItem.deleteMany({});
    await prisma.cart.deleteMany({});

    console.log('✅ Order test cleanup completed');
  } catch (error) {
    console.error('❌ Failed to perform order cleanup:', error);
  }
});

// Clean up before integration tests that may have complex interdependencies
Before({ tags: '@integration' }, async function () {
  console.log('🧹 Comprehensive cleanup before integration test...');

  try {
    // Clean conversation data
    await cleanupConversationData();

    // Clean up negotiations and related data
    await prisma.negotiationCoupon.deleteMany({});
    await prisma.messageNegotiation.deleteMany({});
    await prisma.messageCoupon.deleteMany({});
    await prisma.negotiation.deleteMany({});

    // Clean up cart data
    await prisma.cartItem.deleteMany({});
    await prisma.cart.deleteMany({});

    // Clean up order data
    await prisma.orderItem.deleteMany({});
    await prisma.order.deleteMany({});

    // Clean up escrow data
    await prisma.escrow.deleteMany({});

    console.log('✅ Comprehensive integration test cleanup completed');
  } catch (error) {
    console.error('❌ Failed to perform comprehensive cleanup:', error);
  }
});

// Clean up after each scenario to ensure test isolation
After(async function (scenario) {
  // Only clean up after multi-message test scenarios to prevent accumulation
  const isMultiMessageTest = scenario.pickle?.tags?.some(tag =>
    ['@exchange', '@pagination', '@ordering', '@message-count'].includes(tag.name)
  );

  if (isMultiMessageTest) {
    try {
      await cleanupConversationData();
      console.log('🧹 Post-scenario cleanup completed for multi-message test');
    } catch (error) {
      console.error('❌ Failed to clean up after scenario:', error);
    }
  }

  // Log debug info for failed scenarios
  if (scenario.result?.status === 'FAILED') {
    console.log(`❌ Scenario failed: ${scenario.pickle?.name}`);
    // Optionally log database state for debugging
    try {
      const conversations = await prisma.conversation.findMany({
        select: {
          id: true,
          buyerId: true,
          sellerId: true,
          archivedByBuyer: true,
          archivedBySeller: true,
        },
      });
      console.log('📊 Current conversation states:', conversations);
    } catch (error) {
      console.log('ℹ️ Could not fetch conversation states for debugging');
    }
  }
});

// Export prisma instance for use in step definitions if needed
export { prisma };
