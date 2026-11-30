import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, Share2, Check, Database, Plus, Trash2, Edit3, Upload,
  User, LogOut, MapPin, ShieldCheck, MessageSquare,
  Home, FlaskConical, FolderOpen, X, Send, GraduationCap,
  FileText, Presentation, LayoutGrid, Calendar, Image as ImageIcon,
  Clock, Activity, PlayCircle, Video
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import {
  collection, doc, setDoc, getDoc, updateDoc,
  deleteDoc, onSnapshot
} from 'firebase/firestore';
import { auth, db } from './firebase';

const LOGO_KEY = 'dirui_assistant_custom_logo_v1';
const LANG_KEY = 'dirui_assistant_lang_v1';

const DEFAULT_BRAND_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="48" viewBox="0 0 160 48">
      <rect width="160" height="48" rx="8" fill="#ffffff"/>
      <text x="14" y="33" font-family="Arial, sans-serif" font-weight="900" font-style="italic" font-size="30" fill="#c8102e">DIRUI</text>
    </svg>`
  );

const UI_TEXT = {
  id: {
    appName: 'DIRUI Assistant',
    loginBtn: 'Masuk / Daftar',
    logoutBtn: 'Keluar',
    greeting: 'Halo',
    loadingApp: 'Memuat DIRUI Assistant...',
    serviceManagerLabel: 'Service Manager',
    cloudSync: 'Cloud Sync Aktif',
    publicMode: 'Mode Publik',
    searchPlaceholder: 'Cari alat, RS/Lab, kota, kategori, atau berita DIRUI...',
    mainMenuTitle: 'MENU UTAMA DIRUI ASSISTANT',
    dbCmsLink: '+ Database Manual & CMS',
    menus: {
      spec: 'Spesification Alat',
      pres: 'Modul Presentasi',
      klinis: 'Artikel Klinis',
      master: 'Master Product',
      berita: 'Update Berita DIRUI'
    },
    nav: {
      home: 'Beranda',
      catalog: 'Katalog',
      forum: 'Forum',
      admin: 'Admin/DB',
      profile: 'Profil'
    },
    popTitle: 'Peta Populasi DIRUI',
    popSub: 'Sebaran unit instrumen berdasarkan database SN List & instalasi',
    installTitle: 'Real-Time Installation Tracker',
    installSub: 'Progres instalasi & commissioning berjalan',
    videoTitle: 'Panduan Video Teknis DIRUI',
    videoSub: 'Video instalasi & troubleshooting langkah demi langkah',
    tabInstallVid: 'Video Instalasi',
    tabTroubleshootVid: 'Video Troubleshooting'
  },
  en: {
    appName: 'DIRUI Assistant',
    loginBtn: 'Sign In / Register',
    logoutBtn: 'Sign Out',
    greeting: 'Hello',
    loadingApp: 'Loading DIRUI Assistant...',
    serviceManagerLabel: 'Service Manager',
    cloudSync: 'Cloud Sync Active',
    publicMode: 'Public Mode',
    searchPlaceholder: 'Search instruments, hospitals/labs, cities, categories, or DIRUI news...',
    mainMenuTitle: 'DIRUI ASSISTANT MAIN MENU',
    dbCmsLink: '+ Manual DB & CMS',
    menus: {
      spec: 'Spesification Alat',
      pres: 'Modul Presentasi',
      klinis: 'Artikel Klinis',
      master: 'Master Product',
      berita: 'Update Berita DIRUI'
    },
    nav: {
      home: 'Home',
      catalog: 'Catalog',
      forum: 'Forum',
      admin: 'Admin/DB',
      profile: 'Profile'
    },
    popTitle: 'DIRUI Population Map',
    popSub: 'Instrument distribution based on SN List & installation database',
    installTitle: 'Real-Time Installation Tracker',
    installSub: 'Live installation & commissioning progress',
    videoTitle: 'DIRUI Technical Video Guides',
    videoSub: 'Step-by-step installation & troubleshooting videos',
    tabInstallVid: 'Installation Videos',
    tabTroubleshootVid: 'Troubleshooting Videos'
  },
  zh: {
    appName: 'DIRUI Assistant',
    loginBtn: '登录 / 注册',
    logoutBtn: '退出',
    greeting: '你好',
    loadingApp: '正在加载 DIRUI Assistant...',
    serviceManagerLabel: '服务经理',
    cloudSync: '云同步已开启',
    publicMode: '公开模式',
    searchPlaceholder: '搜索仪器、医院/实验室、城市、类别或迪瑞新闻...',
    mainMenuTitle: 'DIRUI ASSISTANT 主菜单',
    dbCmsLink: '+ 手动数据库与 CMS',
    menus: {
      spec: 'Spesification Alat',
      pres: 'Modul Presentasi',
      klinis: 'Artikel Klinis',
      master: 'Master Product',
      berita: 'Update Berita DIRUI'
    },
    nav: {
      home: '首页',
      catalog: '产品目录',
      forum: '技术论坛',
      admin: '后台/数据库',
      profile: '个人资料'
    },
    popTitle: 'DIRUI 装机分布地图',
    popSub: '基于 SN List 与安装数据库的仪器分布情况',
    installTitle: '实时安装进度追踪',
    installSub: '正在进行的安装与调试进度',
    videoTitle: 'DIRUI 技术视频指南',
    videoSub: '分步安装与故障排查视频指导',
    tabInstallVid: '安装视频',
    tabTroubleshootVid: '故障排查视频'
  }
};

const GUEST_PROFILE = {
  fullName: 'Partner / Tamu',
  role: 'Publik',
  company: 'PT DIRUI Indonesia',
  city: 'Cakung, Jakarta Timur',
  phone: '',
  bio: 'Silakan masuk untuk mengakses profil akun, riwayat wilayah kerja, dan manajemen data.',
  photoUrl: '',
  photoUpdatedAt: 0,
  email: ''
};

const MANAGER_PROFILE = {
  fullName: 'Aziz Subarkah',
  role: 'Service Manager',
  company: 'PT DIRUI Indonesia',
  city: 'Cakung, Jakarta Timur',
  phone: '+62 812-0000-0001',
  bio: 'Service Manager & Super Administrator DIRUI Assistant.',
  photoUrl: '',
  photoUpdatedAt: 0,
  email: ''
};

const INITIAL_TOOLS = [
  { id: 'bcc-3900', group: 'HEMATOLOGY', name: 'BCC-3900 3-Part Hematology Analyzer', subtitle: '3-Part Differential Hematology Analyzer', throughput: '60 tes/jam', docName: 'SpecSheet_BCC-3900.pdf' },
  { id: 'bf-6900-7200', group: 'HEMATOLOGY', name: 'BF-6900 / BF-7200 5-Part Hematology Analyzer', subtitle: '5-Part Differential Hematology Analyzer', throughput: '60 - 90 tes/jam', docName: 'Brochure_BF-6900_7200.pdf' },
  { id: 'cs-600b-1200', group: 'CLINICAL CHEMISTRY', name: 'CS-600B / CS-1200 Auto Chemistry Analyzer', subtitle: 'Fully Automated Clinical Chemistry Analyzer', throughput: '600 - 1200 tes/jam', docName: 'Brochure_CS-600B_1200.pdf' },
  { id: 'fus-3000p', group: 'URINALYSIS', name: 'DIRUI FUS-3000P Urine Analyzer', subtitle: 'Automated Urine Chemistry & Sediment Analyzer', throughput: '240 kimia | 120 sedimen/jam', docName: 'Brochure_FUS-3000P.pdf' },
  { id: 'dr-7000d', group: 'CLINICAL CHEMISTRY', name: 'DIRUI DR-7000D Semi-Auto Chemistry', subtitle: 'Semi-Automated Clinical Chemistry Analyzer', throughput: '7 Filter (Endpoint / Kinetic)', docName: 'User_Guide_DR-7000D.pdf' },
  { id: 'hc-300', group: 'URINALYSIS', name: 'DIRUI HC-300 Urine Strip Analyzer', subtitle: 'Automated Urine Strip Reader', throughput: '300 strip/jam', docName: 'Quick_Guide_HC-300.pdf' }
];

const INITIAL_SCHEMAS = [
  {
    id: 'log_instalasi_rs',
    collectionName: 'install_logs',
    tableName: 'Log Instalasi & Populasi RS',
    description: 'Database populasi instrumen DIRUI Indonesia (SN List) & log instalasi RS/Lab',
    columns: [
      { name: 'Rumah Sakit / Lab', type: 'Teks' },
      { name: 'Tipe Alat', type: 'Teks' },
      { name: 'Kategori', type: 'Teks' },
      { name: 'Kota / Provinsi', type: 'Teks' },
      { name: 'Distributor', type: 'Teks' },
      { name: 'Status', type: 'Teks' }
    ]
  },
  {
    id: 'spare_parts_catalog',
    collectionName: 'spare_parts_catalog',
    tableName: 'Spare Parts & Consumables',
    description: 'Database manual suku cadang & part number DIRUI',
    columns: [
      { name: 'Part Number', type: 'Teks' },
      { name: 'Nama Komponen', type: 'Teks' },
      { name: 'Kompatibel Alat', type: 'Teks' },
      { name: 'Stok', type: 'Angka' }
    ]
  }
];

// Ringkasan agregat populasi & sampel entri dari population dirui indonesia.xlsx (Sheet: SN List, 1.652 unit)
const EXCEL_POPULATION_SUMMARY = [
  {
    id: 'pop-jkt',
    region: 'DKI Jakarta',
    units: 296,
    models: 'H-100, H-500, BCC-3900, DR-7000D, FUS-2000',
    facilities: 'RDC Pusat - Rawagelam, RS & Lab Wilayah Jakarta',
    distributor: 'PT Enseval Medika Prima, PT Setia Anugerah Medika',
    status: 'Active / Commissioning Selesai'
  },
  {
    id: 'pop-sumut',
    region: 'Sumatera Utara',
    units: 151,
    models: 'H-100, BCC-3900, BCC-3600, DR-7000D, FUS-100',
    facilities: 'RSU Wulan Windy, Klinik Pakam Medical Center, RS Wilayah Medan & Padang Lawas',
    distributor: 'PT Setia Anugerah Medan, PT Enseval Medika Prima',
    status: 'Active / Commissioning Selesai'
  },
  {
    id: 'pop-jabar',
    region: 'Jawa Barat',
    units: 137,
    models: 'H-100, H-500, BCC-3900, DR-7000D, FUS-1000',
    facilities: 'RSUD Kota Bekasi, Puskesmas Pengasinan, RS & Lab Depok / Bogor / Bandung',
    distributor: 'PT Enseval Medika Prima, PT Setia Anugerah Medika',
    status: 'Active / Commissioning Selesai'
  },
  {
    id: 'pop-jatim',
    region: 'Jawa Timur',
    units: 109,
    models: 'FUS-1000, FUS-100, H-100, BCC-3900, DR-7000D',
    facilities: 'RSUD Dr. Iskak Tulungagung, RSUD Jatirogo Tuban, RS Surabaya & Sumenep',
    distributor: 'PT Enseval Medika Prima, PT Anugerah Paripurna Medika',
    status: 'Active / Commissioning Selesai'
  },
  {
    id: 'pop-jateng',
    region: 'Jawa Tengah & DIY',
    units: 87,
    models: 'H-100, H-500, BCC-3900, DR-7000D',
    facilities: 'RS & Fasilitas Kesehatan Banyumas, Rembang, Bantul & sekitarnya',
    distributor: 'PT Enseval Medika Prima, PT Setia Anugerah Medika',
    status: 'Active / Commissioning Selesai'
  },
  {
    id: 'pop-sumatera-lain',
    region: 'Sumatera (Riau, Sumbar, Sumsel & Lainnya)',
    units: 62,
    models: 'FUS-1000, H-100, BCC-3900, DR-7000D',
    facilities: 'RS Awal Bros Pekanbaru, RS & Lab Padang, Nias & Sumatera Selatan',
    distributor: 'PT Enseval Medika Prima, PT Setia Anugerah Medika',
    status: 'Active / Commissioning Selesai'
  },
  {
    id: 'pop-kaltim',
    region: 'Kalimantan Timur',
    units: 19,
    models: 'H-800, FUS-1000, BCC-3900, DR-7000D',
    facilities: 'RSUD Abdul Wahab Sjahranie Samarinda, RSUD A.M. Parikesit Tenggarong',
    distributor: 'PT Enseval Medika Prima',
    status: 'Active / Commissioning Selesai'
  },
  {
    id: 'pop-indonesia-timur',
    region: 'Bali, Nusa Tenggara & Sulawesi',
    units: 34,
    models: 'H-100, FUS-3000P, BCC-3900, DR-7000D',
    facilities: 'Dinkes Karangasem Denpasar, NTB, RS Mitra Wilayah Timur',
    distributor: 'PT Enseval Medika Prima, PT Setia Anugerah Medika',
    status: 'Active / Commissioning Selesai'
  },
  {
    id: 'pop-unassigned',
    region: 'Wilayah Belum Tercatat di Alamat',
    units: 774,
    models: 'H-100 (510), DR-7000D (214), H-500 (183), BCC-3900 (164)',
    facilities: 'Data S/N & Pelanggan pada SN List (Total Populasi Terdata: 1.652 Unit)',
    distributor: 'PT Enseval Medika Prima, PT Setia Anugerah Medika, PT Itama Ranoraya',
    status: 'Terdaftar di SN List'
  }
];

const INITIAL_RECORDS = [
  { id: 'rec-inst-1', schemaId: 'log_instalasi_rs', recordCode: 'FUS0308', values: { 'Rumah Sakit / Lab': 'RSUD Kota Bekasi', 'Tipe Alat': 'FUS-1000', Kategori: 'Urinalysis', 'Kota / Provinsi': 'Jawa Barat', Distributor: 'PT Enseval Medika Prima', Status: 'Commissioning Selesai' } },
  { id: 'rec-inst-2', schemaId: 'log_instalasi_rs', recordCode: 'FUS0307', values: { 'Rumah Sakit / Lab': 'RSUD DR ISKAK TULUNGAGUNG', 'Tipe Alat': 'FUS-1000', Kategori: 'Urinalysis', 'Kota / Provinsi': 'Jawa Timur', Distributor: 'PT Enseval Medika Prima', Status: 'Commissioning Selesai' } },
  { id: 'rec-inst-3', schemaId: 'log_instalasi_rs', recordCode: 'H800-SMD', values: { 'Rumah Sakit / Lab': 'RSUD ABDUL WAHAB SJAHRANIE', 'Tipe Alat': 'H-800', Kategori: 'Urinalysis', 'Kota / Provinsi': 'Kalimantan Timur', Distributor: 'PT Enseval Medika Prima', Status: 'Commissioning Selesai' } },
  { id: 'rec-inst-4', schemaId: 'log_instalasi_rs', recordCode: 'FUS0292', values: { 'Rumah Sakit / Lab': 'RSUD A.M. PARIKESIT', 'Tipe Alat': 'FUS-1000', Kategori: 'Urinalysis', 'Kota / Provinsi': 'Kalimantan Timur', Distributor: 'PT Enseval Medika Prima', Status: 'Training Operator' } },
  { id: 'rec-inst-5', schemaId: 'log_instalasi_rs', recordCode: 'FUS0401', values: { 'Rumah Sakit / Lab': 'RS AWAL BROS PEKANBARU', 'Tipe Alat': 'FUS-1000', Kategori: 'Urinalysis', 'Kota / Provinsi': 'Sumatera (Riau, Sumbar, Sumsel & Lainnya)', Distributor: 'PT Enseval Medika Prima', Status: 'Instalasi & Kalibrasi' } },
  { id: 'rec-sp-1', schemaId: 'spare_parts_catalog', recordCode: 'DR-SP-3001', values: { 'Part Number': 'DR-SP-3001', 'Nama Komponen': 'Flowcell Sedimen & Seal Kit', 'Kompatibel Alat': 'DIRUI FUS-3000P', Stok: '12' } }
];

const INITIAL_USERS = [
  { id: 'u-1', fullName: 'Aziz Subarkah', role: 'Service Manager', company: 'PT DIRUI Indonesia', city: 'Bekasi, Jawa Barat' },
  { id: 'u-2', fullName: 'Budi Santoso', role: 'Teknisi Partner', company: 'PT Medika Nusantara', city: 'Bandung, Jawa Barat' }
];

const INITIAL_FORUM = [
  {
    id: 'fp-1',
    instrument: 'FUS-3000P',
    category: 'Urinalysis',
    location: 'Bandung, Jawa Barat',
    title: 'FUS-3000P muncul peringatan E-312 saat running kontrol pagi, solusinya?',
    body: 'Unit FUS-3000P muncul E-312 setelah ganti Sheath Fluid.',
    authorLine: 'Oleh: Budi Santoso (Teknisi Partner)',
    managerName: 'Aziz Subarkah',
    managerRole: 'Service Manager',
    reply: 'Jalankan Debubble 2x di menu Maintenance, tunggu 3 menit, lalu lakukan Focus Calibration.'
  }
];

const INITIAL_MODULE_DOCS = [
  {
    id: 'mod-spec-1',
    menu: 'Spesification Alat',
    title: 'Spesifikasi Teknis DIRUI FUS-3000P & BCC-3900',
    instrument: 'FUS-3000P / BCC-3900',
    desc: 'Throughput 240 kimia + 120 sedimen/jam (FUS-3000P) dan 60 tes/jam 3-part differential (BCC-3900).',
    fileName: 'SpecSheet_FUS3000P_BCC3900.pdf',
    fileUrl: ''
  },
  {
    id: 'mod-pres-1',
    menu: 'Modul Presentasi',
    title: 'Deck Presentasi Solusi Laboratorium DIRUI',
    instrument: 'CS-600B / CS-1200 / BF-6900',
    desc: 'Materi presentasi alur kerja, kapasitas pemeriksaan, dan keunggulan instrumen DIRUI.',
    fileName: 'Deck_Solusi_Lab_DIRUI.pdf',
    fileUrl: ''
  },
  {
    id: 'mod-klinis-1',
    menu: 'Artikel Klinis',
    title: 'Evaluasi Sedimen Urin & Parameter Hematologi Rutin',
    instrument: 'FUS-3000P / HC-300 / BCC-3900',
    desc: 'Catatan klinis interpretasi hasil pemeriksaan dan pengendalian mutu harian di laboratorium.',
    fileName: 'Artikel_Klinis_DIRUI.pdf',
    fileUrl: ''
  },
  {
    id: 'mod-master-1',
    menu: 'Master Product',
    title: 'Daftar Induk Produk & Seri Instrumen DIRUI',
    instrument: 'Hematology | Chemistry | Urinalysis',
    desc: 'Referensi utama tipe alat DIRUI (BCC-3900, BF-6900/7200, CS-600B/1200, DR-7000D, HC-300, FUS-3000P).',
    fileName: 'Master_Product_DIRUI.pdf',
    fileUrl: ''
  },
  {
    id: 'mod-berita-1',
    menu: 'Update Berita DIRUI',
    title: 'Pembaruan Layanan Teknis & Dukungan Lapangan DIRUI',
    instrument: 'Nasional',
    desc: 'Informasi terbaru terkait dukungan aplikasi, pelatihan operator, dan ketersediaan referensi teknis.',
    fileName: 'Update_Berita_DIRUI.pdf',
    fileUrl: ''
  }
];

const INITIAL_VIDEO_GUIDES = [
  {
    id: 'vid-inst-1',
    type: 'installation',
    instrument: 'FUS-3000P',
    title: 'Instalasi & Commissioning Awal DIRUI FUS-3000P',
    duration: '06:45',
    videoUrl: '',
    summary: 'Cek grounding & jalur drainase, pasang Sheath Fluid & reagen, jalankan initial check dan focus calibration.'
  },
  {
    id: 'vid-inst-2',
    type: 'installation',
    instrument: 'BCC-3900',
    title: 'Unboxing, Penempatan & Setup Awal BCC-3900',
    duration: '05:30',
    videoUrl: '',
    summary: 'Pastikan meja rata & suhu ruang stabil, hubungkan reagen hematologi, priming jalur, dan uji background.'
  },
  {
    id: 'vid-ts-1',
    type: 'troubleshooting',
    instrument: 'FUS-3000P',
    title: 'Penanganan Peringatan E-312 & Prosedur Debubble',
    duration: '04:20',
    videoUrl: '',
    summary: 'Periksa kondisi Sheath Fluid & selang, jalankan Debubble 2x di Maintenance, tunggu 3 menit, lalu cek ulang.'
  },
  {
    id: 'vid-ts-2',
    type: 'troubleshooting',
    instrument: 'CS-600B / CS-1200',
    title: 'Pengecekan Optik, Probe & Pembersihan Jalur Kimia Klinik',
    duration: '05:50',
    videoUrl: '',
    summary: 'Lakukan wash cycle terjadwal, periksa kebersihan sample/reagent probe, dan verifikasi blank/kalibrasi.'
  }
];

const REGION_COORDS = [
  { x: 24, y: 68 },
  { x: 14, y: 34 },
  { x: 29, y: 72 },
  { x: 38, y: 74 },
  { x: 33, y: 73 },
  { x: 17, y: 46 },
  { x: 48, y: 46 },
  { x: 58, y: 58 },
  { x: 76, y: 60 }
];

function getEmbedUrl(url = '') {
  const clean = url.trim();
  if (!clean) return '';
  if (clean.includes('youtube.com/watch?v=')) {
    const id = clean.split('v=')[1]?.split('&')[0];
    return id ? `https://www.youtube.com/embed/${id}` : '';
  }
  if (clean.includes('youtu.be/')) {
    const id = clean.split('youtu.be/')[1]?.split('?')[0];
    return id ? `https://www.youtube.com/embed/${id}` : '';
  }
  if (clean.includes('youtube.com/embed/')) {
    return clean;
  }
  return '';
}

function getInstallProgress(status = '') {
  const s = status.toLowerCase();
  if (s.includes('selesai') || s.includes('done') || s.includes('commissioning')) return 100;
  if (s.includes('training') || s.includes('qc') || s.includes('kalibrasi')) return 80;
  if (s.includes('instal') || s.includes('pasang')) return 55;
  if (s.includes('persiapan') || s.includes('survey')) return 25;
  return 45;
}

function DigitalClock({ lang = 'id' }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const locale = lang === 'en' ? 'en-US' : lang === 'zh' ? 'zh-CN' : 'id-ID';
  const timeStr = now.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const dateStr = now.toLocaleDateString(locale, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div className="flex items-center justify-between gap-2 bg-[#7a071b]/70 border border-white/15 rounded-2xl px-3.5 py-2 mb-3.5 text-white">
      <div className="flex items-center gap-1.5 text-xs text-rose-100 truncate">
        <Clock className="w-3.5 h-3.5 text-pink-200 shrink-0" />
        <span className="truncate">{dateStr}</span>
      </div>
      <span className="font-mono text-xs font-extrabold tracking-wider tabular-nums shrink-0 bg-white/15 px-2.5 py-0.5 rounded-full">
        {timeStr} WIB
      </span>
    </div>
  );
}

function compressPhoto(file, maxSize = 480, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gambar tidak valid.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height >= width && height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function getPhotoSrc(photoUrl, photoUpdatedAt) {
  if (!photoUrl) return '';
  if (photoUrl.startsWith('data:')) return photoUrl;
  const sep = photoUrl.includes('?') ? '&' : '?';
  return `${photoUrl}${sep}t=${photoUpdatedAt || 1}`;
}

export default function App() {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem(LANG_KEY) || 'id';
    } catch {
      return 'id';
    }
  });
  const t = UI_TEXT[lang] || UI_TEXT.id;

  const handleChangeLang = (nextLang) => {
    setLang(nextLang);
    try {
      localStorage.setItem(LANG_KEY, nextLang);
    } catch {}
  };

  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState(GUEST_PROFILE);
  const [profileDraft, setProfileDraft] = useState(GUEST_PROFILE);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [logoSrc, setLogoSrc] = useState(() => {
    try {
      return localStorage.getItem(LOGO_KEY) || '/dirui-logo.png';
    } catch {
      return '/dirui-logo.png';
    }
  });

  const [activeNav, setActiveNav] = useState('home');
  const [adminSubTab, setAdminSubTab] = useState('db_manual');
  const [forumFilter, setForumFilter] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regCompany, setRegCompany] = useState('PT DIRUI Indonesia');
  const [regCity, setRegCity] = useState('');
  const [regRole, setRegRole] = useState('Teknisi');
  const [authMsg, setAuthMsg] = useState('');

  const [tools, setTools] = useState(INITIAL_TOOLS);
  const [schemas, setSchemas] = useState(INITIAL_SCHEMAS);
  const [selectedSchemaId, setSelectedSchemaId] = useState('log_instalasi_rs');
  const [records, setRecords] = useState(INITIAL_RECORDS);
  const [usersList, setUsersList] = useState(INITIAL_USERS);
  const [trainings, setTrainings] = useState([]);
  const [forumPosts, setForumPosts] = useState(INITIAL_FORUM);

  const [selectedSpotId, setSelectedSpotId] = useState('');
  const [videoGuides, setVideoGuides] = useState(INITIAL_VIDEO_GUIDES);
  const [videoTab, setVideoTab] = useState('installation');
  const [videoForm, setVideoForm] = useState({
    type: 'installation',
    instrument: 'FUS-3000P',
    title: '',
    duration: '05:00',
    videoUrl: '',
    summary: ''
  });
  const [editingVideoId, setEditingVideoId] = useState(null);

  const [showCreateTable, setShowCreateTable] = useState(false);
  const [newTableTitle, setNewTableTitle] = useState('');
  const [newTableCollection, setNewTableCollection] = useState('custom_collection');
  const [newTableColsRaw, setNewTableColsRaw] = useState('Kode, Nama Item, Unit, Status');
  const [newColumnName, setNewColumnName] = useState('');
  const [newColumnType, setNewColumnType] = useState('Teks');

  const [showRecordModal, setShowRecordModal] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [recordValues, setRecordValues] = useState({});

  const [showToolModal, setShowToolModal] = useState(false);
  const [editingToolId, setEditingToolId] = useState(null);
  const [toolForm, setToolForm] = useState({ group: 'HEMATOLOGY', name: '', subtitle: '', throughput: '', docName: '' });

  const [showAskModal, setShowAskModal] = useState(false);
  const [askTitle, setAskTitle] = useState('');
  const [askBody, setAskBody] = useState('');
  const [askInstrument, setAskInstrument] = useState('FUS-3000P');
  const [askCategory, setAskCategory] = useState('Urinalysis');
  const [replyDrafts, setReplyDrafts] = useState({});

  const [activeModuleMenu, setActiveModuleMenu] = useState(null);
  const [moduleDocs, setModuleDocs] = useState(INITIAL_MODULE_DOCS);
  const [editingModuleId, setEditingModuleId] = useState(null);
  const [moduleForm, setModuleForm] = useState({
    title: '',
    instrument: '',
    desc: '',
    fileName: '',
    fileUrl: ''
  });

  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    facility: '',
    city: '',
    instrument: 'FUS-3000P',
    serviceType: 'Training Operator',
    preferredDate: ''
  });
  const [bookingList, setBookingList] = useState([
    {
      id: 'bk-1',
      facility: 'Labkesda / RS Partner',
      city: 'Bekasi, Jawa Barat',
      instrument: 'FUS-3000P',
      serviceType: 'Training Operator',
      preferredDate: '2026-12-10',
      status: 'Terjadwal'
    }
  ]);

  const ADMIN_EMAILS = ['aziz@dirui.com.cn'];

  const isAdmin =
    Boolean(currentUser) &&
    ADMIN_EMAILS.includes((currentUser.email || '').trim().toLowerCase());

  const requireAdmin = () => {
    if (!isAdmin) {
      setAuthMode('login');
      setShowAuthModal(true);
      setAuthMsg('Hanya Aziz Subarkah (Service Manager) yang dapat mengubah data atau membuka Admin/DB.');
      return false;
    }
    return true;
  };

  useEffect(() => {
    let unsub = () => {};
    try {
      unsub = onAuthStateChanged(auth, async (user) => {
        setCurrentUser(user);
        if (!user) {
          setUserProfile(GUEST_PROFILE);
          setProfileDraft(GUEST_PROFILE);
          setAuthReady(true);
          return;
        }
        const isOwner = ADMIN_EMAILS.includes((user.email || '').trim().toLowerCase());
        const fallback = isOwner
          ? { ...MANAGER_PROFILE, email: user.email || '' }
          : { ...GUEST_PROFILE, fullName: user.email?.split('@')[0] || 'User DIRUI', role: 'Teknisi', email: user.email || '' };
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          const merged = snap.exists()
            ? {
                ...fallback,
                ...snap.data(),
                role: isOwner
                  ? 'Service Manager'
                  : snap.data().role === 'Service Manager'
                  ? 'Teknisi'
                  : (snap.data().role || 'Teknisi'),
                photoUpdatedAt: snap.data().photoUpdatedAt || Date.now()
              }
            : fallback;
          setUserProfile(merged);
          setProfileDraft(merged);
        } catch {
          setUserProfile(fallback);
          setProfileDraft(fallback);
        } finally {
          setAuthReady(true);
        }
      });
    } catch {
      setAuthReady(true);
    }
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsubs = [];
    try {
      unsubs.push(onSnapshot(collection(db, 'portal_tools'), (s) => { if (!s.empty) setTools(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'portal_schemas'), (s) => { if (!s.empty) setSchemas(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'portal_records'), (s) => { if (!s.empty) setRecords(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'users'), (s) => { if (!s.empty) setUsersList(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'portal_forum'), (s) => { if (!s.empty) setForumPosts(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'portal_trainings'), (s) => { setTrainings(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'portal_modules'), (s) => { if (!s.empty) setModuleDocs(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'portal_bookings'), (s) => { if (!s.empty) setBookingList(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'portal_video_guides'), (s) => { if (!s.empty) setVideoGuides(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
    } catch {}
    return () => unsubs.forEach((u) => u());
  }, []);

  const installRecords = useMemo(
    () =>
      records.filter(
        (r) =>
          r.schemaId === 'log_instalasi_rs' ||
          Boolean(r.values?.['Rumah Sakit / Lab']) ||
          Boolean(r.values?.['Kota / Provinsi'])
      ),
    [records]
  );

  const populationSpots = useMemo(() => {
    const baseSpots = EXCEL_POPULATION_SUMMARY.map((item, idx) => {
      const coord = REGION_COORDS[idx % REGION_COORDS.length];
      return {
        ...item,
        x: coord.x,
        y: coord.y,
        extraUnits: 0,
        extraModels: new Set(),
        extraFacilities: new Set()
      };
    });

    const spotMap = new Map(baseSpots.map((sp) => [sp.region.toLowerCase(), sp]));

    installRecords.forEach((rec, idx) => {
      const val = rec.values || {};
      const area = (val['Kota / Provinsi'] || '').trim();
      const model = (val['Tipe Alat'] || 'Instrumen DIRUI').trim();
      const facility = (val['Rumah Sakit / Lab'] || '').trim();
      const lowerArea = area.toLowerCase();

      let matched = null;
      if (lowerArea.includes('jakarta')) matched = spotMap.get('dki jakarta');
      else if (lowerArea.includes('sumatera utara') || lowerArea.includes('north sumatra') || lowerArea.includes('medan')) matched = spotMap.get('sumatera utara');
      else if (lowerArea.includes('jawa barat') || lowerArea.includes('west java') || lowerArea.includes('bekasi') || lowerArea.includes('bandung') || lowerArea.includes('bogor') || lowerArea.includes('depok')) matched = spotMap.get('jawa barat');
      else if (lowerArea.includes('jawa timur') || lowerArea.includes('east java') || lowerArea.includes('surabaya')) matched = spotMap.get('jawa timur');
      else if (lowerArea.includes('jawa tengah') || lowerArea.includes('central java') || lowerArea.includes('yogyakarta')) matched = spotMap.get('jawa tengah & diy');
      else if (lowerArea.includes('kalimantan timur') || lowerArea.includes('samarinda') || lowerArea.includes('bontang')) matched = spotMap.get('kalimantan timur');
      else if (lowerArea.includes('sulawesi') || lowerArea.includes('bali') || lowerArea.includes('denpasar') || lowerArea.includes('nusa tenggara')) matched = spotMap.get('bali, nusa tenggara & sulawesi');
      else if (area) matched = spotMap.get(lowerArea);

      if (matched) {
        matched.extraUnits += 1;
        matched.extraModels.add(model);
        if (facility) matched.extraFacilities.add(facility);
      } else if (area) {
        const coord = REGION_COORDS[(idx + 2) % REGION_COORDS.length];
        const newId = `spot-${lowerArea.replace(/[^a-z0-9]+/g, '-')}`;
        if (!spotMap.has(lowerArea)) {
          spotMap.set(lowerArea, {
            id: newId,
            region: area,
            units: 1,
            models,
            facilities: facility,
            distributor: val.Distributor || 'PT DIRUI Indonesia',
            status: val.Status || 'Active',
            x: coord.x,
            y: coord.y,
            extraUnits: 0,
            extraModels: new Set(),
            extraFacilities: new Set()
          });
        }
      }
    });

    return Array.from(spotMap.values()).map((sp) => {
      const combinedModels = Array.from(new Set([...sp.models.split(',').map((s) => s.trim()).filter(Boolean), ...sp.extraModels])).join(', ');
      const combinedFacilities = Array.from(new Set([...sp.facilities.split(',').map((s) => s.trim()).filter(Boolean), ...sp.extraFacilities])).join(', ');
      return {
        id: sp.id,
        region: sp.region,
        units: sp.units + sp.extraUnits,
        models: combinedModels,
        facilities: combinedFacilities,
        distributor: sp.distributor,
        status: sp.status,
        x: sp.x,
        y: sp.y
      };
    });
  }, [installRecords]);

  const activeSpot =
    populationSpots.find((s) => s.id === selectedSpotId) || populationSpots[0] || null;

  const totalPopulationUnits = useMemo(
    () => populationSpots.reduce((sum, item) => sum + (Number(item.units) || 0), 0),
    [populationSpots]
  );

  const handleCycleInstallStatus = (rec) => {
    if (!requireAdmin()) return;
    const order = ['Persiapan Lokasi', 'Instalasi & Kalibrasi', 'Training Operator', 'Commissioning Selesai'];
    const curStatus = rec.values?.Status || order[0];
    const idx = order.findIndex((s) => s.toLowerCase() === curStatus.toLowerCase());
    const nextStatus = order[(idx + 1) % order.length];
    const nextValues = { ...(rec.values || {}), Status: nextStatus };
    setRecords((prev) => prev.map((r) => (r.id === rec.id ? { ...r, values: nextValues } : r)));
    updateDoc(doc(db, 'portal_records', rec.id), { values: nextValues }).catch(() => {});
  };

  const handleSaveVideoGuide = (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!videoForm.title.trim()) return;
    const id = editingVideoId || `vid-${Date.now()}`;
    const payload = {
      id,
      type: videoForm.type || videoTab,
      instrument: videoForm.instrument.trim() || 'DIRUI',
      title: videoForm.title.trim(),
      duration: videoForm.duration.trim() || '05:00',
      videoUrl: videoForm.videoUrl.trim(),
      summary: videoForm.summary.trim()
    };
    setVideoGuides((prev) =>
      editingVideoId ? prev.map((v) => (v.id === id ? payload : v)) : [payload, ...prev]
    );
    setDoc(doc(db, 'portal_video_guides', id), payload, { merge: true }).catch(() => {});
    setEditingVideoId(null);
    setVideoForm({
      type: videoTab,
      instrument: 'FUS-3000P',
      title: '',
      duration: '05:00',
      videoUrl: '',
      summary: ''
    });
  };

  const activeSchema = schemas.find((s) => s.id === selectedSchemaId) || schemas[0];
  const activeRecords = records.filter((r) => r.schemaId === activeSchema?.id);

  const handleUploadLogo = (e) => {
    if (!requireAdmin()) {
      e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      setLogoSrc(url);
      try { localStorage.setItem(LOGO_KEY, url); } catch {}
      setDoc(doc(db, 'portal_settings', 'branding'), { logoUrl: url }, { merge: true }).catch(() => {});
    };
    reader.readAsDataURL(file);
  };

  const handleCreateNewTable = (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!newTableTitle.trim()) return;
    const cols = newTableColsRaw.split(',').map((c) => c.trim()).filter(Boolean).map((name) => ({ name, type: 'Teks' }));
    const id = `tbl-${Date.now()}`;
    const nextSchema = {
      id,
      collectionName: (newTableCollection || newTableTitle).toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
      tableName: newTableTitle.trim(),
      description: 'Database manual DIRUI Assistant',
      columns: cols.length ? cols : [{ name: 'Item', type: 'Teks' }]
    };
    setSchemas((prev) => [...prev, nextSchema]);
    setSelectedSchemaId(id);
    setNewTableTitle('');
    setShowCreateTable(false);
    setDoc(doc(db, 'portal_schemas', id), nextSchema).catch(() => {});
  };

  const handleAddColumn = (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!newColumnName.trim() || !activeSchema) return;
    const nextSchema = { ...activeSchema, columns: [...activeSchema.columns, { name: newColumnName.trim(), type: newColumnType }] };
    setSchemas((prev) => prev.map((s) => (s.id === activeSchema.id ? nextSchema : s)));
    setNewColumnName('');
    setDoc(doc(db, 'portal_schemas', activeSchema.id), nextSchema).catch(() => {});
  };

  const openAddRecord = () => {
    if (!requireAdmin()) return;
    setEditingRecordId(null);
    const init = {};
    (activeSchema?.columns || []).forEach((c) => { init[c.name] = ''; });
    setRecordValues(init);
    setShowRecordModal(true);
  };

  const openEditRecord = (rec) => {
    if (!requireAdmin()) return;
    setEditingRecordId(rec.id);
    setRecordValues({ ...(rec.values || {}) });
    setShowRecordModal(true);
  };

  const handleSaveRecord = (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!activeSchema) return;
    if (editingRecordId) {
      setRecords((prev) => prev.map((r) => (r.id === editingRecordId ? { ...r, values: recordValues } : r)));
      updateDoc(doc(db, 'portal_records', editingRecordId), { values: recordValues }).catch(() => {});
    } else {
      const id = `rec-${Date.now()}`;
      const created = { id, schemaId: activeSchema.id, recordCode: id, values: recordValues };
      setRecords((prev) => [created, ...prev]);
      setDoc(doc(db, 'portal_records', id), created).catch(() => {});
    }
    setShowRecordModal(false);
  };

  const handleDeleteRecord = (id) => {
    if (!requireAdmin()) return;
    setRecords((prev) => prev.filter((r) => r.id !== id));
    deleteDoc(doc(db, 'portal_records', id)).catch(() => {});
  };

  const handleDeleteSchema = (id) => {
    if (!requireAdmin()) return;
    if (schemas.length <= 1) return;
    const rest = schemas.filter((s) => s.id !== id);
    setSchemas(rest);
    if (selectedSchemaId === id) setSelectedSchemaId(rest[0].id);
    deleteDoc(doc(db, 'portal_schemas', id)).catch(() => {});
  };

  const openAddTool = () => {
    if (!requireAdmin()) return;
    setEditingToolId(null);
    setToolForm({ group: 'HEMATOLOGY', name: '', subtitle: '', throughput: '', docName: '' });
    setShowToolModal(true);
  };

  const openEditTool = (tool) => {
    if (!requireAdmin()) return;
    setEditingToolId(tool.id);
    setToolForm({ group: tool.group || 'HEMATOLOGY', name: tool.name || '', subtitle: tool.subtitle || '', throughput: tool.throughput || '', docName: tool.docName || '' });
    setShowToolModal(true);
  };

  const handleSaveTool = (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!toolForm.name.trim()) return;
    if (editingToolId) {
      const updated = { id: editingToolId, ...toolForm };
      setTools((prev) => prev.map((t) => (t.id === editingToolId ? updated : t)));
      setDoc(doc(db, 'portal_tools', editingToolId), updated).catch(() => {});
    } else {
      const id = `tool-${Date.now()}`;
      const created = { id, ...toolForm };
      setTools((prev) => [created, ...prev]);
      setDoc(doc(db, 'portal_tools', id), created).catch(() => {});
    }
    setShowToolModal(false);
  };

  const handleDeleteTool = (id) => {
    if (!requireAdmin()) return;
    setTools((prev) => prev.filter((t) => t.id !== id));
    deleteDoc(doc(db, 'portal_tools', id)).catch(() => {});
  };

  const handleCreateQuestion = (e) => {
    e.preventDefault();
    if (!askTitle.trim()) return;
    const post = {
      id: `fp-${Date.now()}`,
      instrument: askInstrument,
      category: askCategory,
      location: userProfile.city || 'Indonesia',
      title: askTitle.trim(),
      body: askBody.trim(),
      authorLine: `Oleh: ${userProfile.fullName} (${userProfile.role})`,
      managerName: MANAGER_PROFILE.fullName,
      managerRole: MANAGER_PROFILE.role,
      reply: ''
    };
    setForumPosts((prev) => [post, ...prev]);
    setAskTitle('');
    setAskBody('');
    setShowAskModal(false);
    setDoc(doc(db, 'portal_forum', post.id), post).catch(() => {});
  };

  const handleSendReply = (postId) => {
    if (!requireAdmin()) return;
    const text = (replyDrafts[postId] || '').trim();
    if (!text) return;
    const name = userProfile.fullName || MANAGER_PROFILE.fullName;
    const role = MANAGER_PROFILE.role;
    setForumPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, reply: text, managerName: name, managerRole: role } : p)));
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    updateDoc(doc(db, 'portal_forum', postId), { reply: text, managerName: name, managerRole: role }).catch(() => {});
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressPhoto(file, 480, 0.78);
      setProfileDraft((prev) => ({ ...prev, photoUrl: compressed, photoUpdatedAt: Date.now() }));
      setProfileSavedMsg('Foto siap disimpan. Klik "Simpan Perubahan Profil".');
    } catch (err) {
      setProfileSavedMsg(err.message || 'Gagal memproses foto.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    const stamp = Date.now();
    const isOwner = ADMIN_EMAILS.includes((currentUser?.email || profileDraft.email || '').trim().toLowerCase());
    const safeRole = isOwner
      ? 'Service Manager'
      : profileDraft.role === 'Service Manager'
      ? 'Teknisi'
      : profileDraft.role;
    const payload = {
      ...profileDraft,
      role: safeRole,
      photoUpdatedAt: stamp,
      email: currentUser?.email || profileDraft.email || ''
    };
    setUserProfile((prev) => ({ ...prev, ...payload }));
    setProfileDraft(payload);
    if (currentUser) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid), payload, { merge: true });
        setProfileSavedMsg('Perubahan profil & foto berhasil disimpan ke Firebase.');
      } catch (err) {
        setProfileSavedMsg(`Tampil di sesi ini: ${err.message}`);
      }
    } else {
      setProfileSavedMsg('Perubahan tampil di sesi ini. Masuk agar tersimpan di akun Firebase.');
    }
    setSavingProfile(false);
    setTimeout(() => setProfileSavedMsg(''), 4000);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthMsg('');
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
        setShowAuthModal(false);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const isOwner = ADMIN_EMAILS.includes(email.trim().toLowerCase());
        const safeRole = isOwner
          ? 'Service Manager'
          : regRole === 'Service Manager'
          ? 'Teknisi'
          : regRole;
        const nextProf = {
          ...GUEST_PROFILE,
          fullName: regName || 'User DIRUI',
          role: safeRole,
          company: regCompany || 'PT DIRUI Indonesia',
          city: regCity || 'Bekasi, Jawa Barat',
          photoUpdatedAt: Date.now(),
          email
        };
        setUserProfile(nextProf);
        setProfileDraft(nextProf);
        setUsersList((prev) => [{ id: cred.user.uid, ...nextProf }, ...prev]);
        await setDoc(doc(db, 'users', cred.user.uid), nextProf);
        setShowAuthModal(false);
      }
    } catch (err) {
      setAuthMsg(err.message.replace('Firebase:', '').trim());
    }
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredTools = tools.filter((t) => !q || t.name?.toLowerCase().includes(q) || t.subtitle?.toLowerCase().includes(q) || t.group?.toLowerCase().includes(q));
  const filteredForum = forumPosts.filter((fp) => (forumFilter === 'Semua' || fp.category === forumFilter) && (!q || fp.title?.toLowerCase().includes(q) || fp.instrument?.toLowerCase().includes(q)));
  const filteredRecords = activeRecords.filter((rec) => !q || Object.values(rec.values || {}).some((v) => String(v).toLowerCase().includes(q)));
  const filteredInstalls = installRecords.filter(
    (rec) =>
      !q ||
      Object.values(rec.values || {}).some((v) => String(v).toLowerCase().includes(q))
  );
  const filteredVideos = videoGuides.filter(
    (v) =>
      v.type === videoTab &&
      (!q ||
        v.title?.toLowerCase().includes(q) ||
        v.instrument?.toLowerCase().includes(q) ||
        v.summary?.toLowerCase().includes(q))
  );

  const initials = (userProfile.fullName || 'PT').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const activeAvatar = getPhotoSrc(userProfile.photoUrl, userProfile.photoUpdatedAt);
  const draftAvatar = getPhotoSrc(profileDraft.photoUrl, profileDraft.photoUpdatedAt);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#ffe4ea] via-[#ffd6e0] to-[#ffeef2] text-slate-900 pb-24">
      <header className="bg-gradient-to-b from-[#9e0b24] via-[#c8102e] to-[#e11d48] text-white rounded-b-[32px] shadow-md max-w-xl mx-auto px-4 pt-4 pb-6">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="bg-white rounded-xl px-2.5 py-1 flex items-center shadow-sm shrink-0">
              <img src={logoSrc} alt="DIRUI" onError={() => setLogoSrc(DEFAULT_BRAND_SVG)} className="h-6 w-auto object-contain" />
            </div>
            <span className="text-xs font-extrabold text-rose-100 truncate">{t.appName}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center rounded-full bg-white/15 p-0.5 text-[10px] font-extrabold">
              {[
                { code: 'id', label: 'ID' },
                { code: 'en', label: 'EN' },
                { code: 'zh', label: '中文' }
              ].map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleChangeLang(item.code)}
                  className={`px-2 py-0.5 rounded-full transition ${
                    lang === item.code ? 'bg-white text-[#c8102e]' : 'text-white/90 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button onClick={handleShare} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center" title="Bagikan Link">
              {copiedLink ? <Check className="w-4 h-4 text-emerald-200" /> : <Share2 className="w-4 h-4" />}
            </button>

            {currentUser ? (
              <button onClick={() => signOut(auth)} className="px-2.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-xs font-bold flex items-center gap-1">
                <LogOut className="w-3.5 h-3.5" /> {t.logoutBtn}
              </button>
            ) : (
              <button onClick={() => { setAuthMode('login'); setShowAuthModal(true); }} className="px-3 py-1.5 rounded-full bg-white text-[#c8102e] hover:bg-rose-50 text-xs font-extrabold shadow-sm">
                {t.loginBtn}
              </button>
            )}

            <button onClick={() => setActiveNav('profile')} className="w-8 h-8 rounded-full bg-white text-[#c8102e] font-extrabold text-xs flex items-center justify-center shadow overflow-hidden" title="Profil">
              {activeAvatar ? <img src={activeAvatar} alt="Profil" className="w-full h-full object-cover" /> : initials}
            </button>
          </div>
        </div>

        <DigitalClock lang={lang} />

        <div className="mb-3">
          <h1 className="text-[22px] font-extrabold tracking-tight">{authReady ? `${t.greeting}, ${userProfile.fullName}` : t.loadingApp}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="px-3 py-0.5 rounded-full bg-white/20 text-white text-xs font-bold">{userProfile.role}</span>
            <span className="inline-flex items-center gap-1 text-xs text-rose-100"><MapPin className="w-3.5 h-3.5 text-pink-200" />{userProfile.city}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 bg-[#7a071b]/70 border border-white/15 rounded-full px-3.5 py-2 mb-3.5 text-xs">
          <div className="flex items-center gap-1.5 truncate">
            <ShieldCheck className="w-4 h-4 text-pink-200 shrink-0" />
            <span className="truncate">{t.serviceManagerLabel}: <strong>{MANAGER_PROFILE.fullName}</strong></span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-white font-bold text-[11px] shrink-0">
            {currentUser ? t.cloudSync : t.publicMode}
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-rose-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t.searchPlaceholder} className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white text-slate-800 placeholder:text-slate-400 text-sm shadow-sm focus:outline-none" />
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 mt-4 space-y-4">
        {activeNav === 'home' && (
          <>
            <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-rose-100 text-[#c8102e] flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">Jadwal Aplikasi &amp; Sertifikasi Alat</h2>
                    <p className="text-xs text-slate-500">Ajukan training operator, kalibrasi, atau kunjungan teknis DIRUI</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBookingForm((v) => !v)}
                  className="px-3 py-2 rounded-xl bg-[#c8102e] text-white text-xs font-bold shrink-0"
                >
                  {showBookingForm ? 'Tutup' : 'Ajukan'}
                </button>
              </div>

              {showBookingForm && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!bookingForm.facility.trim()) return;
                    const item = {
                      id: `bk-${Date.now()}`,
                      ...bookingForm,
                      facility: bookingForm.facility.trim(),
                      city: bookingForm.city.trim() || userProfile.city || 'Indonesia',
                      status: 'Menunggu Konfirmasi'
                    };
                    setBookingList((prev) => [item, ...prev]);
                    setDoc(doc(db, 'portal_bookings', item.id), item).catch(() => {});
                    setBookingForm({
                      facility: '',
                      city: '',
                      instrument: 'FUS-3000P',
                      serviceType: 'Training Operator',
                      preferredDate: ''
                    });
                    setShowBookingForm(false);
                  }}
                  className="pt-2 border-t border-rose-100 space-y-2 text-xs"
                >
                  <input
                    type="text"
                    required
                    placeholder="Nama RS / Lab / Klinik / Partner"
                    value={bookingForm.facility}
                    onChange={(e) => setBookingForm({ ...bookingForm, facility: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/50"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Kota / Provinsi"
                      value={bookingForm.city}
                      onChange={(e) => setBookingForm({ ...bookingForm, city: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/50"
                    />
                    <input
                      type="date"
                      value={bookingForm.preferredDate}
                      onChange={(e) => setBookingForm({ ...bookingForm, preferredDate: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={bookingForm.instrument}
                      onChange={(e) => setBookingForm({ ...bookingForm, instrument: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                    >
                      <option value="FUS-3000P">FUS-3000P</option>
                      <option value="BCC-3900">BCC-3900</option>
                      <option value="BF-6900 / BF-7200">BF-6900 / BF-7200</option>
                      <option value="CS-600B / CS-1200">CS-600B / CS-1200</option>
                      <option value="DR-7000D">DR-7000D</option>
                      <option value="HC-300">HC-300</option>
                    </select>
                    <select
                      value={bookingForm.serviceType}
                      onChange={(e) => setBookingForm({ ...bookingForm, serviceType: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                    >
                      <option value="Training Operator">Training Operator</option>
                      <option value="Kunjungan Aplikasi">Kunjungan Aplikasi</option>
                      <option value="Cek / Kalibrasi Alat">Cek / Kalibrasi Alat</option>
                    </select>
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                    Kirim Permintaan Jadwal
                  </button>
                </form>
              )}

              <div className="space-y-1.5 text-xs">
                {bookingList.slice(0, 3).map((bk) => (
                  <div key={bk.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-rose-50/70 border border-rose-200/70">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{bk.facility} &bull; {bk.instrument}</p>
                      <p className="text-[11px] text-slate-500">{bk.serviceType} &bull; {bk.city} {bk.preferredDate ? `(${bk.preferredDate})` : ''}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold shrink-0">
                      {bk.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold tracking-wider text-[#9e0b24] uppercase">{t.mainMenuTitle}</span>
                <button onClick={() => { setActiveNav('admin'); setAdminSubTab('db_manual'); }} className="text-xs font-bold text-[#c8102e] hover:underline">{t.dbCmsLink}</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'spec', label: t.menus.spec, icon: FlaskConical },
                  { key: 'pres', label: t.menus.pres, icon: Presentation },
                  { key: 'klinis', label: t.menus.klinis, icon: FileText },
                  { key: 'master', label: t.menus.master, icon: LayoutGrid },
                  { key: 'berita', label: t.menus.berita, icon: Calendar }
                ].map((tile) => {
                  const Icon = tile.icon;
                  const count = tile.label === 'Master Product'
                    ? moduleDocs.filter((m) => m.menu === tile.label).length + tools.length
                    : moduleDocs.filter((m) => m.menu === tile.label).length;
                  const isActive = activeModuleMenu === tile.label;
                  return (
                    <button
                      key={tile.key}
                      type="button"
                      onClick={() => setActiveModuleMenu(isActive ? null : tile.label)}
                      className={`relative rounded-2xl p-3.5 shadow-sm border flex items-center gap-3 text-left transition ${
                        isActive
                          ? 'bg-[#fff0f4] border-[#c8102e]'
                          : 'bg-white/95 border-rose-200/80 hover:bg-[#fff5f7]'
                      }`}
                    >
                      <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#c8102e] text-white text-[10px] font-extrabold flex items-center justify-center">
                        {count}
                      </span>
                      <div className="w-9 h-9 rounded-xl bg-rose-100 text-[#c8102e] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-extrabold text-slate-900 leading-snug">{tile.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {activeModuleMenu && (
              <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase text-[#c8102e]">{t.appName}</span>
                    <h3 className="text-base font-extrabold text-slate-900">{activeModuleMenu}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModuleMenu(null);
                      setEditingModuleId(null);
                      setModuleForm({ title: '', instrument: '', desc: '', fileName: '', fileUrl: '' });
                    }}
                    className="p-1.5 rounded-xl bg-rose-50 text-[#c8102e]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {activeModuleMenu === 'Master Product' && (
                  <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-[#9e0b24]">Referensi Seri Katalog ({tools.length} Alat)</span>
                      <button type="button" onClick={() => setActiveNav('catalog')} className="font-bold text-[#c8102e] underline">
                        Buka Katalog
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {tools.map((toolItem) => (
                        <div key={toolItem.id} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-xl border border-rose-100">
                          <span className="font-bold text-slate-800 truncate">{toolItem.name}</span>
                          <span className="text-[10px] font-bold text-[#c8102e] shrink-0 ml-2">{toolItem.throughput}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 text-xs">
                  {moduleDocs
                    .filter(
                      (m) =>
                        m.menu === activeModuleMenu &&
                        (!q ||
                          m.title?.toLowerCase().includes(q) ||
                          m.instrument?.toLowerCase().includes(q) ||
                          m.desc?.toLowerCase().includes(q))
                    )
                    .map((item) => (
                      <div key={item.id} className="p-3 rounded-2xl border border-rose-100 bg-rose-50/40 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold mb-1">
                              {item.instrument}
                            </span>
                            <h4 className="font-extrabold text-slate-900">{item.title}</h4>
                          </div>
                          {isAdmin && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!requireAdmin()) return;
                                  setEditingModuleId(item.id);
                                  setModuleForm({
                                    title: item.title || '',
                                    instrument: item.instrument || '',
                                    desc: item.desc || '',
                                    fileName: item.fileName || '',
                                    fileUrl: item.fileUrl || ''
                                  });
                                }}
                                className="px-2 py-1 rounded-lg bg-white border border-rose-200 font-bold"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!requireAdmin()) return;
                                  setModuleDocs((prev) => prev.filter((m) => m.id !== item.id));
                                  deleteDoc(doc(db, 'portal_modules', item.id)).catch(() => {});
                                }}
                                className="p-1.5 rounded-lg bg-rose-100 text-[#c8102e]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        {item.desc && <p className="text-slate-600">{item.desc}</p>}
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-slate-400 truncate">{item.fileName || 'Catatan teks teknis'}</span>
                          {item.fileUrl && (
                            <a
                              href={item.fileUrl}
                              download={item.fileName || `${item.title}.pdf`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-[#c8102e] text-white font-bold text-[11px] shrink-0"
                            >
                              Buka / Unduh
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                </div>

                {isAdmin && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!requireAdmin() || !moduleForm.title.trim()) return;
                      const id = editingModuleId || `mod-${Date.now()}`;
                      const payload = {
                        id,
                        menu: activeModuleMenu,
                        title: moduleForm.title.trim(),
                        instrument: moduleForm.instrument.trim() || 'DIRUI',
                        desc: moduleForm.desc.trim(),
                        fileName: moduleForm.fileName.trim(),
                        fileUrl: moduleForm.fileUrl || ''
                      };
                      setModuleDocs((prev) =>
                        editingModuleId ? prev.map((m) => (m.id === id ? payload : m)) : [payload, ...prev]
                      );
                      setDoc(doc(db, 'portal_modules', id), payload, { merge: true }).catch(() => {});
                      setEditingModuleId(null);
                      setModuleForm({ title: '', instrument: '', desc: '', fileName: '', fileUrl: '' });
                    }}
                    className="pt-3 border-t border-rose-200/80 space-y-2 text-xs"
                  >
                    <p className="font-extrabold text-[#9e0b24]">
                      {editingModuleId ? `Edit Dokumen (${activeModuleMenu})` : `+ Upload / Tambah ke ${activeModuleMenu}`}
                    </p>
                    <input
                      type="text"
                      required
                      placeholder="Judul Dokumen / Materi / Berita"
                      value={moduleForm.title}
                      onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Seri Alat / Kategori (mis. FUS-3000P, BCC-3900, Nasional)"
                      value={moduleForm.instrument}
                      onChange={(e) => setModuleForm({ ...moduleForm, instrument: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                    />
                    <textarea
                      rows={2}
                      placeholder="Ringkasan spesifikasi / presentasi / artikel / berita..."
                      value={moduleForm.desc}
                      onChange={(e) => setModuleForm({ ...moduleForm, desc: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                    />
                    <label className="w-full px-3 py-2 rounded-xl border border-dashed border-rose-300 bg-rose-50/60 font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-4 h-4 text-[#c8102e]" />
                      <span className="truncate">{moduleForm.fileName || 'Pilih File (PDF / PPT / Gambar)'}</span>
                      <input
                        type="file"
                        accept=".pdf,.ppt,.pptx,.doc,.docx,image/*"
                        onChange={(e) => {
                          if (!requireAdmin()) {
                            e.target.value = '';
                            return;
                          }
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            setModuleForm((prev) => ({
                              ...prev,
                              fileName: file.name,
                              fileUrl: String(reader.result || '')
                            }));
                          };
                          reader.readAsDataURL(file);
                        }}
                        className="hidden"
                      />
                    </label>
                    <div className="flex gap-2">
                      <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                        {editingModuleId ? 'Simpan Perubahan' : 'Upload & Publikasikan'}
                      </button>
                      {editingModuleId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingModuleId(null);
                            setModuleForm({ title: '', instrument: '', desc: '', fileName: '', fileUrl: '' });
                          }}
                          className="px-3 py-2.5 rounded-xl bg-rose-50 text-[#9e0b24] font-bold"
                        >
                          Batal
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </section>
            )}

            <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-rose-100 text-[#c8102e] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{t.popTitle}</h3>
                    <p className="text-[11px] text-slate-500">{t.popSub}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-rose-100 text-[#9e0b24] text-[11px] font-extrabold shrink-0">
                  {totalPopulationUnits} Unit &bull; {populationSpots.length} Wilayah
                </span>
              </div>

              <div className="relative rounded-2xl overflow-hidden border border-rose-200 bg-gradient-to-br from-[#fff5f7] via-[#ffe4eb] to-[#ffd6e0] p-2">
                <svg viewBox="0 0 100 85" className="w-full h-36 rounded-xl bg-white/70">
                  <rect x="0" y="0" width="100" height="85" fill="#fff8fa" />
                  <path d="M8 31 L20 36 L18 42 L6 36 Z" fill="#fecdd3" stroke="#fda4af" strokeWidth="0.6" />
                  <path d="M21 66 L41 72 L40 76 L20 70 Z" fill="#fecdd3" stroke="#fda4af" strokeWidth="0.6" />
                  <path d="M43 40 L55 43 L52 55 L41 51 Z" fill="#fecdd3" stroke="#fda4af" strokeWidth="0.6" />
                  <path d="M55 50 L63 52 L59 66 L53 63 Z" fill="#fecdd3" stroke="#fda4af" strokeWidth="0.6" />
                  <path d="M70 53 L87 56 L85 68 L69 64 Z" fill="#fecdd3" stroke="#fda4af" strokeWidth="0.6" />
                  {populationSpots.map((spot) => {
                    const isSelected = activeSpot?.id === spot.id;
                    return (
                      <g
                        key={spot.id}
                        onClick={() => setSelectedSpotId(spot.id)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={spot.x}
                          cy={spot.y}
                          r={isSelected ? 5.6 : 4.2}
                          fill={isSelected ? '#9e0b24' : '#c8102e'}
                          fillOpacity={isSelected ? 0.95 : 0.82}
                          stroke="#ffffff"
                          strokeWidth="1.1"
                        />
                        <text
                          x={spot.x}
                          y={spot.y + 1.1}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="2.7"
                          fontWeight="bold"
                        >
                          {spot.units}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {activeSpot && (
                  <div className="mt-2 p-2.5 rounded-xl bg-white border border-rose-200 text-xs flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-extrabold text-[#9e0b24] truncate">{activeSpot.region}</p>
                      <p className="text-[11px] text-slate-600 truncate">Alat: {activeSpot.models}</p>
                      {activeSpot.facilities && (
                        <p className="text-[11px] text-slate-500 truncate">Lokasi: {activeSpot.facilities}</p>
                      )}
                      {activeSpot.distributor && (
                        <p className="text-[11px] text-slate-400 truncate">Distributor: {activeSpot.distributor}</p>
                      )}
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#c8102e] text-white text-[10px] font-extrabold shrink-0">
                      {activeSpot.units} Unit
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {populationSpots.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setSelectedSpotId(spot.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                      activeSpot?.id === spot.id
                        ? 'bg-[#c8102e] text-white border-[#c8102e]'
                        : 'bg-rose-50/80 text-slate-700 border-rose-200'
                    }`}
                  >
                    {spot.region} ({spot.units})
                  </button>
                ))}
              </div>
            </section>

            <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-rose-100 text-[#c8102e] flex items-center justify-center shrink-0">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{t.installTitle}</h3>
                    <p className="text-[11px] text-slate-500">{t.installSub}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setSelectedSchemaId('log_instalasi_rs'); setActiveNav('admin'); setAdminSubTab('db_manual'); }}
                  className="text-xs font-bold text-[#c8102e] underline shrink-0"
                >
                  Kelola Data
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                {filteredInstalls.slice(0, 4).map((rec) => {
                  const val = rec.values || {};
                  const statusText = val.Status || 'Proses Instalasi';
                  const pct = getInstallProgress(statusText);
                  return (
                    <div key={rec.id} className="p-3 rounded-2xl bg-rose-50/50 border border-rose-200/80 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 truncate">
                            {val['Rumah Sakit / Lab'] || 'Fasilitas Kesehatan'}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {val['Tipe Alat'] || 'DIRUI'} &bull; {val['Kota / Provinsi'] || '-'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCycleInstallStatus(rec)}
                          title={isAdmin ? 'Klik untuk ubah status progres' : statusText}
                          className="px-2 py-0.5 rounded-full bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold shrink-0"
                        >
                          {statusText} ({pct}%)
                        </button>
                      </div>
                      <div className="w-full h-2 rounded-full bg-rose-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#c8102e] to-[#e11d48] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-rose-100 text-[#c8102e] flex items-center justify-center shrink-0">
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{t.videoTitle}</h3>
                    <p className="text-[11px] text-slate-500">{t.videoSub}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-rose-50 p-1 rounded-2xl text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => {
                    setVideoTab('installation');
                    setVideoForm((prev) => ({ ...prev, type: 'installation' }));
                  }}
                  className={`py-2 rounded-xl transition ${
                    videoTab === 'installation' ? 'bg-[#c8102e] text-white' : 'text-slate-600'
                  }`}
                >
                  {t.tabInstallVid}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVideoTab('troubleshooting');
                    setVideoForm((prev) => ({ ...prev, type: 'troubleshooting' }));
                  }}
                  className={`py-2 rounded-xl transition ${
                    videoTab === 'troubleshooting' ? 'bg-[#c8102e] text-white' : 'text-slate-600'
                  }`}
                >
                  {t.tabTroubleshootVid}
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                {filteredVideos.map((vid) => {
                  const embedSrc = getEmbedUrl(vid.videoUrl);
                  return (
                    <div key={vid.id} className="p-3 rounded-2xl border border-rose-200/80 bg-rose-50/40 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                              {vid.instrument}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">{vid.duration}</span>
                          </div>
                          <h4 className="font-extrabold text-slate-900">{vid.title}</h4>
                        </div>
                        {isAdmin && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (!requireAdmin()) return;
                                setEditingVideoId(vid.id);
                                setVideoForm({
                                  type: vid.type || videoTab,
                                  instrument: vid.instrument || '',
                                  title: vid.title || '',
                                  duration: vid.duration || '05:00',
                                  videoUrl: vid.videoUrl || '',
                                  summary: vid.summary || ''
                                });
                              }}
                              className="px-2 py-1 rounded-lg bg-white border border-rose-200 font-bold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!requireAdmin()) return;
                                setVideoGuides((prev) => prev.filter((item) => item.id !== vid.id));
                                deleteDoc(doc(db, 'portal_video_guides', vid.id)).catch(() => {});
                              }}
                              className="p-1.5 rounded-lg bg-rose-100 text-[#c8102e]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {embedSrc ? (
                        <iframe
                          src={embedSrc}
                          title={vid.title}
                          className="w-full h-44 rounded-xl border border-rose-200 bg-black"
                          allowFullScreen
                        />
                      ) : vid.videoUrl ? (
                        <video
                          src={vid.videoUrl}
                          controls
                          className="w-full h-44 rounded-xl border border-rose-200 bg-black"
                        />
                      ) : (
                        <div className="p-3 rounded-xl bg-white border border-dashed border-rose-200 flex items-center gap-2 text-slate-500">
                          <PlayCircle className="w-5 h-5 text-[#c8102e] shrink-0" />
                          <span className="text-[11px]">
                            Tautan video belum diisi — admin dapat menambahkan URL MP4 atau YouTube di bawah.
                          </span>
                        </div>
                      )}

                      {vid.summary && <p className="text-slate-600">{vid.summary}</p>}
                    </div>
                  );
                })}
              </div>

              {isAdmin && (
                <form onSubmit={handleSaveVideoGuide} className="pt-3 border-t border-rose-200/80 space-y-2 text-xs">
                  <p className="font-extrabold text-[#9e0b24]">
                    {editingVideoId ? 'Edit Panduan Video' : `+ Tambah Video (${videoTab === 'installation' ? 'Instalasi' : 'Troubleshooting'})`}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={videoForm.type}
                      onChange={(e) => setVideoForm({ ...videoForm, type: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                    >
                      <option value="installation">Video Instalasi</option>
                      <option value="troubleshooting">Video Troubleshooting</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Durasi (mis. 05:30)"
                      value={videoForm.duration}
                      onChange={(e) => setVideoForm({ ...videoForm, duration: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-rose-200 bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Seri Alat (mis. FUS-3000P)"
                      value={videoForm.instrument}
                      onChange={(e) => setVideoForm({ ...videoForm, instrument: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-rose-200 bg-white"
                    />
                    <input
                      type="text"
                      placeholder="URL Video (YouTube / .mp4)"
                      value={videoForm.videoUrl}
                      onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-rose-200 bg-white"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Judul Panduan Video"
                    value={videoForm.title}
                    onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                  />
                  <textarea
                    rows={2}
                    placeholder="Ringkasan langkah instalasi / troubleshooting..."
                    value={videoForm.summary}
                    onChange={(e) => setVideoForm({ ...videoForm, summary: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                      {editingVideoId ? 'Simpan Perubahan Video' : 'Simpan Video Panduan'}
                    </button>
                    {editingVideoId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVideoId(null);
                          setVideoForm({
                            type: videoTab,
                            instrument: 'FUS-3000P',
                            title: '',
                            duration: '05:00',
                            videoUrl: '',
                            summary: ''
                          });
                        }}
                        className="px-3 py-2.5 rounded-xl bg-rose-50 text-[#9e0b24] font-bold"
                      >
                        Batal
                      </button>
                    )}
                  </div>
                </form>
              )}
            </section>

            <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#9e0b24] uppercase">
                  <Database className="w-4 h-4 text-[#c8102e]" />
                  <span>DATABASE KUSTOM MANUAL ({schemas.length} TABEL)</span>
                </div>
                <button onClick={() => { setActiveNav('admin'); setAdminSubTab('db_manual'); }} className="text-xs font-bold text-[#c8102e] underline">Buka Data</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {schemas.map((sc) => {
                  const cnt = records.filter((r) => r.schemaId === sc.id).length;
                  return (
                    <button key={sc.id} onClick={() => { setSelectedSchemaId(sc.id); setActiveNav('admin'); setAdminSubTab('db_manual'); }} className="px-3.5 py-2 rounded-full border border-rose-200 bg-rose-50/70 text-xs font-bold text-slate-800">
                      {sc.tableName} ({cnt})
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-2">
              <span className="inline-block text-[10px] font-extrabold uppercase text-[#c8102e]">FORUM TANYA</span>
              <h3 className="text-base font-extrabold text-slate-900">Ada pertanyaan?</h3>
              <p className="text-xs text-slate-500">Soal alat atau kasus lapangan DIRUI</p>
              <div className="flex items-center justify-between pt-1 text-xs">
                <button onClick={() => setActiveNav('forum')} className="font-extrabold text-[#c8102e]">Tanya &rarr;</button>
                <span className="text-slate-400">{t.serviceManagerLabel}: {MANAGER_PROFILE.fullName}</span>
              </div>
            </section>
          </>
        )}

        {activeNav === 'catalog' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Katalog Instrumen DIRUI</h2>
                <p className="text-xs text-slate-600">{filteredTools.length} seri instrumen</p>
              </div>
              <button onClick={openAddTool} className="bg-[#c8102e] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /><span>Tambah Alat</span>
              </button>
            </div>
            {filteredTools.map((tool) => (
              <div key={tool.id} className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-md bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold uppercase">{tool.group}</span>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => openEditTool(tool)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1"><Edit3 className="w-3 h-3" /> Edit</button>
                    <button onClick={() => handleDeleteTool(tool.id)} className="p-1.5 rounded-lg bg-rose-100 text-[#c8102e]"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{tool.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{tool.subtitle}</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-2xl bg-rose-50/70 p-2.5">
                    <p className="text-[11px] text-slate-400 font-semibold">Throughput</p>
                    <p className="font-bold text-slate-800 mt-0.5 truncate">{tool.throughput || '-'}</p>
                  </div>
                  <div className="rounded-2xl bg-rose-50/70 p-2.5">
                    <p className="text-[11px] text-slate-400 font-semibold">Dokumen</p>
                    <p className="font-bold text-[#9e0b24] mt-0.5 truncate">{tool.docName || '-'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeNav === 'forum' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Forum Tanya &amp; Kasus Teknis</h2>
                <p className="text-xs text-slate-600">Diskusi tim teknis &amp; partner</p>
              </div>
              <button onClick={() => setShowAskModal(true)} className="bg-[#c8102e] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /><span>Tanya</span>
              </button>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {['Semua', 'Urinalysis', 'Hematology', 'Clinical Chemistry'].map((cat) => (
                <button key={cat} onClick={() => setForumFilter(cat)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${forumFilter === cat ? 'bg-[#c8102e] text-white' : 'bg-white/95 text-slate-700 border border-rose-200'}`}>
                  {cat}
                </button>
              ))}
            </div>
            {filteredForum.map((fp) => (
              <div key={fp.id} className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-0.5 rounded-md bg-rose-100 text-[#9e0b24] font-extrabold text-[11px]">{fp.instrument}</span>
                  <span className="text-slate-400 text-[11px]">{fp.location}</span>
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">{fp.title}</h3>
                  {fp.body && <p className="text-xs text-slate-600 mt-1">{fp.body}</p>}
                  <p className="text-[11px] text-slate-400 mt-1.5">{fp.authorLine}</p>
                </div>
                {fp.reply && (
                  <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-3 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-slate-900">{fp.managerName}</span>
                      <span className="px-2 py-0.5 rounded bg-[#c8102e] text-white text-[10px] font-bold">{fp.managerRole}</span>
                    </div>
                    <p className="text-xs text-slate-700">{fp.reply}</p>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input type="text" value={replyDrafts[fp.id] || ''} onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [fp.id]: e.target.value }))} placeholder={`Balas sebagai ${currentUser ? userProfile.fullName : MANAGER_PROFILE.fullName}...`} className="flex-1 px-3.5 py-2 rounded-full border border-rose-200 bg-rose-50/50 text-xs" />
                  <button onClick={() => handleSendReply(fp.id)} className="w-9 h-9 rounded-full bg-[#c8102e] text-white flex items-center justify-center shrink-0"><Send className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeNav === 'admin' && !isAdmin && (
          <section className="bg-white/95 rounded-3xl p-5 shadow-sm border border-rose-200/80 space-y-3 text-center">
            <h2 className="text-base font-extrabold text-slate-900">Akses Khusus Administrator</h2>
            <p className="text-xs text-slate-500">
              Halaman Admin &amp; Database Manual hanya dapat diakses oleh <strong>Aziz Subarkah</strong> (Service Manager).
            </p>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setShowAuthModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#c8102e] text-white text-xs font-bold"
            >
              Masuk Akun Admin
            </button>
          </section>
        )}

        {activeNav === 'admin' && isAdmin && (
          <>
            <section className="bg-gradient-to-br from-[#9e0b24] via-[#c8102e] to-[#e11d48] text-white rounded-3xl p-4 shadow-md space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase mb-1.5">
                    SUPER ADMIN • SERVICE MANAGER
                  </span>
                  <h2 className="text-base font-extrabold">{userProfile.fullName} &ndash; Database &amp; CMS Studio</h2>
                  <p className="text-xs text-rose-100 mt-0.5">Buat tabel manual, tambah/edit data, &amp; ganti logo DIRUI</p>
                </div>
                <Database className="w-5 h-5 text-pink-200 shrink-0" />
              </div>
              <div className="bg-[#7a071b]/65 border border-white/15 rounded-2xl p-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="bg-white rounded-xl px-2.5 py-1.5 shrink-0">
                    <img src={logoSrc} alt="DIRUI Brand" onError={() => setLogoSrc(DEFAULT_BRAND_SVG)} className="h-6 w-auto object-contain" />
                  </div>
                  <span className="text-xs font-semibold text-rose-100 truncate">Logo Brand Aktif</span>
                </div>
                <label className="cursor-pointer bg-white text-[#c8102e] font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0">
                  <Upload className="w-3.5 h-3.5" /><span>Ganti Logo</span>
                  <input type="file" accept="image/*" onChange={handleUploadLogo} className="hidden" />
                </label>
              </div>
            </section>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {[
                { id: 'db_manual', label: 'Database Manual', icon: Database },
                { id: 'katalog_cms', label: 'Katalog Alat', icon: FlaskConical },
                { id: 'users_cms', label: `Users (${usersList.length})`, icon: User },
                { id: 'training_cms', label: `Booking (${bookingList.length})`, icon: ShieldCheck },
                { id: 'berita_cms', label: 'Berita/SOP', icon: FolderOpen }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = adminSubTab === tab.id;
                return (
                  <button key={tab.id} onClick={() => setAdminSubTab(tab.id)} className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 ${active ? 'bg-[#c8102e] text-white' : 'bg-white/95 text-slate-700 border border-rose-200'}`}>
                    <Icon className="w-3.5 h-3.5" /><span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {adminSubTab === 'db_manual' && (
              <div className="space-y-4">
                <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">Manual Database &amp; Schema Builder</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Buat tabel baru, tambah kolom, &amp; kelola data</p>
                    </div>
                    <button onClick={() => setShowCreateTable((v) => !v)} className="bg-[#c8102e] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 shrink-0">
                      <Plus className="w-3.5 h-3.5" /><span>Buat Tabel Baru</span>
                    </button>
                  </div>

                  {showCreateTable && (
                    <form onSubmit={handleCreateNewTable} className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2.5 text-xs">
                      <input type="text" required placeholder="Nama Tabel" value={newTableTitle} onChange={(e) => setNewTableTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border bg-white" />
                      <input type="text" placeholder="Nama Collection" value={newTableCollection} onChange={(e) => setNewTableCollection(e.target.value)} className="w-full px-3 py-2 rounded-xl border bg-white" />
                      <input type="text" required placeholder="Kolom pisahkan koma" value={newTableColsRaw} onChange={(e) => setNewTableColsRaw(e.target.value)} className="w-full px-3 py-2 rounded-xl border bg-white" />
                      <button type="submit" className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold">Simpan Tabel</button>
                    </form>
                  )}

                  <div className="flex items-center gap-2 overflow-x-auto pt-1">
                    {schemas.map((sc) => {
                      const sel = activeSchema?.id === sc.id;
                      const cnt = records.filter((r) => r.schemaId === sc.id).length;
                      return (
                        <button key={sc.id} onClick={() => setSelectedSchemaId(sc.id)} className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 border ${sel ? 'bg-white text-[#9e0b24] border-[#c8102e]' : 'bg-white text-slate-600 border-rose-200'}`}>
                          {sc.tableName} ({cnt})
                        </button>
                      );
                    })}
                  </div>
                </section>

                {activeSchema && (
                  <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono text-slate-400">collection: {activeSchema.collectionName}</p>
                        <h4 className="text-base font-extrabold text-slate-900">{activeSchema.tableName}</h4>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button onClick={openAddRecord} className="bg-[#c8102e] text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1"><Plus className="w-3.5 h-3.5" /><span>+ Data</span></button>
                        {schemas.length > 1 && (
                          <button onClick={() => handleDeleteSchema(activeSchema.id)} className="p-2 rounded-xl border border-rose-200 text-slate-500"><Trash2 className="w-4 h-4" /></button>
                        )}
                      </div>
                    </div>

                    <form onSubmit={handleAddColumn} className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3 space-y-2">
                      <div className="grid grid-cols-5 gap-2">
                        <input
                          type="text"
                          placeholder="Nama Kolom Baru"
                          value={newColumnName}
                          onChange={(e) => setNewColumnName(e.target.value)}
                          className="col-span-3 px-3 py-2 rounded-xl border bg-white text-xs"
                        />
                        <select
                          value={newColumnType}
                          onChange={(e) => setNewColumnType(e.target.value)}
                          className="col-span-2 px-2.5 py-2 rounded-xl border bg-white text-xs font-semibold"
                        >
                          <option value="Teks">Teks</option>
                          <option value="Angka">Angka</option>
                          <option value="Tanggal">Tanggal</option>
                        </select>
                      </div>
                      <button type="submit" className="w-full py-2 rounded-xl bg-[#c8102e] text-white text-xs font-bold">
                        Simpan Kolom Baru
                      </button>
                    </form>

                    <div className="space-y-2.5">
                      {filteredRecords.map((rec) => (
                        <div key={rec.id} className="rounded-2xl border border-rose-200 p-3.5 bg-white space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-mono text-slate-400">ID: {rec.recordCode || rec.id}</span>
                            <div className="flex items-center gap-1.5">
                              <button onClick={() => openEditRecord(rec)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-xs font-bold">Edit</button>
                              <button onClick={() => handleDeleteRecord(rec.id)} className="p-1.5 rounded-lg bg-rose-100 text-[#c8102e]"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                            {activeSchema.columns.map((col) => (
                              <div key={col.name} className="truncate"><span className="text-slate-500">{col.name}: </span><strong>{rec.values?.[col.name] || '-'}</strong></div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {adminSubTab === 'katalog_cms' && (
              <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200 space-y-2.5 text-xs">
                <h3 className="text-sm font-extrabold">Kelola Katalog Alat ({tools.length})</h3>
                {tools.map((t) => (
                  <div key={t.id} className="p-3 rounded-2xl border border-rose-200 flex items-center justify-between">
                    <div><p className="font-bold">{t.name}</p><p className="text-slate-500">{t.throughput}</p></div>
                    <button onClick={() => openEditTool(t)} className="px-2.5 py-1 rounded-lg bg-rose-50 font-bold">Edit</button>
                  </div>
                ))}
              </section>
            )}

            {adminSubTab === 'users_cms' && (
              <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200 space-y-2.5 text-xs">
                <h3 className="text-sm font-extrabold">Daftar Pengguna</h3>
                {usersList.map((u) => (
                  <div key={u.id} className="p-3 rounded-2xl border border-rose-200">
                    <p className="font-extrabold">{u.fullName}</p>
                    <p className="text-slate-600">{u.role} &bull; {u.company}</p>
                    <p className="text-slate-500">Asal: <strong>{u.city}</strong></p>
                  </div>
                ))}
              </section>
            )}

            {adminSubTab === 'training_cms' && (
              <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200 space-y-2 text-xs">
                <h3 className="text-sm font-extrabold">Permintaan Jadwal &amp; Training ({bookingList.length})</h3>
                {bookingList.map((bk) => (
                  <div key={bk.id} className="p-3 rounded-2xl border border-rose-200 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">{bk.facility} &bull; {bk.instrument}</p>
                      <p className="text-slate-500">{bk.serviceType} &bull; {bk.city} {bk.preferredDate ? `(${bk.preferredDate})` : ''}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextStatus = bk.status === 'Terjadwal' ? 'Selesai' : 'Terjadwal';
                        setBookingList((prev) => prev.map((x) => (x.id === bk.id ? { ...x, status: nextStatus } : x)));
                        updateDoc(doc(db, 'portal_bookings', bk.id), { status: nextStatus }).catch(() => {});
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-100 text-[#9e0b24] font-bold shrink-0"
                    >
                      {bk.status}
                    </button>
                  </div>
                ))}
              </section>
            )}

            {adminSubTab === 'berita_cms' && (
              <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200 text-xs">
                <h3 className="text-sm font-extrabold mb-1">Berita &amp; SOP Teknis</h3>
                <p className="text-slate-600">SOP instalasi, kalibrasi, dan troubleshooting DIRUI IVD ({trainings.length + moduleDocs.length + videoGuides.length} materi aktif).</p>
              </section>
            )}
          </>
        )}

        {activeNav === 'profile' && (
          <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-rose-100 text-[#c8102e] font-extrabold text-lg flex items-center justify-center overflow-hidden border border-rose-200">
                  {draftAvatar ? <img src={draftAvatar} alt="Foto Profil" className="w-full h-full object-cover" /> : initials}
                </div>
                <div>
                  <h2 className="text-base font-extrabold">{profileDraft.fullName}</h2>
                  <p className="text-xs font-semibold text-slate-600">{profileDraft.role}</p>
                  <p className="text-xs text-slate-400">{profileDraft.city}</p>
                </div>
              </div>
              <button type="button" onClick={() => { setAuthMode('register'); setShowAuthModal(true); }} className="px-3 py-1.5 rounded-full bg-rose-100 text-[#c8102e] text-xs font-extrabold">+ Akun Baru</button>
            </div>
            {profileSavedMsg && <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">{profileSavedMsg}</div>}
            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <input type="text" required placeholder="Nama Lengkap" value={profileDraft.fullName} onChange={(e) => setProfileDraft({ ...profileDraft, fullName: e.target.value })} className="px-3 py-2 rounded-xl border" />
                <select value={profileDraft.role} onChange={(e) => setProfileDraft({ ...profileDraft, role: e.target.value })} className="px-3 py-2 rounded-xl border bg-white">
                  <option value="Publik">Publik</option>
                  {isAdmin && <option value="Service Manager">Service Manager</option>}
                  <option value="Teknisi">Teknisi</option>
                  <option value="Application Specialist">Application Specialist</option>
                  <option value="Distributor Partner">Distributor Partner</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input type="text" required placeholder="Kota / Provinsi" value={profileDraft.city} onChange={(e) => setProfileDraft({ ...profileDraft, city: e.target.value })} className="px-3 py-2 rounded-xl border" />
                <input type="text" placeholder="Instansi / RS / PT" value={profileDraft.company} onChange={(e) => setProfileDraft({ ...profileDraft, company: e.target.value })} className="px-3 py-2 rounded-xl border" />
              </div>
              <div className="grid grid-cols-2 gap-2.5 items-center">
                <input type="text" placeholder="No. HP / WhatsApp" value={profileDraft.phone} onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })} className="px-3 py-2 rounded-xl border" />
                <label className="px-3 py-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer bg-rose-50/60">
                  <ImageIcon className="w-4 h-4 text-[#c8102e]" /><span>Upload Foto</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <textarea rows={3} placeholder="Bio / Wilayah Kerja" value={profileDraft.bio} onChange={(e) => setProfileDraft({ ...profileDraft, bio: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              <button type="submit" disabled={savingProfile} className="w-full py-3 rounded-xl bg-[#c8102e] text-white font-bold">{savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</button>
            </form>
          </section>
        )}
      </main>

      {showRecordModal && activeSchema && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm">{editingRecordId ? 'Edit Data' : `Tambah Data ke ${activeSchema.tableName}`}</h4>
              <button onClick={() => setShowRecordModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveRecord} className="space-y-2.5 text-xs">
              {activeSchema.columns.map((col) => (
                <div key={col.name}>
                  <label className="block font-bold mb-1">{col.name} ({col.type})</label>
                  <input type={col.type === 'Angka' ? 'number' : col.type === 'Tanggal' ? 'date' : 'text'} required value={recordValues[col.name] || ''} onChange={(e) => setRecordValues({ ...recordValues, [col.name]: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
                </div>
              ))}
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">Simpan Data</button>
            </form>
          </div>
        </div>
      )}

      {showToolModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm">{editingToolId ? 'Edit Instrumen DIRUI' : 'Tambah Instrumen DIRUI'}</h4>
              <button onClick={() => setShowToolModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveTool} className="space-y-2.5 text-xs">
              <select value={toolForm.group} onChange={(e) => setToolForm({ ...toolForm, group: e.target.value })} className="w-full px-3 py-2 rounded-xl border bg-white font-bold">
                <option value="HEMATOLOGY">HEMATOLOGY</option>
                <option value="CLINICAL CHEMISTRY">CLINICAL CHEMISTRY</option>
                <option value="URINALYSIS">URINALYSIS</option>
              </select>
              <input type="text" required placeholder="Nama Instrumen" value={toolForm.name} onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              <input type="text" placeholder="Subjudul" value={toolForm.subtitle} onChange={(e) => setToolForm({ ...toolForm, subtitle: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              <input type="text" required placeholder="Throughput" value={toolForm.throughput} onChange={(e) => setToolForm({ ...toolForm, throughput: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              <input type="text" placeholder="Nama Dokumen" value={toolForm.docName} onChange={(e) => setToolForm({ ...toolForm, docName: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">Simpan Instrumen</button>
            </form>
          </div>
        </div>
      )}

      {showAskModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm">Ajukan Pertanyaan Teknis</h4>
              <button onClick={() => setShowAskModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleCreateQuestion} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input type="text" required placeholder="Seri Alat" value={askInstrument} onChange={(e) => setAskInstrument(e.target.value)} className="px-3 py-2 rounded-xl border" />
                <select value={askCategory} onChange={(e) => setAskCategory(e.target.value)} className="px-3 py-2 rounded-xl border bg-white">
                  <option value="Urinalysis">Urinalysis</option>
                  <option value="Hematology">Hematology</option>
                  <option value="Clinical Chemistry">Clinical Chemistry</option>
                </select>
              </div>
              <input type="text" required placeholder="Judul Pertanyaan / Kode Error" value={askTitle} onChange={(e) => setAskTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border" />
              <textarea rows={3} required placeholder="Jelaskan gejala di lapangan..." value={askBody} onChange={(e) => setAskBody(e.target.value)} className="w-full p-3 rounded-xl border" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">Publikasikan Pertanyaan</button>
            </form>
          </div>
        </div>
      )}

      {showAuthModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm">{authMode === 'login' ? `Masuk Akun ${t.appName}` : 'Daftar User Baru'}</h4>
              <button onClick={() => setShowAuthModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 bg-rose-50 p-1 rounded-xl text-xs font-bold">
              <button type="button" onClick={() => setAuthMode('login')} className={`py-1.5 rounded-lg ${authMode === 'login' ? 'bg-white text-[#c8102e]' : 'text-slate-500'}`}>Masuk</button>
              <button type="button" onClick={() => setAuthMode('register')} className={`py-1.5 rounded-lg ${authMode === 'register' ? 'bg-white text-[#c8102e]' : 'text-slate-500'}`}>Daftar</button>
            </div>
            {authMsg && <p className="text-xs text-red-600 bg-red-50 p-2 rounded-xl">{authMsg}</p>}
            <form onSubmit={handleAuthSubmit} className="space-y-2.5 text-xs">
              {authMode === 'register' && (
                <>
                  <input type="text" required placeholder="Nama Lengkap" value={regName} onChange={(e) => setRegName(e.target.value)} className="w-full px-3 py-2 rounded-xl border" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" required placeholder="Perusahaan / RS" value={regCompany} onChange={(e) => setRegCompany(e.target.value)} className="px-3 py-2 rounded-xl border" />
                    <input type="text" required placeholder="Kota / Wilayah Asal" value={regCity} onChange={(e) => setRegCity(e.target.value)} className="px-3 py-2 rounded-xl border" />
                  </div>
                  <select value={regRole} onChange={(e) => setRegRole(e.target.value)} className="w-full px-3 py-2 rounded-xl border bg-white">
                    <option value="Teknisi">Teknisi</option>
                    <option value="Application Specialist">Application Specialist</option>
                    <option value="Distributor Partner">Distributor Partner</option>
                  </select>
                </>
              )}
              <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border" />
              <input type="password" required minLength={6} placeholder="Password (min. 6 karakter)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl border" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">{authMode === 'login' ? 'Masuk' : 'Daftar & Masuk'}</button>
            </form>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 bg-white/95 border-t border-rose-200/80 z-40">
        <div className="max-w-xl mx-auto grid grid-cols-5 py-1.5">
          {[
            { id: 'home', label: t.nav.home, icon: Home },
            { id: 'catalog', label: t.nav.catalog, icon: FlaskConical },
            { id: 'forum', label: t.nav.forum, icon: MessageSquare },
            { id: 'admin', label: t.nav.admin, icon: Database },
            { id: 'profile', label: t.nav.profile, icon: User }
          ].map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button key={item.id} onClick={() => setActiveNav(item.id)} className={`flex flex-col items-center justify-center py-1 gap-0.5 text-[11px] font-bold ${active ? 'text-[#c8102e]' : 'text-slate-500'}`}>
                <Icon className="w-5 h-5" /><span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
