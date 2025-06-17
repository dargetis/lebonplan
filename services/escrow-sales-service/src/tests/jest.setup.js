// Configuration globale pour les tests E2E
global.console = {
    ...console,
    log: jest.fn((...args) => {
        // Permettre les console.log dans les tests E2E
        if (process.env.NODE_ENV !== 'test-silent') {
            console.info(...args);
        }
    })
};