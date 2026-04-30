export const getAppHtml = (): string => `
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
          <form method="dialog" class="self-center">
            <button class="btn btn-xs btn-circle btn-ghost ml-2 inline-flex h-4 min-h-4 w-4 items-center justify-center self-center border border-base-300 p-0 text-[10px] leading-none outline outline-[0.5px] outline-base-300 hover:outline-primary" aria-label="Fermer">✕</button>
          </form>
        </div>
        <iframe
          id="browserFrame"
          title="Service preview"
          class="h-[calc(100%-3rem)] w-full border-0 bg-white"
          referrerpolicy="no-referrer"
        ></iframe>
        <div id="jsonView" class="hidden h-[calc(100%-3rem)] overflow-auto bg-base-100 p-4 text-xs"></div>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button>close</button>
    </form>
  </dialog>
`;
