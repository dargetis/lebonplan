import { Before, After, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';

setDefaultTimeout(30000);

BeforeAll(async function () {
  console.log('🔧 Initializing payments service tests...');
});

AfterAll(async function () {
  console.log('🔧 Cleaning up payments service tests...');
});

Before({ tags: '@critical' }, async function () {
  console.log('🧹 Cleaning up before critical payments test...');
});

After(async function (scenario) {
  if (scenario.result?.status === 'FAILED') {
    console.log(`❌ Payments scenario failed: ${scenario.pickle?.name}`);
  }
});