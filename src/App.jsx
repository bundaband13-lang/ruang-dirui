import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  Search, Share2, Check, Plus, Trash2, Edit3, Upload,
  User, LogOut, MapPin, ShieldCheck, MessageSquare,
  Home, FlaskConical, X, Send, GraduationCap,
  FileText, Presentation, LayoutGrid, Calendar, Image as ImageIcon,
  ArrowLeft, Download, Sparkles,
  Paperclip, ChevronRight, SlidersHorizontal, RefreshCw, Gauge,
  Monitor, Smartphone, Eye, ExternalLink, Package, Wrench
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import {
  collection, doc, setDoc, getDoc, updateDoc,
  deleteDoc, onSnapshot, addDoc, query, orderBy, getDocs
} from 'firebase/firestore';
import { auth, db } from './firebase';

const LOGO_KEY = 'dirui_assistant_custom_logo_v2';
const LANG_KEY = 'dirui_assistant_lang_v2';
const VIEW_MODE_KEY = 'dirui_assistant_view_mode_v1';
const CLIENT_SESSION_KEY = 'dirui_client_session_id_v1';
const LOCAL_USERS_KEY = 'dirui_assistant_local_users_v2';
const LOCAL_VIDEOS_KEY = 'dirui_assistant_local_videos_v2';
const LOCAL_FORUM_KEY = 'dirui_assistant_local_forum_v2';
const LOCAL_QC_CAL_KEY = 'dirui_assistant_qc_cal_v2';
const LOCAL_SPECS_KEY = 'dirui_assistant_ivd_specs_v1';
const LOCAL_MODULES_KEY = 'dirui_assistant_module_docs_v2';
const LOCAL_MODELS_BY_TYPE_KEY = 'dirui_assistant_models_by_type_v1';
const LOCAL_TOOLS_KEY = 'dirui_assistant_marketplace_tools_v1';
const LOCAL_TRAININGS_KEY = 'dirui_assistant_training_schedules_v1';
const LOCAL_NEWS_CARDS_KEY = 'dirui_assistant_news_cards_v1';
const LOCAL_CLINICAL_ARTICLES_KEY = 'dirui_assistant_clinical_articles_v1';
const LOCAL_QUIZ_SESSIONS_KEY = 'dirui_assistant_quiz_sessions_v1';
const LOCAL_QUIZ_ATTEMPTS_KEY = 'dirui_assistant_quiz_attempts_v1';
const LOCAL_ERROR_CODES_KEY = 'dirui_assistant_error_codes_v1';
const LOCAL_ACTIVITY_LOGS_KEY = 'dirui_assistant_activity_logs_v1';
const FORUM_CHANNEL_NAME = 'dirui_forum_sync_v2';

const WA_TEAM_NUMBER = '6282218924300';
const TEAM_EMAIL = 'aziz@dirui.com.cn';
const ADMIN_EMAILS = ['aziz@dirui.com.cn'];

const WEEKLY_MOTIVATION_QUOTES = [
  'Presisi di setiap langkah servis menjaga kepercayaan klinis rumah sakit dan laboratorium.',
  'Analisa yang tenang dan sistematis selalu lebih cepat menemukan akar masalah daripada menebak.',
  'Dokumentasi yang rapi hari ini adalah panduan tercepat bagi tim di lapangan besok.',
  'Standar kualitas tinggi tidak lahir dari kebetulan, melainkan dari konsistensi dan disiplin.',
  'Setiap alat yang kembali optimal membantu dokter dan analis memberikan hasil terbaik bagi pasien.',
  'Terus belajar, berbagi kasus, dan tingkatkan kecepatan respon tanpa mengorbankan akurasi.',
  'Satu kalibrasi tepat, satu prosedur aman—tim service DIRUI selalu siap memberikan solusi.'
];

const INITIAL_ERROR_CODES = [
  {
    id: 'err-6-63',
    toolType: 'Hematology',
    model: 'BF-6900',
    code: '6-63',
    alarmLevel: 'Stop level',
    alarmMessage: 'Sampling syringe motor sensor fault.',
    cause:
      'Gangguan pada sampling syringe motor, kabel motor/soket longgar atau pseudo soldering, chip U19 atau U1(MCU) pada drive board bermasalah, atau zero position optocoupler error.',
    action:
      '1. Masuk ke debugging software: [Menu] - [Overall Machine] - [Mechanical Test] - [Probe & Optocoupler], klik [Mechanical Resetting], lalu amati operasi sampling syringe motor.\n2. Jika motor gagal jalan, cek kabel motor & soket terkait dari pseudo soldering/kerusakan; periksa chip U19 dan U1(MCU) pada drive board.\n3. Halangi celah zero point optocoupler motor dengan benda lalu amati indikator DS85 dekat PCB J5 (tidak terhalang = menyala, terhalang = mati). Jika status zero position optocoupler error, ganti zero position optocoupler.',
    fieldActions: []
  },
  {
    id: 'err-6-71',
    toolType: 'Hematology',
    model: 'BF-6900',
    code: '6-71',
    alarmLevel: 'Partial stop level',
    alarmMessage: 'Diluent buffer bottle filling timeout.',
    cause:
      'Status [Diluent buffer bottle float] tidak sesuai level cairan, kabel/soket float atau chip U32/U1(MCU) pada drive board bermasalah, float error, atau tekanan gas / pipeline pengisian diluent buffer bottle kurang tepat.',
    action:
      '1. Masuk ke debugging software: [Menu] - [Overall Machine] - [Switch Status], lalu cek apakah status [Diluent buffer bottle float] sesuai dengan level cairan di diluent buffer bottle.\n2. Jika tidak sesuai, cek kabel float & soketnya serta chip U32 dan U1(MCU) pada drive board. Saat float mengapung, indikator DS95 dekat J37 harus menyala; saat turun, DS95 harus mati. Jika float error, ganti float.\n3. Jika status sudah sesuai namun hardware di poin 2 normal, cek [Menu] - [Overall Machine] - [Basic Status] untuk memastikan tekanan gas benar dan pipeline pengisian diluent buffer bottle terpasang baik.',
    fieldActions: []
  },
  {
    id: 'err-fus-e312',
    toolType: 'Urinalysis',
    model: 'FUS-3000P',
    code: 'E-312',
    alarmLevel: 'Warning / Stop',
    alarmMessage: 'Flow cell bubble or sheath fluid supply warning.',
    cause: 'Gelembung udara pada flow cell atau suplai sheath fluid terganggu/kosong.',
    action:
      '1. Periksa botol & selang Sheath Fluid serta pastikan tidak ada tekukan.\n2. Jalankan Debubble dari menu Maintenance dan tunggu hingga stabil.\n3. Lakukan Focus Calibration dan verifikasi kontrol.',
    fieldActions: []
  }
];

function normalizeHeaderKey(key) {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function pickColumnValue(normRow, keys, fallback = '') {
  for (const k of keys) {
    if (normRow[k] !== undefined && String(normRow[k]).trim() !== '') {
      return String(normRow[k]).trim();
    }
  }
  return fallback;
}

const TOOL_TYPES = [
  'Hematology',
  'Chemistry',
  'Urinalysis',
  'Immunology',
  'Hemostasis',
  'Other'
];

const INITIAL_MODELS_BY_TYPE = {
  Hematology: ['BF-6900', 'BF-7200', 'BCC-3900'],
  Chemistry: ['CS-600B', 'CS-1200', 'CS-T240Plus'],
  Urinalysis: ['FUS-3000P', 'FUS-2000', 'H-800'],
  Immunology: ['CM-180', 'CM-300'],
  Hemostasis: ['CA-500'],
  Other: ['General IVD']
};

const INITIAL_QUIZ_SESSIONS = [
  {
    id: 'quiz-2026-12-fus',
    periodLabel: 'Periode Des 2026',
    title: 'Evaluasi Berkala Urinalysis FUS-3000P & QC',
    toolType: 'Urinalysis',
    instrument: 'FUS-3000P',
    passingScore: 80,
    questions: [
      {
        id: 'q-fus-1',
        type: 'mcq',
        question:
          'Langkah pertama yang tepat saat muncul peringatan E-312 setelah ganti Sheath Fluid pada FUS-3000P adalah?',
        options: [
          'Mengganti mainboard langsung tanpa pengecekan jalur cairan',
          'Memastikan botol/selang terpasang aman, menjalankan Debubble, lalu cek Focus Calibration & kontrol',
          'Menonaktifkan auto-focus secara permanen',
          'Menambah volume sampel urin menjadi 10 mL'
        ],
        correctIndex: 1,
        explanation:
          'Peringatan E-312 umumnya dipicu gelembung udara di flow cell setelah penggantian botol Sheath Fluid. Memastikan konektor selang rapat, menjalankan Debubble, dan memverifikasi Focus Calibration + kontrol menyelesaikan akar masalah tanpa membongkar mainboard.'
      },
      {
        id: 'q-fus-2',
        type: 'mcq',
        question:
          'Mengapa kit insert QC sesuai nomor lot wajib dicek sebelum menjalankan kontrol rutin?',
        options: [
          'Agar warna layar berubah otomatis',
          'Untuk memastikan batas nilai acuan & target lot kontrol sesuai dengan vial yang digunakan',
          'Untuk menghapus histori kalibrasi lama',
          'Agar throughput alat menjadi 2x lipat'
        ],
        correctIndex: 1,
        explanation:
          'Setiap nomor lot reagen/kontrol memiliki rentang target assay spesifik pada kit insert. Menggunakan target lot lama berisiko menimbulkan false flag QC atau salah penilaian kelayakan alat.'
      },
      {
        id: 'q-fus-3-essay',
        type: 'essay',
        question:
          'Jelaskan secara singkat prosedur penanganan di lapangan ketika fokus kamera flow cell FUS-3000P tidak stabil setelah pembersihan rutin!',
        keywords: ['debubble', 'sheath', 'focus calibration', 'kontrol'],
        explanation:
          'Pastikan botol dan selang Sheath Fluid bebas gelembung udara, jalankan Debubble dari menu Maintenance, lakukan Focus Calibration hingga status berhasil, lalu verifikasi menggunakan kontrol sedimen urin.'
      }
    ]
  },
  {
    id: 'quiz-2026-12-hem',
    periodLabel: 'Periode Des 2026',
    title: 'Evaluasi Berkala Hematology BF-6900 & Fluidics',
    toolType: 'Hematology',
    instrument: 'BF-6900',
    passingScore: 80,
    questions: [
      {
        id: 'q-hem-1',
        type: 'mcq',
        question:
          'Sebelum menjalankan kalibrasi dan QC rutin pada analyzer hematologi DIRUI BF-6900, hal utama yang diperiksa adalah?',
        options: [
          'Ketersediaan reagen (Diluent, Lyse, Sheath), jalur selang bebas gelembung/tekukan, dan hasil background check',
          'Mengganti kabel LAN dengan kabel audio',
          'Mengubah bahasa sistem menjadi acak',
          'Melepas sensor level cairan'
        ],
        correctIndex: 0,
        explanation:
          'Stabilitas sistem fluidik dan nilai background yang bersih (WBC, RBC, HGB, PLT dalam batas toleransi) merupakan prasyarat wajib agar faktor kalibrasi dan pembacaan QC akurat.'
      }
    ]
  }
];

const INITIAL_QC_CAL = [
  {
    id: 'qcc-insert-1',
    toolType: 'Hematology',
    instrument: 'BF-6900',
    title: 'Kit Insert QC & Assay Sheet — DIRUI Hematology Control (Low/Normal/High)',
    lotNumber: 'LOT-HEM-2026-01',
    effectiveDate: '2026-12-01',
    expiryDate: '2027-06-30',
    refUrl: 'https://rndheme.com/ProductsAnalyzers.aspx?ManufacturerCode=DIRUI',
    fileName: 'Insert_QC_BF-6900_Lot-2026-01.pdf',
    fileUrl: '',
    notes: 'Gunakan insert kit QC terbaru sesuai nomor lot vial sebelum menjalankan kontrol rutin.'
  },
  {
    id: 'qcc-insert-2',
    toolType: 'Urinalysis',
    instrument: 'FUS-3000P',
    title: 'Kit Insert Calibrator & QC — Urinalysis Strip & Sediment Control',
    lotNumber: 'LOT-URI-2026-02',
    effectiveDate: '2026-11-15',
    expiryDate: '2027-05-15',
    refUrl: 'https://rndheme.com/ProductsAnalyzers.aspx?ManufacturerCode=DIRUI',
    fileName: 'Insert_QC_FUS-3000P_Lot-2026-02.pdf',
    fileUrl: '',
    notes: 'Unduh & simpan kit insert per lot untuk verifikasi batas nilai kontrol urin.'
  }
];

const INITIAL_IVD_SPECS = [
  {
    id: 'spec-bf6900',
    toolType: 'Hematology',
    model: 'BF-6900',
    principle:
      'Impedance (WBC/RBC/PLT), Flow Cytometry (Laser Scatter + Fluorescence), Cyanide-free HGB',
    parametersAndThroughput: '29 parameter reportable + research; hingga 90 sampel/jam (CBC + DIFF)',
    sampleSpec: 'Whole blood / capillary / prediluted; ±20 µL (CBC+DIFF) / 20 µL prediluted',
    reagentSpec: 'Diluent, Lyse (WBC/DIFF/HGB), Sheath; onboard detection & auto-rinse',
    calibrationAndQc: 'Auto & manual calibration; L-J, X-B, Westgard multi-rule QC & file QC',
    interfaceAndPower:
      'HL7 / LIS / HIS bidirectional, USB, LAN, barcode reader; 100-240V AC 50/60Hz, ±540x510x560 mm, ±58 kg'
  },
  {
    id: 'spec-bcc3900',
    toolType: 'Hematology',
    model: 'BCC-3900',
    principle: 'Electrical Impedance (WBC/RBC/PLT) + Colorimetric HGB (3-Part Differential)',
    parametersAndThroughput: '21 parameter + 3 histogram (WBC, RBC, PLT); ±60 tes/jam',
    sampleSpec: 'Whole blood 9.6 µL / prediluted 20 µL; open & closed tube sampling',
    reagentSpec: 'Diluent, hemolytic agent, cleanser; low reagent consumption & auto-clean',
    calibrationAndQc: '1-3 point calibration; multi-lot QC memory dengan grafik L-J',
    interfaceAndPower:
      'LIS/HIS, USB, Ethernet, touch screen; 100-240V AC 50/60Hz, ±430x420x480 mm, ±32 kg'
  },
  {
    id: 'spec-cs1200',
    toolType: 'Chemistry',
    model: 'CS-1200',
    principle:
      'Spectrophotometry (Absorbance & Turbidimetry), ISE (opsional) untuk klinis & imunoturbidimetri',
    parametersAndThroughput: 'Hingga 800-1200 tes/jam (tergantung konfigurasi ISE); dual reagent arm',
    sampleSpec:
      'Serum, plasma, urine, CSF; sample volume 1.5 - 35 µL (step 0.1 µL), rack/disk auto-barcode',
    reagentSpec:
      'Reagent volume 10 - 300 µL; refrigerated reagent compartment (2-8°C) & liquid level sensor',
    calibrationAndQc: 'Linear, logit-log, spline, exponential calibration; real-time QC & Westgard rules',
    interfaceAndPower:
      'LIS/HIS bidirectional, LAN/RS232; 100-240V AC 50/60Hz, water consumption rendah'
  },
  {
    id: 'spec-fus3000p',
    toolType: 'Urinalysis',
    model: 'FUS-3000P',
    principle:
      'Automated Flow Digital Imaging (Sedimen Urin) + Dry Chemistry Reflectance Strip',
    parametersAndThroughput: 'Hingga 120 sampel/jam (sedimen) & 240 strip/jam (kimia urin)',
    sampleSpec: 'Urine native/uncentrifuged; aspirasi minimal ±2.0 mL (mode terintegrasi/stand-alone)',
    reagentSpec:
      'Sheath fluid, wash/cleanser, test strip cartridge; auto-focus & auto-classification partikel',
    calibrationAndQc: 'Optical focus & count calibration; QC strip & sediment control tracking',
    interfaceAndPower: 'LIS/HIS bidirectional, USB, barcode; 100-240V AC 50/60Hz'
  }
];

const DEFAULT_BRAND_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="48" viewBox="0 0 160 48">
      <rect width="160" height="48" rx="8" fill="#ffffff"/>
      <text x="14" y="33" font-family="Arial, sans-serif" font-weight="900" font-style="italic" font-size="30" fill="#c8102e">DIRUI</text>
    </svg>`
  );

const DEFAULT_TOOL_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
      <rect width="320" height="180" rx="16" fill="#fff1f2"/>
      <rect x="65" y="34" width="190" height="105" rx="12" fill="#ffffff" stroke="#fda4af" stroke-width="3"/>
      <rect x="85" y="50" width="95" height="52" rx="6" fill="#ffe4e6"/>
      <circle cx="215" cy="76" r="22" fill="#c8102e" opacity="0.14"/>
      <text x="160" y="162" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="14" fill="#9e0b24">DIRUI ANALYZER</text>
    </svg>`
  );

const DEFAULT_REAGENT_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
      <rect width="320" height="180" rx="16" fill="#fff5f7"/>
      <rect x="115" y="28" width="90" height="22" rx="6" fill="#c8102e"/>
      <rect x="100" y="50" width="120" height="96" rx="14" fill="#ffffff" stroke="#fb7185" stroke-width="3"/>
      <rect x="112" y="76" width="96" height="44" rx="6" fill="#ffe4e6"/>
      <text x="160" y="103" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="13" fill="#9e0b24">REAGENT</text>
      <text x="160" y="165" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" font-size="12" fill="#be123c">ORIGINAL DIRUI</text>
    </svg>`
  );

const INITIAL_CLINICAL_ARTICLES = [
  {
    id: 'clin-1',
    sourceUrl: 'https://en.dirui.com.cn/',
    title: 'Interpretasi Parameter Hematologi & Scattergram Klinis pada Rutinitas Laboratorium',
    excerpt:
      'Panduan ringkas membaca flag sel darah, parameter lanjutan, dan korelasi klinis hasil analyzer.',
    imageUrl: DEFAULT_TOOL_IMG,
    dayBadge: '05',
    monthYearBadge: '2026.12',
    category: 'clinical_article',
    source: 'DIRUI Clinical Insights',
    views: 0,
    published: true,
    createdAt: '2026-12-05T08:00:00.000Z'
  }
];

const INDONESIA_REGIONS = [
  'Aceh - Banda Aceh',
  'Sumatera Utara - Medan',
  'Sumatera Barat - Padang',
  'Riau - Pekanbaru',
  'Kepulauan Riau - Batam',
  'Jambi - Kota Jambi',
  'Sumatera Selatan - Palembang',
  'Bengkulu - Kota Bengkulu',
  'Lampung - Bandar Lampung',
  'Kepulauan Bangka Belitung - Pangkalpinang',
  'DKI Jakarta - Jakarta Timur (Cakung)',
  'DKI Jakarta - Jakarta Selatan',
  'DKI Jakarta - Jakarta Pusat',
  'DKI Jakarta - Jakarta Barat',
  'DKI Jakarta - Jakarta Utara',
  'Jawa Barat - Bekasi',
  'Jawa Barat - Bandung',
  'Jawa Barat - Bogor',
  'Jawa Barat - Depok',
  'Jawa Barat - Cirebon',
  'Banten - Tangerang',
  'Banten - Serang',
  'Jawa Tengah - Semarang',
  'Jawa Tengah - Surakarta (Solo)',
  'Jawa Tengah - Purwokerto',
  'DI Yogyakarta - Yogyakarta',
  'Jawa Timur - Surabaya',
  'Jawa Timur - Malang',
  'Jawa Timur - Tulungagung',
  'Bali - Denpasar',
  'Nusa Tenggara Barat - Mataram',
  'Nusa Tenggara Timur - Kupang',
  'Kalimantan Barat - Pontianak',
  'Kalimantan Tengah - Palangka Raya',
  'Kalimantan Selatan - Banjarmasin',
  'Kalimantan Timur - Samarinda',
  'Kalimantan Timur - Balikpapan',
  'Kalimantan Timur - Bontang',
  'Kalimantan Utara - Tarakan',
  'Sulawesi Utara - Manado',
  'Sulawesi Tengah - Palu',
  'Sulawesi Tengah - Morowali',
  'Sulawesi Selatan - Makassar',
  'Sulawesi Tenggara - Kendari',
  'Gorontalo - Kota Gorontalo',
  'Sulawesi Barat - Mamuju',
  'Maluku - Ambon',
  'Maluku Utara - Ternate',
  'Papua - Jayapura',
  'Papua Barat - Manokwari',
  'Papua Tengah - Nabire',
  'Papua Selatan - Merauke',
  'Papua Pegunungan - Wamena',
  'Papua Barat Daya - Sorong'
];

const UI_TEXT = {
  id: {
    appName: 'DIRUI Assistant',
    loginBtn: 'Masuk / Daftar',
    logoutBtn: 'Keluar',
    greeting: 'Halo',
    loadingApp: 'Memuat DIRUI Assistant...',
    creatorPrefix: 'created by',
    searchPlaceholder: 'Cari alat, error code, spesifikasi, artikel, atau berita DIRUI...',
    mainMenuTitle: 'DAFTAR MENU UTAMA',
    manageLink: 'Kelola Konten',
    menus: {
      errorcode: 'Error Code & Action',
      spec: 'Spesification Alat',
      pres: 'Modul Presentasi',
      klinis: 'Artikel Klinis',
      master: 'Master Product',
      berita: 'Update Berita DIRUI',
      qccal: 'QC & Calibrator',
      training: 'Jadwal Training',
      quizcert: 'Quiz & Sertifikat'
    },
    nav: {
      home: 'Beranda',
      catalog: 'Katalog',
      admin: 'Kelola',
      profile: 'Profil'
    }
  },
  en: {
    appName: 'DIRUI Assistant',
    loginBtn: 'Sign In / Register',
    logoutBtn: 'Sign Out',
    greeting: 'Hello',
    loadingApp: 'Loading DIRUI Assistant...',
    creatorPrefix: 'created by',
    searchPlaceholder: 'Search instruments, error codes, specs, articles, or DIRUI news...',
    mainMenuTitle: 'MAIN MENU LIST',
    manageLink: 'Manage Content',
    menus: {
      errorcode: 'Error Code & Action',
      spec: 'Spesification Alat',
      pres: 'Modul Presentasi',
      klinis: 'Artikel Klinis',
      master: 'Master Product',
      berita: 'Update Berita DIRUI',
      qccal: 'QC & Calibrator',
      training: 'Jadwal Training',
      quizcert: 'Quiz & Sertifikat'
    },
    nav: {
      home: 'Home',
      catalog: 'Catalog',
      admin: 'Manage',
      profile: 'Profile'
    }
  },
  zh: {
    appName: 'DIRUI Assistant',
    loginBtn: '登录 / 注册',
    logoutBtn: '退出',
    greeting: '你好',
    loadingApp: '正在加载 DIRUI Assistant...',
    creatorPrefix: 'created by',
    searchPlaceholder: '搜索仪器、故障代码、规格、临床文章或迪瑞新闻...',
    mainMenuTitle: '主菜单列表',
    manageLink: '内容管理',
    menus: {
      errorcode: 'Error Code & Action',
      spec: 'Spesification Alat',
      pres: 'Modul Presentasi',
      klinis: 'Artikel Klinis',
      master: 'Master Product',
      berita: 'Update Berita DIRUI',
      qccal: 'QC & Calibrator',
      training: 'Jadwal Training',
      quizcert: 'Quiz & Sertifikat'
    },
    nav: {
      home: '首页',
      catalog: '产品目录',
      admin: '管理',
      profile: '个人资料'
    }
  }
};

const GUEST_PROFILE = {
  fullName: 'Partner / Tamu',
  role: 'User Other',
  company: 'PT DIRUI Indonesia',
  city: 'DKI Jakarta - Jakarta Timur (Cakung)',
  phone: '',
  bio: 'Akses menu DIRUI Assistant, katalog marketplace, jadwal training, quiz sertifikat, dan tanya jawab AI.',
  photoUrl: '',
  photoUpdatedAt: 0,
  email: ''
};

const MANAGER_PROFILE = {
  fullName: 'Aziz Subarkah',
  role: 'Service Manager',
  company: 'PT DIRUI Indonesia',
  city: 'DKI Jakarta - Jakarta Timur (Cakung)',
  phone: '+62 822-1892-4300',
  bio: 'Service Manager & Administrator DIRUI Assistant.',
  photoUrl: '',
  photoUpdatedAt: 0,
  email: 'aziz@dirui.com.cn'
};

const INITIAL_TOOLS = [
  {
    id: 'mp-bf-6900',
    group: 'Hematology',
    model: 'BF-6900',
    name: 'DIRUI BF-6900 5-Part Hematology Analyzer',
    subtitle: '5-Part Differential + Reticulocyte / Body Fluid',
    throughput: '90 tes/jam',
    reagentName: 'Diluent, Lyse & Sheath Pack BF-6900',
    specsSummary: '29 parameter, auto-sampler rack, LIS bidirectional',
    priceNote: 'Hubungi Tim / Inquiry',
    toolPhotoUrl: '',
    reagentPhotoUrl: '',
    docName: 'Brochure_BF-6900.pdf'
  },
  {
    id: 'mp-cs-1200',
    group: 'Chemistry',
    model: 'CS-1200',
    name: 'DIRUI CS-1200 Auto Chemistry Analyzer',
    subtitle: 'High-Throughput Clinical Chemistry & Turbidimetry',
    throughput: '800 - 1200 tes/jam',
    reagentName: 'Clinical Chemistry & Immunoturbidimetry Reagent Kit',
    specsSummary: 'Refrigerated reagent 2-8°C, sample volume 1.5-35 µL',
    priceNote: 'Hubungi Tim / Inquiry',
    toolPhotoUrl: '',
    reagentPhotoUrl: '',
    docName: 'Brochure_CS-1200.pdf'
  },
  {
    id: 'mp-fus-3000p',
    group: 'Urinalysis',
    model: 'FUS-3000P',
    name: 'DIRUI FUS-3000P Urine Analyzer',
    subtitle: 'Automated Urine Sediment Imaging & Strip Chemistry',
    throughput: '240 strip/jam | 120 sedimen/jam',
    reagentName: 'Sheath Fluid, Strip Cartridge & Urinalysis Control',
    specsSummary: 'Flow digital imaging, auto-focus, LIS ready',
    priceNote: 'Hubungi Tim / Inquiry',
    toolPhotoUrl: '',
    reagentPhotoUrl: '',
    docName: 'Brochure_FUS-3000P.pdf'
  }
];

const INITIAL_USERS = [
  {
    id: 'u-1',
    fullName: 'Aziz Subarkah',
    role: 'Service Manager',
    company: 'PT DIRUI Indonesia',
    city: 'DKI Jakarta - Jakarta Timur (Cakung)',
    email: 'aziz@dirui.com.cn'
  },
  {
    id: 'u-2',
    fullName: 'Khanif Khabiburochman',
    role: 'Service Engineer',
    company: 'PT Anugerah Paripurna Medika',
    city: 'Jakarta Timur',
    email: 'Khanif.service@example.com'
  },
  {
    id: 'u-3',
    fullName: 'Rina Marlina',
    role: 'ATLM',
    company: 'RSUD Wilayah Timur',
    city: 'Sulawesi Selatan - Makassar',
    email: 'rina.atlm@example.com'
  },
  {
    id: 'u-4',
    fullName: 'Hendro Wijaya',
    role: 'Distributor Partner',
    company: 'PT Mitra Diagnostik',
    city: 'Jawa Timur - Surabaya',
    email: 'hendro.partner@example.com'
  }
];

const INITIAL_FORUM = [];

const INITIAL_MODULE_DOCS = [
  {
    id: 'mod-master-1',
    menu: 'Master Product',
    docCategory: 'User Manual',
    toolType: 'Urinalysis',
    instrument: 'FUS-3000P',
    title: 'User Manual DIRUI FUS-3000P (Operasional & Perawatan Harian)',
    desc: 'Arsip buku petunjuk penggunaan operator, kalibrasi rutin, dan pembersihan modul sedimen & strip kimia.',
    fileName: 'User_Manual_FUS-3000P.pdf',
    fileUrl: '',
    mediaUrl: '',
    mediaType: ''
  },
  {
    id: 'mod-master-2',
    menu: 'Master Product',
    docCategory: 'Service Manual',
    toolType: 'Hematology',
    instrument: 'BF-6900',
    title: 'Service Manual & Fluidics/Wiring Guide DIRUI BF-6900',
    desc: 'Dokumentasi teknis servis, alur fluidik, penyesuaian mekanik, dan kode error untuk teknisi lapangan.',
    fileName: 'Service_Manual_BF-6900.pdf',
    fileUrl: '',
    mediaUrl: '',
    mediaType: ''
  },
  {
    id: 'mod-pres-1',
    menu: 'Modul Presentasi',
    docCategory: 'Presentation Deck',
    toolType: 'Chemistry',
    instrument: 'CS-1200',
    title: 'Deck Presentasi Solusi Kimia Klinik DIRUI CS-1200',
    desc: 'Materi presentasi kapasitas pemeriksaan, akurasi fotometri, dan integrasi LIS laboratorium.',
    fileName: 'Deck_CS-1200.pdf',
    fileUrl: '',
    mediaUrl: '',
    mediaType: ''
  }
];

const INITIAL_VIDEO_GUIDES = [
  {
    id: 'vid-inst-1',
    type: 'installation',
    toolType: 'Urinalysis',
    instrument: 'FUS-3000P',
    title: 'Instalasi & Commissioning Awal DIRUI FUS-3000P',
    duration: '06:45',
    fileName: 'Instalasi_FUS3000P_Panduan.mp4',
    videoUrl: '',
    summary:
      'Cek grounding & jalur drainase, pasang Sheath Fluid & reagen, jalankan initial check dan focus calibration.'
  },
  {
    id: 'vid-ts-1',
    type: 'troubleshooting',
    toolType: 'Hematology',
    instrument: 'BF-6900',
    title: 'Pemeriksaan Fluidik & Kalibrasi Rutin BF-6900',
    duration: '05:15',
    fileName: 'Panduan_BF6900_Fluidics.mp4',
    videoUrl: '',
    summary:
      'Periksa selang & katup reagen, pastikan tekanan vakum/positif stabil, lalu jalankan QC & kalibrasi.'
  }
];

const INITIAL_TRAININGS = [
  {
    id: 'trn-1',
    kind: 'Jadwal Resmi',
    title: 'Training Operator & Preventive Maintenance FUS-3000P',
    facility: 'Labkesda / RS Partner',
    city: 'Jawa Barat - Bekasi',
    toolType: 'Urinalysis',
    instrument: 'FUS-3000P',
    date: '2026-12-10',
    pic: 'Aziz Subarkah',
    status: 'Terjadwal',
    notes: 'Sesi pengoperasian rutin, QC/kalibrasi, dan troubleshooting dasar.'
  },
  {
    id: 'trn-2',
    kind: 'Request Training',
    title: 'Request Pelatihan Aplikasi & QC Hematology BF-6900',
    facility: 'RSUD Wilayah Timur',
    city: 'Sulawesi Selatan - Makassar',
    toolType: 'Hematology',
    instrument: 'BF-6900',
    date: '2026-12-18',
    pic: 'Rina Marlina',
    status: 'Menunggu Konfirmasi',
    notes: 'Pengajuan pelatihan tim ATLM & teknisi lokal.'
  }
];

const DIRUI_DRIVE_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbwq2AeOXV8wXB-7YtzocaWSlaPSPIrgEDfZprg8ESiUQVUzzW8Z88PUoxnAqIClC_O3/exec';

async function loadDiruiDriveItems(folderId = '', q = '') {
  const params = new URLSearchParams();
  if (folderId) params.set('folderId', folderId);
  if (q && q.trim()) params.set('q', q.trim());

  const queryStr = params.toString();
  const url = queryStr ? `${DIRUI_DRIVE_ENDPOINT}?${queryStr}` : DIRUI_DRIVE_ENDPOINT;
  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Gagal mengambil file dari Google Drive');
  }

  return Array.isArray(data.items) ? data.items : [];
}

function buildInquiryMessage(tool) {
  return [
    'Halo Tim DIRUI (Aziz Subarkah), saya ingin menanyakan info/ketersediaan:',
    `- Produk: ${tool.name}`,
    `- Kategori & Model: ${tool.group} / ${tool.model || '-'}`,
    `- Kapasitas: ${tool.throughput || '-'}`,
    tool.reagentName ? `- Reagen: ${tool.reagentName}` : ''
  ]
    .filter(Boolean)
    .join('\n');
}

function getWhatsAppUrl(tool, phone = WA_TEAM_NUMBER) {
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(buildInquiryMessage(tool))}`;
}

function getMailtoUrl(tool) {
  const subject = encodeURIComponent(`Inquiry Produk DIRUI: ${tool.name}`);
  const body = encodeURIComponent(buildInquiryMessage(tool));
  return `mailto:${TEAM_EMAIL}?subject=${subject}&body=${body}`;
}

function playNotificationTone() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {}
}

function triggerIncomingChatAlert(title, body, setChatNotifCount) {
  setChatNotifCount((n) => n + 1);
  playNotificationTone();
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification(title || 'Chat Baru — DIRUI Assistant', {
        body: body || 'Ada pesan atau pertanyaan baru masuk.',
        icon: '/dirui-logo.png'
      });
    } catch {}
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

function openStoredFile(fileName, fileUrl) {
  if (!fileUrl) return false;
  if (fileUrl.startsWith('data:image/')) {
    const w = window.open('', '_blank', 'noopener,noreferrer');
    if (w) {
      w.document.write(
        `<html><head><title>${fileName || 'Preview Gambar'}</title></head><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh;"><img src="${fileUrl}" style="max-width:100%;max-height:100vh;object-fit:contain;" /></body></html>`
      );
      w.document.close();
      return true;
    }
  }
  const link = document.createElement('a');
  link.href = fileUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  if (fileName) link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}

async function askGeminiAssistant({ title, body, instrument, category, attachments = [] }) {
  const apiKey =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) ||
    (typeof process !== 'undefined' && process.env?.REACT_APP_GEMINI_API_KEY) ||
    '';

  const attachmentNames = attachments.map((a) => `${a.name} (${a.kind})`).join(', ');
  const promptText = `Anda adalah Asisten Teknis IVD DIRUI Assistant yang membantu Aziz Subarkah (Service Manager Dirui), Teknisi, ATLM, dan Distributor Partner di Indonesia.
Jawablah secara praktis, terstruktur, dan ringkas dalam Bahasa Indonesia.
Kategori: ${category}
Seri Alat: ${instrument}
Pertanyaan: ${title}
Detail: ${body || '-'}
${attachmentNames ? `Lampiran yang dikirim user: ${attachmentNames}` : ''}`;

  if (apiKey) {
    try {
      const parts = [{ text: promptText }];
      attachments.forEach((att) => {
        if (
          att.kind === 'image' &&
          typeof att.dataUrl === 'string' &&
          att.dataUrl.startsWith('data:image/')
        ) {
          const [meta, base64Data] = att.dataUrl.split(',');
          const mimeType = meta.match(/data:(.*?);base64/)?.[1] || 'image/jpeg';
          if (base64Data) {
            parts.push({ inlineData: { mimeType, data: base64Data } });
          }
        }
      });

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }]
          })
        }
      );
      if (res.ok) {
        const data = await res.json();
        const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (aiText) return aiText;
      }
    } catch {}
  }

  const combined = `${title} ${body} ${instrument} ${category}`.toLowerCase();
  if (combined.includes('e-312') || combined.includes('debubble') || combined.includes('sheath')) {
    return `Analisis awal (${instrument}): Cek sambungan Sheath Fluid & selang aliran, jalankan Debubble 2x dari menu Maintenance, tunggu 3 menit, lalu jalankan ulang Focus Calibration dan kontrol harian sebelum konfirmasi lanjutan dengan Aziz Subarkah (Service Manager Dirui).`;
  }
  return `Respons otomatis Gemini AI (${instrument} • ${category}): Catat pesan error/gejala lengkap, cek status reagen/fluida, daya/grounding, serta lampirkan foto layar atau dokumen log bila ada agar tim teknis & Aziz Subarkah (Service Manager Dirui) dapat memberi tindak lanjut cepat.`;
}

function DigitalClock({ lang = 'id', compact = false }) {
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

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 bg-[#7a071b]/70 border border-white/15 rounded-full px-3 py-1.5 text-white text-xs">
        <span className="text-rose-100">{dateStr}</span>
        <span className="font-mono font-extrabold tracking-wider tabular-nums bg-white/15 px-2 py-0.5 rounded-full">
          {timeStr} WIB
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 bg-[#7a071b]/70 border border-white/15 rounded-2xl px-3.5 py-2 text-white">
      <div className="flex items-center gap-1.5 text-xs text-rose-100 truncate">
        <span className="truncate">{dateStr}</span>
      </div>
      <span className="font-mono text-xs font-extrabold tracking-wider tabular-nums shrink-0 bg-white/15 px-2.5 py-0.5 rounded-full">
        {timeStr} WIB
      </span>
    </div>
  );
}

function compressPhoto(file, maxSize = 640, quality = 0.78) {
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

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan tampilan aplikasi.'
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-rose-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 border border-rose-200 shadow-lg space-y-4 text-center">
            <h2 className="text-base font-extrabold text-[#9e0b24]">DIRUI Assistant</h2>
            <p className="text-xs text-slate-600">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
              className="px-4 py-2 rounded-xl bg-[#c8102e] text-white text-xs font-extrabold"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function DiruiAssistantApp() {
  const isNativeMobileOrAndroid =
    typeof navigator !== 'undefined' &&
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent || ''
    );

  const weekCycleIndex =
    Math.floor(Math.floor(Date.now() / 86_400_000) / 7) % WEEKLY_MOTIVATION_QUOTES.length;
  const activeWeeklyQuote = WEEKLY_MOTIVATION_QUOTES[weekCycleIndex];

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

  const [viewMode, setViewMode] = useState(() => {
    if (isNativeMobileOrAndroid) return 'mobile';
    try {
      const saved = localStorage.getItem(VIEW_MODE_KEY);
      if (saved === 'desktop' || saved === 'mobile') return saved;
      return window.innerWidth >= 1024 ? 'desktop' : 'mobile';
    } catch {
      return 'desktop';
    }
  });

  const handleSetViewMode = (mode) => {
    if (isNativeMobileOrAndroid) {
      setViewMode('mobile');
      return;
    }
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {}
  };

  const isDesktopMode = !isNativeMobileOrAndroid && viewMode === 'desktop';

  const [clientSessionId] = useState(() => {
    try {
      let id = localStorage.getItem(CLIENT_SESSION_KEY);
      if (!id) {
        id = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem(CLIENT_SESSION_KEY, id);
      }
      return id;
    } catch {
      return `sess-${Date.now()}`;
    }
  });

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
  const [activeModuleMenu, setActiveModuleMenu] = useState(null);
  const [adminSubTab, setAdminSubTab] = useState('users_cms');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const [modelsByType, setModelsByType] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_MODELS_BY_TYPE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        const merged = { ...INITIAL_MODELS_BY_TYPE };
        TOOL_TYPES.forEach((tp) => {
          if (Array.isArray(saved[tp]) && saved[tp].length > 0) merged[tp] = saved[tp];
        });
        return merged;
      }
      return INITIAL_MODELS_BY_TYPE;
    } catch {
      return INITIAL_MODELS_BY_TYPE;
    }
  });
  const [selectedToolType, setSelectedToolType] = useState('Hematology');
  const [selectedModel, setSelectedModel] = useState('BF-6900');
  const [newModelInput, setNewModelInput] = useState('');

  const [errorCodes, setErrorCodes] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_ERROR_CODES_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_ERROR_CODES;
    } catch {
      return INITIAL_ERROR_CODES;
    }
  });
  const [errorSearchInput, setErrorSearchInput] = useState('');
  const [errorImportMsg, setErrorImportMsg] = useState('');
  const [newActionDrafts, setNewActionDrafts] = useState({});
  const [newErrorForm, setNewErrorForm] = useState({
    code: '',
    alarmLevel: '',
    alarmMessage: '',
    cause: '',
    action: ''
  });

  const [activityLogs, setActivityLogs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_ACTIVITY_LOGS_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const recordAdminActivity = (detail) => {
    const entry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: userProfile.fullName || 'User',
      role: userProfile.role || 'Viewer',
      detail,
      at: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    setActivityLogs((prev) => [entry, ...prev].slice(0, 100));
  };

  const [ivdSpecs, setIvdSpecs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_SPECS_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_IVD_SPECS;
    } catch {
      return INITIAL_IVD_SPECS;
    }
  });
  const [newSpecForm, setNewSpecForm] = useState({
    principle: '',
    parametersAndThroughput: '',
    sampleSpec: '',
    reagentSpec: '',
    calibrationAndQc: '',
    interfaceAndPower: ''
  });

  const [previewDoc, setPreviewDoc] = useState(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatNotifCount, setChatNotifCount] = useState(0);
  const [forumFilter, setForumFilter] = useState('Semua');
  const forumInitializedRef = useRef(false);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regCompany, setRegCompany] = useState('PT DIRUI Indonesia');
  const [regCity, setRegCity] = useState(INDONESIA_REGIONS[10]);
  const [regRole, setRegRole] = useState('Teknisi');
  const [authMsg, setAuthMsg] = useState('');

  const [tools, setTools] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_TOOLS_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_TOOLS;
    } catch {
      return INITIAL_TOOLS;
    }
  });
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('Semua');

  const [usersList, setUsersList] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
      if (!Array.isArray(saved) || saved.length === 0) return INITIAL_USERS;
      const byId = new Map(INITIAL_USERS.map((u) => [u.id, u]));
      saved.forEach((u) => {
        if (u && u.id) byId.set(u.id, { ...byId.get(u.id), ...u });
      });
      return Array.from(byId.values());
    } catch {
      return INITIAL_USERS;
    }
  });

  const [forumPosts, setForumPosts] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_FORUM_KEY) || '[]');
      if (Array.isArray(saved) && saved.length) {
        return saved.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      }
      return INITIAL_FORUM;
    } catch {
      return INITIAL_FORUM;
    }
  });
  const [aiThinkingId, setAiThinkingId] = useState('');
  const [creatingQuestion, setCreatingQuestion] = useState(false);
  const [forumSyncTick, setForumSyncTick] = useState(0);

  const [videoGuides, setVideoGuides] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_VIDEOS_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_VIDEO_GUIDES;
    } catch {
      return INITIAL_VIDEO_GUIDES;
    }
  });

  const [qcCalRecords, setQcCalRecords] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_QC_CAL_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_QC_CAL;
    } catch {
      return INITIAL_QC_CAL;
    }
  });
  const [qcInsertForm, setQcInsertForm] = useState({
    title: '',
    lotNumber: '',
    effectiveDate: '2026-12-03',
    expiryDate: '2027-06-30',
    refUrl: 'https://rndheme.com/ProductsAnalyzers.aspx?ManufacturerCode=DIRUI',
    notes: '',
    fileName: '',
    fileUrl: ''
  });

  const [moduleDocs, setModuleDocs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_MODULES_KEY) || '[]');
      if (!Array.isArray(saved) || saved.length === 0) return INITIAL_MODULE_DOCS;
      const byId = new Map(INITIAL_MODULE_DOCS.map((m) => [m.id, m]));
      saved.forEach((m) => {
        if (m && m.id) byId.set(m.id, { ...byId.get(m.id), ...m });
      });
      return Array.from(byId.values());
    } catch {
      return INITIAL_MODULE_DOCS;
    }
  });

  const [diruiNewsList, setDiruiNewsList] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_NEWS_CARDS_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [cloudNewsList, setCloudNewsList] = useState([]);
  const [newsStatusMsg, setNewsStatusMsg] = useState('');
  const [newsForm, setNewsForm] = useState({
    sourceUrl: '',
    title: '',
    excerpt: '',
    imageUrl: '',
    dayBadge: '',
    monthYearBadge: '',
    category: 'news_en'
  });
  const [savingNews, setSavingNews] = useState(false);

  const [clinicalArticles, setClinicalArticles] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_CLINICAL_ARTICLES_KEY) || '[]');
      return Array.isArray(saved) ? saved : INITIAL_CLINICAL_ARTICLES;
    } catch {
      return INITIAL_CLINICAL_ARTICLES;
    }
  });
  const [cloudClinicalArticles, setCloudClinicalArticles] = useState([]);
  const [clinicalStatusMsg, setClinicalStatusMsg] = useState('');
  const [savingClinical, setSavingClinical] = useState(false);
  const [clinicalForm, setClinicalForm] = useState({
    sourceUrl: '',
    title: '',
    excerpt: '',
    imageUrl: '',
    dayBadge: '',
    monthYearBadge: '',
    category: 'clinical_article'
  });

  const [quizSessions, setQuizSessions] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_QUIZ_SESSIONS_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_QUIZ_SESSIONS;
    } catch {
      return INITIAL_QUIZ_SESSIONS;
    }
  });

  const [quizAttempts, setQuizAttempts] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_QUIZ_ATTEMPTS_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [quizCategoryFilter, setQuizCategoryFilter] = useState('Semua');
  const [quizInstrumentFilter, setQuizInstrumentFilter] = useState('Semua');
  const [activeQuizId, setActiveQuizId] = useState(() => INITIAL_QUIZ_SESSIONS[0]?.id || '');
  const [quizAnswers, setQuizAnswers] = useState({});
  const [lastQuizResultMsg, setLastQuizResultMsg] = useState('');
  const [lastQuizReview, setLastQuizReview] = useState(null);
  const [earnedCertificate, setEarnedCertificate] = useState(null);

  const [reviewingAttempt, setReviewingAttempt] = useState(null);
  const [essayScoreDraft, setEssayScoreDraft] = useState(85);
  const [essayFeedbackDraft, setEssayFeedbackDraft] = useState('');

  const [quizImportMsg, setQuizImportMsg] = useState('');
  const [adminRecapQuizId, setAdminRecapQuizId] = useState('ALL');

  const [draftSessionQuestions, setDraftSessionQuestions] = useState([]);
  const [newQuizForm, setNewQuizForm] = useState({
    periodLabel: 'Periode Des 2026',
    title: '',
    toolType: 'Urinalysis',
    instrument: 'FUS-3000P',
    passingScore: 80,
    questionType: 'mcq',
    questionText: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctIndex: 0,
    keywordsText: '',
    explanation: ''
  });

  const [appendQuestionForm, setAppendQuestionForm] = useState({
    questionType: 'mcq',
    questionText: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctIndex: 0,
    keywordsText: '',
    explanation: ''
  });

  const [docForm, setDocForm] = useState({
    docCategory: 'User Manual',
    title: '',
    desc: '',
    fileName: '',
    fileUrl: '',
    mediaUrl: '',
    mediaType: ''
  });
  const [uploadStatusMsg, setUploadStatusMsg] = useState('');

  const [driveItems, setDriveItems] = useState([]);
  const [driveSyncing, setDriveSyncing] = useState(false);

  const syncDiruiDrive = async (keyword = '') => {
    setDriveSyncing(true);
    try {
      const list = await loadDiruiDriveItems('', keyword);
      setDriveItems(list);
    } catch (err) {
      console.error('Drive sync error:', err);
    } finally {
      setDriveSyncing(false);
    }
  };

  useEffect(() => {
    syncDiruiDrive();
  }, []);

  const [trainingSchedules, setTrainingSchedules] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_TRAININGS_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_TRAININGS;
    } catch {
      return INITIAL_TRAININGS;
    }
  });
  const [trainingForm, setTrainingForm] = useState({
    kind: 'Jadwal Resmi',
    title: '',
    facility: '',
    city: INDONESIA_REGIONS[10],
    date: '2026-12-15',
    pic: 'Aziz Subarkah',
    notes: ''
  });

  const [showToolModal, setShowToolModal] = useState(false);
  const [editingToolId, setEditingToolId] = useState(null);
  const [toolForm, setToolForm] = useState({
    group: 'Hematology',
    model: 'BF-6900',
    name: '',
    subtitle: '',
    throughput: '',
    reagentName: '',
    specsSummary: '',
    priceNote: 'Hubungi Tim / Inquiry',
    toolPhotoUrl: '',
    reagentPhotoUrl: '',
    docName: ''
  });

  const [showAskModal, setShowAskModal] = useState(false);
  const [askTitle, setAskTitle] = useState('');
  const [askBody, setAskBody] = useState('');
  const [askInstrument, setAskInstrument] = useState('FUS-3000P');
  const [askCategory, setAskCategory] = useState('Urinalysis');
  const [askAttachments, setAskAttachments] = useState([]);

  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyAttachments, setReplyAttachments] = useState({});

  const isAdmin =
    Boolean(currentUser) &&
    ADMIN_EMAILS.includes((currentUser.email || '').trim().toLowerCase());

  const currentOwnerEmail = (currentUser?.email || userProfile.email || '').trim().toLowerCase();

  const checkIsOwner = (recordUid, recordEmail) => {
    if (isAdmin) return true;
    return Boolean(
      (currentUser?.uid && recordUid === currentUser.uid) ||
        (recordUid && recordUid === clientSessionId) ||
        (currentOwnerEmail && recordEmail && recordEmail.toLowerCase() === currentOwnerEmail)
    );
  };

  const requireAdmin = () => {
    if (!isAdmin) {
      setAuthMode('login');
      setShowAuthModal(true);
      setAuthMsg(
        'Hanya Aziz Subarkah (Service Manager Dirui) yang dapat mengelola/mengunggah konten.'
      );
      return false;
    }
    return true;
  };

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(usersList));
    } catch {}
  }, [usersList]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_VIDEOS_KEY, JSON.stringify(videoGuides));
    } catch {}
  }, [videoGuides]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_FORUM_KEY, JSON.stringify(forumPosts));
    } catch {}
  }, [forumPosts]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_QC_CAL_KEY, JSON.stringify(qcCalRecords));
    } catch {}
  }, [qcCalRecords]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_SPECS_KEY, JSON.stringify(ivdSpecs));
    } catch {}
  }, [ivdSpecs]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_MODULES_KEY, JSON.stringify(moduleDocs));
    } catch {}
  }, [moduleDocs]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_NEWS_CARDS_KEY, JSON.stringify(diruiNewsList));
    } catch {}
  }, [diruiNewsList]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_CLINICAL_ARTICLES_KEY, JSON.stringify(clinicalArticles));
    } catch {}
  }, [clinicalArticles]);

  useEffect(() => {
    try {
      const qNews = query(collection(db, 'dirui_news'), orderBy('createdAt', 'desc'));
      return onSnapshot(
        qNews,
        (snap) => {
          setCloudNewsList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        },
        (err) => {
          console.warn('Firestore dirui_news listener:', err?.message || err);
        }
      );
    } catch {
      return () => {};
    }
  }, []);

  useEffect(() => {
    try {
      const qClin = query(collection(db, 'clinical_articles'), orderBy('createdAt', 'desc'));
      return onSnapshot(
        qClin,
        (snap) => {
          setCloudClinicalArticles(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        },
        (err) => {
          console.warn('Firestore clinical_articles listener:', err?.message || err);
        }
      );
    } catch {
      return () => {};
    }
  }, []);

  const mergedDiruiNewsList = React.useMemo(() => {
    const byKey = new Map();
    [...cloudNewsList, ...diruiNewsList].forEach((item) => {
      const key = item.id || item.sourceUrl || item.title;
      if (!key) return;
      if (!byKey.has(key)) byKey.set(key, item);
    });
    return Array.from(byKey.values()).sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
  }, [cloudNewsList, diruiNewsList]);

  const mergedClinicalArticles = React.useMemo(() => {
    const byKey = new Map();
    [...cloudClinicalArticles, ...clinicalArticles].forEach((item) => {
      const key = item.id || item.sourceUrl || item.title;
      if (!key) return;
      if (!byKey.has(key)) byKey.set(key, item);
    });
    return Array.from(byKey.values()).sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
  }, [cloudClinicalArticles, clinicalArticles]);

  const handleSaveDiruiNewsCard = async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    setNewsStatusMsg('');
    if (!newsForm.sourceUrl.trim() || !newsForm.title.trim()) {
      setNewsStatusMsg('Link Berita dan Judul Berita wajib diisi.');
      return;
    }

    setSavingNews(true);
    const newItem = {
      sourceUrl: newsForm.sourceUrl.trim(),
      title: newsForm.title.trim(),
      excerpt: newsForm.excerpt.trim(),
      imageUrl: newsForm.imageUrl.trim() || DEFAULT_TOOL_IMG,
      dayBadge: newsForm.dayBadge.trim() || '05',
      monthYearBadge: newsForm.monthYearBadge.trim() || '2026.12',
      category: newsForm.category.trim() || 'news_en',
      source: 'DIRUI INDUSTRIAL CO.,LTD.',
      views: 0,
      published: true,
      createdAt: new Date().toISOString()
    };

    try {
      const docRef = await addDoc(collection(db, 'dirui_news'), newItem);
      const savedWithId = { id: docRef.id, ...newItem };
      setDiruiNewsList((prev) => [savedWithId, ...prev]);
      recordAdminActivity(`Menambah berita DIRUI: ${newItem.title}`);
      setNewsStatusMsg('Berita berhasil disimpan ke Firestore.');
    } catch (err) {
      const localItem = { id: `local-news-${Date.now()}`, ...newItem };
      setDiruiNewsList((prev) => [localItem, ...prev]);
      setNewsStatusMsg(
        `Tersimpan lokal di browser (${err?.code || err?.message || 'cek Firestore Rules'}).`
      );
    } finally {
      setNewsForm({
        sourceUrl: '',
        title: '',
        excerpt: '',
        imageUrl: '',
        dayBadge: '',
        monthYearBadge: '',
        category: 'news_en'
      });
      setSavingNews(false);
    }
  };

  const handleSaveClinicalArticle = async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    setClinicalStatusMsg('');
    if (!clinicalForm.sourceUrl.trim() || !clinicalForm.title.trim()) {
      setClinicalStatusMsg('Link Artikel dan Judul Artikel wajib diisi.');
      return;
    }

    setSavingClinical(true);
    const newItem = {
      sourceUrl: clinicalForm.sourceUrl.trim(),
      title: clinicalForm.title.trim(),
      excerpt: clinicalForm.excerpt.trim(),
      imageUrl: clinicalForm.imageUrl.trim() || DEFAULT_TOOL_IMG,
      dayBadge: clinicalForm.dayBadge.trim() || '05',
      monthYearBadge: clinicalForm.monthYearBadge.trim() || '2026.12',
      category: clinicalForm.category.trim() || 'clinical_article',
      source: 'DIRUI Clinical Insights',
      views: 0,
      published: true,
      createdAt: new Date().toISOString()
    };

    try {
      const docRef = await addDoc(collection(db, 'clinical_articles'), newItem);
      const savedWithId = { id: docRef.id, ...newItem };
      setClinicalArticles((prev) => [savedWithId, ...prev]);
      recordAdminActivity(`Menambah artikel klinis: ${newItem.title}`);
      setClinicalStatusMsg('Artikel klinis berhasil disimpan ke Firestore.');
    } catch (err) {
      const localItem = { id: `local-clin-${Date.now()}`, ...newItem };
      setClinicalArticles((prev) => [localItem, ...prev]);
      setClinicalStatusMsg(
        `Tersimpan lokal di browser (${err?.code || err?.message || 'cek Firestore Rules'}).`
      );
    } finally {
      setClinicalForm({
        sourceUrl: '',
        title: '',
        excerpt: '',
        imageUrl: '',
        dayBadge: '',
        monthYearBadge: '',
        category: 'clinical_article'
      });
      setSavingClinical(false);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_QUIZ_SESSIONS_KEY, JSON.stringify(quizSessions));
    } catch {}
  }, [quizSessions]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_QUIZ_ATTEMPTS_KEY, JSON.stringify(quizAttempts));
    } catch {}
  }, [quizAttempts]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_ERROR_CODES_KEY, JSON.stringify(errorCodes));
    } catch {}
  }, [errorCodes]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_ACTIVITY_LOGS_KEY, JSON.stringify(activityLogs));
    } catch {}
  }, [activityLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_MODELS_BY_TYPE_KEY, JSON.stringify(modelsByType));
    } catch {}
  }, [modelsByType]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_TOOLS_KEY, JSON.stringify(tools));
    } catch {}
  }, [tools]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_TRAININGS_KEY, JSON.stringify(trainingSchedules));
    } catch {}
  }, [trainingSchedules]);

  const filteredQuizSessions = React.useMemo(() => {
    return quizSessions.filter((qz) => {
      const matchCat =
        quizCategoryFilter === 'Semua' ||
        String(qz.toolType || '').toLowerCase() === quizCategoryFilter.toLowerCase();
      const matchInst =
        quizInstrumentFilter === 'Semua' ||
        String(qz.instrument || '').toLowerCase() === quizInstrumentFilter.toLowerCase();
      return matchCat && matchInst;
    });
  }, [quizSessions, quizCategoryFilter, quizInstrumentFilter]);

  const activeQuiz = React.useMemo(() => {
    if (!filteredQuizSessions.length) return null;
    return filteredQuizSessions.find((qz) => qz.id === activeQuizId) || filteredQuizSessions[0];
  }, [filteredQuizSessions, activeQuizId]);

  useEffect(() => {
    if (!filteredQuizSessions.length) {
      if (activeQuizId) setActiveQuizId('');
      return;
    }
    const isCurrentInFiltered = filteredQuizSessions.some((qz) => qz.id === activeQuizId);
    if (!isCurrentInFiltered) {
      setActiveQuizId(filteredQuizSessions[0].id);
      setQuizAnswers({});
      setLastQuizReview(null);
      setLastQuizResultMsg('');
    }
  }, [filteredQuizSessions, activeQuizId]);

  const availableQuizInstruments = React.useMemo(() => {
    const fromSessions = quizSessions
      .filter(
        (qz) =>
          quizCategoryFilter === 'Semua' ||
          String(qz.toolType || '').toLowerCase() === quizCategoryFilter.toLowerCase()
      )
      .map((qz) => qz.instrument)
      .filter(Boolean);

    const fromModels =
      quizCategoryFilter === 'Semua'
        ? Object.values(modelsByType).flat()
        : modelsByType[quizCategoryFilter] || [];

    return ['Semua', ...Array.from(new Set([...fromSessions, ...fromModels]))];
  }, [quizSessions, modelsByType, quizCategoryFilter]);

  const newQuizInstrumentOptions = React.useMemo(() => {
    const catModels = modelsByType[newQuizForm.toolType] || [];
    const sessionModels = quizSessions
      .filter(
        (qz) =>
          String(qz.toolType || '').toLowerCase() ===
          String(newQuizForm.toolType || '').toLowerCase()
      )
      .map((qz) => qz.instrument)
      .filter(Boolean);
    return Array.from(new Set([...catModels, ...sessionModels]));
  }, [modelsByType, quizSessions, newQuizForm.toolType]);

  const adminFilteredAttempts = React.useMemo(() => {
    if (!isAdmin) {
      return quizAttempts.filter((att) => checkIsOwner(att.participantUid, att.participantEmail));
    }
    if (adminRecapQuizId === 'ALL') return quizAttempts;
    return quizAttempts.filter((att) => att.quizId === adminRecapQuizId);
  }, [
    isAdmin,
    quizAttempts,
    adminRecapQuizId,
    currentUser?.uid,
    currentOwnerEmail,
    clientSessionId
  ]);

  const pendingReviewAttemptsCount = React.useMemo(
    () => quizAttempts.filter((att) => att.status === 'MENUNGGU_KOREKSI').length,
    [quizAttempts]
  );

  const parseQuizExcelRows = (rows = []) => {
    const parsed = [];
    rows.forEach((row, idx) => {
      const norm = {};
      Object.keys(row || {}).forEach((k) => {
        norm[normalizeHeaderKey(k)] = row[k];
      });

      const questionText = pickColumnValue(norm, [
        'pertanyaan',
        'soal',
        'question',
        'prompt',
        'quizquestion'
      ]);
      if (!questionText) return;

      const rawType = pickColumnValue(
        norm,
        ['tipe', 'type', 'jenissoal', 'questiontype'],
        'mcq'
      ).toLowerCase();
      const isEssay = rawType.includes('essay') || rawType.includes('uraian');
      const explanation = pickColumnValue(norm, [
        'pembahasan',
        'penjelasan',
        'explanation',
        'modeljawaban',
        'rubrik'
      ]);

      if (isEssay) {
        const kwRaw = pickColumnValue(norm, ['katakunci', 'keywords', 'keyword', 'kunci']);
        const keywords = kwRaw
          ? kwRaw
              .split(/[;,|]/)
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

        parsed.push({
          id: `q-xls-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          type: 'essay',
          question: questionText,
          keywords,
          explanation:
            explanation ||
            (keywords.length
              ? `Poin kunci jawaban: ${keywords.join(', ')}.`
              : 'Sesuai prosedur operasional & troubleshooting standar DIRUI.')
        });
        return;
      }

      const options = [
        pickColumnValue(norm, ['pilihana', 'opsia', 'optiona', 'a', 'opt0']),
        pickColumnValue(norm, ['pilihanb', 'opsib', 'optionb', 'b', 'opt1']),
        pickColumnValue(norm, ['pilihanc', 'opsic', 'optionc', 'c', 'opt2']),
        pickColumnValue(norm, ['pilihand', 'opsid', 'optiond', 'd', 'opt3'])
      ].filter(Boolean);

      if (options.length < 2) return;

      const ansRaw = pickColumnValue(
        norm,
        ['jawaban', 'jawabanbenar', 'kunci', 'correct', 'answer'],
        'A'
      )
        .trim()
        .toUpperCase();
      const letterMap = { A: 0, B: 1, C: 2, D: 3, 0: 0, 1: 1, 2: 2, 3: 3 };
      let correctIndex = letterMap[ansRaw] ?? 0;
      if (correctIndex < 0 || correctIndex >= options.length) correctIndex = 0;

      parsed.push({
        id: `q-xls-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        type: 'mcq',
        question: questionText,
        options,
        correctIndex,
        explanation: explanation || `Jawaban benar adalah "${options[correctIndex]}".`
      });
    });

    return parsed;
  };

  const handleImportQuizExcel = async (e, targetMode = 'new_draft') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!requireAdmin()) {
      e.target.value = '';
      return;
    }

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      let allRows = [];
      wb.SheetNames.forEach((sheetName) => {
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
        allRows = [...allRows, ...rows];
      });

      const importedQuestions = parseQuizExcelRows(allRows);
      if (importedQuestions.length === 0) {
        setQuizImportMsg(
          'Tidak ada soal valid yang terbaca. Pastikan ada kolom Pertanyaan, Pilihan A/B, dan Jawaban (atau Tipe=essay).'
        );
        e.target.value = '';
        return;
      }

      if (targetMode === 'append_active' && activeQuiz) {
        const updatedSession = {
          ...activeQuiz,
          questions: [...(activeQuiz.questions || []), ...importedQuestions]
        };
        setQuizSessions((prev) =>
          prev.map((qz) => (qz.id === activeQuiz.id ? updatedSession : qz))
        );
        setDoc(doc(db, 'portal_quiz_sessions', updatedSession.id), updatedSession, {
          merge: true
        }).catch(() => {});
        setQuizImportMsg(
          `Berhasil menambahkan ${importedQuestions.length} soal dari "${file.name}" ke "${activeQuiz.title}".`
        );
      } else {
        setDraftSessionQuestions((prev) => [...prev, ...importedQuestions]);
        setQuizImportMsg(
          `Berhasil memuat ${importedQuestions.length} soal dari "${file.name}" ke draf sesi baru.`
        );
      }

      recordAdminActivity(`Import ${importedQuestions.length} soal quiz dari ${file.name}`);
    } catch (err) {
      setQuizImportMsg(`Gagal membaca file soal: ${err?.message || 'format tidak valid'}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleExportQuizRecapExcel = () => {
    if (!isAdmin) return;
    const rows = adminFilteredAttempts.map((att, idx) => ({
      No: idx + 1,
      Peserta: att.participantName || '-',
      Role: att.role || '-',
      Instansi: att.company || '-',
      Wilayah: att.city || '-',
      SesiQuiz: att.quizTitle || '-',
      Periode: att.periodLabel || '-',
      SkorPersen: att.score ?? 0,
      NilaiEssay: att.essayScore ?? '-',
      Status: att.status || (att.passed ? 'LULUS' : 'BELUM LULUS'),
      NoSertifikat: att.certNo || '-',
      WaktuSubmit: att.submittedAt || '-'
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Quiz');
    XLSX.writeFile(wb, `rekap-quiz-dirui-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const buildQuestionFromForm = (formObj) => {
    if (!formObj.questionText.trim()) return null;
    const isEssay = formObj.questionType === 'essay';

    if (isEssay) {
      const keywords = String(formObj.keywordsText || '')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      return {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'essay',
        question: formObj.questionText.trim(),
        keywords,
        explanation:
          formObj.explanation.trim() ||
          (keywords.length > 0
            ? `Poin kunci jawaban: ${keywords.join(', ')}.`
            : 'Sesuai prosedur operasional dan troubleshooting standar DIRUI.')
      };
    }

    const opts = [formObj.opt0, formObj.opt1, formObj.opt2, formObj.opt3]
      .map((s) => s.trim())
      .filter(Boolean);
    if (opts.length < 2) return null;

    const idx = Math.min(Number(formObj.correctIndex) || 0, opts.length - 1);
    return {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'mcq',
      question: formObj.questionText.trim(),
      options: opts,
      correctIndex: idx,
      explanation: formObj.explanation.trim() || `Jawaban benar adalah "${opts[idx]}".`
    };
  };

  const handleStageQuestionToNewSession = () => {
    if (!requireAdmin()) return;
    const stagedQ = buildQuestionFromForm(newQuizForm);
    if (!stagedQ) return;

    setDraftSessionQuestions((prev) => [...prev, stagedQ]);
    setNewQuizForm((prev) => ({
      ...prev,
      questionText: '',
      opt0: '',
      opt1: '',
      opt2: '',
      opt3: '',
      correctIndex: 0,
      keywordsText: '',
      explanation: ''
    }));
  };

  const handleAddQuizSession = async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!newQuizForm.title.trim()) return;

    const compiledQuestions = [...draftSessionQuestions];
    const inlineQ = buildQuestionFromForm(newQuizForm);
    if (inlineQ) compiledQuestions.push(inlineQ);

    if (compiledQuestions.length === 0) {
      setLastQuizResultMsg(
        'Tambahkan minimal 1 pertanyaan terlebih dahulu sebelum menyimpan sesi.'
      );
      return;
    }

    const sessionObj = {
      id: `quiz-${Date.now()}`,
      periodLabel: newQuizForm.periodLabel.trim() || 'Periode Des 2026',
      title: newQuizForm.title.trim(),
      toolType: newQuizForm.toolType,
      instrument: newQuizForm.instrument.trim() || 'DIRUI',
      passingScore: Math.max(1, Math.min(100, Number(newQuizForm.passingScore) || 80)),
      questions: compiledQuestions
    };

    setQuizSessions((prev) => [sessionObj, ...prev]);
    setQuizCategoryFilter(sessionObj.toolType);
    setQuizInstrumentFilter(sessionObj.instrument);
    setActiveQuizId(sessionObj.id);
    setQuizAnswers({});
    setLastQuizReview(null);
    setDraftSessionQuestions([]);
    setLastQuizResultMsg(
      `Sesi quiz "${sessionObj.title}" berhasil dibuat dengan ${compiledQuestions.length} soal.`
    );
    recordAdminActivity(`Membuat sesi quiz: ${sessionObj.title} (${compiledQuestions.length} soal)`);
    setNewQuizForm((prev) => ({
      ...prev,
      title: '',
      questionText: '',
      opt0: '',
      opt1: '',
      opt2: '',
      opt3: '',
      correctIndex: 0,
      keywordsText: '',
      explanation: ''
    }));

    setDoc(doc(db, 'portal_quiz_sessions', sessionObj.id), sessionObj).catch(() => {});
  };

  const handleAppendQuestionToActiveQuiz = async (e) => {
    e.preventDefault();
    if (!requireAdmin() || !activeQuiz) return;
    const addedQ = buildQuestionFromForm(appendQuestionForm);
    if (!addedQ) return;

    const updatedSession = {
      ...activeQuiz,
      questions: [...(activeQuiz.questions || []), addedQ]
    };

    setQuizSessions((prev) =>
      prev.map((qz) => (qz.id === activeQuiz.id ? updatedSession : qz))
    );
    setAppendQuestionForm({
      questionType: 'mcq',
      questionText: '',
      opt0: '',
      opt1: '',
      opt2: '',
      opt3: '',
      correctIndex: 0,
      keywordsText: '',
      explanation: ''
    });
    setLastQuizResultMsg(
      `Pertanyaan ke-${updatedSession.questions.length} berhasil ditambahkan ke "${activeQuiz.title}".`
    );
    recordAdminActivity(
      `Menambah soal ke-${updatedSession.questions.length} pada quiz "${activeQuiz.title}"`
    );

    setDoc(doc(db, 'portal_quiz_sessions', updatedSession.id), updatedSession, {
      merge: true
    }).catch(() => {});
  };

  const handleDeleteQuestionFromActiveQuiz = async (questionId) => {
    if (!requireAdmin() || !activeQuiz) return;
    const remaining = (activeQuiz.questions || []).filter((qItem) => qItem.id !== questionId);
    if (remaining.length === 0) return;
    const updatedSession = { ...activeQuiz, questions: remaining };
    setQuizSessions((prev) =>
      prev.map((qz) => (qz.id === activeQuiz.id ? updatedSession : qz))
    );
    setDoc(doc(db, 'portal_quiz_sessions', updatedSession.id), updatedSession, {
      merge: true
    }).catch(() => {});
  };

  const evaluateQuizSubmission = () => {
    if (!activeQuiz || !activeQuiz.questions?.length) return;

    const questions = activeQuiz.questions;
    const totalQ = questions.length;
    const hasEssay = questions.some((qItem) => qItem.type === 'essay');
    const passingGrade = Number(activeQuiz.passingScore) || 80;

    let mcqCorrect = 0;
    let mcqTotal = 0;

    const reviewItems = questions.map((qItem, idx) => {
      if (qItem.type === 'essay') {
        const rawAnswer = String(quizAnswers[qItem.id] || '').trim();
        return {
          number: idx + 1,
          id: qItem.id,
          type: 'essay',
          question: qItem.question,
          selectedText: rawAnswer || 'Tidak dijawab',
          correctText: qItem.explanation || 'Menunggu koreksi Service Manager Dirui.',
          isCorrect: null,
          explanation:
            qItem.explanation ||
            'Jawaban essay akan dikoreksi oleh Aziz Subarkah (Service Manager Dirui) sebelum dinyatakan lulus.'
        };
      }

      mcqTotal += 1;
      const selectedIdx =
        quizAnswers[qItem.id] !== undefined ? Number(quizAnswers[qItem.id]) : -1;
      const isCorrect = selectedIdx === Number(qItem.correctIndex);
      if (isCorrect) mcqCorrect += 1;

      return {
        number: idx + 1,
        id: qItem.id,
        type: 'mcq',
        question: qItem.question,
        selectedText:
          selectedIdx >= 0 && qItem.options?.[selectedIdx]
            ? qItem.options[selectedIdx]
            : 'Tidak dijawab',
        correctText: qItem.options?.[qItem.correctIndex] || '-',
        isCorrect,
        explanation:
          qItem.explanation ||
          `Jawaban yang tepat adalah "${qItem.options?.[qItem.correctIndex] || '-'}".`
      };
    });

    const ownerUid = currentUser?.uid || clientSessionId;
    const ownerEmail = (currentUser?.email || userProfile.email || '').trim().toLowerCase();

    if (hasEssay) {
      const provisionalMcqScore = mcqTotal > 0 ? Math.round((mcqCorrect / mcqTotal) * 100) : 0;

      const pendingAttempt = {
        id: `att-${Date.now()}`,
        quizId: activeQuiz.id,
        quizTitle: activeQuiz.title,
        periodLabel: activeQuiz.periodLabel,
        instrument: activeQuiz.instrument,
        participantUid: ownerUid,
        participantEmail: ownerEmail,
        participantName: userProfile.fullName || 'Peserta',
        role: userProfile.role || 'Teknisi',
        company: userProfile.company || 'PT DIRUI Indonesia',
        city: userProfile.city || 'Indonesia',
        score: provisionalMcqScore,
        provisionalMcqScore,
        mcqCorrect,
        mcqTotal,
        correctCount: mcqCorrect,
        totalQ,
        passingGrade,
        status: 'MENUNGGU_KOREKSI',
        isFinal: false,
        passed: false,
        certNo: '',
        certData: null,
        reviewItems,
        submittedAt: new Date().toISOString()
      };

      setLastQuizReview({
        quizTitle: activeQuiz.title,
        score: provisionalMcqScore,
        passingGrade,
        correctCount: mcqCorrect,
        totalQ,
        passed: false,
        isPendingEssayReview: true,
        items: reviewItems
      });
      setQuizAttempts((prev) => [pendingAttempt, ...prev]);
      recordAdminActivity(
        `Submit quiz dengan essay "${activeQuiz.title}" oleh ${pendingAttempt.participantName} (Menunggu Koreksi)`
      );
      setDoc(doc(db, 'portal_quiz_attempts', pendingAttempt.id), pendingAttempt).catch(() => {});

      setLastQuizResultMsg(
        'Jawaban berhasil dikirim dan berstatus MENUNGGU KOREKSI. Kelulusan & sertifikat akan diterbitkan setelah jawaban essay dikoreksi oleh Aziz Subarkah (Service Manager Dirui).'
      );
      return;
    }

    const score = Math.round((mcqCorrect / totalQ) * 100);
    const passed = score >= passingGrade;
    const issuedDate = new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    const certData = passed
      ? {
          certNo: `DIRUI-CERT-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
          recipientUid: ownerUid,
          recipientEmail: ownerEmail,
          recipientName: userProfile.fullName || 'Peserta Pelatihan',
          recipientRole: userProfile.role || 'Teknisi',
          company: userProfile.company || 'PT DIRUI Indonesia',
          city: userProfile.city || 'Indonesia',
          quizTitle: activeQuiz.title,
          periodLabel: activeQuiz.periodLabel,
          instrument: activeQuiz.instrument,
          score,
          issuedDate,
          issuerName: 'Aziz Subarkah',
          issuerTitle: 'Service Manager — DIRUI'
        }
      : null;

    const attemptRecord = {
      id: `att-${Date.now()}`,
      quizId: activeQuiz.id,
      quizTitle: activeQuiz.title,
      periodLabel: activeQuiz.periodLabel,
      instrument: activeQuiz.instrument,
      participantUid: ownerUid,
      participantEmail: ownerEmail,
      participantName: userProfile.fullName || 'Peserta',
      role: userProfile.role || 'Teknisi',
      company: userProfile.company || 'PT DIRUI Indonesia',
      city: userProfile.city || 'Indonesia',
      score,
      correctCount: mcqCorrect,
      totalQ,
      passingGrade,
      status: passed ? 'LULUS' : 'BELUM_LULUS',
      isFinal: true,
      passed,
      certNo: certData?.certNo || '',
      certData,
      reviewItems,
      submittedAt: new Date().toISOString()
    };

    setLastQuizReview({
      quizTitle: activeQuiz.title,
      score,
      passingGrade,
      correctCount: mcqCorrect,
      totalQ,
      passed,
      isPendingEssayReview: false,
      items: reviewItems
    });
    setQuizAttempts((prev) => [attemptRecord, ...prev]);
    recordAdminActivity(`Quiz "${activeQuiz.title}" skor ${score}%`);
    setDoc(doc(db, 'portal_quiz_attempts', attemptRecord.id), attemptRecord).catch(() => {});

    if (certData) {
      setLastQuizResultMsg(
        `Lulus (${score}% ≥ ${passingGrade}%). Sertifikat ${certData.certNo} terbit otomatis.`
      );
      setEarnedCertificate(certData);
    } else {
      setLastQuizResultMsg(
        `Skor Anda ${score}% (batas lulus ${passingGrade}%). Pelajari pembahasan detail di bawah lalu coba kembali.`
      );
    }
  };

  const handleFinalizeEssayReview = async (e) => {
    e.preventDefault();
    if (!requireAdmin() || !reviewingAttempt) return;

    const essayScore = Math.max(0, Math.min(100, Number(essayScoreDraft) || 0));
    const hasMcq = Number(reviewingAttempt.mcqTotal) > 0;
    const mcqPct = hasMcq
      ? Math.round((Number(reviewingAttempt.mcqCorrect) / Number(reviewingAttempt.mcqTotal)) * 100)
      : essayScore;
    const finalScore = hasMcq ? Math.round((mcqPct + essayScore) / 2) : essayScore;

    const passingGrade = Number(reviewingAttempt.passingGrade) || 80;
    const passed = finalScore >= passingGrade;
    const issuedDate = new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    const certData = passed
      ? {
          certNo: `DIRUI-CERT-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
          recipientUid: reviewingAttempt.participantUid,
          recipientEmail: reviewingAttempt.participantEmail,
          recipientName: reviewingAttempt.participantName,
          recipientRole: reviewingAttempt.role,
          company: reviewingAttempt.company,
          city: reviewingAttempt.city,
          quizTitle: reviewingAttempt.quizTitle,
          periodLabel: reviewingAttempt.periodLabel,
          instrument: reviewingAttempt.instrument || 'DIRUI',
          score: finalScore,
          issuedDate,
          issuerName: 'Aziz Subarkah',
          issuerTitle: 'Service Manager — DIRUI'
        }
      : null;

    const updatedReviewItems = (reviewingAttempt.reviewItems || []).map((item) =>
      item.type === 'essay'
        ? {
            ...item,
            isCorrect: essayScore >= passingGrade,
            essayScore,
            essayFeedback: essayFeedbackDraft.trim()
          }
        : item
    );

    const updatedAttempt = {
      ...reviewingAttempt,
      essayScore,
      essayFeedback: essayFeedbackDraft.trim(),
      score: finalScore,
      passed,
      isFinal: true,
      status: passed ? 'LULUS' : 'TIDAK_LULUS',
      certNo: certData?.certNo || '',
      certData,
      reviewItems: updatedReviewItems,
      reviewedAt: new Date().toISOString(),
      reviewedBy: 'Aziz Subarkah'
    };

    setQuizAttempts((prev) =>
      prev.map((att) => (att.id === reviewingAttempt.id ? updatedAttempt : att))
    );
    recordAdminActivity(
      `Koreksi essay ${reviewingAttempt.participantName} (${reviewingAttempt.quizTitle}) -> ${updatedAttempt.status} (${finalScore}%)`
    );
    setLastQuizResultMsg(
      `Hasil koreksi ${reviewingAttempt.participantName} difinalisasi: ${updatedAttempt.status} (Skor Akhir ${finalScore}%).`
    );
    setDoc(doc(db, 'portal_quiz_attempts', reviewingAttempt.id), updatedAttempt, {
      merge: true
    }).catch(() => {});

    setReviewingAttempt(null);
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    evaluateQuizSubmission();
  };

  const syncModelsByTypeToCloud = async (nextModelsMap) => {
    try {
      await setDoc(
        doc(db, 'portal_config', 'models_by_type'),
        {
          modelsByType: nextModelsMap,
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Gagal sinkron modelsByType ke Firestore:', err?.message || err);
    }
  };

  const handleSelectToolType = (nextType) => {
    setSelectedToolType(nextType);
    const list = modelsByType[nextType] || [];
    setSelectedModel(list[0] || '');
  };

  const handleAddModelToType = async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    const cleanModel = newModelInput.trim();
    if (!cleanModel) return;
    const current = modelsByType[selectedToolType] || [];
    if (current.some((m) => m.toLowerCase() === cleanModel.toLowerCase())) return;
    const nextModels = {
      ...modelsByType,
      [selectedToolType]: [...current, cleanModel]
    };
    setModelsByType(nextModels);
    await syncModelsByTypeToCloud(nextModels);
    setSelectedModel(cleanModel);
    recordAdminActivity(`Menambah model ${cleanModel} pada ${selectedToolType}`);
    setNewModelInput('');
  };

  const handleRemoveSelectedModel = async () => {
    if (!requireAdmin()) return;
    if (!selectedModel) return;
    const current = modelsByType[selectedToolType] || [];
    const filtered = current.filter((m) => m !== selectedModel);
    const nextList = filtered.length > 0 ? filtered : ['General'];
    const nextModels = {
      ...modelsByType,
      [selectedToolType]: nextList
    };
    setModelsByType(nextModels);
    await syncModelsByTypeToCloud(nextModels);
    setSelectedModel(nextList[0]);
    recordAdminActivity(`Menghapus model ${selectedModel} dari ${selectedToolType}`);
  };

  const handleAddErrorCode = async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!newErrorForm.code.trim() || !newErrorForm.action.trim()) return;
    const cleanCode = newErrorForm.code.trim();
    const safeModel = selectedModel || 'DIRUI';
    const docId =
      `err-${safeModel}-${cleanCode}`
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '_')
        .slice(0, 120) || `err-${Date.now()}`;
    const created = {
      id: docId,
      toolType: String(selectedToolType || 'Hematology'),
      model: String(safeModel),
      code: String(cleanCode),
      alarmLevel: String(newErrorForm.alarmLevel.trim() || '-'),
      alarmMessage: String(newErrorForm.alarmMessage.trim() || cleanCode),
      cause: String(newErrorForm.cause.trim() || '-'),
      action: String(newErrorForm.action.trim()),
      fieldActions: []
    };
    setErrorCodes((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
    recordAdminActivity(`Tambah error code ${cleanCode} (${created.model})`);
    setNewErrorForm({ code: '', alarmLevel: '', alarmMessage: '', cause: '', action: '' });
    try {
      await setDoc(doc(db, 'portal_error_codes', created.id), created, { merge: true });
    } catch (err) {
      console.warn('Gagal simpan error code ke Firestore:', err?.message || err);
    }
  };

  const handleAddFieldAction = async (errorId) => {
    if (!requireAdmin()) return;
    const note = (newActionDrafts[errorId] || '').trim();
    if (!note) return;
    const targetItem = errorCodes.find((item) => item.id === errorId);
    const updatedFieldActions = [
      ...(targetItem?.fieldActions || []),
      {
        id: `fa-${Date.now()}`,
        note,
        updatedAt: new Date().toLocaleDateString('id-ID'),
        by: userProfile.fullName || 'Aziz Subarkah'
      }
    ];
    setErrorCodes((prev) =>
      prev.map((item) =>
        item.id === errorId ? { ...item, fieldActions: updatedFieldActions } : item
      )
    );
    setNewActionDrafts((prev) => ({ ...prev, [errorId]: '' }));
    recordAdminActivity(`Update action pada error ID ${errorId}`);
    try {
      await setDoc(
        doc(db, 'portal_error_codes', errorId),
        { fieldActions: updatedFieldActions },
        { merge: true }
      );
    } catch (err) {
      console.warn('Gagal update action ke Firestore:', err?.message || err);
    }
  };

  const handleDeleteErrorCode = async (errorId) => {
    if (!requireAdmin()) return;
    setErrorCodes((prev) => prev.filter((item) => item.id !== errorId));
    recordAdminActivity(`Hapus error code ID ${errorId}`);
    try {
      await deleteDoc(doc(db, 'portal_error_codes', errorId));
    } catch (err) {
      console.warn('Gagal hapus error code di Firestore:', err?.message || err);
    }
  };

  const handleImportErrorExcel = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAdmin) {
      setAuthMode('login');
      setShowAuthModal(true);
      setAuthMsg(
        'Hanya Aziz Subarkah (Service Manager Dirui) yang dapat mengunggah file Excel Error Code.'
      );
      setErrorImportMsg(
        'Akses ditolak: login sebagai admin (aziz@dirui.com.cn) untuk import Excel.'
      );
      e.target.value = '';
      return;
    }

    setErrorImportMsg(`Memproses file "${file.name}"...`);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const parsedItems = [];

      wb.SheetNames.forEach((sheetName, sIdx) => {
        const ws = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
        rows.forEach((row, rIdx) => {
          const norm = {};
          Object.keys(row || {}).forEach((k) => {
            norm[normalizeHeaderKey(k)] = row[k];
          });

          const code = pickColumnValue(norm, [
            'errorcode',
            'kodeerror',
            'alarmcode',
            'code',
            'kode'
          ]);
          const alarmMessage = pickColumnValue(norm, [
            'deskripsialarm',
            'alarmmessage',
            'deskripsi',
            'alarm',
            'message',
            'title'
          ]);
          const action = pickColumnValue(norm, [
            'actiontroubleshooting',
            'troubleshooting',
            'action',
            'solusi',
            'tindakan'
          ]);

          if (!code && !alarmMessage && !action) return;

          const toolTypeRaw = pickColumnValue(
            norm,
            ['jenisalat', 'tipealatjenis', 'category', 'tooltype', 'jenis'],
            selectedToolType || 'Hematology'
          );
          const matchedType =
            TOOL_TYPES.find(
              (tp) => tp.toLowerCase() === String(toolTypeRaw || '').trim().toLowerCase()
            ) ||
            selectedToolType ||
            'Hematology';

          const modelRaw = pickColumnValue(
            norm,
            ['tipealat', 'model', 'alat', 'devicemodel'],
            String(sheetName || selectedModel || 'DIRUI').trim()
          );
          const safeModel = String(modelRaw || 'DIRUI').trim();
          const safeCode = String(code || `ERR-${rIdx + 1}`).trim();
          const alarmLevel = pickColumnValue(norm, ['alarmlevel', 'level'], '-');
          const cause = pickColumnValue(
            norm,
            ['penyebabcause', 'penyebab', 'cause', 'possiblecause'],
            '-'
          );

          const docId =
            `err-${safeModel}-${safeCode}`
              .toLowerCase()
              .replace(/[^a-z0-9_-]/g, '_')
              .slice(0, 120) || `xls-err-${Date.now()}-${sIdx}-${rIdx}`;

          parsedItems.push({
            id: docId,
            toolType: String(matchedType),
            model: safeModel,
            code: safeCode,
            alarmLevel: String(alarmLevel || '-'),
            alarmMessage: String(alarmMessage || safeCode),
            cause: String(cause || '-'),
            action: String(action || '-'),
            fieldActions: []
          });
        });
      });

      if (parsedItems.length === 0) {
        setErrorImportMsg('Tidak ada baris error code yang terbaca pada file.');
        return;
      }

      let baseList = [...errorCodes];
      try {
        const snap = await getDocs(collection(db, 'portal_error_codes'));
        if (!snap.empty) {
          const cloudMap = new Map();
          baseList.forEach((it) => {
            if (it?.id) cloudMap.set(it.id, it);
          });
          snap.docs.forEach((d) => {
            const data = d.data() || {};
            cloudMap.set(d.id, { id: d.id, ...data });
          });
          baseList = Array.from(cloudMap.values());
        }
      } catch {}

      let added = 0;
      let updated = 0;
      const map = new Map();
      baseList.forEach((it) => {
        const key = `${String(it.model || '').toLowerCase()}::${String(
          it.code || ''
        ).toLowerCase()}`;
        map.set(key, it);
      });

      parsedItems.forEach((item) => {
        const key = `${String(item.model).toLowerCase()}::${String(item.code).toLowerCase()}`;
        if (map.has(key)) {
          const ex = map.get(key);
          map.set(key, {
            ...ex,
            id: ex.id || item.id,
            toolType: item.toolType || ex.toolType || 'Hematology',
            model: item.model || ex.model || 'DIRUI',
            code: item.code || ex.code || '-',
            alarmLevel: item.alarmLevel || ex.alarmLevel || '-',
            alarmMessage: item.alarmMessage || ex.alarmMessage || '-',
            cause: item.cause || ex.cause || '-',
            action: item.action || ex.action || '-',
            fieldActions: Array.isArray(ex.fieldActions) ? ex.fieldActions : []
          });
          updated += 1;
        } else {
          map.set(key, item);
          added += 1;
        }
      });

      const mergedList = Array.from(map.values());
      setErrorCodes(mergedList);

      const nextModels = { ...modelsByType };
      let modelsChanged = false;
      parsedItems.forEach((item) => {
        const tp = TOOL_TYPES.includes(item.toolType)
          ? item.toolType
          : selectedToolType || 'Hematology';
        const existingModels = Array.isArray(nextModels[tp]) ? nextModels[tp] : [];
        if (
          !existingModels.some(
            (m) => String(m).toLowerCase() === String(item.model).toLowerCase()
          )
        ) {
          nextModels[tp] = [...existingModels, item.model];
          modelsChanged = true;
        }
      });

      if (modelsChanged) {
        setModelsByType(nextModels);
        await syncModelsByTypeToCloud(nextModels);
      }

      const finalMap = new Map(
        mergedList.map((it) => [
          `${String(it.model || '').toLowerCase()}::${String(it.code || '').toLowerCase()}`,
          it
        ])
      );

      const docsToSync = parsedItems.map((item) => {
        const key = `${String(item.model).toLowerCase()}::${String(item.code).toLowerCase()}`;
        const targetDoc = finalMap.get(key) || item;
        return {
          id: String(targetDoc.id),
          toolType: String(targetDoc.toolType || 'Hematology'),
          model: String(targetDoc.model || 'DIRUI'),
          code: String(targetDoc.code || '-'),
          alarmLevel: String(targetDoc.alarmLevel || '-'),
          alarmMessage: String(targetDoc.alarmMessage || '-'),
          cause: String(targetDoc.cause || '-'),
          action: String(targetDoc.action || '-'),
          fieldActions: Array.isArray(targetDoc.fieldActions) ? targetDoc.fieldActions : []
        };
      });

      let cloudSynced = true;
      let cloudErrText = '';
      try {
        const chunkSize = 20;
        for (let i = 0; i < docsToSync.length; i += chunkSize) {
          const chunk = docsToSync.slice(i, i + chunkSize);
          await Promise.all(
            chunk.map((docItem) =>
              setDoc(doc(db, 'portal_error_codes', docItem.id), docItem, { merge: true })
            )
          );
        }
      } catch (err) {
        cloudSynced = false;
        cloudErrText = err?.message || err?.code || 'periksa Firestore Rules';
      }

      if (cloudSynced) {
        setErrorImportMsg(
          `Import "${file.name}" (${wb.SheetNames.length} sheet) selesai & tersinkron ke semua user: +${added} baru, ${updated} diperbarui.`
        );
      } else {
        setErrorImportMsg(
          `Import "${file.name}" terbaca di perangkat (+${added} baru, ${updated} diperbarui), namun sinkron cloud gagal: ${cloudErrText}.`
        );
      }
      recordAdminActivity(`Import Excel Error Code "${file.name}" (+${added}/${updated})`);
    } catch (err) {
      console.error('Error import Excel:', err);
      setErrorImportMsg(
        `Gagal membaca file Excel/CSV: ${err?.message || 'format tidak valid'}`
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleModuleFilePick = async (e) => {
    if (!requireAdmin()) return;
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setDocForm((prev) => ({
        ...prev,
        fileName: file.name,
        fileUrl: dataUrl,
        title: prev.title || file.name.replace(/\.[^/.]+$/, '')
      }));
      setUploadStatusMsg(`Dokumen "${file.name}" siap disimpan.`);
    } catch (err) {
      setUploadStatusMsg(err.message || 'Gagal membaca file.');
    }
    e.target.value = '';
  };

  const handleSaveModuleDoc = async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!docForm.title.trim()) return;
    const id = `mod-${Date.now()}`;
    const item = {
      id,
      menu: activeModuleMenu || 'Master Product',
      docCategory: docForm.docCategory || activeModuleMenu || 'Dokumen',
      toolType: selectedToolType,
      instrument: selectedModel || 'DIRUI',
      publishedAt: new Date().toISOString().slice(0, 10),
      title: docForm.title.trim(),
      desc:
        docForm.desc.trim() ||
        `Materi ${activeModuleMenu} untuk ${selectedToolType} (${selectedModel || '-'}).`,
      fileName: docForm.fileName || '',
      fileUrl: docForm.fileUrl || '',
      mediaUrl: docForm.mediaUrl || '',
      mediaType: docForm.mediaType || ''
    };
    setModuleDocs((prev) => [item, ...prev]);
    recordAdminActivity(`Upload dokumen ${item.menu}: ${item.title}`);
    setDocForm({
      docCategory:
        activeModuleMenu === 'Master Product' ? 'User Manual' : activeModuleMenu || 'Dokumen',
      title: '',
      desc: '',
      fileName: '',
      fileUrl: '',
      mediaUrl: '',
      mediaType: ''
    });
    setUploadStatusMsg(`Tersimpan permanen: "${item.title}".`);
    if (item.fileUrl && item.fileUrl.length < 250000) {
      setDoc(doc(db, 'portal_modules', id), item).catch(() => {});
    }
  };

  const handleDeleteModuleDoc = (id) => {
    if (!requireAdmin()) return;
    setModuleDocs((prev) => prev.filter((m) => m.id !== id));
    recordAdminActivity(`Hapus dokumen ID ${id}`);
    deleteDoc(doc(db, 'portal_modules', id)).catch(() => {});
  };

  const handleSaveQcInsert = async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!qcInsertForm.title.trim() && !qcInsertForm.fileName) return;

    const id = `qcc-${Date.now()}`;
    const cloudFileUrl =
      qcInsertForm.fileUrl && qcInsertForm.fileUrl.length < 220000 ? qcInsertForm.fileUrl : '';

    const item = {
      id,
      toolType: selectedToolType,
      instrument: selectedModel || 'DIRUI',
      title:
        qcInsertForm.title.trim() ||
        `Kit Insert QC ${selectedModel} (${qcInsertForm.lotNumber || 'Baru'})`,
      lotNumber: qcInsertForm.lotNumber.trim() || 'LOT-NEW',
      effectiveDate: qcInsertForm.effectiveDate || new Date().toISOString().slice(0, 10),
      expiryDate: qcInsertForm.expiryDate || '-',
      refUrl:
        qcInsertForm.refUrl.trim() ||
        'https://rndheme.com/ProductsAnalyzers.aspx?ManufacturerCode=DIRUI',
      fileName: qcInsertForm.fileName || '',
      fileUrl: qcInsertForm.fileUrl || '',
      notes: qcInsertForm.notes.trim() || 'Kit insert QC / Calibrator.'
    };

    setQcCalRecords((prev) => [item, ...prev]);
    recordAdminActivity(`Simpan Kit Insert QC: ${item.title}`);

    try {
      await setDoc(doc(db, 'portal_qc_calibrator', id), {
        ...item,
        fileUrl: cloudFileUrl
      });
    } catch (err) {
      console.error('Gagal sinkron ke Firestore:', err);
    }

    setQcInsertForm({
      title: '',
      lotNumber: '',
      effectiveDate: '2026-12-03',
      expiryDate: '2027-06-30',
      refUrl: 'https://rndheme.com/ProductsAnalyzers.aspx?ManufacturerCode=DIRUI',
      notes: '',
      fileName: '',
      fileUrl: ''
    });
  };

  const handleAddSpecRow = (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!newSpecForm.principle.trim() && !newSpecForm.parametersAndThroughput.trim()) return;
    const created = {
      id: `spec-${Date.now()}`,
      toolType: selectedToolType,
      model: selectedModel || 'DIRUI Model',
      principle: newSpecForm.principle.trim() || '-',
      parametersAndThroughput: newSpecForm.parametersAndThroughput.trim() || '-',
      sampleSpec: newSpecForm.sampleSpec.trim() || '-',
      reagentSpec: newSpecForm.reagentSpec.trim() || '-',
      calibrationAndQc: newSpecForm.calibrationAndQc.trim() || '-',
      interfaceAndPower: newSpecForm.interfaceAndPower.trim() || '-'
    };
    setIvdSpecs((prev) => [created, ...prev]);
    recordAdminActivity(`Tambah spesifikasi alat ${created.model}`);
    setNewSpecForm({
      principle: '',
      parametersAndThroughput: '',
      sampleSpec: '',
      reagentSpec: '',
      calibrationAndQc: '',
      interfaceAndPower: ''
    });
  };

  const handleDeleteSpecRow = (id) => {
    if (!requireAdmin()) return;
    setIvdSpecs((prev) => prev.filter((s) => s.id !== id));
    recordAdminActivity(`Hapus spesifikasi ID ${id}`);
  };

  const handleAddTrainingSchedule = (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!trainingForm.title.trim()) return;
    const created = {
      id: `trn-${Date.now()}`,
      kind: trainingForm.kind,
      title: trainingForm.title.trim(),
      facility: trainingForm.facility.trim() || 'Fasilitas Kesehatan / Mitra',
      city: trainingForm.city || INDONESIA_REGIONS[10],
      toolType: selectedToolType,
      instrument: selectedModel || 'DIRUI',
      date: trainingForm.date || new Date().toISOString().slice(0, 10),
      pic: trainingForm.pic.trim() || userProfile.fullName,
      status: trainingForm.kind === 'Request Training' ? 'Diajukan' : 'Terjadwal',
      notes: trainingForm.notes.trim() || '-'
    };
    setTrainingSchedules((prev) => [created, ...prev]);
    recordAdminActivity(`Tambah jadwal training: ${created.title}`);
    setTrainingForm({
      kind: 'Jadwal Resmi',
      title: '',
      facility: '',
      city: INDONESIA_REGIONS[10],
      date: '2026-12-15',
      pic: userProfile.fullName,
      notes: ''
    });
  };

  const handleOpenFile = (title, fileName, fileUrl) => {
    if (!fileUrl) {
      setPreviewDoc({
        title,
        fileName: fileName || 'Referensi Dokumen',
        fileUrl: '',
        infoOnly: true
      });
      return;
    }
    if (
      fileUrl.startsWith('data:image/') ||
      fileUrl.startsWith('data:application/pdf') ||
      fileUrl.startsWith('data:text/')
    ) {
      setPreviewDoc({ title, fileName: fileName || title, fileUrl, infoOnly: false });
      return;
    }
    openStoredFile(fileName || title, fileUrl);
  };

  useEffect(() => {
    let channel;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(FORUM_CHANNEL_NAME);
        channel.onmessage = (ev) => {
          if (Array.isArray(ev.data?.posts) && ev.data.posts.length) {
            setForumPosts(
              [...ev.data.posts].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
            );
          }
        };
      }
    } catch {}

    const onStorage = (e) => {
      if (e.key === LOCAL_FORUM_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed) && parsed.length) {
            setForumPosts(parsed.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)));
          }
        } catch {}
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('storage', onStorage);
      if (channel) channel.close();
    };
  }, []);

  const broadcastForum = (nextPosts) => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(FORUM_CHANNEL_NAME);
        ch.postMessage({ posts: nextPosts });
        ch.close();
      }
    } catch {}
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
          : {
              ...GUEST_PROFILE,
              fullName: user.email?.split('@')[0] || 'User DIRUI',
              role: 'Teknisi',
              email: user.email || ''
            };
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          const merged = snap.exists()
            ? {
                ...fallback,
                ...snap.data(),
                role: isOwner
                  ? 'Service Manager'
                  : snap.data().role === 'Service Manager' ||
                    snap.data().role === 'Service Engineer' ||
                    snap.data().role === 'Administrator'
                  ? 'Teknisi'
                  : snap.data().role || 'Teknisi',
                photoUpdatedAt: snap.data().photoUpdatedAt || Date.now()
              }
            : fallback;
          setUserProfile(merged);
          setProfileDraft(merged);
          setUsersList((prev) => {
            const exists = prev.some((u) => u.id === user.uid);
            const entry = { id: user.uid, ...merged };
            return exists ? prev.map((u) => (u.id === user.uid ? entry : u)) : [entry, ...prev];
          });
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
      unsubs.push(
        onSnapshot(
          collection(db, 'portal_error_codes'),
          (s) => {
            if (!s.empty) {
              const cloudErrors = s.docs.map((d) => ({ id: d.id, ...d.data() }));
              setErrorCodes((prev) => {
                const byId = new Map(prev.map((item) => [item.id, item]));
                cloudErrors.forEach((ce) => {
                  const ex = byId.get(ce.id);
                  byId.set(ce.id, {
                    ...ex,
                    ...ce,
                    fieldActions: Array.isArray(ce.fieldActions)
                      ? ce.fieldActions
                      : ex?.fieldActions || []
                  });
                });
                return Array.from(byId.values());
              });
            }
          },
          (err) => {
            console.warn('Firestore portal_error_codes listener:', err?.message || err);
          }
        )
      );

      unsubs.push(
        onSnapshot(
          doc(db, 'portal_config', 'models_by_type'),
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() || {};
              if (data.modelsByType && typeof data.modelsByType === 'object') {
                setModelsByType((prev) => {
                  const next = { ...prev };
                  TOOL_TYPES.forEach((tp) => {
                    if (Array.isArray(data.modelsByType[tp]) && data.modelsByType[tp].length > 0) {
                      next[tp] = data.modelsByType[tp];
                    }
                  });
                  return next;
                });
              }
            }
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(collection(db, 'portal_tools'), (s) => {
          if (!s.empty) {
            const cloudTools = s.docs.map((d) => ({ id: d.id, ...d.data() }));
            setTools((prev) => {
              const byId = new Map(prev.map((item) => [item.id, item]));
              cloudTools.forEach((ct) => {
                const ex = byId.get(ct.id);
                byId.set(ct.id, {
                  ...ex,
                  ...ct,
                  toolPhotoUrl: ct.toolPhotoUrl || ex?.toolPhotoUrl || '',
                  reagentPhotoUrl: ct.reagentPhotoUrl || ex?.reagentPhotoUrl || ''
                });
              });
              return Array.from(byId.values());
            });
          }
        })
      );

      unsubs.push(
        onSnapshot(collection(db, 'users'), (s) => {
          if (!s.empty) {
            const cloudUsers = s.docs.map((d) => ({ id: d.id, ...d.data() }));
            setUsersList((prev) => {
              const byId = new Map(INITIAL_USERS.map((u) => [u.id, u]));
              prev.forEach((u) => byId.set(u.id, { ...byId.get(u.id), ...u }));
              cloudUsers.forEach((cu) => byId.set(cu.id, { ...byId.get(cu.id), ...cu }));
              return Array.from(byId.values());
            });
          }
        })
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'portal_forum'),
          (s) => {
            const cloudPosts = s.docs
              .map((d) => ({ id: d.id, ...d.data(), syncStatus: 'Aktif' }))
              .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

            setForumPosts((prev) => {
              const byId = new Map();
              cloudPosts.forEach((cp) => {
                if (checkIsOwner(cp.authorUid, cp.authorEmail)) {
                  byId.set(cp.id, cp);
                }
              });
              prev.forEach((lp) => {
                if (!byId.has(lp.id) && checkIsOwner(lp.authorUid, lp.authorEmail)) {
                  byId.set(lp.id, lp);
                }
              });
              return Array.from(byId.values()).sort(
                (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
              );
            });

            if (forumInitializedRef.current) {
              s.docChanges().forEach((chg) => {
                const d = chg.doc.data() || {};
                if (!checkIsOwner(d.authorUid, d.authorEmail)) return;
                const lastReply =
                  Array.isArray(d.replies) && d.replies.length > 0
                    ? d.replies[d.replies.length - 1]
                    : null;
                if (chg.type === 'added' && d.title) {
                  triggerIncomingChatAlert(
                    `Pertanyaan Baru (${d.instrument || 'DIRUI'})`,
                    d.title,
                    setChatNotifCount
                  );
                } else if (chg.type === 'modified' && lastReply?.text) {
                  triggerIncomingChatAlert(
                    `Balasan: ${lastReply.authorName || 'User'}`,
                    lastReply.text,
                    setChatNotifCount
                  );
                }
              });
            } else {
              forumInitializedRef.current = true;
            }
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'portal_quiz_sessions'),
          (s) => {
            if (!s.empty) {
              setQuizSessions(s.docs.map((d) => ({ id: d.id, ...d.data() })));
            }
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, 'portal_quiz_attempts'),
          (s) => {
            const cloudAttempts = s.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .filter((att) => checkIsOwner(att.participantUid, att.participantEmail));

            setQuizAttempts((prev) => {
              const byId = new Map();
              cloudAttempts.forEach((ca) => byId.set(ca.id, ca));
              prev.forEach((la) => {
                if (!byId.has(la.id) && checkIsOwner(la.participantUid, la.participantEmail)) {
                  byId.set(la.id, la);
                }
              });
              return Array.from(byId.values()).sort((a, b) =>
                String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''))
              );
            });
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(collection(db, 'portal_modules'), (s) => {
          if (!s.empty) {
            const cloudDocs = s.docs.map((d) => ({ id: d.id, ...d.data() }));
            setModuleDocs((prev) => {
              const byId = new Map(prev.map((m) => [m.id, m]));
              cloudDocs.forEach((cd) => {
                const existing = byId.get(cd.id);
                byId.set(cd.id, {
                  ...existing,
                  ...cd,
                  fileUrl: cd.fileUrl || existing?.fileUrl || '',
                  mediaUrl: cd.mediaUrl || existing?.mediaUrl || ''
                });
              });
              return Array.from(byId.values());
            });
          }
        })
      );

      unsubs.push(
        onSnapshot(collection(db, 'portal_qc_calibrator'), (s) => {
          if (!s.empty) {
            const cloudItems = s.docs.map((d) => ({ id: d.id, ...d.data() }));
            setQcCalRecords((prev) => {
              const byId = new Map(prev.map((item) => [item.id, item]));
              cloudItems.forEach((ci) => {
                const existing = byId.get(ci.id);
                byId.set(ci.id, {
                  ...existing,
                  ...ci,
                  fileUrl: ci.fileUrl || existing?.fileUrl || ''
                });
              });
              return Array.from(byId.values());
            });
          }
        })
      );

      unsubs.push(
        onSnapshot(collection(db, 'portal_video_guides'), (s) => {
          if (!s.empty) {
            const cloudVids = s.docs.map((d) => ({ id: d.id, ...d.data() }));
            setVideoGuides((prev) => {
              const byId = new Map(prev.map((v) => [v.id, v]));
              cloudVids.forEach((cv) => {
                const existing = byId.get(cv.id);
                byId.set(cv.id, {
                  ...existing,
                  ...cv,
                  videoUrl: cv.videoUrl || existing?.videoUrl || ''
                });
              });
              return Array.from(byId.values());
            });
          }
        })
      );
    } catch {}
    return () => unsubs.forEach((u) => u());
  }, [forumSyncTick, isAdmin, currentUser?.uid, currentOwnerEmail, clientSessionId]);

  const readFileAsAttachment = async (file) => {
    if (file.type.startsWith('image/')) {
      const dataUrl = await compressPhoto(file, 640, 0.72);
      return {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        kind: 'image',
        mimeType: 'image/jpeg',
        sizeKb: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
        dataUrl
      };
    }

    const dataUrl = await readFileAsDataUrl(file);
    return {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      kind: 'file',
      mimeType: file.type || 'application/octet-stream',
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
      dataUrl
    };
  };

  const prepareCloudAttachments = (atts = []) =>
    atts.map((a) => ({
      id: a.id,
      name: a.name,
      kind: a.kind,
      sizeKb: a.sizeKb,
      dataUrl: a.dataUrl && a.dataUrl.length < 220000 ? a.dataUrl : ''
    }));

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    if (!askTitle.trim()) return;
    setCreatingQuestion(true);

    const nowMs = Date.now();
    const postId = `fp-${nowMs}`;
    const attachmentsSnapshot = [...askAttachments];
    const ownerUid = currentUser?.uid || clientSessionId;
    const ownerEmail = (currentUser?.email || userProfile.email || '').trim().toLowerCase();

    const post = {
      id: postId,
      createdAtMs: nowMs,
      createdLabel: new Date(nowMs).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
      }),
      instrument: askInstrument.trim() || 'DIRUI',
      category: askCategory,
      location: userProfile.city || INDONESIA_REGIONS[10],
      title: askTitle.trim(),
      body: askBody.trim(),
      authorUid: ownerUid,
      authorEmail: ownerEmail,
      authorLine: `Oleh: ${userProfile.fullName} (${userProfile.role})`,
      attachments: attachmentsSnapshot,
      aiReply: 'Gemini AI sedang menganalisis pertanyaan Anda...',
      replies: [],
      syncStatus: 'Aktif'
    };

    setForumPosts((prev) => {
      const next = [post, ...prev];
      broadcastForum(next);
      return next;
    });
    recordAdminActivity(`Tanya jawab (${post.instrument}): ${post.title}`);
    setAskTitle('');
    setAskBody('');
    setAskAttachments([]);
    setShowAskModal(false);

    const aiAnswer = await askGeminiAssistant({
      title: post.title,
      body: post.body,
      instrument: post.instrument,
      category: post.category,
      attachments: attachmentsSnapshot
    });

    const firestorePost = {
      id: postId,
      createdAtMs: nowMs,
      createdLabel: post.createdLabel,
      instrument: post.instrument,
      category: post.category,
      location: post.location,
      title: post.title,
      body: post.body,
      authorUid: ownerUid,
      authorEmail: ownerEmail,
      authorLine: post.authorLine,
      attachments: prepareCloudAttachments(attachmentsSnapshot),
      aiReply: aiAnswer,
      replies: []
    };

    try {
      await setDoc(doc(db, 'portal_forum', postId), firestorePost);
    } catch {}

    setForumPosts((prev) => {
      const next = prev.map((item) =>
        item.id === postId ? { ...item, aiReply: aiAnswer, syncStatus: 'Aktif' } : item
      );
      broadcastForum(next);
      return next;
    });

    setCreatingQuestion(false);
  };

  const handleTriggerAiReply = async (post) => {
    setAiThinkingId(post.id);
    const answer = await askGeminiAssistant({
      title: post.title,
      body: post.body,
      instrument: post.instrument,
      category: post.category,
      attachments: post.attachments || []
    });

    setForumPosts((prev) => {
      const next = prev.map((item) =>
        item.id === post.id ? { ...item, aiReply: answer } : item
      );
      broadcastForum(next);
      return next;
    });

    updateDoc(doc(db, 'portal_forum', post.id), { aiReply: answer }).catch(() => {});
    setAiThinkingId('');
  };

  const handleSendReply = async (postId) => {
    const text = (replyDrafts[postId] || '').trim();
    const atts = replyAttachments[postId] || [];
    if (!text && !atts.length) return;

    const target = forumPosts.find((p) => p.id === postId);
    if (!target || !checkIsOwner(target.authorUid, target.authorEmail)) return;

    const newReply = {
      id: `rep-${Date.now()}`,
      authorName: currentUser ? userProfile.fullName : GUEST_PROFILE.fullName,
      authorRole: currentUser ? userProfile.role : GUEST_PROFILE.role,
      text: text || `Mengirim lampiran (${atts.length} file)`,
      attachments: prepareCloudAttachments(atts),
      createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };

    const nextReplies = [...(target.replies || []), newReply];

    setForumPosts((prev) => {
      const next = prev.map((p) => (p.id === postId ? { ...p, replies: nextReplies } : p));
      broadcastForum(next);
      return next;
    });
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    setReplyAttachments((prev) => ({ ...prev, [postId]: [] }));

    try {
      await updateDoc(doc(db, 'portal_forum', postId), { replies: nextReplies });
    } catch {}
  };

  const handleDeleteForumPost = async (postId) => {
    if (!requireAdmin()) return;
    if (!window.confirm('Hapus diskusi/riwayat chat ini?')) return;

    setForumPosts((prev) => {
      const next = prev.filter((item) => item.id !== postId);
      broadcastForum(next);
      return next;
    });

    try {
      await deleteDoc(doc(db, 'portal_forum', postId));
    } catch {}
  };

  const handleDeleteReply = async (postId, replyId) => {
    if (!requireAdmin()) return;
    const target = forumPosts.find((p) => p.id === postId);
    if (!target) return;

    const nextReplies = (target.replies || []).filter((r) => r.id !== replyId);

    setForumPosts((prev) => {
      const next = prev.map((p) => (p.id === postId ? { ...p, replies: nextReplies } : p));
      broadcastForum(next);
      return next;
    });

    try {
      await updateDoc(doc(db, 'portal_forum', postId), { replies: nextReplies });
    } catch {}
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressPhoto(file, 480, 0.78);
      setProfileDraft((prev) => ({
        ...prev,
        photoUrl: compressed,
        photoUpdatedAt: Date.now()
      }));
      setProfileSavedMsg('Foto siap disimpan. Klik "Simpan Perubahan Profil".');
    } catch (err) {
      setProfileSavedMsg(err.message || 'Gagal memproses foto.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    const stamp = Date.now();
    const isOwner = ADMIN_EMAILS.includes(
      (currentUser?.email || profileDraft.email || '').trim().toLowerCase()
    );
    const safeRole = isOwner
      ? 'Service Manager'
      : profileDraft.role === 'Service Manager' ||
        profileDraft.role === 'Service Engineer' ||
        profileDraft.role === 'Administrator'
      ? 'Teknisi'
      : profileDraft.role || 'Teknisi';

    const payload = {
      ...profileDraft,
      role: safeRole,
      photoUpdatedAt: stamp,
      email: currentUser?.email || profileDraft.email || ''
    };
    setUserProfile((prev) => ({ ...prev, ...payload }));
    setProfileDraft(payload);

    const targetId = currentUser?.uid || `user-${stamp}`;
    setUsersList((prev) => {
      const exists = prev.some((u) => u.id === targetId);
      const entry = { id: targetId, ...payload };
      return exists ? prev.map((u) => (u.id === targetId ? entry : u)) : [entry, ...prev];
    });

    if (currentUser) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid), payload, { merge: true });
        setProfileSavedMsg('Perubahan profil & foto berhasil disimpan.');
      } catch (err) {
        setProfileSavedMsg(`Profil diperbarui di perangkat: ${err.message}`);
      }
    } else {
      setProfileSavedMsg('Perubahan profil diperbarui & masuk ke daftar pengguna.');
    }
    setSavingProfile(false);
    setTimeout(() => setProfileSavedMsg(''), 4000);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthMsg('');
    const cleanEmail = email.trim();
    const cleanName = regName.trim() || cleanEmail.split('@')[0] || 'User DIRUI';
    const isOwner = ADMIN_EMAILS.includes(cleanEmail.toLowerCase());
    const safeRole = isOwner ? 'Service Manager' : regRole;

    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        setShowAuthModal(false);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const nextProf = {
          ...GUEST_PROFILE,
          fullName: cleanName,
          role: safeRole,
          company: regCompany.trim() || 'PT DIRUI Indonesia',
          city: regCity || INDONESIA_REGIONS[10],
          photoUpdatedAt: Date.now(),
          email: cleanEmail
        };
        setUserProfile(nextProf);
        setProfileDraft(nextProf);
        setUsersList((prev) => [{ id: cred.user.uid, ...nextProf }, ...prev]);
        setDoc(doc(db, 'users', cred.user.uid), nextProf, { merge: true }).catch(() => {});
        setShowAuthModal(false);
      }
    } catch (err) {
      const code = err?.code || '';
      if (authMode === 'register' && (code.includes('auth/') || !auth)) {
        const fallbackId = `local-u-${Date.now()}`;
        const nextProf = {
          ...GUEST_PROFILE,
          fullName: cleanName,
          role: safeRole,
          company: regCompany.trim() || 'PT DIRUI Indonesia',
          city: regCity || INDONESIA_REGIONS[10],
          photoUpdatedAt: Date.now(),
          email: cleanEmail
        };
        setUserProfile(nextProf);
        setProfileDraft(nextProf);
        setUsersList((prev) => [{ id: fallbackId, ...nextProf }, ...prev]);
        setShowAuthModal(false);
        return;
      }
      setAuthMsg((err?.message || 'Gagal memproses akun.').replace('Firebase:', '').trim());
    }
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      usersList: isAdmin ? usersList : [],
      tools,
      errorCodes,
      ivdSpecs,
      moduleDocs,
      diruiNewsList: mergedDiruiNewsList,
      clinicalArticles: mergedClinicalArticles,
      qcCalRecords,
      videoGuides,
      trainingSchedules,
      quizSessions,
      quizAttempts: isAdmin ? quizAttempts : [],
      forumPosts: isAdmin ? forumPosts : []
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dirui-assistant-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openMenuScreen = (menuLabel) => {
    setActiveModuleMenu(menuLabel);
    setUploadStatusMsg('');
    setNewsStatusMsg('');
    setClinicalStatusMsg('');
    setErrorImportMsg('');
    setQuizImportMsg('');
    setLastQuizResultMsg('');
    setLastQuizReview(null);
    setDocForm({
      docCategory: menuLabel === 'Master Product' ? 'User Manual' : menuLabel,
      title: '',
      desc: '',
      fileName: '',
      fileUrl: '',
      mediaUrl: '',
      mediaType: ''
    });
    setActiveNav('module_page');
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredTools = tools.filter(
    (item) =>
      (catalogCategoryFilter === 'Semua' || item.group === catalogCategoryFilter) &&
      (!q ||
        item.name?.toLowerCase().includes(q) ||
        item.subtitle?.toLowerCase().includes(q) ||
        item.reagentName?.toLowerCase().includes(q) ||
        item.specsSummary?.toLowerCase().includes(q) ||
        item.group?.toLowerCase().includes(q))
  );

  const visibleForumPosts = forumPosts.filter((fp) =>
    checkIsOwner(fp.authorUid, fp.authorEmail)
  );

  const filteredForum = visibleForumPosts.filter(
    (fp) =>
      (forumFilter === 'Semua' || fp.category === forumFilter) &&
      (!q ||
        fp.title?.toLowerCase().includes(q) ||
        fp.body?.toLowerCase().includes(q) ||
        fp.instrument?.toLowerCase().includes(q))
  );

  const visibleQuizAttempts = quizAttempts.filter((att) =>
    checkIsOwner(att.participantUid, att.participantEmail)
  );

  const initials = (userProfile.fullName || 'PT')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const activeAvatar = getPhotoSrc(userProfile.photoUrl, userProfile.photoUpdatedAt);
  const draftAvatar = getPhotoSrc(profileDraft.photoUrl, profileDraft.photoUpdatedAt);

  const navItems = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'catalog', label: t.nav.catalog, icon: Package },
    { id: 'admin', label: t.nav.admin, icon: SlidersHorizontal },
    { id: 'profile', label: t.nav.profile, icon: User }
  ];

  const menuTiles = [
    { key: 'errorcode', label: t.menus.errorcode, icon: Wrench },
    { key: 'spec', label: t.menus.spec, icon: FlaskConical },
    { key: 'pres', label: t.menus.pres, icon: Presentation },
    { key: 'klinis', label: t.menus.klinis, icon: FileText },
    { key: 'master', label: t.menus.master, icon: LayoutGrid },
    { key: 'berita', label: t.menus.berita, icon: Calendar },
    { key: 'qccal', label: t.menus.qccal, icon: Gauge },
    { key: 'training', label: t.menus.training, icon: GraduationCap },
    { key: 'quizcert', label: t.menus.quizcert, icon: GraduationCap }
  ];

  const activeModelsForType = modelsByType[selectedToolType] || [];

  const filteredErrorCodes = errorCodes.filter((err) => {
    const matchType =
      !selectedToolType || err.toolType === selectedToolType || err.toolType === 'Other';
    const matchModel = !selectedModel || err.model === selectedModel;
    const kw = `${errorSearchInput} ${searchQuery}`.trim().toLowerCase();
    const matchKw =
      !kw ||
      err.code?.toLowerCase().includes(kw) ||
      err.alarmMessage?.toLowerCase().includes(kw) ||
      err.cause?.toLowerCase().includes(kw) ||
      err.action?.toLowerCase().includes(kw) ||
      (err.fieldActions || []).some((fa) => fa.note?.toLowerCase().includes(kw));
    return matchType && matchModel && matchKw;
  });

  const filteredSpecs = ivdSpecs.filter((s) => {
    const matchType = !selectedToolType || s.toolType === selectedToolType;
    const matchModel = !selectedModel || s.model === selectedModel;
    const matchSearch =
      !q ||
      s.model?.toLowerCase().includes(q) ||
      s.principle?.toLowerCase().includes(q) ||
      s.parametersAndThroughput?.toLowerCase().includes(q);
    return matchType && matchModel && matchSearch;
  });

  const filteredMenuItems = moduleDocs.filter((item) => {
    const matchMenu = item.menu === activeModuleMenu;
    const matchType =
      !item.toolType || item.toolType === selectedToolType || item.toolType === 'Other';
    const matchModel = !selectedModel || !item.instrument || item.instrument === selectedModel;
    const matchSearch =
      !q ||
      item.title?.toLowerCase().includes(q) ||
      item.desc?.toLowerCase().includes(q) ||
      item.fileName?.toLowerCase().includes(q);
    return matchMenu && matchType && matchModel && matchSearch;
  });

  const filteredQcInserts = qcCalRecords.filter((item) => {
    const matchType = !item.toolType || item.toolType === selectedToolType;
    const matchModel = !selectedModel || item.instrument === selectedModel;
    const matchSearch =
      !q ||
      item.title?.toLowerCase().includes(q) ||
      item.lotNumber?.toLowerCase().includes(q) ||
      item.instrument?.toLowerCase().includes(q);
    return matchType && matchModel && matchSearch;
  });

  const filteredDiruiNews = mergedDiruiNewsList.filter(
    (item) =>
      !q ||
      item.title?.toLowerCase().includes(q) ||
      item.excerpt?.toLowerCase().includes(q) ||
      item.sourceUrl?.toLowerCase().includes(q)
  );

  const filteredClinicalArticles = mergedClinicalArticles.filter(
    (item) =>
      !q ||
      item.title?.toLowerCase().includes(q) ||
      item.excerpt?.toLowerCase().includes(q) ||
      item.sourceUrl?.toLowerCase().includes(q)
  );

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#ffe4ea] via-[#ffd6e0] to-[#ffeef2] text-slate-900 pb-24">
      <div className="w-full bg-[#680517] text-rose-50 text-[11px] font-semibold px-4 py-1.5 border-b border-white/15 overflow-hidden">
        <div className="flex items-center gap-2">
          <span className="shrink-0 px-2 py-0.5 rounded bg-white/15 text-[10px] font-extrabold">
            Siklus 7 Hari #{weekCycleIndex + 1}
          </span>
          <marquee behavior="scroll" direction="left" scrollamount="3.5" className="flex-1">
            {activeWeeklyQuote}
          </marquee>
        </div>
      </div>

      <header className="w-full bg-gradient-to-r from-[#9e0b24] via-[#c8102e] to-[#e11d48] text-white shadow-md px-4 lg:px-8 py-4">
        <div className={`w-full mx-auto space-y-3.5 ${isDesktopMode ? 'max-w-full' : 'max-w-md'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setActiveNav('home')}
              className="flex flex-col items-start text-left gap-1 group"
            >
              <div className="bg-white rounded-xl px-3 py-1.5 shadow-sm">
                <img
                  src={logoSrc}
                  alt="DIRUI"
                  onError={() => setLogoSrc(DEFAULT_BRAND_SVG)}
                  className="h-6 w-auto object-contain"
                />
              </div>
              <span className="text-sm font-extrabold tracking-tight text-white leading-none">
                {t.appName}
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <DigitalClock lang={lang} compact={isDesktopMode} />

              {!isNativeMobileOrAndroid && (
                <div className="inline-flex items-center rounded-full bg-[#7a071b]/75 p-0.5 border border-white/20 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => handleSetViewMode('desktop')}
                    className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 transition ${
                      isDesktopMode ? 'bg-white text-[#c8102e]' : 'text-rose-100'
                    }`}
                  >
                    <Monitor className="w-3 h-3" /> Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetViewMode('mobile')}
                    className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 transition ${
                      !isDesktopMode ? 'bg-white text-[#c8102e]' : 'text-rose-100'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" /> Mobile
                  </button>
                </div>
              )}

              <select
                aria-label="Pilih Bahasa"
                value={lang}
                onChange={(e) => handleChangeLang(e.target.value)}
                className="rounded-full bg-white/20 hover:bg-white/25 text-white text-xs font-bold px-2.5 py-1.5 border border-white/25 focus:outline-none cursor-pointer"
              >
                <option value="id" className="text-slate-900">
                  ID • Indonesia
                </option>
                <option value="en" className="text-slate-900">
                  EN • English
                </option>
                <option value="zh" className="text-slate-900">
                  中文 • 中文
                </option>
              </select>

              <button
                type="button"
                onClick={handleShare}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                title="Bagikan Link"
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 text-emerald-200" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </button>

              {currentUser ? (
                <button
                  type="button"
                  onClick={() => signOut(auth)}
                  className="px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-xs font-bold flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" /> {t.logoutBtn}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setShowAuthModal(true);
                  }}
                  className="px-3 py-1.5 rounded-full bg-white text-[#c8102e] hover:bg-rose-50 text-xs font-extrabold shadow-sm"
                >
                  {t.loginBtn}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
            <button
              type="button"
              onClick={() => setActiveNav('profile')}
              className="flex items-center gap-3 text-left min-w-0"
            >
              <div className="w-11 h-11 rounded-2xl bg-white text-[#c8102e] font-extrabold text-sm flex items-center justify-center overflow-hidden border-2 border-white/70 shrink-0">
                {activeAvatar ? (
                  <img src={activeAvatar} alt="Foto Profil" className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold truncate">
                  {authReady ? `${t.greeting}, ${userProfile.fullName}` : t.loadingApp}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-rose-100">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold">
                    {isAdmin ? userProfile.role : 'Viewer'}
                  </span>
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 text-pink-200 shrink-0" />
                    <span className="truncate">{userProfile.city}</span>
                  </span>
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#7a071b]/70 border border-white/15">
                <ShieldCheck className="w-3.5 h-3.5 text-pink-200" />
                <span>
                  {t.creatorPrefix} <strong>{MANAGER_PROFILE.fullName}</strong> (Service Manager Dirui)
                </span>
              </span>
              {isAdmin && (
                <span className="px-2.5 py-1 rounded-full bg-white/20 border border-white/30 text-white font-bold text-[11px]">
                  Total User: {usersList.length}
                </span>
              )}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-rose-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2 rounded-2xl bg-white text-slate-800 placeholder:text-slate-400 text-sm shadow-sm focus:outline-none"
            />
          </div>
        </div>
      </header>

      <main
        className={`w-full mx-auto px-4 lg:px-8 mt-5 ${isDesktopMode ? 'max-w-full' : 'max-w-md'}`}
      >
        {activeNav === 'home' && (
          <section className="w-full space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-extrabold tracking-wider text-[#9e0b24] uppercase">
                {t.mainMenuTitle}
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('admin');
                    setAdminSubTab('users_cms');
                  }}
                  className="text-xs font-bold text-[#c8102e] hover:underline"
                >
                  {t.manageLink} ({usersList.length} User)
                </button>
              )}
            </div>

            <div
              className={`grid gap-3 ${
                isDesktopMode ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1'
              }`}
            >
              {menuTiles.map((tile) => {
                const Icon = tile.icon;
                const count =
                  tile.label === 'Error Code & Action'
                    ? errorCodes.length
                    : tile.label === 'Spesification Alat'
                    ? ivdSpecs.length
                    : tile.label === 'QC & Calibrator'
                    ? qcCalRecords.length
                    : tile.label === 'Jadwal Training'
                    ? trainingSchedules.length
                    : tile.label === 'Update Berita DIRUI'
                    ? mergedDiruiNewsList.length
                    : tile.label === 'Artikel Klinis'
                    ? mergedClinicalArticles.length
                    : tile.label === 'Quiz & Sertifikat'
                    ? quizSessions.length
                    : moduleDocs.filter((m) => m.menu === tile.label).length;
                return (
                  <button
                    key={tile.key}
                    type="button"
                    onClick={() => openMenuScreen(tile.label)}
                    className="w-full rounded-2xl p-4 shadow-sm border bg-white/95 border-rose-200/80 hover:bg-[#fff5f7] hover:border-[#c8102e] flex items-center justify-between gap-3 text-left transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-rose-100 text-[#c8102e] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-extrabold text-slate-900 truncate">
                        {tile.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-[#9e0b24] text-xs font-extrabold">
                        {count}
                      </span>
                      <ChevronRight className="w-4 h-4 text-rose-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {activeNav === 'module_page' && (
          <section className="w-full bg-white/95 rounded-3xl p-5 lg:p-6 shadow-sm border border-rose-200 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-rose-100">
              <button
                type="button"
                onClick={() => setActiveNav('home')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-50 text-[#c8102e] text-xs font-extrabold"
              >
                <ArrowLeft className="w-4 h-4" /> Kembali ke Menu Utama
              </button>
              <span className="text-xs font-extrabold uppercase text-[#9e0b24]">
                {activeModuleMenu}
              </span>
            </div>

            {activeModuleMenu !== 'Update Berita DIRUI' &&
              activeModuleMenu !== 'Artikel Klinis' &&
              activeModuleMenu !== 'Quiz & Sertifikat' && (
                <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-3 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                        Tipe Alat
                      </label>
                      <select
                        value={selectedToolType}
                        onChange={(e) => handleSelectToolType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white font-bold text-slate-900"
                      >
                        {TOOL_TYPES.map((tp) => (
                          <option key={tp} value={tp}>
                            {tp}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                        Model Alat ({selectedToolType})
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedModel}
                          onChange={(e) => setSelectedModel(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl border border-rose-200 bg-white font-bold text-slate-900"
                        >
                          {activeModelsForType.map((mdl) => (
                            <option key={mdl} value={mdl}>
                              {mdl}
                            </option>
                          ))}
                        </select>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={handleRemoveSelectedModel}
                            className="px-3 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-[#c8102e] font-bold inline-flex items-center gap-1 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {isAdmin && (
                    <form
                      onSubmit={handleAddModelToType}
                      className="flex flex-wrap items-center gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={newModelInput}
                        onChange={(e) => setNewModelInput(e.target.value)}
                        placeholder={`Tambah model baru ke ${selectedToolType} (contoh: BF-6900)...`}
                        className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-rose-200 bg-white text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-xl bg-[#c8102e] text-white font-bold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah Model
                      </button>
                    </form>
                  )}
                </div>
              )}

            {activeModuleMenu === 'Error Code & Action' && (
              <div className="space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Error Code &amp; Action — {selectedToolType} ({selectedModel || 'Semua'})
                    </h2>
                    <p className="text-xs text-slate-500">
                      {isAdmin
                        ? 'Mode Admin: Import Excel multi-sheet, tambah kode, update action, atau hapus.'
                        : 'Mode Viewer: Pilih jenis & tipe alat lalu cari error code untuk melihat action.'}
                    </p>
                  </div>

                  {isAdmin && (
                    <label className="px-3.5 py-2 rounded-xl bg-[#c8102e] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>Import Excel (.xlsx/.csv)</span>
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleImportErrorExcel}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {errorImportMsg && (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold">
                    {errorImportMsg}
                  </div>
                )}

                <div>
                  <input
                    type="text"
                    value={errorSearchInput}
                    onChange={(e) => setErrorSearchInput(e.target.value)}
                    placeholder="Cari kode error (misal: 6-63, 6-71, E-312) atau gejala..."
                    className="w-full px-3.5 py-2 rounded-xl border border-rose-200 bg-white text-xs"
                  />
                </div>

                {isAdmin && (
                  <form
                    onSubmit={handleAddErrorCode}
                    className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-2.5"
                  >
                    <p className="font-extrabold text-slate-900">
                      + Tambah Error Code Baru ({selectedToolType} • {selectedModel})
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Error Code (misal: 6-63)"
                        value={newErrorForm.code}
                        onChange={(e) => setNewErrorForm({ ...newErrorForm, code: e.target.value })}
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Alarm Level (misal: Stop level)"
                        value={newErrorForm.alarmLevel}
                        onChange={(e) =>
                          setNewErrorForm({ ...newErrorForm, alarmLevel: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Alarm Message / Deskripsi"
                        value={newErrorForm.alarmMessage}
                        onChange={(e) =>
                          setNewErrorForm({ ...newErrorForm, alarmMessage: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Penyebab / Cause"
                      value={newErrorForm.cause}
                      onChange={(e) => setNewErrorForm({ ...newErrorForm, cause: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border bg-white"
                    />
                    <textarea
                      rows={2}
                      required
                      placeholder="Action / Troubleshooting..."
                      value={newErrorForm.action}
                      onChange={(e) => setNewErrorForm({ ...newErrorForm, action: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border bg-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold"
                    >
                      Simpan Error Code
                    </button>
                  </form>
                )}

                <div className="space-y-3">
                  {filteredErrorCodes.length === 0 ? (
                    <p className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 text-slate-500 text-center">
                      Belum ada error code yang cocok dengan filter.
                    </p>
                  ) : (
                    filteredErrorCodes.map((errItem) => (
                      <div
                        key={errItem.id}
                        className="p-4 rounded-2xl border border-rose-200 bg-white space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#c8102e] text-white font-extrabold text-xs">
                              {errItem.code}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] font-bold text-[10px]">
                              {errItem.toolType} • {errItem.model}
                            </span>
                            {errItem.alarmLevel && errItem.alarmLevel !== '-' && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                                {errItem.alarmLevel}
                              </span>
                            )}
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteErrorCode(errItem.id)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#c8102e] font-bold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Hapus
                            </button>
                          )}
                        </div>

                        <h3 className="text-sm font-extrabold text-slate-900">
                          {errItem.alarmMessage}
                        </h3>
                        {errItem.cause && errItem.cause !== '-' && (
                          <p className="text-slate-600">
                            <strong className="text-slate-800">Penyebab:</strong> {errItem.cause}
                          </p>
                        )}
                        <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100 whitespace-pre-line text-slate-800 leading-relaxed">
                          <strong className="block text-[#9e0b24] mb-1">
                            Action / Troubleshooting:
                          </strong>
                          {errItem.action}
                        </div>

                        {(errItem.fieldActions || []).length > 0 && (
                          <div className="space-y-1.5">
                            <p className="font-extrabold text-emerald-800 text-[11px]">
                              Action Tambahan / Update:
                            </p>
                            {errItem.fieldActions.map((fa) => (
                              <div
                                key={fa.id}
                                className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-slate-800"
                              >
                                <p>{fa.note}</p>
                                <p className="text-[10px] text-slate-500 mt-0.5">
                                  {fa.by} • {fa.updatedAt}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {isAdmin && (
                          <div className="flex items-center gap-2 pt-1">
                            <input
                              type="text"
                              value={newActionDrafts[errItem.id] || ''}
                              onChange={(e) =>
                                setNewActionDrafts((prev) => ({
                                  ...prev,
                                  [errItem.id]: e.target.value
                                }))
                              }
                              placeholder="Tambah update action untuk user..."
                              className="flex-1 px-3 py-1.5 rounded-xl border bg-rose-50/30 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddFieldAction(errItem.id)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold shrink-0"
                            >
                              + Update Action
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeModuleMenu === 'Quiz & Sertifikat' && (
              <div className="space-y-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Sesi Quiz Upgrade Knowledge &amp; Sertifikat
                    </h2>
                    <p className="text-xs text-slate-500">
                      Pilih kategori &amp; model alat untuk memunculkan soal yang sesuai. Soal
                      dengan Essay akan berstatus <strong>Menunggu Koreksi</strong> hingga dinilai
                      oleh Service Manager Dirui (Aziz Subarkah).
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-rose-100 text-[#9e0b24] font-extrabold">
                    {isAdmin
                      ? `Mode Admin (${quizAttempts.length} Hasil${
                          pendingReviewAttemptsCount > 0
                            ? ` • ${pendingReviewAttemptsCount} Perlu Koreksi`
                            : ''
                        })`
                      : `Riwayat Saya (${visibleQuizAttempts.length})`}
                  </span>
                </div>

                {lastQuizResultMsg && (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold">
                    {lastQuizResultMsg}
                  </div>
                )}

                {quizImportMsg && (
                  <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 font-bold">
                    {quizImportMsg}
                  </div>
                )}

                <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Filter Kategori Alat
                    </label>
                    <select
                      value={quizCategoryFilter}
                      onChange={(e) => {
                        setQuizCategoryFilter(e.target.value);
                        setQuizInstrumentFilter('Semua');
                        setQuizAnswers({});
                        setLastQuizReview(null);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white font-bold text-slate-900"
                    >
                      <option value="Semua">Semua Kategori</option>
                      {TOOL_TYPES.map((tp) => (
                        <option key={tp} value={tp}>
                          {tp}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Filter Instrument / Model
                    </label>
                    <select
                      value={quizInstrumentFilter}
                      onChange={(e) => {
                        setQuizInstrumentFilter(e.target.value);
                        setQuizAnswers({});
                        setLastQuizReview(null);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white font-bold text-slate-900"
                    >
                      {availableQuizInstruments.map((inst) => (
                        <option key={inst} value={inst}>
                          {inst === 'Semua' ? 'Semua Instrument' : inst}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {filteredQuizSessions.length === 0 ? (
                    <p className="p-3.5 rounded-2xl bg-rose-50/50 border border-rose-100 text-slate-600 w-full">
                      Belum ada sesi quiz untuk kategori <strong>{quizCategoryFilter}</strong> /
                      model <strong>{quizInstrumentFilter}</strong>. Silakan pilih kategori/model
                      lain atau buat sesi baru (khusus Admin).
                    </p>
                  ) : (
                    filteredQuizSessions.map((qz) => {
                      const active = activeQuiz?.id === qz.id;
                      return (
                        <button
                          key={qz.id}
                          type="button"
                          onClick={() => {
                            setActiveQuizId(qz.id);
                            setQuizAnswers({});
                            setLastQuizResultMsg('');
                            setLastQuizReview(null);
                          }}
                          className={`px-3.5 py-2 rounded-2xl font-bold border text-left transition ${
                            active
                              ? 'bg-[#c8102e] text-white border-[#c8102e]'
                              : 'bg-white text-slate-700 border-rose-200 hover:bg-rose-50'
                          }`}
                        >
                          <span className="block text-[10px] opacity-80">
                            {qz.periodLabel} &bull; {qz.toolType} &bull; {qz.instrument} &bull;{' '}
                            {qz.questions?.length || 0} Soal
                          </span>
                          <span>{qz.title}</span>
                        </button>
                      );
                    })
                  )}
                </div>

                {activeQuiz && (
                  <form
                    onSubmit={handleSubmitQuiz}
                    className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 pb-2.5">
                      <div>
                        <span className="px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                          {activeQuiz.periodLabel} &bull; {activeQuiz.toolType} (
                          {activeQuiz.instrument})
                        </span>
                        <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                          {activeQuiz.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600">
                        <span>
                          Tanpa Batas Waktu &bull; Batas Lulus:{' '}
                          <strong>{activeQuiz.passingScore || 80}%</strong> &bull; Total:{' '}
                          <strong>{activeQuiz.questions?.length || 0} Soal</strong>
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {(activeQuiz.questions || []).map((qItem, qIdx) => {
                        const isEssay = qItem.type === 'essay';
                        return (
                          <div
                            key={qItem.id}
                            className="p-3.5 rounded-2xl bg-white border border-rose-100 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-1">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                    isEssay
                                      ? 'bg-indigo-100 text-indigo-800'
                                      : 'bg-rose-100 text-[#9e0b24]'
                                  }`}
                                >
                                  {isEssay
                                    ? 'SOAL ESSAY (KOREKSI MANUAL ADMIN)'
                                    : 'PILIHAN GANDA'}
                                </span>
                                <p className="font-extrabold text-slate-900">
                                  {qIdx + 1}. {qItem.question}
                                </p>
                              </div>
                              {isAdmin && (activeQuiz.questions?.length || 0) > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteQuestionFromActiveQuiz(qItem.id)}
                                  className="px-2 py-0.5 rounded bg-rose-50 text-[#c8102e] text-[10px] font-bold shrink-0"
                                >
                                  Hapus Soal
                                </button>
                              )}
                            </div>

                            {isEssay ? (
                              <textarea
                                rows={3}
                                placeholder="Tuliskan analisa teknis dan langkah penanganan Anda secara jelas..."
                                value={quizAnswers[qItem.id] || ''}
                                onChange={(e) =>
                                  setQuizAnswers((prev) => ({
                                    ...prev,
                                    [qItem.id]: e.target.value
                                  }))
                                }
                                className="w-full p-3 rounded-xl border border-rose-200 bg-rose-50/20 text-slate-800 focus:outline-none focus:border-[#c8102e]"
                              />
                            ) : (
                              <div className="space-y-1.5">
                                {(qItem.options || []).map((optText, optIdx) => {
                                  const checked = Number(quizAnswers[qItem.id]) === optIdx;
                                  return (
                                    <label
                                      key={optIdx}
                                      className={`flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer transition ${
                                        checked
                                          ? 'bg-rose-50 border-[#c8102e] text-slate-900 font-bold'
                                          : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50/40'
                                      }`}
                                    >
                                      <input
                                        type="radio"
                                        name={`q-${qItem.id}`}
                                        checked={checked}
                                        onChange={() =>
                                          setQuizAnswers((prev) => ({
                                            ...prev,
                                            [qItem.id]: optIdx
                                          }))
                                        }
                                        className="accent-[#c8102e]"
                                      />
                                      <span>{optText}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#c8102e] hover:bg-[#a80c25] text-white font-extrabold"
                    >
                      Kirim Jawaban
                    </button>
                  </form>
                )}

                {lastQuizReview && (
                  <div className="p-4 rounded-2xl border-2 border-rose-200 bg-white space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-rose-100">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase text-[#9e0b24]">
                          {lastQuizReview.isPendingEssayReview
                            ? 'Status Sementara — Menunggu Koreksi Essay Admin'
                            : 'Upgrade Knowledge — Pembahasan Jawaban'}
                        </span>
                        <h4 className="text-sm font-extrabold text-slate-900">
                          {lastQuizReview.quizTitle}
                        </h4>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full font-extrabold ${
                          lastQuizReview.isPendingEssayReview
                            ? 'bg-sky-100 text-sky-900'
                            : lastQuizReview.passed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {lastQuizReview.isPendingEssayReview
                          ? `MENUNGGU KOREKSI ESSAY (Pilihan Ganda: ${lastQuizReview.score}%)`
                          : `Skor ${lastQuizReview.score}% (${lastQuizReview.correctCount}/${lastQuizReview.totalQ})`}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {lastQuizReview.items.map((rev) => (
                        <div
                          key={rev.id}
                          className={`p-3 rounded-2xl border space-y-1.5 ${
                            rev.type === 'essay' && rev.isCorrect === null
                              ? 'bg-sky-50/50 border-sky-200'
                              : rev.isCorrect
                              ? 'bg-emerald-50/50 border-emerald-200'
                              : 'bg-rose-50/50 border-rose-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-slate-900">
                              Soal #{rev.number} ({rev.type === 'essay' ? 'Essay' : 'Pilihan Ganda'}
                              ): {rev.question}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                                rev.type === 'essay' && rev.isCorrect === null
                                  ? 'bg-sky-700 text-white'
                                  : rev.isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[#c8102e] text-white'
                              }`}
                            >
                              {rev.type === 'essay' && rev.isCorrect === null
                                ? 'MENUNGGU KOREKSI'
                                : rev.isCorrect
                                ? 'TEPAT'
                                : 'PERLU REVIEW'}
                            </span>
                          </div>
                          <p className="text-slate-700 whitespace-pre-line">
                            <strong>Jawaban Anda:</strong> {rev.selectedText}
                          </p>
                          {rev.type !== 'essay' && !rev.isCorrect && (
                            <p className="text-emerald-800">
                              <strong>Jawaban Tepat:</strong> {rev.correctText}
                            </p>
                          )}
                          {rev.type !== 'essay' && (
                            <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 text-slate-700 leading-relaxed">
                              <strong className="text-[#9e0b24]">Pembahasan:</strong>{' '}
                              {rev.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {isAdmin && activeQuiz && (
                  <form
                    onSubmit={handleAppendQuestionToActiveQuiz}
                    className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-extrabold text-slate-900">
                        + Tambah Pertanyaan ke Sesi Aktif: &ldquo;{activeQuiz.title}&rdquo;
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="px-3 py-1 rounded-xl bg-white border border-emerald-300 text-emerald-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Import Excel ke Sesi Ini</span>
                          <input
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            onChange={(e) => handleImportQuizExcel(e, 'append_active')}
                            className="hidden"
                          />
                        </label>
                        <span className="px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-800 font-extrabold text-[11px]">
                          Saat ini: {activeQuiz.questions?.length || 0} Soal
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <select
                        value={appendQuestionForm.questionType}
                        onChange={(e) =>
                          setAppendQuestionForm({
                            ...appendQuestionForm,
                            questionType: e.target.value
                          })
                        }
                        className="px-3 py-2 rounded-xl border bg-white font-bold"
                      >
                        <option value="mcq">Tipe: Pilihan Ganda</option>
                        <option value="essay">Tipe: Essay (Koreksi Admin)</option>
                      </select>
                      <input
                        type="text"
                        required
                        placeholder={`Pertanyaan ke-${(activeQuiz.questions?.length || 0) + 1}...`}
                        value={appendQuestionForm.questionText}
                        onChange={(e) =>
                          setAppendQuestionForm({
                            ...appendQuestionForm,
                            questionText: e.target.value
                          })
                        }
                        className="md:col-span-2 px-3 py-2 rounded-xl border bg-white"
                      />
                    </div>

                    {appendQuestionForm.questionType !== 'essay' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Pilihan A"
                          value={appendQuestionForm.opt0}
                          onChange={(e) =>
                            setAppendQuestionForm({ ...appendQuestionForm, opt0: e.target.value })
                          }
                          className="px-3 py-2 rounded-xl border bg-white"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Pilihan B"
                          value={appendQuestionForm.opt1}
                          onChange={(e) =>
                            setAppendQuestionForm({ ...appendQuestionForm, opt1: e.target.value })
                          }
                          className="px-3 py-2 rounded-xl border bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Pilihan C"
                          value={appendQuestionForm.opt2}
                          onChange={(e) =>
                            setAppendQuestionForm({ ...appendQuestionForm, opt2: e.target.value })
                          }
                          className="px-3 py-2 rounded-xl border bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Pilihan D"
                          value={appendQuestionForm.opt3}
                          onChange={(e) =>
                            setAppendQuestionForm({ ...appendQuestionForm, opt3: e.target.value })
                          }
                          className="px-3 py-2 rounded-xl border bg-white"
                        />
                      </div>
                    )}

                    <textarea
                      rows={2}
                      required
                      placeholder={
                        appendQuestionForm.questionType === 'essay'
                          ? 'Kunci acuan penilaian essay untuk panduan Admin...'
                          : 'Penjelasan / Pembahasan detail setelah peserta menjawab...'
                      }
                      value={appendQuestionForm.explanation}
                      onChange={(e) =>
                        setAppendQuestionForm({
                          ...appendQuestionForm,
                          explanation: e.target.value
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border bg-white"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {appendQuestionForm.questionType === 'mcq' ? (
                        <select
                          value={appendQuestionForm.correctIndex}
                          onChange={(e) =>
                            setAppendQuestionForm({
                              ...appendQuestionForm,
                              correctIndex: Number(e.target.value)
                            })
                          }
                          className="px-3 py-2 rounded-xl border bg-white font-bold"
                        >
                          <option value={0}>Jawaban Benar: Pilihan A</option>
                          <option value={1}>Jawaban Benar: Pilihan B</option>
                          <option value={2}>Jawaban Benar: Pilihan C</option>
                          <option value={3}>Jawaban Benar: Pilihan D</option>
                        </select>
                      ) : (
                        <span className="text-[11px] text-slate-600 font-semibold">
                          Hasil baru difinalisasi setelah Admin mengoreksi jawaban essay peserta.
                        </span>
                      )}
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                      >
                        + Tambahkan Pertanyaan ke Sesi Ini
                      </button>
                    </div>
                  </form>
                )}

                {isAdmin && (
                  <form
                    onSubmit={handleAddQuizSession}
                    className="p-4 rounded-2xl border border-rose-200 bg-white space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-extrabold text-slate-900">
                        + Buat Sesi Quiz Periodik Baru (Pilihan Ganda / Essay — Aziz Subarkah)
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="px-3 py-1 rounded-xl bg-rose-50 border border-rose-200 text-[#c8102e] font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Import Excel Soal (.xlsx/.csv)</span>
                          <input
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            onChange={(e) => handleImportQuizExcel(e, 'new_draft')}
                            className="hidden"
                          />
                        </label>
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-[#9e0b24] font-extrabold text-[11px]">
                          Draf Terkumpul: {draftSessionQuestions.length} Soal
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                      <input
                        type="text"
                        required
                        placeholder="Periode (misal: Periode Jan 2027)"
                        value={newQuizForm.periodLabel}
                        onChange={(e) =>
                          setNewQuizForm({ ...newQuizForm, periodLabel: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Judul Sesi Quiz"
                        value={newQuizForm.title}
                        onChange={(e) => setNewQuizForm({ ...newQuizForm, title: e.target.value })}
                        className="md:col-span-2 px-3 py-2 rounded-xl border"
                      />
                      <div>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          placeholder="Passing Grade (%)"
                          title="Batas nilai lulus (%)"
                          value={newQuizForm.passingScore}
                          onChange={(e) =>
                            setNewQuizForm({ ...newQuizForm, passingScore: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <select
                        value={newQuizForm.toolType}
                        onChange={(e) => {
                          const nextType = e.target.value;
                          const firstModel = (modelsByType[nextType] || [])[0] || '';
                          setNewQuizForm((prev) => ({
                            ...prev,
                            toolType: nextType,
                            instrument: firstModel
                          }));
                        }}
                        className="px-3 py-2 rounded-xl border bg-white font-bold"
                      >
                        {TOOL_TYPES.map((tp) => (
                          <option key={tp} value={tp}>
                            {tp}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-2">
                        <select
                          value={
                            newQuizInstrumentOptions.includes(newQuizForm.instrument)
                              ? newQuizForm.instrument
                              : ''
                          }
                          onChange={(e) => {
                            if (e.target.value) {
                              setNewQuizForm((prev) => ({
                                ...prev,
                                instrument: e.target.value
                              }));
                            }
                          }}
                          className="px-3 py-2 rounded-xl border bg-white font-bold"
                        >
                          <option value="">Pilih Model...</option>
                          {newQuizInstrumentOptions.map((mdl) => (
                            <option key={mdl} value={mdl}>
                              {mdl}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Model Alat (misal: FUS-3000P)"
                          value={newQuizForm.instrument}
                          onChange={(e) =>
                            setNewQuizForm({ ...newQuizForm, instrument: e.target.value })
                          }
                          className="flex-1 px-3 py-2 rounded-xl border"
                        />
                      </div>
                    </div>

                    {draftSessionQuestions.length > 0 && (
                      <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-100 space-y-1.5">
                        <p className="font-extrabold text-[#9e0b24] text-[11px]">
                          Daftar Soal dalam Sesi Baru ({draftSessionQuestions.length} Soal):
                        </p>
                        {draftSessionQuestions.map((dq, idx) => (
                          <div
                            key={dq.id}
                            className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-rose-100"
                          >
                            <span className="truncate">
                              <strong>
                                {idx + 1}. [{dq.type === 'essay' ? 'Essay' : 'MCQ'}]
                              </strong>{' '}
                              {dq.question}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraftSessionQuestions((prev) =>
                                  prev.filter((x) => x.id !== dq.id)
                                )
                              }
                              className="text-[#c8102e] font-bold shrink-0"
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <select
                        value={newQuizForm.questionType}
                        onChange={(e) =>
                          setNewQuizForm({ ...newQuizForm, questionType: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white font-bold"
                      >
                        <option value="mcq">Tipe Soal: Pilihan Ganda</option>
                        <option value="essay">Tipe Soal: Essay (Koreksi Admin)</option>
                      </select>
                      <input
                        type="text"
                        placeholder={`Pertanyaan ke-${draftSessionQuestions.length + 1}...`}
                        value={newQuizForm.questionText}
                        onChange={(e) =>
                          setNewQuizForm({ ...newQuizForm, questionText: e.target.value })
                        }
                        className="md:col-span-2 px-3 py-2 rounded-xl border"
                      />
                    </div>

                    {newQuizForm.questionType !== 'essay' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Pilihan A"
                          value={newQuizForm.opt0}
                          onChange={(e) => setNewQuizForm({ ...newQuizForm, opt0: e.target.value })}
                          className="px-3 py-2 rounded-xl border"
                        />
                        <input
                          type="text"
                          placeholder="Pilihan B"
                          value={newQuizForm.opt1}
                          onChange={(e) => setNewQuizForm({ ...newQuizForm, opt1: e.target.value })}
                          className="px-3 py-2 rounded-xl border"
                        />
                        <input
                          type="text"
                          placeholder="Pilihan C (opsional)"
                          value={newQuizForm.opt2}
                          onChange={(e) => setNewQuizForm({ ...newQuizForm, opt2: e.target.value })}
                          className="px-3 py-2 rounded-xl border"
                        />
                        <input
                          type="text"
                          placeholder="Pilihan D (opsional)"
                          value={newQuizForm.opt3}
                          onChange={(e) => setNewQuizForm({ ...newQuizForm, opt3: e.target.value })}
                          className="px-3 py-2 rounded-xl border"
                        />
                      </div>
                    )}

                    <textarea
                      rows={2}
                      placeholder={
                        newQuizForm.questionType === 'essay'
                          ? 'Kunci acuan penilaian essay untuk panduan koreksi Admin...'
                          : 'Penjelasan / Pembahasan detail untuk soal ini...'
                      }
                      value={newQuizForm.explanation}
                      onChange={(e) =>
                        setNewQuizForm({ ...newQuizForm, explanation: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {newQuizForm.questionType === 'mcq' ? (
                        <select
                          value={newQuizForm.correctIndex}
                          onChange={(e) =>
                            setNewQuizForm({
                              ...newQuizForm,
                              correctIndex: Number(e.target.value)
                            })
                          }
                          className="px-3 py-2 rounded-xl border bg-white font-bold"
                        >
                          <option value={0}>Jawaban Benar: Pilihan A</option>
                          <option value={1}>Jawaban Benar: Pilihan B</option>
                          <option value={2}>Jawaban Benar: Pilihan C</option>
                          <option value={3}>Jawaban Benar: Pilihan D</option>
                        </select>
                      ) : (
                        <span className="text-[11px] text-slate-600 font-semibold">
                          Soal essay akan masuk antrean koreksi Admin sebelum dinyatakan lulus.
                        </span>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleStageQuestionToNewSession}
                          className="px-3.5 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-[#9e0b24] font-bold"
                        >
                          + Tambah ke Daftar Soal ({draftSessionQuestions.length})
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold"
                        >
                          Simpan Sesi Quiz
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-extrabold text-slate-900">
                      {isAdmin
                        ? `Rekap Nilai Peserta, Koreksi Essay & Sertifikat (${adminFilteredAttempts.length} Hasil)`
                        : 'Riwayat Hasil Quiz & Sertifikat Saya'}
                    </h4>
                    {isAdmin && (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={adminRecapQuizId}
                          onChange={(e) => setAdminRecapQuizId(e.target.value)}
                          className="px-3 py-1.5 rounded-xl border border-rose-200 bg-white font-bold text-slate-800"
                        >
                          <option value="ALL">Semua Sesi Quiz</option>
                          {quizSessions.map((qz) => (
                            <option key={qz.id} value={qz.id}>
                              {qz.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleExportQuizRecapExcel}
                          className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" /> Export Rekap Excel
                        </button>
                      </div>
                    )}
                  </div>

                  {adminFilteredAttempts.length === 0 ? (
                    <p className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 text-slate-500">
                      Belum ada riwayat pengerjaan quiz.
                    </p>
                  ) : isAdmin ? (
                    <div className="overflow-x-auto rounded-2xl border border-rose-200 bg-white">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#9e0b24] text-white">
                            <th className="p-3 font-extrabold">Peserta</th>
                            <th className="p-3 font-extrabold">Role &amp; Wilayah</th>
                            <th className="p-3 font-extrabold">Sesi Quiz</th>
                            <th className="p-3 font-extrabold">Skor</th>
                            <th className="p-3 font-extrabold">Status</th>
                            <th className="p-3 font-extrabold">Koreksi / Sertifikat</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-rose-100">
                          {adminFilteredAttempts.map((att) => {
                            const isPending = att.status === 'MENUNGGU_KOREKSI';
                            return (
                              <tr key={att.id} className="hover:bg-rose-50/40">
                                <td className="p-3 font-extrabold text-slate-900">
                                  {att.participantName}
                                  <span className="block text-[10px] font-normal text-slate-500">
                                    {att.company}
                                  </span>
                                </td>
                                <td className="p-3 text-slate-700">
                                  {att.role}
                                  <span className="block text-[10px] text-slate-500">
                                    {att.city}
                                  </span>
                                </td>
                                <td className="p-3 text-slate-800 font-semibold">
                                  {att.quizTitle}
                                  <span className="block text-[10px] text-slate-400">
                                    {att.periodLabel}
                                  </span>
                                </td>
                                <td className="p-3 font-extrabold text-slate-900">
                                  {isPending ? (
                                    <span className="text-[11px] text-sky-800">
                                      MCQ: {att.provisionalMcqScore ?? att.score}% (Essay Belum)
                                    </span>
                                  ) : (
                                    <>
                                      {att.score}%{' '}
                                      {att.essayScore !== undefined && (
                                        <span className="block text-[10px] font-normal text-slate-500">
                                          Essay: {att.essayScore}%
                                        </span>
                                      )}
                                    </>
                                  )}
                                </td>
                                <td className="p-3">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                      isPending
                                        ? 'bg-sky-100 text-sky-900'
                                        : att.passed
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {isPending
                                      ? 'MENUNGGU KOREKSI'
                                      : att.passed
                                      ? 'LULUS'
                                      : 'TIDAK LULUS'}
                                  </span>
                                </td>
                                <td className="p-3">
                                  {isPending ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReviewingAttempt(att);
                                        setEssayScoreDraft(85);
                                        setEssayFeedbackDraft('');
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-[#c8102e] text-white font-extrabold text-[11px]"
                                    >
                                      Koreksi Essay
                                    </button>
                                  ) : att.passed && att.certData ? (
                                    <button
                                      type="button"
                                      onClick={() => setEarnedCertificate(att.certData)}
                                      className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-[#c8102e] font-extrabold text-[11px]"
                                    >
                                      {att.certNo}
                                    </button>
                                  ) : (
                                    <span className="text-slate-400">Final (Tidak Lulus)</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div
                      className={`grid gap-3 ${
                        isDesktopMode ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
                      }`}
                    >
                      {adminFilteredAttempts.map((att) => {
                        const isPending = att.status === 'MENUNGGU_KOREKSI';
                        return (
                          <div
                            key={att.id}
                            className="p-4 rounded-2xl border border-rose-200 bg-white space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                  isPending
                                    ? 'bg-sky-100 text-sky-900'
                                    : att.passed
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {isPending
                                  ? 'MENUNGGU KOREKSI ESSAY'
                                  : `${att.passed ? 'LULUS' : 'TIDAK LULUS'} • Skor ${att.score}%`}
                              </span>
                              <span className="text-[10px] text-slate-400">{att.periodLabel}</span>
                            </div>
                            <p className="font-extrabold text-slate-900">
                              {att.participantName} ({att.role})
                            </p>
                            <p className="text-slate-600">{att.quizTitle}</p>
                            {att.essayFeedback && (
                              <p className="p-2 rounded-xl bg-rose-50/70 text-slate-700 text-[11px]">
                                <strong>Catatan Koreksi Admin:</strong> {att.essayFeedback}
                              </p>
                            )}
                            {!isPending && att.passed && att.certData && (
                              <button
                                type="button"
                                onClick={() => setEarnedCertificate(att.certData)}
                                className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#c8102e] font-extrabold"
                              >
                                Lihat Sertifikat ({att.certNo})
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeModuleMenu === 'Update Berita DIRUI' && (
              <div className="space-y-5 text-xs">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Update Berita DIRUI</h2>
                  <p className="text-xs text-slate-500">
                    Input link berita manual &amp; tampilkan dalam format kartu berita DIRUI.
                  </p>
                </div>

                {isAdmin && (
                  <form
                    onSubmit={handleSaveDiruiNewsCard}
                    className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                          Link Berita (URL) *
                        </label>
                        <input
                          type="url"
                          required
                          placeholder="https://en.dirui.com.cn/news/detail?id=260727&type=news_en"
                          value={newsForm.sourceUrl}
                          onChange={(e) => setNewsForm({ ...newsForm, sourceUrl: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                          Judul Berita *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Beyond Every Result: DIRUI Connects Clinical Insights..."
                          value={newsForm.title}
                          onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                          URL Gambar Banner
                        </label>
                        <input
                          type="url"
                          placeholder="https://..."
                          value={newsForm.imageUrl}
                          onChange={(e) => setNewsForm({ ...newsForm, imageUrl: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border bg-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                            Tanggal (Hari)
                          </label>
                          <input
                            type="text"
                            maxLength={2}
                            placeholder="05"
                            value={newsForm.dayBadge}
                            onChange={(e) =>
                              setNewsForm({ ...newsForm, dayBadge: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                            Tahun.Bulan
                          </label>
                          <input
                            type="text"
                            placeholder="2026.12"
                            value={newsForm.monthYearBadge}
                            onChange={(e) =>
                              setNewsForm({ ...newsForm, monthYearBadge: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                        Ringkasan Singkat
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Ringkasan singkat berita..."
                        value={newsForm.excerpt}
                        onChange={(e) => setNewsForm({ ...newsForm, excerpt: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border bg-white"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {newsStatusMsg ? (
                        <p className="text-[11px] font-bold text-[#9e0b24]">{newsStatusMsg}</p>
                      ) : (
                        <span />
                      )}
                      <button
                        type="submit"
                        disabled={savingNews}
                        className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold disabled:opacity-60"
                      >
                        {savingNews ? 'Menyimpan...' : 'Simpan Berita'}
                      </button>
                    </div>
                  </form>
                )}

                <div
                  className={`grid gap-5 ${
                    isDesktopMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {filteredDiruiNews.map((item) => (
                    <article
                      key={item.id}
                      onClick={() => {
                        if (item.sourceUrl)
                          window.open(item.sourceUrl, '_blank', 'noopener,noreferrer');
                      }}
                      className="cursor-pointer bg-white rounded-2xl border border-rose-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-52 bg-rose-50 overflow-hidden">
                          <img
                            src={item.imageUrl || DEFAULT_TOOL_IMG}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-3 right-3 bg-orange-500 text-white rounded-lg px-2.5 py-1 text-center leading-tight shadow">
                            <div className="text-base font-extrabold">{item.dayBadge || '05'}</div>
                            <div className="text-[10px] font-semibold">
                              {item.monthYearBadge || '2026.12'}
                            </div>
                          </div>
                        </div>

                        <div className="p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-3 py-0.5 rounded-full bg-orange-100 text-orange-600 text-[11px] font-bold">
                              {item.category || 'news_en'}
                            </span>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDiruiNewsList((prev) =>
                                    prev.filter((x) => x.id !== item.id)
                                  );
                                  setCloudNewsList((prev) =>
                                    prev.filter((x) => x.id !== item.id)
                                  );
                                  recordAdminActivity(`Hapus berita DIRUI: ${item.title}`);
                                  deleteDoc(doc(db, 'dirui_news', item.id)).catch(() => {});
                                }}
                                className="text-[11px] font-bold text-[#c8102e] hover:underline"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                          <h3 className="text-base font-extrabold text-slate-900 line-clamp-2">
                            {item.title}
                          </h3>
                          {item.excerpt && (
                            <p className="text-xs text-slate-500 line-clamp-2">{item.excerpt}</p>
                          )}
                        </div>
                      </div>

                      <div className="px-4 py-2.5 border-t border-rose-100 flex items-center justify-between text-[11px] text-slate-400">
                        <span>{item.source || 'DIRUI INDUSTRIAL CO.,LTD.'}</span>
                        <span>👁 {item.views ?? 0}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {activeModuleMenu === 'Artikel Klinis' && (
              <div className="space-y-5 text-xs">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Artikel Klinis</h2>
                  <p className="text-xs text-slate-500">
                    Input link artikel klinis &amp; tampilkan dalam format kartu yang bisa langsung
                    dibuka.
                  </p>
                </div>

                {isAdmin && (
                  <form
                    onSubmit={handleSaveClinicalArticle}
                    className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                          Link Artikel (URL) *
                        </label>
                        <input
                          type="url"
                          required
                          placeholder="https://..."
                          value={clinicalForm.sourceUrl}
                          onChange={(e) =>
                            setClinicalForm({ ...clinicalForm, sourceUrl: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                          Judul Artikel Klinis *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Judul artikel klinis..."
                          value={clinicalForm.title}
                          onChange={(e) =>
                            setClinicalForm({ ...clinicalForm, title: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                          URL Gambar Banner
                        </label>
                        <input
                          type="url"
                          placeholder="https://..."
                          value={clinicalForm.imageUrl}
                          onChange={(e) =>
                            setClinicalForm({ ...clinicalForm, imageUrl: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border bg-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                            Tanggal (Hari)
                          </label>
                          <input
                            type="text"
                            maxLength={2}
                            placeholder="05"
                            value={clinicalForm.dayBadge}
                            onChange={(e) =>
                              setClinicalForm({ ...clinicalForm, dayBadge: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl border bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                            Tahun.Bulan
                          </label>
                          <input
                            type="text"
                            placeholder="2026.12"
                            value={clinicalForm.monthYearBadge}
                            onChange={(e) =>
                              setClinicalForm({
                                ...clinicalForm,
                                monthYearBadge: e.target.value
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                        Ringkasan Singkat
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Ringkasan singkat isi artikel klinis..."
                        value={clinicalForm.excerpt}
                        onChange={(e) =>
                          setClinicalForm({ ...clinicalForm, excerpt: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border bg-white"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {clinicalStatusMsg ? (
                        <p className="text-[11px] font-bold text-[#9e0b24]">{clinicalStatusMsg}</p>
                      ) : (
                        <span />
                      )}
                      <button
                        type="submit"
                        disabled={savingClinical}
                        className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold disabled:opacity-60"
                      >
                        {savingClinical ? 'Menyimpan...' : 'Simpan Artikel'}
                      </button>
                    </div>
                  </form>
                )}

                <div
                  className={`grid gap-5 ${
                    isDesktopMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {filteredClinicalArticles.map((item) => (
                    <article
                      key={item.id}
                      onClick={() => {
                        if (item.sourceUrl)
                          window.open(item.sourceUrl, '_blank', 'noopener,noreferrer');
                      }}
                      className="cursor-pointer bg-white rounded-2xl border border-rose-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-52 bg-rose-50 overflow-hidden">
                          <img
                            src={item.imageUrl || DEFAULT_TOOL_IMG}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-3 right-3 bg-orange-500 text-white rounded-lg px-2.5 py-1 text-center leading-tight shadow">
                            <div className="text-base font-extrabold">{item.dayBadge || '05'}</div>
                            <div className="text-[10px] font-semibold">
                              {item.monthYearBadge || '2026.12'}
                            </div>
                          </div>
                        </div>

                        <div className="p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-3 py-0.5 rounded-full bg-orange-100 text-orange-600 text-[11px] font-bold">
                              {item.category || 'clinical_article'}
                            </span>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setClinicalArticles((prev) =>
                                    prev.filter((x) => x.id !== item.id)
                                  );
                                  setCloudClinicalArticles((prev) =>
                                    prev.filter((x) => x.id !== item.id)
                                  );
                                  recordAdminActivity(`Hapus artikel klinis: ${item.title}`);
                                  deleteDoc(doc(db, 'clinical_articles', item.id)).catch(
                                    () => {}
                                  );
                                }}
                                className="text-[11px] font-bold text-[#c8102e] hover:underline"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                          <h3 className="text-base font-extrabold text-slate-900 line-clamp-2">
                            {item.title}
                          </h3>
                          {item.excerpt && (
                            <p className="text-xs text-slate-500 line-clamp-2">{item.excerpt}</p>
                          )}
                        </div>
                      </div>

                      <div className="px-4 py-2.5 border-t border-rose-100 flex items-center justify-between text-[11px] text-slate-400">
                        <span>{item.source || 'DIRUI Clinical Insights'}</span>
                        <span>👁 {item.views ?? 0}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {activeModuleMenu === 'Spesification Alat' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Spesifikasi Teknis Instrumen IVD — {selectedToolType} ({selectedModel || 'Semua'})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Khusus spesifikasi teknis alat (terpisah dari Master Product / manual servis).
                  </p>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-rose-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#9e0b24] text-white">
                        <th className="p-3 font-extrabold">Tipe &amp; Model</th>
                        <th className="p-3 font-extrabold">Prinsip &amp; Metode</th>
                        <th className="p-3 font-extrabold">Parameter &amp; Throughput</th>
                        <th className="p-3 font-extrabold">Sampel &amp; Aspirasi</th>
                        <th className="p-3 font-extrabold">Reagen &amp; Kompartemen</th>
                        <th className="p-3 font-extrabold">Kalibrasi &amp; QC</th>
                        <th className="p-3 font-extrabold">LIS, Daya &amp; Dimensi</th>
                        {isAdmin && <th className="p-3 font-extrabold">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rose-100 bg-white">
                      {filteredSpecs.length === 0 ? (
                        <tr>
                          <td
                            colSpan={isAdmin ? 8 : 7}
                            className="p-4 text-center text-slate-500"
                          >
                            Belum ada spesifikasi untuk {selectedToolType} / {selectedModel}.
                          </td>
                        </tr>
                      ) : (
                        filteredSpecs.map((sp) => (
                          <tr key={sp.id} className="align-top hover:bg-rose-50/40">
                            <td className="p-3 font-extrabold text-slate-900 whitespace-nowrap">
                              <span className="block px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] w-fit mb-1">
                                {sp.toolType}
                              </span>
                              {sp.model}
                            </td>
                            <td className="p-3 text-slate-700 min-w-[180px]">{sp.principle}</td>
                            <td className="p-3 text-slate-700 min-w-[160px]">
                              {sp.parametersAndThroughput}
                            </td>
                            <td className="p-3 text-slate-700 min-w-[150px]">{sp.sampleSpec}</td>
                            <td className="p-3 text-slate-700 min-w-[160px]">{sp.reagentSpec}</td>
                            <td className="p-3 text-slate-700 min-w-[150px]">
                              {sp.calibrationAndQc}
                            </td>
                            <td className="p-3 text-slate-700 min-w-[170px]">
                              {sp.interfaceAndPower}
                            </td>
                            {isAdmin && (
                              <td className="p-3">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSpecRow(sp.id)}
                                  className="p-1.5 rounded-lg bg-rose-100 text-[#c8102e]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {isAdmin && (
                  <form
                    onSubmit={handleAddSpecRow}
                    className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3 text-xs"
                  >
                    <h3 className="font-extrabold text-slate-900">
                      + Tambah Spesifikasi ({selectedToolType} • {selectedModel || '-'})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        placeholder="Prinsip & Metode"
                        value={newSpecForm.principle}
                        onChange={(e) =>
                          setNewSpecForm({ ...newSpecForm, principle: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Parameter & Throughput"
                        value={newSpecForm.parametersAndThroughput}
                        onChange={(e) =>
                          setNewSpecForm({
                            ...newSpecForm,
                            parametersAndThroughput: e.target.value
                          })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Sampel & Aspirasi"
                        value={newSpecForm.sampleSpec}
                        onChange={(e) =>
                          setNewSpecForm({ ...newSpecForm, sampleSpec: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Reagen & Kompartemen"
                        value={newSpecForm.reagentSpec}
                        onChange={(e) =>
                          setNewSpecForm({ ...newSpecForm, reagentSpec: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Kalibrasi & QC"
                        value={newSpecForm.calibrationAndQc}
                        onChange={(e) =>
                          setNewSpecForm({ ...newSpecForm, calibrationAndQc: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <input
                        type="text"
                        placeholder="LIS, Daya & Dimensi"
                        value={newSpecForm.interfaceAndPower}
                        onChange={(e) =>
                          setNewSpecForm({ ...newSpecForm, interfaceAndPower: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold"
                    >
                      Simpan Spesifikasi Alat
                    </button>
                  </form>
                )}
              </div>
            )}

            {activeModuleMenu === 'QC & Calibrator' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      QC &amp; Calibrator — Kit Insert Terbaru ({selectedToolType} •{' '}
                      {selectedModel || 'Semua'})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Khusus upload dan unduh kit insert QC / Calibrator terbaru per model.
                    </p>
                  </div>
                  <a
                    href="https://rndheme.com/ProductsAnalyzers.aspx?ManufacturerCode=DIRUI"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[#c8102e] text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Referensi Insert QC (R&amp;D Heme)
                  </a>
                </div>

                {isAdmin && (
                  <form
                    onSubmit={handleSaveQcInsert}
                    className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3 text-xs"
                  >
                    <p className="font-extrabold text-slate-900">
                      Upload Kit Insert QC / Calibrator Baru ({selectedToolType} •{' '}
                      {selectedModel || '-'})
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        required
                        placeholder="Judul Kit Insert QC / Calibrator"
                        value={qcInsertForm.title}
                        onChange={(e) =>
                          setQcInsertForm({ ...qcInsertForm, title: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Nomor Lot (contoh: LOT-HEM-2026-03)"
                        value={qcInsertForm.lotNumber}
                        onChange={(e) =>
                          setQcInsertForm({ ...qcInsertForm, lotNumber: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <input
                        type="date"
                        value={qcInsertForm.expiryDate}
                        onChange={(e) =>
                          setQcInsertForm({ ...qcInsertForm, expiryDate: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Catatan kit insert / nilai acuan..."
                      value={qcInsertForm.notes}
                      onChange={(e) =>
                        setQcInsertForm({ ...qcInsertForm, notes: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border bg-white"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="px-3.5 py-2 rounded-xl border border-rose-200 bg-white font-bold text-[#c8102e] inline-flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>
                          {qcInsertForm.fileName
                            ? `Insert: ${qcInsertForm.fileName}`
                            : 'Pilih File Kit Insert (PDF / Gambar)'}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await readFileAsDataUrl(f);
                            setQcInsertForm((prev) => ({
                              ...prev,
                              fileName: f.name,
                              fileUrl: url
                            }));
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold"
                      >
                        Simpan Kit Insert QC
                      </button>
                    </div>
                  </form>
                )}

                <div
                  className={`grid gap-3 text-xs ${
                    isDesktopMode ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
                  }`}
                >
                  {filteredQcInserts.map((qc) => (
                    <div
                      key={qc.id}
                      className="p-4 rounded-2xl border border-rose-200 bg-white space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                            {qc.instrument} &bull; {qc.lotNumber}
                          </span>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                setQcCalRecords((prev) => prev.filter((x) => x.id !== qc.id));
                                recordAdminActivity(`Hapus Kit Insert QC: ${qc.title}`);
                              }}
                              className="p-1 rounded bg-rose-50 text-[#c8102e]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <h4 className="font-extrabold text-slate-900">{qc.title}</h4>
                        <p className="text-slate-600">{qc.notes}</p>
                        <p className="text-[11px] text-slate-500">
                          Exp: <strong>{qc.expiryDate}</strong>{' '}
                          {qc.fileName ? `• ${qc.fileName}` : ''}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-rose-100 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenFile(qc.title, qc.fileName, qc.fileUrl)}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#c8102e] text-white font-bold inline-flex items-center justify-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" /> Buka / Unduh Insert
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeModuleMenu === 'Jadwal Training' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Jadwal Training ({selectedToolType} • {selectedModel || 'Semua'})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Input jadwal training atau ajukan request training untuk fasilitas/mitra.
                  </p>
                </div>

                {isAdmin && (
                  <form
                    onSubmit={handleAddTrainingSchedule}
                    className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3 text-xs"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <select
                        value={trainingForm.kind}
                        onChange={(e) =>
                          setTrainingForm({ ...trainingForm, kind: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white font-bold"
                      >
                        <option value="Jadwal Resmi">Input Jadwal Training</option>
                        <option value="Request Training">Request Training</option>
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Topik Training (contoh: Training Aplikasi FUS-3000P)"
                        value={trainingForm.title}
                        onChange={(e) =>
                          setTrainingForm({ ...trainingForm, title: e.target.value })
                        }
                        className="md:col-span-2 px-3 py-2 rounded-xl border bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        placeholder="Nama RS / Lab / Fasilitas"
                        value={trainingForm.facility}
                        onChange={(e) =>
                          setTrainingForm({ ...trainingForm, facility: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                      <select
                        value={trainingForm.city}
                        onChange={(e) =>
                          setTrainingForm({ ...trainingForm, city: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white font-semibold"
                      >
                        {INDONESIA_REGIONS.map((reg) => (
                          <option key={reg} value={reg}>
                            {reg}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={trainingForm.date}
                        onChange={(e) =>
                          setTrainingForm({ ...trainingForm, date: e.target.value })
                        }
                        className="px-3 py-2 rounded-xl border bg-white"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Catatan kebutuhan training..."
                      value={trainingForm.notes}
                      onChange={(e) =>
                        setTrainingForm({ ...trainingForm, notes: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border bg-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold"
                    >
                      Simpan {trainingForm.kind}
                    </button>
                  </form>
                )}

                <div
                  className={`grid gap-3 text-xs ${
                    isDesktopMode ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
                  }`}
                >
                  {trainingSchedules.map((trn) => (
                    <div
                      key={trn.id}
                      className="p-4 rounded-2xl border border-rose-200 bg-white space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                          {trn.kind} &bull; {trn.status}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500">{trn.date}</span>
                      </div>
                      <h4 className="font-extrabold text-slate-900">{trn.title}</h4>
                      <p className="text-slate-700 font-semibold">
                        {trn.facility} — {trn.city}
                      </p>
                      <p className="text-slate-500">
                        Alat: <strong>{trn.instrument}</strong> &bull; PIC: {trn.pic}
                      </p>
                      <p className="text-slate-600">{trn.notes}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeModuleMenu !== 'Error Code & Action' &&
              activeModuleMenu !== 'Spesification Alat' &&
              activeModuleMenu !== 'QC & Calibrator' &&
              activeModuleMenu !== 'Jadwal Training' &&
              activeModuleMenu !== 'Update Berita DIRUI' &&
              activeModuleMenu !== 'Artikel Klinis' &&
              activeModuleMenu !== 'Quiz & Sertifikat' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {activeModuleMenu} — {selectedToolType} ({selectedModel || 'Semua'})
                    </h2>
                    <p className="text-xs text-slate-500">
                      {activeModuleMenu === 'Master Product'
                        ? 'Khusus untuk User Manual & Service Manual (terpisah dari Spesification Alat).'
                        : 'Materi & lampiran tersimpan permanen dan dapat dibuka kapan saja.'}
                    </p>
                  </div>

                  {isAdmin && (
                    <form
                      onSubmit={handleSaveModuleDoc}
                      className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3 text-xs"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {activeModuleMenu === 'Master Product' ? (
                          <select
                            value={docForm.docCategory}
                            onChange={(e) =>
                              setDocForm({ ...docForm, docCategory: e.target.value })
                            }
                            className="px-3 py-2 rounded-xl border bg-white font-bold"
                          >
                            <option value="User Manual">User Manual</option>
                            <option value="Service Manual">Service Manual</option>
                          </select>
                        ) : (
                          <input
                            type="text"
                            readOnly
                            value={activeModuleMenu || ''}
                            className="px-3 py-2 rounded-xl border bg-slate-100 font-bold text-slate-700"
                          />
                        )}
                        <input
                          type="text"
                          required
                          placeholder={`Judul ${activeModuleMenu}...`}
                          value={docForm.title}
                          onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                          className="px-3 py-2 rounded-xl border bg-white"
                        />
                      </div>

                      <textarea
                        rows={2}
                        placeholder="Deskripsi ringkas..."
                        value={docForm.desc}
                        onChange={(e) => setDocForm({ ...docForm, desc: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border bg-white"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="px-3.5 py-2 rounded-xl border border-rose-200 bg-white font-bold text-[#c8102e] inline-flex items-center gap-1.5 cursor-pointer">
                          <Upload className="w-4 h-4" />
                          <span>
                            {docForm.fileName
                              ? `Terpilih: ${docForm.fileName}`
                              : 'Pilih Dokumen (PDF / PPTX / DOCX / XLSX)'}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,image/*"
                            onChange={handleModuleFilePick}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold"
                        >
                          Simpan Permanen
                        </button>
                      </div>
                      {uploadStatusMsg && (
                        <p className="text-[11px] font-bold text-emerald-700">
                          {uploadStatusMsg}
                        </p>
                      )}
                    </form>
                  )}

                  {activeModuleMenu === 'Master Product' && (
                    <div className="p-4 rounded-2xl border border-rose-200 bg-white space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-[#9e0b24]">
                          Arsip Google Drive DIRUI ({driveItems.length} File)
                        </h3>
                        <button
                          type="button"
                          onClick={() => syncDiruiDrive(searchQuery)}
                          disabled={driveSyncing}
                          className="px-3 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#c8102e] font-extrabold border border-rose-200"
                        >
                          {driveSyncing ? 'Menyinkronkan...' : 'Refresh Drive'}
                        </button>
                      </div>

                      {driveItems.length === 0 ? (
                        <p className="text-slate-500">
                          {driveSyncing
                            ? 'Memuat daftar file dari Google Drive...'
                            : 'Belum ada file ditemukan atau sedang menunggu sinkronisasi.'}
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {driveItems.map((item) => (
                            <div
                              key={item.id}
                              className="p-3 rounded-xl border border-rose-100 bg-rose-50/40 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="font-extrabold text-slate-900 truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Diperbarui:{' '}
                                  {item.updatedAt
                                    ? new Date(item.updatedAt).toLocaleDateString('id-ID')
                                    : '-'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={item.previewUrl || item.viewUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-[#c8102e] font-bold"
                                >
                                  Lihat
                                </a>
                                <a
                                  href={item.downloadUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 rounded-lg bg-[#c8102e] text-white font-bold"
                                >
                                  Unduh
                                </a>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    className={`grid gap-3 text-xs ${
                      isDesktopMode ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
                    }`}
                  >
                    {filteredMenuItems.length === 0 ? (
                      <p className="col-span-full p-4 rounded-2xl bg-rose-50/50 border border-rose-100 text-slate-500 text-center">
                        Belum ada dokumen tersimpan untuk filter ini.
                      </p>
                    ) : (
                      filteredMenuItems.map((docItem) => (
                        <div
                          key={docItem.id}
                          className="p-4 rounded-2xl border border-rose-200 bg-white space-y-2.5 flex flex-col justify-between"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                                {docItem.docCategory || docItem.menu} &bull;{' '}
                                {docItem.instrument || 'DIRUI'}
                              </span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteModuleDoc(docItem.id)}
                                  className="p-1 rounded bg-rose-50 text-[#c8102e]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <h4 className="font-extrabold text-slate-900">{docItem.title}</h4>
                            <p className="text-slate-600">{docItem.desc}</p>
                            {docItem.fileName && (
                              <p className="text-[11px] font-semibold text-slate-500">
                                File: {docItem.fileName}
                              </p>
                            )}
                          </div>
                          <div className="pt-2 border-t border-rose-100 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenFile(docItem.title, docItem.fileName, docItem.fileUrl)
                              }
                              className="flex-1 py-2 px-3 rounded-xl bg-[#c8102e] text-white font-bold inline-flex items-center justify-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" /> Buka Dokumen
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
          </section>
        )}

        {activeNav === 'catalog' && (
          <section className="w-full bg-white/95 rounded-3xl p-5 lg:p-6 shadow-sm border border-rose-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Katalog Alat &amp; Reagen DIRUI
                </h2>
                <p className="text-xs text-slate-500">
                  Foto instrumen &amp; reagen + inquiry langsung ke tim / Aziz Subarkah.
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingToolId(null);
                    setToolForm({
                      group: 'Hematology',
                      model: 'BF-6900',
                      name: '',
                      subtitle: '',
                      throughput: '',
                      reagentName: '',
                      specsSummary: '',
                      priceNote: 'Hubungi Tim / Inquiry',
                      toolPhotoUrl: '',
                      reagentPhotoUrl: '',
                      docName: ''
                    });
                    setShowToolModal(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#c8102e] text-white text-xs font-extrabold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Alat
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {['Semua', ...TOOL_TYPES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatalogCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                    catalogCategoryFilter === cat
                      ? 'bg-[#c8102e] text-white border-[#c8102e]'
                      : 'bg-rose-50/70 text-slate-700 border-rose-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div
              className={`grid gap-4 ${
                isDesktopMode ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
              }`}
            >
              {filteredTools.map((tool) => (
                <div
                  key={tool.id}
                  className="rounded-2xl border border-rose-200 bg-white p-4 space-y-3 flex flex-col justify-between shadow-sm"
                >
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-2 text-center">
                        <img
                          src={tool.toolPhotoUrl || DEFAULT_TOOL_IMG}
                          alt={tool.name}
                          className="h-24 w-full object-contain rounded-lg"
                        />
                        <span className="text-[10px] font-bold text-slate-500">Foto Alat</span>
                      </div>
                      <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-2 text-center">
                        <img
                          src={tool.reagentPhotoUrl || DEFAULT_REAGENT_IMG}
                          alt={tool.reagentName || 'Reagen'}
                          className="h-24 w-full object-contain rounded-lg"
                        />
                        <span className="text-[10px] font-bold text-slate-500">Foto Reagen</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                        {tool.group} &bull; {tool.model || '-'}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500">
                        {tool.throughput}
                      </span>
                    </div>

                    <h3 className="text-sm font-extrabold text-slate-900">{tool.name}</h3>
                    <p className="text-xs text-slate-600">{tool.subtitle}</p>
                    {tool.reagentName && (
                      <p className="text-xs text-slate-700">
                        <strong>Reagen:</strong> {tool.reagentName}
                      </p>
                    )}
                    {tool.specsSummary && (
                      <p className="text-xs text-slate-500">{tool.specsSummary}</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-rose-100 flex flex-wrap items-center gap-2 text-xs">
                    <a
                      href={getWhatsAppUrl(tool)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-center"
                    >
                      WhatsApp Inquiry
                    </a>
                    <a
                      href={getMailtoUrl(tool)}
                      className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#c8102e] font-bold"
                    >
                      Email
                    </a>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingToolId(tool.id);
                          setToolForm({
                            group: tool.group || 'Hematology',
                            model: tool.model || 'BF-6900',
                            name: tool.name || '',
                            subtitle: tool.subtitle || '',
                            throughput: tool.throughput || '',
                            reagentName: tool.reagentName || '',
                            specsSummary: tool.specsSummary || '',
                            priceNote: tool.priceNote || 'Hubungi Tim / Inquiry',
                            toolPhotoUrl: tool.toolPhotoUrl || '',
                            reagentPhotoUrl: tool.reagentPhotoUrl || '',
                            docName: tool.docName || ''
                          });
                          setShowToolModal(true);
                        }}
                        className="p-2 rounded-xl bg-slate-100 text-slate-700"
                        title="Edit Alat"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeNav === 'admin' && (
          <section className="w-full bg-white/95 rounded-3xl p-5 lg:p-6 shadow-sm border border-rose-200 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Panel Kelola &amp; Data DIRUI Assistant
                </h2>
                <p className="text-xs text-slate-500">
                  {isAdmin
                    ? 'Akses penuh Admin (Aziz Subarkah): Kelola data pengguna, riwayat aktivitas, backup & pemulihan.'
                    : 'Mode Viewer: Lihat ringkasan aktivitas & backup data.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportBackup}
                className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[#c8102e] text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export Backup JSON
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAdminSubTab('users_cms')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold ${
                  adminSubTab === 'users_cms'
                    ? 'bg-[#c8102e] text-white'
                    : 'bg-rose-50 text-slate-700'
                }`}
              >
                Pengguna ({usersList.length})
              </button>
              <button
                type="button"
                onClick={() => setAdminSubTab('activity_logs')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold ${
                  adminSubTab === 'activity_logs'
                    ? 'bg-[#c8102e] text-white'
                    : 'bg-rose-50 text-slate-700'
                }`}
              >
                Riwayat Aktivitas ({activityLogs.length})
              </button>
            </div>

            {adminSubTab === 'users_cms' ? (
              <div
                className={`grid gap-3 text-xs ${
                  isDesktopMode ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
                }`}
              >
                {usersList.map((u) => (
                  <div
                    key={u.id}
                    className="p-4 rounded-2xl border border-rose-200 bg-white space-y-1"
                  >
                    <p className="font-extrabold text-slate-900">{u.fullName}</p>
                    <p className="text-[#9e0b24] font-bold">{u.role}</p>
                    <p className="text-slate-600">{u.company}</p>
                    <p className="text-slate-500">{u.city}</p>
                    {isAdmin && u.email && (
                      <p className="text-[11px] text-slate-400">{u.email}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {activityLogs.length === 0 ? (
                  <p className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 text-slate-500">
                    Belum ada aktivitas tercatat.
                  </p>
                ) : (
                  activityLogs.map((act) => (
                    <div
                      key={act.id}
                      className="p-3 rounded-2xl border border-rose-100 bg-white flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-slate-800">{act.detail}</span>
                      <span className="text-[11px] text-slate-500">
                        {act.actor} ({act.role}) &bull; {act.at}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        )}

        {activeNav === 'profile' && (
          <section className="w-full bg-white/95 rounded-3xl p-5 lg:p-6 shadow-sm border border-rose-200 space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-rose-100 text-[#c8102e] font-extrabold text-lg flex items-center justify-center overflow-hidden border-2 border-rose-200 shrink-0">
                {draftAvatar ? (
                  <img
                    src={draftAvatar}
                    alt="Avatar Profil"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-slate-900">{profileDraft.fullName}</h2>
                <p className="text-xs font-bold text-[#9e0b24]">
                  {isAdmin ? profileDraft.role : 'Viewer'} &bull; {profileDraft.company}
                </p>
                <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#c8102e] text-xs font-bold cursor-pointer">
                  <ImageIcon className="w-3.5 h-3.5" /> Ganti Foto Profil
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {profileSavedMsg && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                {profileSavedMsg}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-extrabold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    value={profileDraft.fullName}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, fullName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-extrabold text-slate-700 mb-1">
                    Instansi / Perusahaan
                  </label>
                  <input
                    type="text"
                    value={profileDraft.company}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, company: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-extrabold text-slate-700 mb-1">
                    Wilayah / Kota
                  </label>
                  <select
                    value={profileDraft.city}
                    onChange={(e) => setProfileDraft({ ...profileDraft, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                  >
                    {INDONESIA_REGIONS.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-extrabold text-slate-700 mb-1">No. HP / WA</label>
                  <input
                    type="text"
                    value={profileDraft.phone}
                    onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-extrabold text-slate-700 mb-1">Bio / Catatan</label>
                <textarea
                  rows={2}
                  value={profileDraft.bio}
                  onChange={(e) => setProfileDraft({ ...profileDraft, bio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-xl bg-[#c8102e] text-white font-extrabold"
              >
                {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
              </button>
            </form>
          </section>
        )}
      </main>

      <div className="fixed bottom-20 right-5 z-40">
        <button
          type="button"
          onClick={() => {
            setChatOpen((v) => !v);
            setChatNotifCount(0);
          }}
          className="relative w-14 h-14 rounded-full bg-gradient-to-br from-[#c8102e] to-[#9e0b24] text-white shadow-xl flex items-center justify-center border-2 border-white"
          title="Tanya AI & Tim DIRUI"
        >
          <MessageSquare className="w-6 h-6" />
          {chatNotifCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold flex items-center justify-center">
              {chatNotifCount}
            </span>
          )}
        </button>
      </div>

      {chatOpen && (
        <div className="fixed bottom-36 right-5 z-40 w-[92vw] max-w-md bg-white rounded-3xl shadow-2xl border border-rose-200 overflow-hidden flex flex-col max-h-[70vh]">
          <div className="px-4 py-3 bg-gradient-to-r from-[#9e0b24] to-[#c8102e] text-white flex items-center justify-between">
            <div>
              <p className="text-sm font-extrabold">Tanya AI &amp; Tim DIRUI</p>
              <p className="text-[11px] text-rose-100">
                Asisten Teknis IVD • Aziz Subarkah (Service Manager Dirui)
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setForumSyncTick((t) => t + 1)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
                title="Sinkronkan Chat"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="px-3 py-2 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between gap-2 text-xs">
            <select
              value={forumFilter}
              onChange={(e) => setForumFilter(e.target.value)}
              className="px-2.5 py-1 rounded-xl border border-rose-200 bg-white font-bold text-slate-800"
            >
              <option value="Semua">Semua Kategori</option>
              {TOOL_TYPES.map((tp) => (
                <option key={tp} value={tp}>
                  {tp}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowAskModal(true)}
              className="px-3 py-1.5 rounded-xl bg-[#c8102e] text-white font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Buat Pertanyaan
            </button>
          </div>

          <div className="p-3.5 space-y-3 overflow-y-auto flex-1 text-xs">
            {filteredForum.length === 0 ? (
              <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-100 text-center space-y-2">
                <p className="font-bold text-slate-700">Belum ada diskusi pada sesi ini.</p>
                <p className="text-slate-500">
                  Klik <strong>Buat Pertanyaan</strong> untuk bertanya langsung ke Gemini AI &amp;
                  Tim DIRUI.
                </p>
              </div>
            ) : (
              filteredForum.map((post) => (
                <div
                  key={post.id}
                  className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50/30 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                      {post.category} &bull; {post.instrument}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400">{post.createdLabel}</span>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDeleteForumPost(post.id)}
                          className="text-[#c8102e] hover:underline text-[10px] font-bold"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="font-extrabold text-slate-900">{post.title}</p>
                  {post.body && <p className="text-slate-700 whitespace-pre-line">{post.body}</p>}
                  <p className="text-[11px] text-slate-500">{post.authorLine}</p>

                  {post.aiReply && (
                    <div className="p-2.5 rounded-xl bg-white border border-rose-200 text-slate-800 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#9e0b24]">
                          <Sparkles className="w-3 h-3" /> Gemini AI Assistant
                        </span>
                        <button
                          type="button"
                          onClick={() => handleTriggerAiReply(post)}
                          disabled={aiThinkingId === post.id}
                          className="text-[10px] font-bold text-[#c8102e] hover:underline"
                        >
                          {aiThinkingId === post.id ? 'Memproses...' : 'Analisis Ulang'}
                        </button>
                      </div>
                      <p className="whitespace-pre-line leading-relaxed">{post.aiReply}</p>
                    </div>
                  )}

                  {(post.replies || []).map((rep) => (
                    <div
                      key={rep.id}
                      className="p-2 rounded-xl bg-rose-100/60 text-slate-800 flex items-start justify-between gap-2"
                    >
                      <div>
                        <span className="font-extrabold text-[11px]">{rep.authorName}</span>{' '}
                        <span className="text-[10px] text-slate-500">({rep.createdAt})</span>
                        <p className="mt-0.5">{rep.text}</p>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDeleteReply(post.id, rep.id)}
                          className="text-[10px] font-bold text-[#c8102e] shrink-0"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  ))}

                  <div className="flex items-center gap-1.5 pt-1">
                    <label
                      className="p-2 rounded-xl bg-white border border-rose-200 text-[#c8102e] cursor-pointer"
                      title="Lampirkan file/foto"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        multiple
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          const loaded = await Promise.all(files.map(readFileAsAttachment));
                          setReplyAttachments((prev) => ({
                            ...prev,
                            [post.id]: [...(prev[post.id] || []), ...loaded]
                          }));
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={replyDrafts[post.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSendReply(post.id);
                        }
                      }}
                      placeholder="Tulis balasan..."
                      className="flex-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(post.id)}
                      className="p-2 rounded-xl bg-[#c8102e] text-white"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {showAskModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateQuestion}
            className="w-full max-w-md bg-white rounded-3xl p-5 shadow-xl border border-rose-200 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                Buat Pertanyaan Teknis / Klinis
              </h3>
              <button
                type="button"
                onClick={() => setShowAskModal(false)}
                className="p-1 rounded-lg bg-rose-50 text-[#c8102e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={askCategory}
                onChange={(e) => setAskCategory(e.target.value)}
                className="px-3 py-2 rounded-xl border bg-white font-bold"
              >
                {TOOL_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={askInstrument}
                onChange={(e) => setAskInstrument(e.target.value)}
                placeholder="Model Alat (misal: BF-6900)"
                className="px-3 py-2 rounded-xl border"
              />
            </div>

            <input
              type="text"
              required
              value={askTitle}
              onChange={(e) => setAskTitle(e.target.value)}
              placeholder="Ringkasan pertanyaan atau kode error..."
              className="w-full px-3 py-2 rounded-xl border font-bold"
            />

            <textarea
              rows={3}
              value={askBody}
              onChange={(e) => setAskBody(e.target.value)}
              placeholder="Detail gejala, hasil QC/kalibrasi, atau langkah yang sudah dicoba..."
              className="w-full px-3 py-2 rounded-xl border"
            />

            <div className="flex items-center justify-between gap-2">
              <label className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-[#c8102e] font-bold inline-flex items-center gap-1 cursor-pointer">
                <Paperclip className="w-3.5 h-3.5" />
                <span>Lampiran ({askAttachments.length})</span>
                <input
                  type="file"
                  multiple
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    const loaded = await Promise.all(files.map(readFileAsAttachment));
                    setAskAttachments((prev) => [...prev, ...loaded]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                disabled={creatingQuestion}
                className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-extrabold"
              >
                {creatingQuestion ? 'Mengirim...' : 'Kirim Pertanyaan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showToolModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!requireAdmin()) return;
              if (!toolForm.name.trim()) return;
              const id = editingToolId || `mp-${Date.now()}`;
              const item = { id, ...toolForm, name: toolForm.name.trim() };
              setTools((prev) =>
                editingToolId
                  ? prev.map((x) => (x.id === editingToolId ? item : x))
                  : [item, ...prev]
              );
              recordAdminActivity(
                `${editingToolId ? 'Edit' : 'Tambah'} katalog: ${item.name}`
              );
              setShowToolModal(false);
              setDoc(doc(db, 'portal_tools', id), item, { merge: true }).catch(() => {});
            }}
            className="w-full max-w-lg bg-white rounded-3xl p-5 shadow-xl border border-rose-200 space-y-3 text-xs max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingToolId ? 'Edit Alat / Reagen' : 'Tambah Alat / Reagen Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowToolModal(false)}
                className="p-1 rounded-lg bg-rose-50 text-[#c8102e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={toolForm.group}
                onChange={(e) => setToolForm({ ...toolForm, group: e.target.value })}
                className="px-3 py-2 rounded-xl border bg-white font-bold"
              >
                {TOOL_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Model (misal: BF-6900)"
                value={toolForm.model}
                onChange={(e) => setToolForm({ ...toolForm, model: e.target.value })}
                className="px-3 py-2 rounded-xl border"
              />
            </div>

            <input
              type="text"
              required
              placeholder="Nama Produk / Analyzer"
              value={toolForm.name}
              onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border font-bold"
            />
            <input
              type="text"
              placeholder="Subjudul / Fungsi Utama"
              value={toolForm.subtitle}
              onChange={(e) => setToolForm({ ...toolForm, subtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border"
            />
            <input
              type="text"
              placeholder="Throughput / Kapasitas"
              value={toolForm.throughput}
              onChange={(e) => setToolForm({ ...toolForm, throughput: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border"
            />
            <input
              type="text"
              placeholder="Nama Reagen / Consumable"
              value={toolForm.reagentName}
              onChange={(e) => setToolForm({ ...toolForm, reagentName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border"
            />
            <textarea
              rows={2}
              placeholder="Ringkasan Spesifikasi"
              value={toolForm.specsSummary}
              onChange={(e) => setToolForm({ ...toolForm, specsSummary: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowToolModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-extrabold"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {reviewingAttempt && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleFinalizeEssayReview}
            className="w-full max-w-lg bg-white rounded-3xl p-5 shadow-xl border border-rose-200 space-y-3.5 text-xs max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-rose-100 pb-2.5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Koreksi Jawaban Essay — {reviewingAttempt.participantName}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {reviewingAttempt.quizTitle} &bull; Batas Lulus:{' '}
                  {reviewingAttempt.passingGrade || 80}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingAttempt(null)}
                className="p-1 rounded-lg bg-rose-50 text-[#c8102e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {(reviewingAttempt.reviewItems || [])
                .filter((it) => it.type === 'essay')
                .map((es) => (
                  <div
                    key={es.id}
                    className="p-3 rounded-2xl bg-rose-50/50 border border-rose-200 space-y-1.5"
                  >
                    <p className="font-extrabold text-slate-900">
                      Soal #{es.number}: {es.question}
                    </p>
                    <p className="p-2.5 rounded-xl bg-white border border-rose-100 text-slate-800 whitespace-pre-line">
                      <strong>Jawaban Peserta:</strong> {es.selectedText}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      <strong>Acuan Pembahasan:</strong> {es.explanation}
                    </p>
                  </div>
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 items-center">
              <div>
                <label className="block font-extrabold text-slate-700 mb-1">
                  Nilai Essay (0 - 100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={essayScoreDraft}
                  onChange={(e) => setEssayScoreDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border font-bold"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-extrabold text-slate-700 mb-1">
                  Catatan Koreksi Service Manager
                </label>
                <input
                  type="text"
                  placeholder="Catatan evaluasi teknis untuk peserta..."
                  value={essayFeedbackDraft}
                  onChange={(e) => setEssayFeedbackDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReviewingAttempt(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-extrabold"
              >
                Finalisasi Nilai &amp; Status
              </button>
            </div>
          </form>
        </div>
      )}

      {earnedCertificate && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border-4 border-rose-200 space-y-4 text-center">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                SERTIFIKAT KOMPETENSI DIRUI
              </span>
              <button
                type="button"
                onClick={() => setEarnedCertificate(null)}
                className="p-1 rounded-lg bg-rose-50 text-[#c8102e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-500">
                No. Sertifikat: {earnedCertificate.certNo}
              </p>
              <h3 className="text-xl font-extrabold text-[#9e0b24]">
                {earnedCertificate.recipientName}
              </h3>
              <p className="text-xs font-bold text-slate-700">
                {earnedCertificate.recipientRole} &bull; {earnedCertificate.company} (
                {earnedCertificate.city})
              </p>
              <p className="text-xs text-slate-600 pt-2">
                Telah menyelesaikan evaluasi <strong>{earnedCertificate.quizTitle}</strong> (
                {earnedCertificate.periodLabel}) dengan skor{' '}
                <strong>{earnedCertificate.score}%</strong>.
              </p>
            </div>

            <div className="pt-3 border-t border-rose-100 flex items-center justify-between text-xs">
              <div className="text-left">
                <p className="text-[11px] text-slate-500">Tanggal Terbit</p>
                <p className="font-bold text-slate-800">{earnedCertificate.issuedDate}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-slate-500">{earnedCertificate.issuerTitle}</p>
                <p className="font-extrabold text-slate-900">{earnedCertificate.issuerName}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl p-5 shadow-2xl border border-rose-200 space-y-3 text-xs max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-rose-100 pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">{previewDoc.title}</h3>
                <p className="text-[11px] text-slate-500">{previewDoc.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1 rounded-lg bg-rose-50 text-[#c8102e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewDoc.infoOnly ? (
              <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-100 text-slate-700 space-y-2">
                <p className="font-bold">
                  Dokumen referensi tercatat: {previewDoc.fileName || previewDoc.title}.
                </p>
                <p className="text-slate-500">
                  Jika Anda memiliki file terbaru, admin dapat mengunggahnya langsung pada menu
                  terkait.
                </p>
              </div>
            ) : previewDoc.fileUrl?.startsWith('data:image/') ? (
              <img
                src={previewDoc.fileUrl}
                alt={previewDoc.title}
                className="w-full max-h-[60vh] object-contain rounded-xl border"
              />
            ) : (
              <iframe
                src={previewDoc.fileUrl}
                title={previewDoc.title}
                className="w-full h-[60vh] rounded-xl border"
              />
            )}
          </div>
        </div>
      )}

      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAuthSubmit}
            className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-xl border border-rose-200 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {authMode === 'login' ? 'Masuk DIRUI Assistant' : 'Daftar Akun Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="p-1 rounded-lg bg-rose-50 text-[#c8102e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {authMsg && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                {authMsg}
              </div>
            )}

            {authMode === 'register' && (
              <>
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border"
                />
                <input
                  type="text"
                  placeholder="Instansi / Perusahaan"
                  value={regCompany}
                  onChange={(e) => setRegCompany(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border"
                />
                <select
                  value={regCity}
                  onChange={(e) => setRegCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border bg-white font-semibold"
                >
                  {INDONESIA_REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
                <select
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border bg-white font-bold"
                >
                  <option value="Teknisi">Teknisi</option>
                  <option value="ATLM">ATLM</option>
                  <option value="Distributor Partner">Distributor Partner</option>
                </select>
              </>
            )}

            <input
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border"
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-extrabold"
            >
              {authMode === 'login' ? 'Masuk' : 'Daftar'}
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthMsg('');
                setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
              }}
              className="w-full text-center font-bold text-[#c8102e] hover:underline"
            >
              {authMode === 'login'
                ? 'Belum punya akun? Daftar di sini'
                : 'Sudah punya akun? Masuk'}
            </button>
          </form>
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-rose-200 px-2 py-1.5">
        <div
          className={`w-full mx-auto grid grid-cols-4 gap-1 ${
            isDesktopMode ? 'max-w-3xl' : 'max-w-md'
          }`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-2xl text-[11px] font-extrabold transition ${
                  active ? 'bg-rose-100 text-[#c8102e]' : 'text-slate-600 hover:bg-rose-50/70'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <DiruiAssistantApp />
    </AppErrorBoundary>
  );
}
