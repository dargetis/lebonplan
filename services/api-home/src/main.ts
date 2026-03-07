import './style.css';
import { createIcons } from 'lucide';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('#app container not found');
}

const defaultUrl = 'https://api.lebonplan.cm';

app.innerHTML = `
  <div class="grain-overlay min-h-screen text-base-100">
    <main class="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-8">
      <header class="rounded-3xl border border-white/15 bg-white/5 p-6 backdrop-blur-xl">
        <p class="mb-2 inline-flex items-center gap-2 rounded-full border border-neon-500/40 bg-neon-500/10 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-neon-500">
          <i data-lucide="radar" class="size-3.5"></i>
          API HOME
        </p>
        <h1 class="text-3xl font-black uppercase tracking-tight sm:text-5xl">Browser Mockup Preview</h1>
        <p class="mt-3 max-w-2xl text-sm text-base-200/90 sm:text-base">
          Modale DaisyUI avec mockup browser, prête pour afficher les raccourcis Home / Health / Docs des services.
        </p>
      </header>

      <section class="rounded-3xl border border-white/15 bg-white/5 p-6 backdrop-blur-xl">
        <div class="mb-4 flex flex-wrap items-end gap-3">
          <label class="form-control flex-1">
            <span class="label pb-2 text-xs uppercase tracking-[0.12em] text-base-300">URL à ouvrir dans la modale</span>
            <input id="urlInput" type="url" value="${defaultUrl}" class="input input-bordered w-full bg-base-100/80 text-base-content" />
          </label>
          <button id="openModal" class="btn btn-primary min-w-40">
            <i data-lucide="monitor-up" class="size-4"></i>
            Ouvrir la modale
          </button>
        </div>

        <p class="text-xs text-base-300">
          La modale garde une marge autour du viewport pour conserver l’effet "fenêtre navigateur".
        </p>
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

const urlInput = document.querySelector<HTMLInputElement>('#urlInput');
const openModalButton = document.querySelector<HTMLButtonElement>('#openModal');
const browserModal = document.querySelector<HTMLDialogElement>('#browserModal');
const browserFrame = document.querySelector<HTMLIFrameElement>('#browserFrame');
const browserAddress = document.querySelector<HTMLDivElement>('#browserAddress');

if (!urlInput || !openModalButton || !browserModal || !browserFrame || !browserAddress) {
  throw new Error('UI elements not found');
}

const normalizeUrl = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) {
    return defaultUrl;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
};

openModalButton.addEventListener('click', () => {
  const url = normalizeUrl(urlInput.value);
  browserFrame.src = url;
  browserAddress.textContent = url;
  browserModal.showModal();
});

createIcons();
