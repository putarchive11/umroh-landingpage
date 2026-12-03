// Komidi putar kartu paket di bagian #paket: digeser kiri-kanan.
//
// Sentuh/trackpad memakai scroll-snap bawaan browser; tombol panah dan titik penanda
// hanya menggeser posisi scroll, jadi tidak ada state yang bisa melenceng dari tampilan.
// Tombol beli tetap ditangani src/scripts/toko.ts lewat atribut data-beli.

/** Harga dalam rupiah tanpa desimal, mis. 125000 → "Rp125.000". */
const rupiah = (n: number): string => 'Rp' + Math.round(n).toLocaleString('id-ID');

function initGeser(): void {
  const wadah = document.querySelector<HTMLElement>('[data-geser]');
  const rel = wadah?.querySelector<HTMLElement>('.paket-rel');
  if (!wadah || !rel) return;

  const kartu = Array.from(rel.querySelectorAll<HTMLElement>('.paket'));
  const prev = wadah.querySelector<HTMLButtonElement>('[data-geser-prev]');
  const next = wadah.querySelector<HTMLButtonElement>('[data-geser-next]');
  const wadahTitik = wadah.querySelector<HTMLElement>('[data-geser-titik]');
  if (kartu.length < 2) {
    prev?.remove();
    next?.remove();
    wadahTitik?.remove();
    return;
  }

  // Titik penanda dibuat dari jumlah kartu yang benar-benar ada.
  const titik: HTMLButtonElement[] = kartu.map((k, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Tampilkan paket ${i + 1} dari ${kartu.length}`);
    b.addEventListener('click', () => ke(i));
    wadahTitik?.appendChild(b);
    return b;
  });

  /** Geser sampai kartu ke-i terlihat. */
  const ke = (i: number): void => {
    const target = kartu[Math.max(0, Math.min(kartu.length - 1, i))];
    rel.scrollTo({ left: target.offsetLeft - rel.offsetLeft, behavior: 'smooth' });
  };

  /** Kartu yang titik tengahnya paling dekat dengan titik tengah jendela geser. */
  const indeksAktif = (): number => {
    const tengah = rel.scrollLeft + rel.clientWidth / 2;
    let terdekat = 0;
    let jarakTerdekat = Infinity;
    kartu.forEach((k, i) => {
      const jarak = Math.abs((k.offsetLeft - rel.offsetLeft) + k.offsetWidth / 2 - tengah);
      if (jarak < jarakTerdekat) {
        jarakTerdekat = jarak;
        terdekat = i;
      }
    });
    return terdekat;
  };

  const segarkan = (): void => {
    // Bila semua kartu sudah muat tanpa digeser, panah dan titik tidak ada gunanya.
    const muatSemua = rel.scrollWidth <= rel.clientWidth + 2;
    wadah.classList.toggle('paket-geser--penuh', muatSemua);
    if (prev) prev.hidden = muatSemua;
    if (next) next.hidden = muatSemua;
    if (wadahTitik) wadahTitik.hidden = muatSemua;

    const aktif = indeksAktif();
    kartu.forEach((k, i) => k.setAttribute('data-aktif', String(i === aktif)));
    titik.forEach((t, i) => t.setAttribute('aria-current', String(i === aktif)));

    if (prev) prev.disabled = rel.scrollLeft <= 2;
    if (next) next.disabled = rel.scrollLeft >= rel.scrollWidth - rel.clientWidth - 2;
  };

  prev?.addEventListener('click', () => ke(indeksAktif() - 1));
  next?.addEventListener('click', () => ke(indeksAktif() + 1));

  rel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); ke(indeksAktif() + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ke(indeksAktif() - 1); }
  });

  let tunggu = 0;
  rel.addEventListener('scroll', () => {
    cancelAnimationFrame(tunggu);
    tunggu = requestAnimationFrame(segarkan);
  }, { passive: true });

  if (typeof ResizeObserver === 'function') new ResizeObserver(segarkan).observe(rel);
  else addEventListener('resize', segarkan);

  segarkan();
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
      const durasi = 900;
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
  initGeser();
  initHarga();
}
