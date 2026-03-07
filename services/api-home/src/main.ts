import './style.css';
import 'pretty-print-json/css/pretty-print-json.css';
import { prettyPrintJson } from 'pretty-print-json';
import { OPEN_MODE_KEY, SEARCH_PARAM_KEY, SERVICE_SEEDS, THEME_KEY } from './constants';
import { renderCards, renderLoadingCards, initializeIcons } from './render';
import { fetchServiceCard } from './services';
import { getAppHtml } from './template';
import type { AppTheme, EndpointKind, OpenMode, ServiceCardData } from './types';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('#app container not found');
}

app.innerHTML = getAppHtml();

const serviceGrid = document.querySelector<HTMLDivElement>('#serviceGrid');
const openModeToggle = document.querySelector<HTMLInputElement>('#openModeToggle');
const themeToggle = document.querySelector<HTMLInputElement>('#themeToggle');
const serviceSearch = document.querySelector<HTMLInputElement>('#serviceSearch');
const browserModal = document.querySelector<HTMLDialogElement>('#browserModal');
const browserFrame = document.querySelector<HTMLIFrameElement>('#browserFrame');
const browserAddress = document.querySelector<HTMLDivElement>('#browserAddress');
const jsonView = document.querySelector<HTMLDivElement>('#jsonView');

if (
  !serviceGrid ||
  !openModeToggle ||
  !themeToggle ||
  !serviceSearch ||
  !browserModal ||
  !browserFrame ||
  !browserAddress ||
  !jsonView
) {
  throw new Error('UI elements not found');
}

const readOpenMode = (): OpenMode => {
  const saved = localStorage.getItem(OPEN_MODE_KEY);
  return saved === 'tab' ? 'tab' : 'modal';
};

const readTheme = (): AppTheme => {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === 'light' ? 'light' : 'dark';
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

let appTheme: AppTheme = readTheme();
themeToggle.checked = appTheme === 'dark';
document.documentElement.setAttribute('data-theme', appTheme);

let searchTerm = readSearchTerm();
serviceSearch.value = searchTerm;
let allCards: ServiceCardData[] = [];
let modalUrl = '';
let modalRequestSeq = 0;

const renderFilteredCards = (): void => {
  const query = searchTerm.trim().toLowerCase();
  if (!query) {
    renderCards(serviceGrid, allCards);
    return;
  }

  const filtered = allCards.filter(
    (card) => card.id.toLowerCase().includes(query) || card.name.toLowerCase().includes(query),
  );
  renderCards(serviceGrid, filtered);
};

const loadJsonView = async (): Promise<void> => {
  const requestId = ++modalRequestSeq;
  jsonView.innerHTML = '<p class="text-[var(--lp-text-muted)]">Chargement JSON...</p>';

  try {
    const response = await fetch(modalUrl, {
      headers: { Accept: 'application/json' },
    });

    if (requestId !== modalRequestSeq) {
      return;
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      if (requestId !== modalRequestSeq) {
        return;
      }
      jsonView.innerHTML = prettyPrintJson.toHtml(data, {
        indent: 3,
        lineNumbers: true,
        quoteKeys: true,
      });
      return;
    }

    // If endpoint is not JSON (e.g. HTML docs/home), render it in iframe instead of raw text.
    setModalView('iframe');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur de chargement';
    jsonView.innerHTML = `<p class="text-error">${message}</p>`;
  }
};

const setModalView = (mode: 'iframe' | 'json'): void => {
  if (mode === 'iframe') {
    jsonView.classList.add('hidden');
    browserFrame.classList.remove('hidden');
    browserFrame.src = 'about:blank';
    requestAnimationFrame(() => {
      browserFrame.src = modalUrl;
    });
    return;
  }

  browserFrame.classList.add('hidden');
  jsonView.classList.remove('hidden');
  void loadJsonView();
};

const openUrl = (url: string, kind: EndpointKind): void => {
  if (openMode === 'tab') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  modalUrl = url;
  browserAddress.textContent = url;

  if (kind === 'docs') {
    setModalView('iframe');
  } else {
    setModalView('json');
  }

  browserModal.showModal();
};

openModeToggle.addEventListener('change', () => {
  openMode = openModeToggle.checked ? 'modal' : 'tab';
  localStorage.setItem(OPEN_MODE_KEY, openMode);
});

themeToggle.addEventListener('change', () => {
  appTheme = themeToggle.checked ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', appTheme);
  localStorage.setItem(THEME_KEY, appTheme);
});

serviceSearch.addEventListener('input', () => {
  searchTerm = serviceSearch.value.trim();
  writeSearchTerm(searchTerm);
  renderFilteredCards();
});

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
  const kind = (button.dataset.endpointKind as EndpointKind | undefined) ?? 'home';
  openUrl(url, kind);
});

browserModal.addEventListener('close', () => {
  modalRequestSeq += 1;
  browserFrame.src = 'about:blank';
  jsonView.innerHTML = '';
});

const boot = async (): Promise<void> => {
  renderLoadingCards(serviceGrid);
  const cards = await Promise.all(SERVICE_SEEDS.map((seed) => fetchServiceCard(seed)));
  allCards = cards;
  renderFilteredCards();
};

initializeIcons();
void boot();
