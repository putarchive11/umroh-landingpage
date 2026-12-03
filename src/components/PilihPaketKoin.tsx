// Pemilih paket berbentuk koin 3D (WebGL/three.js).
//
// Dipasang sebagai island Astro dengan client:visible, jadi three.js baru diunduh
// ketika bagian #paket tergulir ke layar — pemuatan awal halaman tidak terbebani.
// Bila WebGL tidak tersedia (HP lama, driver bermasalah), komponen jatuh ke
// tampilan koin datar berbasis CSS lewat state `gagal`, bukan layar kosong.

import * as React from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

/* ------------------------------------- data paket ------------------------------------- */

interface Logam { rim: string; face: string; emblem: string; glow: string }

interface Paket {
  id: string;
  nama: string;
  ket: string;
  harga: string;        // sudah diformat, mis. "Rp125.000"
  satuan: string;
  angka?: number;       // untuk animasi harga berjalan naik
  lencana?: string;
  fitur: string[];
  logam: Logam;
  aksi: 'beli' | 'wa';
  tombol: string;
}

const EMAS: Logam  = { rim: '#F4D27A', face: '#8F6A1E', emblem: '#FFF4CF', glow: '#FFC940' };
const HIJAU: Logam = { rim: '#9FD9BE', face: '#0B5A40', emblem: '#FFF8E7', glow: '#2FB57A' };

const WA_VIP =
  'https://wa.me/6287777995846?text=' +
  encodeURIComponent('Assalamu’alaikum, saya tertarik dengan Paket VIP Mutawwif. Mohon info layanan dan harganya.');

const PAKET: Paket[] = [
  {
    id: 'ebook',
    nama: 'Ebook + Toolkit',
    ket: 'Untuk yang siap merencanakan sendiri',
    harga: 'Rp125.000',
    satuan: 'sekali bayar, seumur hidup',
    angka: 125000,
    logam: EMAS,
    aksi: 'beli',
    tombol: 'Ambil Paket Ini',
    fitur: [
      'Ebook lengkap 13 bab: panduan A–Z umroh mandiri',
      'Checklist dokumen & persiapan interaktif',
      'Template anggaran & kalkulator biaya',
      'Itinerary & rencana perjalanan siap pakai',
      'Direktori aplikasi, website & hotel rekomendasi',
      'Update informasi & regulasi terbaru',
    ],
  },
  {
    id: 'vip',
    nama: 'VIP Mutawwif',
    ket: 'Untuk ketenangan maksimal di Tanah Suci',
    harga: 'Hubungi Kami',
    satuan: 'disesuaikan kebutuhan',
    lencana: 'Paling lengkap',
    logam: HIJAU,
    aksi: 'wa',
    tombol: 'Ambil Paket VIP Mutawwif',
    fitur: [
      'Semua akses ebook lengkap 13 bab + 4 digital toolkit',
      'Penjemputan saat tiba di Arab Saudi',
      'Bimbingan ibadah privat oleh mutawwif berpengalaman',
      'Grup WhatsApp eksklusif sebelum & saat di Saudi',
      'Konsultasi rute & logistik lokal',
    ],
  },
];

// Bintang delapan (khatim) — motif geometri Islam, dipakai sebagai emblem timbul di kedua sisi koin.
const EMBLEM =
  'M12 1.2 14.9 7.1 21.3 6.2 18.6 12 21.3 17.8 14.9 16.9 12 22.8 9.1 16.9 2.7 17.8 5.4 12 2.7 6.2 9.1 7.1Z';

/* --------------------------------------- gaya ----------------------------------------- */

const GAYA = `
.koin-wrap { position: relative; width: 100%; max-width: 470px; margin: 0 auto; }
.koin-panggung { position: relative; margin: 0 -14px; aspect-ratio: 4 / 3; }
.koin-halo { position: absolute; left: 50%; top: 50%; width: 72%; height: 92%; border-radius: 999px;
  transform: translate(-50%, -50%); pointer-events: none; filter: blur(20px); transition: opacity .7s ease;
  animation: koin-napas 3.6s ease-in-out infinite; }
@keyframes koin-napas { 0%,100% { transform: translate(-50%,-50%) scale(1); } 50% { transform: translate(-50%,-50%) scale(1.07); } }
.koin-datar { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 18px; }
.koin-datar button { border: 0; border-radius: 999px; cursor: pointer; transition: width .5s ease, height .5s ease; }

.koin-tab { position: relative; display: grid; gap: 4px; padding: 4px; background: #EFE9DD; border-radius: 999px; }
.koin-tab-geser { position: absolute; top: 4px; bottom: 4px; left: 4px; border-radius: 999px; background: #fff;
  box-shadow: 0 1px 4px #271f1126; transition: transform .5s cubic-bezier(.3,1.3,.4,1); pointer-events: none; }
.koin-tab button { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
  height: 42px; border: 0; background: transparent; border-radius: 999px; font-family: inherit; font-size: 13.5px;
  font-weight: 600; color: var(--muted, #6f746e); cursor: pointer; transition: color .3s ease; }
.koin-tab button[aria-checked="true"] { color: #14251E; }
.koin-tab-bulat { width: 10px; height: 10px; border-radius: 999px; }

.koin-rinci { margin-top: 14px; padding: 22px; background: #fff; border: 1px solid var(--line, #ded8cc); border-radius: 22px; }
.koin-nama { margin: 0; color: #14251E; font-family: var(--serif); font-size: 26px; font-weight: 600; line-height: 1.2; }
.koin-lencana { display: inline-flex; align-items: center; margin-left: 10px; padding: 5px 11px; border-radius: 999px;
  font-size: 10px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; white-space: nowrap; vertical-align: middle; }
.koin-ket { margin: 6px 0 0; color: var(--muted, #6f746e); font-size: 13.5px; line-height: 1.5; }
.koin-harga { display: flex; align-items: baseline; gap: 8px; margin-top: 16px; }
.koin-harga b { color: #0B5A40; font-family: var(--serif); font-size: 34px; font-weight: 600; letter-spacing: -1px;
  line-height: 1; font-variant-numeric: tabular-nums; }
.koin-harga span { color: #8B8F87; font-size: 12.5px; }
.koin-fitur { display: flex; flex-direction: column; gap: 12px; margin: 18px 0 0; padding: 18px 0 0; list-style: none;
  border-top: 1px solid #E6E0D4; }
.koin-fitur li { display: flex; align-items: flex-start; gap: 11px; color: #3C4A42; font-size: 14px; line-height: 20px; }
.koin-cek { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; width: 19px; height: 19px;
  margin-top: 1px; border-radius: 999px; color: #FFF8E7; font-size: 11px; }
.koin-cek i { font-size: 11px; }

.koin-cta { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; height: 54px;
  margin-top: 20px; border: 0; border-radius: 999px; font-family: inherit; font-size: 15px; font-weight: 700;
  color: #2A1D05; cursor: pointer; text-decoration: none;
  transition: transform .2s ease, box-shadow .3s ease, filter .2s ease; }
.koin-cta:hover { transform: translateY(-1px); filter: brightness(1.05); }
.koin-cta:active { transform: scale(.985); }
.koin-cta i { font-size: 17px; }
.koin-note { display: flex; align-items: center; justify-content: center; gap: 7px; margin: 14px 0 0;
  color: #7A7E73; font-size: 12.5px; line-height: 1.5; text-align: center; }

.koin-naik { animation: koin-naik .5s cubic-bezier(.2,.8,.2,1) both; }
@keyframes koin-naik { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

@media (max-width: 420px) {
  .koin-rinci { padding: 18px 16px; }
  .koin-nama { font-size: 22px; }
  .koin-harga b { font-size: 28px; }
}
@media (prefers-reduced-motion: reduce) {
  .koin-halo, .koin-naik { animation: none !important; }
  .koin-tab-geser { transition: none !important; }
}
`;

/* -------------------------------------- bagian 3D -------------------------------------- */

/** Pencahayaan studio buatan, tanpa berkas HDR dari luar. */
function buatLingkungan(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0xf3efe7);
  const sampah: Array<{ dispose: () => void }> = [];
  const panel = (w: number, h: number, daya: number, pos: [number, number, number], warna = 0xffffff) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(warna).multiplyScalar(daya), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
    sampah.push(geo, mat);
  };
  panel(22, 12, 7, [0, 14, 4]);
  panel(3, 16, 12, [-14, 2, 8], 0xfff1e2);
  panel(3, 16, 9, [14, 3, 7], 0xe4eeff);
  panel(10, 7, 2.2, [-7, 5, 16]);
  panel(7, 6, 5, [8, 8, 15]);
  panel(1, 12, 9, [1.5, 4, 17]);
  panel(26, 8, 2.6, [0, 6, -15]);
  panel(40, 40, 0.8, [0, -10, 0]);
  const target = pmrem.fromScene(env, 0.03);
  sampah.forEach((t) => t.dispose());
  pmrem.dispose();
  return target;
}

/** Mengubah data path SVG jadi emblem 3D bersudut halus, lebar sekitar 1,16 satuan. */
function geometriEmblem(d: string) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d.replace(/"/g, '')}"/></svg>`);
  const bentuk = data.paths.flatMap((p) => (p as unknown as { toShapes: (ccw?: boolean) => THREE.Shape[] }).toShapes(true));
  if (!bentuk.length) return null;
  const kotak = new THREE.Box2();
  bentuk.forEach((s) => s.getPoints(8).forEach((p) => kotak.expandByPoint(p)));
  const ukuran = kotak.getSize(new THREE.Vector2());
  const skala = 1.16 / Math.max(ukuran.x, ukuran.y, 1e-6);
  const geo = new THREE.ExtrudeGeometry(bentuk, {
    depth: 0.15 / skala, bevelEnabled: true, bevelThickness: 0.028 / skala, bevelSize: 0.02 / skala,
    bevelOffset: -0.012 / skala, bevelSegments: 5, curveSegments: 28,
  });
  geo.rotateX(Math.PI);
  geo.scale(skala, skala, skala);
  geo.center();
  return geo;
}

/** Cakram lembut + cincin tipis, jadi cahaya di belakang koin terpilih. */
function teksturCahaya() {
  const sisi = 512;
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = sisi;
  const ctx = kanvas.getContext('2d')!;
  const c = sisi / 2;
  const halo = ctx.createRadialGradient(c, c, 0, c, c, c);
  halo.addColorStop(0, 'rgba(255,255,255,.95)');
  halo.addColorStop(0.3, 'rgba(255,255,255,.5)');
  halo.addColorStop(0.55, 'rgba(255,255,255,.14)');
  halo.addColorStop(0.8, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, sisi, sisi);
  ctx.filter = 'blur(3px)';
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, sisi * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  const t = new THREE.CanvasTexture(kanvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Penampang cincin mengilap (jari-jari, tinggi), diputar mengelilingi sumbu koin.
const PROFIL: Array<[number, number]> = [
  [0.79, 0.05], [0.8, 0.084], [0.826, 0.108], [0.862, 0.116], [0.94, 0.116], [0.976, 0.105], [0.995, 0.08], [1, 0.044],
  [1, -0.044], [0.995, -0.08], [0.976, -0.105], [0.94, -0.116], [0.862, -0.116], [0.826, -0.108], [0.8, -0.084], [0.79, -0.05],
];

interface Hidup { aktif: number; rayakan: number; pilih: (i: number) => void; langkah: (arah: number) => void }

function buatPanggung(mount: HTMLDivElement, logam: Logam[], hidup: Hidup) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const kanvas = renderer.domElement;
  kanvas.style.cssText = 'display:block;width:100%;height:100%;outline:none;touch-action:pan-y';
  mount.appendChild(kanvas);

  const tenang = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  const env = buatLingkungan(renderer);
  scene.environment = env.texture;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  camera.position.set(0, 0.15, 9);
  camera.lookAt(0, 0, 0);

  const utama = new THREE.DirectionalLight(0xffffff, 1.6);
  utama.position.set(-3, 5, 6);
  scene.add(utama);
  const neon = new THREE.PointLight(0xffffff, 26, 9, 2);
  neon.position.set(0, 0.1, -1.4);
  scene.add(neon);

  const sampah: Array<{ dispose: () => void }> = [env];
  const simpan = <T extends { dispose: () => void }>(x: T) => (sampah.push(x), x);

  const geoCincin = simpan(new THREE.LatheGeometry(PROFIL.map(([x, y]) => new THREE.Vector2(x, y)), 128));
  const geoMuka = simpan(new THREE.CylinderGeometry(0.805, 0.805, 0.1, 96));
  const geoAlur = simpan(new THREE.TorusGeometry(0.69, 0.012, 12, 96));
  const geoSentuh = simpan(new THREE.CircleGeometry(1.08, 40));
  const matSentuh = simpan(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));

  let geoEmblem: THREE.BufferGeometry | null = null;
  try { geoEmblem = geometriEmblem(EMBLEM); } catch { geoEmblem = null; }
  if (geoEmblem) simpan(geoEmblem);

  const jumlah = logam.length;
  const sudut = (Math.PI * 2) / Math.max(jumlah, 3);
  const LEBAR = 2.95, DALAM = 1.5, CAHAYA = 6.9;

  const koin = logam.map((l, i) => {
    const matCincin = simpan(new THREE.MeshPhysicalMaterial({ color: l.rim, metalness: 1, roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }));
    const matMuka = simpan(new THREE.MeshPhysicalMaterial({ color: l.face, metalness: 1, roughness: 0.46 }));
    const matEmblem = simpan(new THREE.MeshPhysicalMaterial({ color: l.emblem, metalness: 0.85, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 }));
    const grup = new THREE.Group(), miring = new THREE.Group(), putar = new THREE.Group();
    grup.add(miring); miring.add(putar);
    const cincin = new THREE.Mesh(geoCincin, matCincin); cincin.rotation.x = Math.PI / 2;
    const muka = new THREE.Mesh(geoMuka, matMuka); muka.rotation.x = Math.PI / 2;
    putar.add(cincin, muka);
    [1, -1].forEach((sisi) => {
      const alur = new THREE.Mesh(geoAlur, matCincin);
      alur.position.z = sisi * 0.05;
      putar.add(alur);
      if (!geoEmblem) return;
      const emblem = new THREE.Mesh(geoEmblem, matEmblem);
      emblem.position.z = sisi * 0.1;
      if (sisi < 0) emblem.rotation.y = Math.PI;
      putar.add(emblem);
    });
    const sentuh = new THREE.Mesh(geoSentuh, matSentuh);
    sentuh.userData.index = i;
    grup.add(sentuh);
    scene.add(grup);
    return { grup, miring, putar, sentuh, mats: [matCincin, matMuka, matEmblem], putarAt: -10, sentilAt: -10, hover: 0, glow: new THREE.Color(l.glow) };
  });

  const texCahaya = simpan(teksturCahaya());
  const matCahaya = simpan(new THREE.MeshBasicMaterial({ map: texCahaya, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9 }));
  const geoCahaya = simpan(new THREE.PlaneGeometry(1, 1));
  const cahaya = new THREE.Mesh(geoCahaya, matCahaya);
  cahaya.position.set(0, 0, -3.2);
  cahaya.scale.setScalar(CAHAYA);
  scene.add(cahaya);

  /* -- interaksi -- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(0, 0);
  const tunjuk = { x: 0, y: 0, dalam: false, turunX: 0, turunY: 0, turun: false };
  let disorot = -1;
  const sasaran = koin.map((k) => k.sentuh);
  const letak = (e: PointerEvent) => {
    const r = kanvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tunjuk.x = ndc.x; tunjuk.y = ndc.y;
  };
  const cari = () => {
    ray.setFromCamera(ndc, camera);
    const kena = ray.intersectObjects(sasaran, false)[0];
    return kena ? (kena.object.userData.index as number) : -1;
  };
  const onMove = (e: PointerEvent) => {
    letak(e); tunjuk.dalam = true;
    const next = cari();
    if (next !== disorot) {
      disorot = next;
      if (next >= 0) koin[next].sentilAt = jalan;
      kanvas.style.cursor = next >= 0 ? 'pointer' : '';
    }
  };
  const onLeave = () => { tunjuk.dalam = false; tunjuk.turun = false; disorot = -1; kanvas.style.cursor = ''; };
  const onDown = (e: PointerEvent) => { letak(e); tunjuk.turun = true; tunjuk.turunX = e.clientX; tunjuk.turunY = e.clientY; };
  const onUp = (e: PointerEvent) => {
    if (!tunjuk.turun) return;
    tunjuk.turun = false;
    const dx = e.clientX - tunjuk.turunX;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(e.clientY - tunjuk.turunY)) { hidup.langkah(dx < 0 ? 1 : -1); return; }
    letak(e);
    const i = cari();
    if (i < 0) return;
    if (i === hidup.aktif) koin[i].putarAt = jalan; else hidup.pilih(i);
  };
  kanvas.addEventListener('pointermove', onMove);
  kanvas.addEventListener('pointerleave', onLeave);
  kanvas.addEventListener('pointerdown', onDown);
  kanvas.addEventListener('pointerup', onUp);
  kanvas.addEventListener('pointercancel', onLeave);

  /* -- gelung gambar -- */
  let akhir = performance.now(), jalan = 0, posisi = hidup.aktif, aktifLama = hidup.aktif, rayakanLama = hidup.rayakan;
  let miringX = 0, miringY = 0, raf = 0, nyala = false;
  const warnaCahaya = koin[hidup.aktif]?.glow.clone() ?? new THREE.Color('#ffffff');

  const bingkai = () => {
    raf = requestAnimationFrame(bingkai);
    const t = performance.now();
    const dt = Math.min((t - akhir) / 1000, 0.05);
    akhir = t; jalan += dt;
    const kini = jalan;
    const laju = (k: number) => 1 - Math.exp(-dt * k);

    if (hidup.aktif !== aktifLama) { aktifLama = hidup.aktif; if (koin[aktifLama]) koin[aktifLama].putarAt = kini; }
    if (hidup.rayakan !== rayakanLama) { rayakanLama = hidup.rayakan; if (koin[aktifLama]) koin[aktifLama].putarAt = kini; }

    let beda = (hidup.aktif - posisi) % jumlah;
    if (beda > jumlah / 2) beda -= jumlah;
    if (beda < -jumlah / 2) beda += jumlah;
    posisi += tenang ? beda : beda * laju(5.2);
    miringX += ((tunjuk.dalam ? tunjuk.y : 0) - miringX) * laju(6);
    miringY += ((tunjuk.dalam ? tunjuk.x : 0) - miringY) * laju(6);

    koin.forEach((k, i) => {
      let d = (i - posisi) % jumlah;
      if (d > jumlah / 2) d -= jumlah;
      if (d < -jumlah / 2) d += jumlah;
      const a = d * sudut;
      const depan = Math.max(0, 1 - Math.abs(d));
      k.hover += ((disorot === i ? 1 : 0) - k.hover) * laju(9);
      k.grup.position.set(Math.sin(a) * LEBAR, Math.sin(kini * 1.1 + i * 2.1) * 0.05 * (tenang ? 0 : 1), (Math.cos(a) - 1) * DALAM);
      k.grup.scale.setScalar(1 + depan * 0.2 + k.hover * 0.06);
      k.miring.rotation.set(-0.16 - miringX * 0.3 * depan, -a * 0.22 - 0.42 * depan + miringY * 0.38 * depan, -0.16);
      const p1 = Math.min(1, (kini - k.putarAt) / 1.15);
      const berputar = tenang ? 0 : (1 - Math.pow(1 - p1, 3)) * Math.PI * 2;
      const p2 = Math.min(1, (kini - k.sentilAt) / 0.7);
      const sentil = tenang ? 0 : Math.sin(p2 * Math.PI * 2) * (1 - p2) * 0.42;
      k.putar.rotation.y = berputar + sentil + Math.sin(kini * 0.8 + i) * 0.14 * depan * (tenang ? 0 : 1);
      k.putar.rotation.x = Math.cos(kini * 0.65 + i) * 0.05 * depan * (tenang ? 0 : 1);
      const daya = 0.5 + depan * 0.62 + k.hover * 0.18;
      k.mats.forEach((m) => (m.envMapIntensity = daya));
    });

    const tuju = koin[hidup.aktif]?.glow;
    if (tuju) warnaCahaya.lerp(tuju, laju(4));
    matCahaya.color.copy(warnaCahaya);
    matCahaya.opacity = 0.78 + Math.sin(kini * 1.7) * 0.1 * (tenang ? 0 : 1);
    cahaya.scale.setScalar(CAHAYA + Math.sin(kini * 1.7) * 0.2 * (tenang ? 0 : 1));
    neon.color.copy(warnaCahaya);
    renderer.render(scene, camera);
  };
  const mulai = () => { if (nyala) return; nyala = true; akhir = performance.now(); raf = requestAnimationFrame(bingkai); };
  const henti = () => { nyala = false; cancelAnimationFrame(raf); };

  const ukur = () => {
    const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(ukur);
  ro.observe(mount);
  ukur();
  // Berhenti menggambar saat bagian ini tidak terlihat, supaya baterai tidak terkuras.
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? mulai() : henti()), { threshold: 0.05 });
  io.observe(mount);
  mulai();

  return () => {
    henti(); ro.disconnect(); io.disconnect();
    kanvas.removeEventListener('pointermove', onMove);
    kanvas.removeEventListener('pointerleave', onLeave);
    kanvas.removeEventListener('pointerdown', onDown);
    kanvas.removeEventListener('pointerup', onUp);
    kanvas.removeEventListener('pointercancel', onLeave);
    sampah.forEach((s) => s.dispose());
    renderer.dispose();
    kanvas.remove();
  };
}

/* ------------------------------------- komponen ---------------------------------------- */

export default function PilihPaketKoin() {
  const mount = React.useRef<HTMLDivElement>(null);
  const [indeks, setIndeks] = React.useState(0);
  const [gagal, setGagal] = React.useState(false);
  const [harga, setHarga] = React.useState<string | null>(null);

  const paket = PAKET[indeks];
  const logam = PAKET.map((p) => p.logam);
  const aksen = paket.logam.glow;

  const pilih = (i: number) => setIndeks(((i % PAKET.length) + PAKET.length) % PAKET.length);

  const hidup = React.useRef<Hidup>({ aktif: 0, rayakan: 0, pilih: () => {}, langkah: () => {} });
  hidup.current.aktif = indeks;
  hidup.current.pilih = pilih;
  hidup.current.langkah = (arah) => pilih(indeks + arah);

  React.useEffect(() => {
    const el = mount.current;
    if (!el) return;
    try {
      return buatPanggung(el, logam, hidup.current);
    } catch {
      setGagal(true);
    }
  }, []);

  // Harga berjalan naik saat kartu Ebook pertama kali dipilih.
  React.useEffect(() => {
    if (!paket.angka) { setHarga(null); return; }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setHarga(null); return; }
    const mulai = performance.now();
    let raf = 0;
    const langkah = (t: number) => {
      const p = Math.min(1, (t - mulai) / 800);
      setHarga('Rp' + Math.round(paket.angka! * (1 - Math.pow(1 - p, 3))).toLocaleString('id-ID'));
      if (p < 1) raf = requestAnimationFrame(langkah);
    };
    raf = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(raf);
  }, [paket.id]);

  const padaTombol = (e: React.KeyboardEvent) => {
    const arah = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!arah) return;
    e.preventDefault();
    pilih(indeks + arah);
  };

  return (
    <div className="koin-wrap">
      <style>{GAYA}</style>

      {/* koin */}
      <div className="koin-panggung">
        {PAKET.map((p, i) => (
          <div
            key={p.id}
            aria-hidden
            className="koin-halo"
            style={{
              opacity: i === indeks ? 1 : 0,
              background: `radial-gradient(closest-side, ${p.logam.glow}70, ${p.logam.glow}22 55%, transparent)`,
            }}
          />
        ))}
        {gagal ? (
          <div className="koin-datar">
            {PAKET.map((p, i) => (
              <button
                key={p.id}
                type="button"
                aria-label={`Paket ${p.nama}`}
                onClick={() => pilih(i)}
                style={{
                  width: i === indeks ? 132 : 84,
                  height: i === indeks ? 132 : 84,
                  background: `radial-gradient(circle at 32% 28%, #fff, ${p.logam.rim} 38%, ${p.logam.face} 100%)`,
                  boxShadow: `0 0 0 6px ${p.logam.rim}99`,
                }}
              />
            ))}
          </div>
        ) : (
          <div ref={mount} style={{ position: 'absolute', inset: 0 }} aria-hidden />
        )}
      </div>

      {/* tab paket */}
      <div className="koin-tab" role="radiogroup" aria-label="Pilih paket" onKeyDown={padaTombol}
           style={{ gridTemplateColumns: `repeat(${PAKET.length}, minmax(0, 1fr))` }}>
        <span aria-hidden className="koin-tab-geser"
              style={{ width: `calc((100% - 8px) / ${PAKET.length})`, transform: `translateX(${indeks * 100}%)` }} />
        {PAKET.map((p, i) => (
          <button key={p.id} type="button" role="radio" aria-checked={i === indeks}
                  tabIndex={i === indeks ? 0 : -1} onClick={() => pilih(i)}>
            <span className="koin-tab-bulat"
                  style={{ background: `linear-gradient(135deg, #fff, ${p.logam.rim} 45%, ${p.logam.face})`, boxShadow: `0 0 8px ${p.logam.glow}` }} />
            {p.nama}
          </button>
        ))}
      </div>

      {/* rincian paket terpilih */}
      <div className="koin-rinci">
        <h3 className="koin-nama koin-naik" key={`${paket.id}-n`}>
          {paket.nama}
          {paket.lencana && (
            <span className="koin-lencana" style={{ background: `${aksen}2e`, color: '#8F6A1E' }}>{paket.lencana}</span>
          )}
        </h3>
        <p className="koin-ket">{paket.ket}</p>

        <div className="koin-harga koin-naik" key={`${paket.id}-h`}>
          <b>{harga ?? paket.harga}</b>
          <span>{paket.satuan}</span>
        </div>

        <ul className="koin-fitur" key={`${paket.id}-f`}>
          {paket.fitur.map((f, i) => (
            <li key={f} className="koin-naik" style={{ animationDelay: `${60 + i * 45}ms` }}>
              <span className="koin-cek" style={{ background: paket.logam.face }}>
                <i className="ph ph-check" aria-hidden="true" />
              </span>
              {f}
            </li>
          ))}
        </ul>

        {paket.aksi === 'beli' ? (
          // data-beli: ditangani src/scripts/toko.ts (lewat delegasi di document)
          <button type="button" className="koin-cta" data-beli
                  style={{ backgroundImage: `linear-gradient(-90deg, #E2BD66 0%, #D4AF5A 100%)`, boxShadow: `0 14px 30px -12px ${aksen}` }}>
            <i className="ph ph-qr-code hanya-manual" aria-hidden="true" />
            <span className="hanya-manual">Bayar via QRIS</span>
            <i className="ph ph-shopping-bag-open hanya-otomatis" aria-hidden="true" />
            <span className="hanya-otomatis">{paket.tombol}</span>
          </button>
        ) : (
          <a className="koin-cta" href={WA_VIP} target="_blank" rel="noopener"
             style={{ backgroundImage: 'linear-gradient(-90deg, #0F6B4C 0%, #073D2C 100%)', color: '#FFF8E7', boxShadow: `0 14px 30px -12px ${aksen}` }}>
            {paket.tombol}
            <i className="ph ph-arrow-up-right" aria-hidden="true" />
          </a>
        )}

        <p className="koin-note">
          <i className="ph ph-shield-check" aria-hidden="true" />
          {paket.aksi === 'beli'
            ? 'Bayar Rp125.000, tanpa biaya tambahan'
            : 'Harga mengikuti jumlah jamaah dan lama tinggal'}
        </p>
      </div>
    </div>
  );
}
