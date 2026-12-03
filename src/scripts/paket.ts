// Tab paket di bagian #paket: Ebook + Toolkit / VIP Mutawwif.
//
// Kedua panel ada di HTML sejak awal dan hanya disembunyikan dengan atribut hidden,
// jadi isinya tetap terbaca mesin pencari dan tetap tampil bila JavaScript gagal dimuat.
// Tombol beli tetap ditangani src/scripts/toko.ts lewat atribut data-beli.

/** Harga dalam rupiah tanpa desimal, mis. 125000 → "Rp125.000". */
const rupiah = (n: number): string => 'Rp' + Math.round(n).toLocaleString('id-ID');

function initTab(): void {
  const daftar = document.querySelector<HTMLElement>('.paket-tab');
  if (!daftar) return;

  const tab = Array.from(daftar.querySelectorAll<HTMLButtonElement>('[data-tab]'));
  const panel = Array.from(document.querySelectorAll<HTMLElement>('[data-panel]'));
  const geser = daftar.querySelector<HTMLElement>('.paket-tab-geser');
  if (tab.length < 2) return;

  const pilih = (i: number, pindahFokus = false, beranimasi = true): void => {
    const n = ((i % tab.length) + tab.length) % tab.length;
    tab.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === n));
      t.tabIndex = k === n ? 0 : -1;
    });
    panel.forEach((p, k) => {
      const tampil = k === n;
      const baruMuncul = tampil && p.hidden;
      p.hidden = !tampil;
      // Panel yang baru muncul ikut "pop" dengan gerak yang sama seperti popover.
      if (baruMuncul && beranimasi) {
        p.classList.remove('paket-masuk');
        void p.offsetWidth; // paksa animasi berjalan ulang
        p.classList.add('paket-masuk');
        p.addEventListener('animationend', () => p.classList.remove('paket-masuk'), { once: true });
      }
    });
    if (geser) geser.style.transform = `translateX(${n * 100}%)`;
    if (pindahFokus) tab[n].focus();
  };

  tab.forEach((t, i) => {
    t.addEventListener('click', () => pilih(i));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); pilih(i + 1, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); pilih(i - 1, true); }
      if (e.key === 'Home') { e.preventDefault(); pilih(0, true); }
      if (e.key === 'End') { e.preventDefault(); pilih(tab.length - 1, true); }
    });
  });

  pilih(0, false, false);
}

function initHarga(): void {
  const diam = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (diam || !('IntersectionObserver' in window)) return;

  document.querySelectorAll<HTMLElement>('[data-angka]').forEach((el) => {
    const akhir = Number(el.dataset.angka);
    if (!Number.isFinite(akhir) || akhir <= 0) return;

    const pengamat = new IntersectionObserver((entri) => {
      if (!entri.some((x) => x.isIntersecting)) return;
      pengamat.disconnect();
      const mulai = performance.now();
      const durasi = 800;
      const langkah = (t: number): void => {
        const p = Math.min(1, (t - mulai) / durasi);
        el.textContent = rupiah(akhir * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(langkah);
      };
      requestAnimationFrame(langkah);
    }, { threshold: 0.4 });

    pengamat.observe(el);
  });
}

export function initPaket(): void {
  initTab();
  initHarga();
}
