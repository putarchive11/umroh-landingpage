// ─────────────────────────────────────────────────────────────────────────────
// Popover — meniru komponen Popover (Base UI / shadcn) tanpa React.
//
// Repo ini Astro statis tanpa integrasi React, jadi struktur dan perilaku
// komponen aslinya ditulis ulang dengan DOM biasa, lengkap dengan:
//   Trigger → Portal → Positioner (side / align / sideOffset / alignOffset,
//   lengkap dengan pembalikan arah saat mentok tepi layar) → Popup
//   (Header › Title › Description) dan animasi fade + zoom + slide 100 ms.
//
// Penanda data-slot, data-side, data-open, dan data-closed sengaja dipakai
// sama persis seperti komponen aslinya supaya gaya CSS-nya mudah dipindahkan.
// ─────────────────────────────────────────────────────────────────────────────

type Sisi = 'top' | 'bottom' | 'left' | 'right';
type Perataan = 'start' | 'center' | 'end';

/** Setara "slide-in-from-*-2" pada Tailwind: 0,5rem. */
const JARAK_SLIDE = 8;
/** Jarak aman dari tepi layar, supaya popup tidak menempel pinggir. */
const TEPI = 10;

const SEBERANG: Record<Sisi, Sisi> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const TITIK_ASAL: Record<Sisi, string> = {
  top: 'center bottom',
  bottom: 'center top',
  left: 'right center',
  right: 'left center',
};

interface Pengaturan {
  side: Sisi;
  align: Perataan;
  sideOffset: number;
  alignOffset: number;
}

interface Popover {
  pemicu: HTMLElement;
  penempat: HTMLElement;
  popup: HTMLElement;
  atur: Pengaturan;
  terbuka: boolean;
}

let aktif: Popover | null = null;
let daftar: Popover[] = [];
let berganti = false;

const diam = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Membaca sisi/perataan dari atribut data-* pemicu, dengan nilai bawaan komponen. */
function bacaPengaturan(el: HTMLElement): Pengaturan {
  const sisi = el.dataset.popSide;
  const rata = el.dataset.popAlign;
  return {
    side: sisi === 'top' || sisi === 'bottom' || sisi === 'left' || sisi === 'right' ? sisi : 'bottom',
    align: rata === 'start' || rata === 'end' ? rata : 'center',
    sideOffset: Number(el.dataset.popSideOffset ?? 8) || 0,
    alignOffset: Number(el.dataset.popAlignOffset ?? 0) || 0,
  };
}

/**
 * Menghitung posisi popup terhadap pemicunya. Bila ruang di sisi pilihan
 * tidak cukup, arah dibalik ke seberangnya; setelah itu posisinya tetap
 * dijaga agar tidak keluar layar.
 */
function tempatkan(p: Popover): void {
  const jangkar = p.pemicu.getBoundingClientRect();
  const lebarLayar = document.documentElement.clientWidth;
  const tinggiLayar = document.documentElement.clientHeight;

  // Ukur popup pada posisi netral supaya ukurannya apa adanya.
  p.penempat.style.transform = 'none';
  p.penempat.style.left = '0px';
  p.penempat.style.top = '0px';
  const kotak = p.popup.getBoundingClientRect();
  const lebar = kotak.width;
  const tinggi = kotak.height;

  const jarak = p.atur.sideOffset;
  const ruang: Record<Sisi, number> = {
    top: jangkar.top,
    bottom: tinggiLayar - jangkar.bottom,
    left: jangkar.left,
    right: lebarLayar - jangkar.right,
  };
  const butuh = (s: Sisi): number => (s === 'top' || s === 'bottom' ? tinggi : lebar) + jarak + TEPI;

  let sisi = p.atur.side;
  if (ruang[sisi] < butuh(sisi) && ruang[SEBERANG[sisi]] >= butuh(SEBERANG[sisi])) sisi = SEBERANG[sisi];
  // Popup lebih lebar daripada ruang kiri/kanan mana pun: jatuhkan ke bawah/atas.
  if ((sisi === 'left' || sisi === 'right') && lebar + jarak + TEPI > Math.max(ruang.left, ruang.right)) {
    sisi = ruang.bottom >= ruang.top ? 'bottom' : 'top';
  }

  let x: number;
  let y: number;
  if (sisi === 'top' || sisi === 'bottom') {
    y = sisi === 'top' ? jangkar.top - tinggi - jarak : jangkar.bottom + jarak;
    const rata = p.atur.align;
    x = rata === 'start' ? jangkar.left : rata === 'end' ? jangkar.right - lebar : jangkar.left + (jangkar.width - lebar) / 2;
    x += p.atur.alignOffset;
  } else {
    x = sisi === 'left' ? jangkar.left - lebar - jarak : jangkar.right + jarak;
    const rata = p.atur.align;
    y = rata === 'start' ? jangkar.top : rata === 'end' ? jangkar.bottom - tinggi : jangkar.top + (jangkar.height - tinggi) / 2;
    y += p.atur.alignOffset;
  }

  x = Math.min(Math.max(x, TEPI), Math.max(TEPI, lebarLayar - lebar - TEPI));
  y = Math.min(Math.max(y, TEPI), Math.max(TEPI, tinggiLayar - tinggi - TEPI));

  p.penempat.dataset.side = sisi;
  p.popup.dataset.side = sisi;
  p.popup.style.setProperty('--transform-origin', TITIK_ASAL[sisi]);
  p.popup.style.setProperty('--pop-geser-x', sisi === 'left' ? `${JARAK_SLIDE}px` : sisi === 'right' ? `-${JARAK_SLIDE}px` : '0px');
  p.popup.style.setProperty('--pop-geser-y', sisi === 'top' ? `${JARAK_SLIDE}px` : sisi === 'bottom' ? `-${JARAK_SLIDE}px` : '0px');
  p.penempat.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  p.penempat.style.left = '0px';
  p.penempat.style.top = '0px';
}

function buka(p: Popover, fokuskan = false): void {
  if (p.terbuka) return;
  if (aktif && aktif !== p) tutup(aktif);

  p.terbuka = true;
  aktif = p;
  p.penempat.hidden = false;
  p.popup.hidden = false;
  delete p.popup.dataset.closed;
  tempatkan(p);
  p.popup.dataset.open = '';
  p.pemicu.setAttribute('aria-expanded', 'true');
  document.body.classList.add('pop-pernah-dibuka');
  // Fokus hanya dipindahkan bila pemicu ditekan lewat papan ketik, supaya
  // cincin fokus tidak muncul tanpa sebab pada pengguna tetikus atau sentuh.
  if (fokuskan) p.popup.focus({ preventScroll: true });
}

function tutup(p: Popover, kembalikanFokus = false): void {
  if (!p.terbuka) return;
  p.terbuka = false;
  if (aktif === p) aktif = null;
  p.pemicu.setAttribute('aria-expanded', 'false');

  const selesai = (): void => {
    if (p.terbuka) return; // sudah dibuka lagi sebelum animasi selesai
    p.penempat.hidden = true;
    p.popup.hidden = true;
    delete p.popup.dataset.closed;
  };

  delete p.popup.dataset.open;
  if (diam()) {
    selesai();
  } else {
    p.popup.dataset.closed = '';
    p.popup.addEventListener('animationend', selesai, { once: true });
    setTimeout(selesai, 260); // jaring pengaman bila animasi tidak berjalan
  }
  if (kembalikanFokus) p.pemicu.focus({ preventScroll: true });
}

/** Memindahkan isi popover ke <body> (setara Portal) lalu membungkusnya dengan Positioner. */
function pasang(pemicu: HTMLElement): Popover | null {
  const id = pemicu.getAttribute('aria-controls');
  const popup = id ? document.getElementById(id) : null;
  if (!popup) return null;

  const penempat = document.createElement('div');
  penempat.className = 'pop-penempat';
  penempat.dataset.slot = 'popover-positioner';
  penempat.hidden = true;
  popup.replaceWith(penempat);
  penempat.appendChild(popup);
  document.body.appendChild(penempat);

  popup.dataset.slot = 'popover-content';
  popup.hidden = true;
  popup.tabIndex = -1;
  popup.setAttribute('role', 'dialog');

  const p: Popover = { pemicu, penempat, popup, atur: bacaPengaturan(pemicu), terbuka: false };

  pemicu.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    // detail 0 = klik yang dibangkitkan papan ketik (Enter / Spasi).
    const lewatPapanKetik = e.detail === 0;
    p.terbuka ? tutup(p, lewatPapanKetik) : buka(p, lewatPapanKetik);
  });
  popup.addEventListener('click', (e) => e.stopPropagation());
  popup.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); tutup(p, true); }
  });

  return p;
}

export function initPopover(): void {
  const pemicu = Array.from(document.querySelectorAll<HTMLElement>('[data-pop]'));
  if (!pemicu.length) return;

  daftar = pemicu.map(pasang).filter((x): x is Popover => x !== null);
  if (!daftar.length) return;

  document.addEventListener('click', () => { if (aktif) tutup(aktif); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && aktif) tutup(aktif, true); });

  const ikuti = (): void => {
    if (!aktif || berganti) return;
    berganti = true;
    requestAnimationFrame(() => {
      berganti = false;
      if (!aktif) return;
      // Pemicu ikut tergulung keluar layar → tutup saja, seperti perilaku aslinya.
      const k = aktif.pemicu.getBoundingClientRect();
      if (k.bottom < 0 || k.top > document.documentElement.clientHeight) tutup(aktif);
      else tempatkan(aktif);
    });
  };
  addEventListener('scroll', ikuti, { passive: true });
  addEventListener('resize', ikuti);

  // Pindah tab paket menyembunyikan panel: popover yang menggantung ikut ditutup.
  document.querySelectorAll('[data-tab]').forEach((t) => {
    t.addEventListener('click', () => { if (aktif) tutup(aktif); });
  });
}
