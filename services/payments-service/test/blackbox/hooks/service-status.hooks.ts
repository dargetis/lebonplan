import { Before, After } from '@cucumber/cucumber';

Before({ tags: '@service-status' }, async function () {
  console.log('💊 Setting up service status test environment...');
  
  // Variables dynamiques pour les tests de statut de service
  this.testData = {
    ...this.testData,
    timestamp: Date.now().toString(),
    originalProviderStates: {}
  };
  
  // Stocker les états originaux des providers pour restauration
  try {
    const healthResponse = await this.request.get('/health');
    if (healthResponse.status === 200 || healthResponse.status === 503) {
      this.testData.originalProviderStates = {
        orange_payment_enabled: healthResponse.body.providers?.find(p => p.name === 'orange_payment')?.enabled,
        orange_cashout_enabled: healthResponse.body.providers?.find(p => p.name === 'orange_cashout')?.enabled,
        mtn_payment_enabled: healthResponse.body.providers?.find(p => p.name === 'mtn_payment')?.enabled,
        mtn_cashout_enabled: healthResponse.body.providers?.find(p => p.name === 'mtn_cashout')?.enabled
      };
      
      console.log('📊 Original provider states captured:', this.testData.originalProviderStates);
    }
  } catch (error) {
    console.warn('⚠️ Could not capture original provider states:', error.message);
  }
  
  console.log('✅ Service status test data initialized');
});

Before({ tags: '@health-check-default' }, async function () {
  console.log('🏥 Health check default configuration test setup');
  // S'assurer que nous avons la configuration par défaut
  // Orange activé, MTN désactivé
});

Before({ tags: '@provider-configuration-change' }, async function () {
  console.log('⚙️ Provider configuration change test setup');
  this.testData.configChanges = [];
});

Before({ tags: '@all-providers-disabled' }, async function () {
  console.log('🚫 All providers disabled test setup');
  // Ce test va désactiver tous les providers, préparation du nettoyage
  this.testData.needsProviderRestore = true;
});

After({ tags: '@service-status' }, async function () {
  console.log('🧹 Cleaning up service status test data...');
  
  // Restaurer les états originaux des providers si nécessaire
  if (this.testData.needsProviderRestore && this.testData.originalProviderStates) {
    console.log('🔄 Restoring original provider states...');
    
    for (const [key, value] of Object.entries(this.testData.originalProviderStates)) {
      if (value !== undefined && value !== null) {
        try {
          await this.request
            .post(`/settings/${key}`)
            .send({
              key: key,
              value: value.toString(),
              category: 'service_status',
              description: 'Restored after test'
            });
          
          console.log(`✅ Restored ${key} to ${value}`);
        } catch (error) {
          console.warn(`⚠️ Could not restore ${key}:`, error.message);
        }
      }
    }
  }
  
  // Nettoyage des variables de test
  if (this.testData) {
    delete this.testData.originalProviderStates;
    delete this.testData.configChanges;
    delete this.testData.needsProviderRestore;
  }
  
  console.log('✅ Service status cleanup completed');
});

After({ tags: '@provider-configuration-change' }, async function () {
  console.log('🔄 Cleaning up provider configuration changes...');
  
  // Restaurer les configurations modifiées pendant le test
  if (this.testData.configChanges && this.testData.configChanges.length > 0) {
    for (const change of this.testData.configChanges) {
      try {
        const originalValue = this.testData.originalProviderStates[change.key];
        if (originalValue !== undefined && originalValue !== null) {
          await this.request
            .post(`/settings/${change.key}`)
            .send({
              key: change.key,
              value: originalValue.toString(),
              category: 'service_status',
              description: 'Restored original value'
            });
        }
      } catch (error) {
        console.warn(`⚠️ Could not restore configuration ${change.key}:`, error.message);
      }
    }
  }
});

// Hook spécialisé pour s'assurer que le service est disponible avant les tests
Before({ tags: '@service-status' }, async function () {
  let retries = 3;
  let serviceReady = false;
  
  while (retries > 0 && !serviceReady) {
    try {
      const response = await this.request.get('/health');
      if (response.status === 200 || response.status === 503) {
        serviceReady = true;
        console.log('✅ Payments service is ready for status tests');
      }
    } catch (error) {
      retries--;
      if (retries > 0) {
        console.log(`⏳ Service not ready, retrying... (${retries} attempts left)`);
        await new Promise(resolve => setTimeout(resolve, 1000));
      } else {
        throw new Error(`Service not available after retries: ${error.message}`);
      }
    }
  }
});