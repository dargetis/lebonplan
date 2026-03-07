const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { DEFAULT_GATEWAY_PORT, DEFAULT_SERVICE_TARGETS, API_URL_PREFIX } = require('./config');
const { version } = require('./package.json');

const app = express();
const port = Number(process.env.DEV_GATEWAY_PORT || DEFAULT_GATEWAY_PORT);
const gatewayBaseUrl = (process.env.DEV_GATEWAY_BASE_URL || `http://localhost:${port}`).replace(/\/+$/, '');

app.disable('x-powered-by');

app.get('/', (_req, res) => {
  const now = new Date().toISOString();
  const healthEndpoint = '/health';

  res.json({
    id: 'dev-gateway',
    name: 'Dev Gateway',
    description: 'Passerelle locale de développement pour uniformiser les URLs des services.',
    health: healthEndpoint,
    version,
    date: now,
    url: gatewayBaseUrl,
    service: 'dev-gateway',
    serviceName: 'Dev Gateway',
    serverDate: now,
    serviceUrl: gatewayBaseUrl,
    healthEndpoint,
    docsEndpoint: null,
  });
});

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'dev-gateway',
    port,
    apiUrlPrefix: API_URL_PREFIX,
    targets: DEFAULT_SERVICE_TARGETS.map(({ name, inboundPrefix, target }) => ({
      name,
      inboundPrefix,
      gatewayUrl: `${gatewayBaseUrl}${inboundPrefix}`,
      target,
    })),
  });
});

for (const route of DEFAULT_SERVICE_TARGETS) {
  app.use(
    route.inboundPrefix,
    createProxyMiddleware({
      target: route.target,
      changeOrigin: true,
      ws: true,
      xfwd: true,
      secure: false,
      pathRewrite: route.stripPrefix
        ? (path) => path.replace(new RegExp(`^${route.inboundPrefix}`), '')
        : undefined,
      on: {
        proxyReq(_proxyReq, req) {
          console.log(
            `[DEV-GATEWAY] ${req.method} ${req.originalUrl} -> ${route.target}`,
          );
        },
        error(error, req, res) {
          console.error(
            `[DEV-GATEWAY] ${req.method} ${req.originalUrl} failed for ${route.name}:`,
            error.message,
          );

          if (!res.headersSent) {
            res.writeHead(502, { 'Content-Type': 'application/json' });
          }

          res.end(
            JSON.stringify({
              message: `Target service unavailable: ${route.name}`,
              target: route.target,
            }),
          );
        },
      },
    }),
  );
}

app.use((_req, res) => {
  res.status(404).json({
    message: 'No dev gateway route matched the request.',
  });
});

app.listen(port, () => {
  console.log(`[DEV-GATEWAY] listening on http://localhost:${port}`);
  for (const route of DEFAULT_SERVICE_TARGETS) {
    console.log(
      `[DEV-GATEWAY] ${route.inboundPrefix} -> ${route.target}${route.stripPrefix ? ' (strip prefix)' : ''}`,
    );
  }
});
