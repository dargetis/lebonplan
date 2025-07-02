import { Before, After, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { PrismaClient } from '../../../generated/prisma';

let prisma: PrismaClient;

BeforeAll(async function () {
  console.log('🔧 Initializing test database connection...');

  // Use the same SQLite database configuration as the main app
  const databaseUrl =
    process.env.SQLITE_DATABASE_URL || 'file:./escrow-sales-test.db';

  prisma = new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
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
});

// Utility function to avoid code duplication
async function cleanupConversationData() {
  try {
    // Reset all conversations to non-archived state
    await prisma.conversation.updateMany({
      data: {
        archivedByBuyer: false,
        archivedBySeller: false,
        archivedAt: null,
      },
    });

    // Clean up any test messages that might interfere
    await prisma.message.deleteMany({
      where: {
        content: {
          contains: 'test',
        },
      },
    });

    console.log('✅ Conversation data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up conversation data:', error);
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
  console.log('🧹 Cleaning up data before critical test...');
  await cleanupConversationData();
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

// Optional: Clean up after each scenario
After(async function (scenario) {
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
