import './style.css';
import { createIcons, icons } from 'lucide';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('#app container not found');
}

const API_ROOT = 'https://api.lebonplan.cm';
const OPEN_MODE_KEY = 'api-home-open-mode';
const THEME_KEY = 'api-home-theme';
const SEARCH_PARAM_KEY = 'q';
const REQUEST_TIMEOUT_MS = 5500;

type OpenMode = 'tab' | 'modal';
type AppTheme = 'light' | 'dark';

interface ServiceSeed {
  id: string;
  name: string;
  description: string;
  icon: string;
  pathPrefix: string;
  fallbackHealthPath: string;
  fallbackDocsPath: string | null;
  staticCard?: boolean;
}

interface ServiceCardData {
  id: string;
  name: string;
  description: string;
  icon: string;
  version: string;
  date: string;
  homeUrl: string;
  healthPath: string | null;
  healthUrl: string | null;
  docsPath: string | null;
  docsUrl: string | null;
  healthState: 'healthy' | 'degraded' | 'offline';
  error?: string;
}

interface ServiceHomePayload {
  id?: string;
  name?: string;
  description?: string;
  service?: string;
  serviceName?: string;
  version?: string;
  date?: string;
  serverDate?: string;
  url?: string;
  serviceUrl?: string;
  health?: string;
  healthEndpoint?: string;
  docs?: string;
  docsEndpoint?: string | null;
}

const SERVICE_SEEDS: ServiceSeed[] = [
  {
    id: 'api-home',
    name: 'API Home',
    description: 'Point d’entrée racine API et propriétaire de la configuration TLS.',
    icon: 'house',
    pathPrefix: '',
    fallbackHealthPath: '/health',
    fallbackDocsPath: null,
    staticCard: true,
  },
  {
    id: 'users-service',
    name: 'Users Service',
    description: 'Utilisateurs, auth, rôles et gestion des profils.',
    icon: 'users',
    pathPrefix: '/v1/users-service',
    fallbackHealthPath: '/health',
    fallbackDocsPath: '/docs',
  },
  {
    id: 'notifications-service',
    name: 'Notifications Service',
    description: 'Emails transactionnels, notifications et orchestration asynchrone.',
    icon: 'bell-ring',
    pathPrefix: '/v1/notifications-service',
    fallbackHealthPath: '/health',
    fallbackDocsPath: null,
  },
  {
    id: 'announcements-service',
    name: 'Announcements Service',
    description: 'Catalogue annonces, catégories, attributs et recherche.',
    icon: 'megaphone',
    pathPrefix: '/v1/announcements-service',
    fallbackHealthPath: '/health',
    fallbackDocsPath: '/docs',
  },
  {
    id: 'escrow-sales-service',
    name: 'Escrow Sales Service',
    description: 'Paniers, commandes séquestrées, négociation et conversation.',
    icon: 'shield-check',
    pathPrefix: '/v1/escrow-sales-service',
    fallbackHealthPath: '/status',
    fallbackDocsPath: '/docs',
  },
  {
    id: 'logistics-service',
    name: 'Logistics Service',
    description: 'Flux colis, livraisons, points relais et transporteurs.',
    icon: 'truck',
    pathPrefix: '/v1/logistics-service',
    fallbackHealthPath: '/status',
    fallbackDocsPath: '/docs',
  },
  {
    id: 'payments-service',
    name: 'Payments Service',
    description: 'Paiements mobiles, webhooks opérateurs et tarification.',
    icon: 'wallet-cards',
    pathPrefix: '/v1/payments-service',
    fallbackHealthPath: '/health',
    fallbackDocsPath: '/docs',
  },
];

const getEndpointUrl = (value: string | null | undefined): string | null => {
  if (!value) {
    return null;
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const normalized = value.startsWith('/') ? value : `/${value}`;
  return `${API_ROOT}${normalized}`;
};

const normalizePath = (value: string | null | undefined): string | null => {
  if (!value) {
    return null;
  }
  if (/^https?:\/\//i.test(value)) {
    return value;
  }
  return value.startsWith('/') ? value : `/${value}`;
};

const withTimeout = async (url: string, timeoutMs: number): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
  } finally {
    clearTimeout(timer);
  }
};

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'n/a';
  }
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

app.innerHTML = `
  <div class="grain-overlay min-h-screen">
    <main class="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-8">
      <header class="rounded-3xl border border-[var(--lp-panel-border)] bg-[var(--lp-panel-bg)] p-6 backdrop-blur-xl">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p class="inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-cyan-300/10 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-cyan-100">
            <i data-lucide="radar" class="size-3.5"></i>
            API HOME
          </p>
          <label class="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--lp-panel-border)] bg-[var(--lp-panel-bg)] px-3 py-2 text-xs">
            <i data-lucide="sun" class="size-4 text-amber-200"></i>
            <input id="themeToggle" type="checkbox" class="toggle toggle-sm toggle-primary" />
            <i data-lucide="moon" class="size-4 text-slate-200"></i>
          </label>
        </div>
        <h1 class="text-3xl font-black uppercase tracking-tight text-[var(--lp-text-primary)] sm:text-5xl">LeBonPlan API Constellation</h1>
        <p class="mt-3 max-w-3xl text-sm text-[var(--lp-text-muted)] sm:text-base">
          Catalogue temps réel des services exposés sous <code class="rounded bg-base-100/20 px-1 py-0.5">api.lebonplan.cm</code>.
          Chaque carte est alimentée par le JSON d’accueil du service (fetch réel), avec accès direct Home / Health / Docs.
        </p>
      </header>

      <section class="rounded-3xl border border-[var(--lp-panel-border)] bg-[var(--lp-panel-bg)] p-6 backdrop-blur-xl">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1">
            <p class="text-sm uppercase tracking-[0.12em] text-[var(--lp-text-primary)]">Mode d’ouverture des liens</p>
            <p class="text-xs text-[var(--lp-text-muted)]">Bascule globale appliquée aux actions Home / Health / Docs sur toutes les cartes.</p>
          </div>

          <label class="inline-flex cursor-pointer items-center gap-3 rounded-xl border border-white/20 bg-base-100/15 px-4 py-2">
            <span class="text-sm font-semibold text-[var(--lp-text-primary)]">Nouvel onglet</span>
            <input id="openModeToggle" type="checkbox" class="toggle toggle-primary" />
            <span class="text-sm font-semibold text-[var(--lp-text-primary)]">Modale navigateur</span>
          </label>
        </div>
        <div class="mt-4">
          <input
            id="serviceSearch"
            type="search"
            placeholder="Filtrer par nom de service..."
            class="input input-bordered w-full bg-[var(--lp-panel-bg)] text-[var(--lp-text-primary)]"
          />
        </div>
      </section>

      <section>
        <div id="serviceGrid" class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"></div>
      </section>
    </main>
  </div>

  <dialog id="browserModal" class="modal">
    <div class="modal-box h-[calc(100vh-20px)] w-[calc(100vw-20px)] max-w-none overflow-hidden rounded-2xl border border-white/20 bg-base-200 p-2 shadow-2xl">
      <div class="mockup-browser h-full border border-base-300/70 bg-base-100">
        <div class="mockup-browser-toolbar pr-2">
          <div id="browserAddress" class="input input-sm w-full truncate bg-base-200 text-xs text-base-content/80"></div>
          <form method="dialog">
            <button class="btn btn-xs btn-circle btn-ghost" aria-label="Fermer">✕</button>
          </form>
        </div>
        <iframe
          id="browserFrame"
          title="Service preview"
          class="h-[calc(100%-3rem)] w-full border-0 bg-white"
          referrerpolicy="no-referrer"
        ></iframe>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button>close</button>
    </form>
  </dialog>
`;

const serviceGrid = document.querySelector<HTMLDivElement>('#serviceGrid');
const openModeToggle = document.querySelector<HTMLInputElement>('#openModeToggle');
const themeToggle = document.querySelector<HTMLInputElement>('#themeToggle');
const serviceSearch = document.querySelector<HTMLInputElement>('#serviceSearch');
const browserModal = document.querySelector<HTMLDialogElement>('#browserModal');
const browserFrame = document.querySelector<HTMLIFrameElement>('#browserFrame');
const browserAddress = document.querySelector<HTMLDivElement>('#browserAddress');

if (!serviceGrid || !openModeToggle || !themeToggle || !serviceSearch || !browserModal || !browserFrame || !browserAddress) {
  throw new Error('UI elements not found');
}

const readOpenMode = (): OpenMode => {
  const saved = localStorage.getItem(OPEN_MODE_KEY);
  return saved === 'modal' ? 'modal' : 'tab';
};
const readSearchTerm = (): string => {
  const url = new URL(window.location.href);
  return url.searchParams.get(SEARCH_PARAM_KEY)?.trim() ?? '';
};
const writeSearchTerm = (value: string): void => {
  const url = new URL(window.location.href);
  if (value) {
    url.searchParams.set(SEARCH_PARAM_KEY, value);
  } else {
    url.searchParams.delete(SEARCH_PARAM_KEY);
  }
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
};

let openMode: OpenMode = readOpenMode();
openModeToggle.checked = openMode === 'modal';
let searchTerm = readSearchTerm();
serviceSearch.value = searchTerm;

const readTheme = (): AppTheme => {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === 'light' ? 'light' : 'dark';
};

let appTheme: AppTheme = readTheme();
themeToggle.checked = appTheme === 'dark';
document.documentElement.setAttribute('data-theme', appTheme);
themeToggle.addEventListener('change', () => {
  appTheme = themeToggle.checked ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', appTheme);
  localStorage.setItem(THEME_KEY, appTheme);
});

openModeToggle.addEventListener('change', () => {
  openMode = openModeToggle.checked ? 'modal' : 'tab';
  localStorage.setItem(OPEN_MODE_KEY, openMode);
});

const openUrl = (url: string): void => {
  if (openMode === 'tab') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  browserFrame.src = url;
  browserAddress.textContent = url;
  browserModal.showModal();
};

const renderLoadingCards = (): void => {
  serviceGrid.innerHTML = SERVICE_SEEDS.map(
    (service) => `
      <article class="rounded-3xl border border-[var(--lp-panel-border)] bg-[var(--lp-panel-bg)] p-5 shadow-lg backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/40 hover:shadow-2xl">
        <div class="mb-4 flex items-center justify-between">
          <div class="inline-flex items-center gap-2 rounded-lg border border-[var(--lp-panel-border)] bg-[var(--lp-panel-bg)] px-2 py-1 text-xs uppercase tracking-[0.1em] text-[var(--lp-text-primary)]">
            <i data-lucide="${service.icon}" class="size-3.5"></i>
            ${escapeHtml(service.name)}
          </div>
          <span class="badge badge-outline border-white/30 text-xs text-[var(--lp-text-muted)]">loading</span>
        </div>
        <h2 class="text-lg font-bold text-[var(--lp-text-primary)]">${escapeHtml(service.name)}</h2>
        <p class="mt-2 min-h-12 text-sm text-[var(--lp-text-muted)]">${escapeHtml(service.description)}</p>
        <div class="mt-4 h-16 animate-pulse rounded-2xl bg-base-100/10"></div>
      </article>
    `,
  ).join('');
  createIcons({ icons });
};

const renderCards = (cards: ServiceCardData[]): void => {
  if (cards.length === 0) {
    serviceGrid.innerHTML = `
      <article class="rounded-3xl border border-[var(--lp-panel-border)] bg-[var(--lp-panel-bg)] p-6 text-center">
        <p class="text-[var(--lp-text-primary)]">Aucun service ne correspond à cette recherche.</p>
      </article>
    `;
    return;
  }

  serviceGrid.innerHTML = cards
    .map((card) => {
      const statusClass =
        card.healthState === 'healthy'
          ? 'badge-success'
          : card.healthState === 'degraded'
            ? 'badge-warning'
            : 'badge-error';

      const docsButton = card.docsUrl
        ? `<button class="btn btn-sm btn-outline action-link" data-url="${escapeHtml(card.docsUrl)}">Docs</button>`
        : `<button class="btn btn-sm btn-outline btn-disabled">Docs</button>`;
      const healthButton = card.healthUrl
        ? `<button class="btn btn-sm btn-outline action-link" data-url="${escapeHtml(card.healthUrl)}">Health</button>`
        : `<button class="btn btn-sm btn-outline btn-disabled">Health</button>`;

      return `
        <article class="rounded-3xl border border-[var(--lp-panel-border)] bg-[var(--lp-panel-bg)] p-5 shadow-lg backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/40 hover:shadow-2xl">
          <div class="mb-4 flex items-center justify-between gap-3">
            <div class="inline-flex items-center gap-2 rounded-lg border border-[var(--lp-panel-border)] bg-[var(--lp-panel-bg)] px-2 py-1 text-xs uppercase tracking-[0.1em] text-[var(--lp-text-primary)]">
              <i data-lucide="${card.icon}" class="size-3.5"></i>
              ${escapeHtml(card.id)}
            </div>
            <span class="badge ${statusClass} text-xs uppercase">${escapeHtml(card.healthState)}</span>
          </div>

          <h2 class="text-lg font-bold text-[var(--lp-text-primary)]">${escapeHtml(card.name)}</h2>
          <p class="mt-2 min-h-12 text-sm text-[var(--lp-text-muted)]">${escapeHtml(card.description)}</p>

          <dl class="mt-4 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-[var(--lp-text-muted)]">
            <dt class="font-semibold text-[var(--lp-text-primary)]">Version</dt><dd>${escapeHtml(card.version)}</dd>
            <dt class="font-semibold text-[var(--lp-text-primary)]">Date</dt><dd>${escapeHtml(formatDate(card.date))}</dd>
            <dt class="font-semibold text-[var(--lp-text-primary)]">URL</dt><dd class="truncate">${escapeHtml(card.homeUrl)}</dd>
            <dt class="font-semibold text-[var(--lp-text-primary)]">Health</dt><dd class="truncate">${escapeHtml(card.healthPath ?? '-')}</dd>
          </dl>

          <div class="mt-5 flex flex-wrap gap-2">
            <button class="btn btn-sm btn-primary action-link" data-url="${escapeHtml(card.homeUrl)}">Home</button>
            ${healthButton}
            ${docsButton}
          </div>
        </article>
      `;
    })
    .join('');

  createIcons({ icons });
};

const fetchServiceCard = async (seed: ServiceSeed): Promise<ServiceCardData> => {
  if (seed.staticCard) {
    const homeUrl = `${API_ROOT}${seed.pathPrefix || ''}`;
    const healthPath = seed.fallbackHealthPath;
    const healthUrl = `${API_ROOT}${healthPath}`;
    let healthState: ServiceCardData['healthState'] = 'healthy';
    try {
      const healthResponse = await withTimeout(healthUrl, REQUEST_TIMEOUT_MS);
      if (!healthResponse.ok) {
        healthState = healthResponse.status < 500 ? 'degraded' : 'offline';
      }
    } catch {
      healthState = 'offline';
    }
    return {
      id: seed.id,
      name: seed.name,
      description: seed.description,
      icon: seed.icon,
      version: '1.0.0',
      date: new Date().toISOString(),
      homeUrl,
      healthPath,
      healthUrl,
      docsPath: null,
      docsUrl: null,
      healthState,
    };
  }

  const homeUrl = `${API_ROOT}${seed.pathPrefix || ''}`;

  try {
    const homeResponse = await withTimeout(homeUrl, REQUEST_TIMEOUT_MS);
    if (!homeResponse.ok) {
      throw new Error(`home HTTP ${homeResponse.status}`);
    }

    const payload = (await homeResponse.json()) as ServiceHomePayload;

    const resolvedHomeUrl = getEndpointUrl(payload.serviceUrl ?? payload.url) ?? homeUrl;
    const healthPath =
      normalizePath(payload.healthEndpoint ?? payload.health) ?? seed.fallbackHealthPath;
    const docsPath =
      normalizePath(payload.docsEndpoint ?? payload.docs) ?? seed.fallbackDocsPath;

    const healthUrl = getEndpointUrl(healthPath) ?? `${resolvedHomeUrl}${seed.fallbackHealthPath}`;
    const docsUrl = getEndpointUrl(docsPath);

    let healthState: ServiceCardData['healthState'] = 'healthy';
    if (healthUrl) {
      try {
        const healthResponse = await withTimeout(healthUrl, REQUEST_TIMEOUT_MS);
        if (!healthResponse.ok) {
          healthState = healthResponse.status < 500 ? 'degraded' : 'offline';
        }
      } catch {
        healthState = 'offline';
      }
    }

    return {
      id: payload.id ?? payload.service ?? seed.id,
      name: payload.name ?? payload.serviceName ?? seed.name,
      description: payload.description ?? seed.description,
      icon: seed.icon,
      version: payload.version ?? 'n/a',
      date: payload.date ?? payload.serverDate ?? new Date().toISOString(),
      homeUrl: resolvedHomeUrl,
      healthPath,
      healthUrl,
      docsPath: docsPath ?? null,
      docsUrl,
      healthState,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unreachable';
    const fallbackHealthUrl = `${API_ROOT}${seed.pathPrefix}${seed.fallbackHealthPath}`;
    const fallbackDocsUrl = seed.fallbackDocsPath
      ? `${API_ROOT}${seed.pathPrefix}${seed.fallbackDocsPath}`
      : null;

    return {
      id: seed.id,
      name: seed.name,
      description: `${seed.description} (indisponible: ${message})`,
      icon: seed.icon,
      version: 'n/a',
      date: new Date().toISOString(),
      homeUrl,
      healthPath: seed.fallbackHealthPath,
      healthUrl: fallbackHealthUrl,
      docsPath: seed.fallbackDocsPath,
      docsUrl: fallbackDocsUrl,
      healthState: 'offline',
      error: message,
    };
  }
};

serviceGrid.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  const button = target.closest<HTMLButtonElement>('.action-link');
  if (!button) {
    return;
  }
  const url = button.dataset.url;
  if (!url) {
    return;
  }
  openUrl(url);
});

const boot = async (): Promise<void> => {
  renderLoadingCards();
  const cards = await Promise.all(SERVICE_SEEDS.map((seed) => fetchServiceCard(seed)));
  allCards = cards;
  renderFilteredCards();
};

let allCards: ServiceCardData[] = [];
const renderFilteredCards = (): void => {
  const query = searchTerm.trim().toLowerCase();
  if (!query) {
    renderCards(allCards);
    return;
  }
  const filtered = allCards.filter(
    (card) => card.id.toLowerCase().includes(query) || card.name.toLowerCase().includes(query),
  );
  renderCards(filtered);
};

serviceSearch.addEventListener('input', () => {
  searchTerm = serviceSearch.value.trim();
  writeSearchTerm(searchTerm);
  renderFilteredCards();
});

createIcons({ icons });
void boot();
