import { createIcons, icons } from 'lucide';
import { SERVICE_SEEDS } from './constants';
import type { ServiceCardData } from './types';
import { escapeHtml, formatDate } from './utils';

export const renderLoadingCards = (serviceGrid: HTMLDivElement): void => {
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

export const renderCards = (serviceGrid: HTMLDivElement, cards: ServiceCardData[]): void => {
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
        ? `<button class="btn btn-sm btn-outline action-link" data-endpoint-kind="docs" data-url="${escapeHtml(card.docsUrl)}">Docs</button>`
        : `<button class="btn btn-sm btn-outline btn-disabled">Docs</button>`;
      const healthButton = card.healthUrl
        ? `<button class="btn btn-sm btn-outline action-link" data-endpoint-kind="health" data-url="${escapeHtml(card.healthUrl)}">Health</button>`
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
            <button class="btn btn-sm btn-primary action-link" data-endpoint-kind="home" data-url="${escapeHtml(card.homeUrl)}">Home</button>
            ${healthButton}
            ${docsButton}
          </div>
        </article>
      `;
    })
    .join('');

  createIcons({ icons });
};

export const initializeIcons = (): void => {
  createIcons({ icons });
};
