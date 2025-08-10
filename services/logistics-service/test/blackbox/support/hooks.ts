import { Before, After, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';

setDefaultTimeout(30000);

BeforeAll(async function () {
  console.log('🔧 Initializing logistics service tests...');
});

AfterAll(async function () {
  console.log('🔧 Cleaning up logistics service tests...');
});

Before({ tags: '@critical' }, async function () {
  console.log('🧹 Cleaning up before critical logistics test...');
});

After(async function (scenario) {
  if (scenario.result?.status === 'FAILED') {
    console.log(`❌ Logistics scenario failed: ${scenario.pickle?.name}`);
  }
});