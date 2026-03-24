# @lebonplan/shared-http

Package HTTP partagé pour les appels sortants LeBonPlan.

## Objectif
- mutualiser timeout, retry et circuit breaker
- rester agnostique de NestJS
- laisser chaque service injecter son propre logger
- fournir un breaker mémoire locale par instance de client

## Stack
- `axios`
- `axios-retry`
- `opossum`

## Règles d'usage
- `shared-http` ne décide jamais d'un fallback métier
- chaque cible logique réutilise une instance de client stable pour conserver l'état du breaker
- les services Nest fournissent leur logger `@lebonplan/shared-logging`
- les packages non-Nest peuvent l'utiliser directement

## Exemple
```ts
const client = createSharedHttpClient({
  serviceName: 'announcements-service',
  baseUrl: 'http://payments-service:3006',
  timeoutMs: 10000,
  retry: { retries: 2, baseDelayMs: 300 },
  breaker: {
    enabled: true,
    errorThresholdPercentage: 50,
    resetTimeoutMs: 15000,
  },
  logger,
});

const data = await client.post('/pricing/resolve', body);
```
