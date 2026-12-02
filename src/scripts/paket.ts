// Kartu paket yang bisa dipilih di bagian #paket.
//
// Satu kartu terbuka pada satu waktu: isi paket dan tombol aksinya hanya tampil pada kartu terpilih,
// supaya pengunjung tidak dihadapkan pada dua tombol beli sekaligus.
// Tombol beli sendiri tetap ditangani src/scripts/toko.ts lewat atribut data-beli.

/** Harga dalam rupiah tanpa desimal, mis. 125000 → "Rp125.000". */
const rupiah = (n: number): string => 'Rp' + Math.round(n).toLocaleString('id-ID');

export function initPaket(): void {
  const kartu = Array.from(document.querySelectorAll<HTMLElement>('.paket'));

  if (kartu.length) {
    const pilih = (target: HTMLElement): void => {
      kartu.forEach((k) => k.setAttribute('aria-checked', String(k === target)));
    };

    kartu.forEach((k) => {
      k.addEventListener('click', (e) => {
        // Klik pada tombol beli atau tautan WhatsApp tidak ikut mengganti pilihan.
        if ((e.target as HTMLElement | null)?.closest('a, button')) return;
        pilih(k);
      });

      k.addEventListener('keydown', (e) => {
        const i = kartu.indexOf(k);
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          pilih(k);
          return;
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          const n = kartu[(i + 1) % kartu.length];
          pilih(n);
          n.focus();
          return;
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const n = kartu[(i - 1 + kartu.length) % kartu.length];
          pilih(n);
          n.focus();
        }
      });
    });
  }

  // Harga berjalan naik saat pertama terlihat. Dilewati bila pengunjung meminta gerak minimal.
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
