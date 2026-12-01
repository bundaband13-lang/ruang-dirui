import React, { useState, useEffect } from 'react';
import {
  Search, Share2, Check, Plus, Trash2, Edit3, Upload,
  User, LogOut, MapPin, ShieldCheck, MessageSquare,
  Home, FlaskConical, FolderOpen, X, Send, GraduationCap,
  FileText, Presentation, LayoutGrid, Calendar, Image as ImageIcon,
  Clock, PlayCircle, Video, ArrowLeft, Download, Sparkles,
  Paperclip, ChevronRight, SlidersHorizontal, RefreshCw, Gauge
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

const LOGO_KEY = 'dirui_assistant_custom_logo_v2';
const LANG_KEY = 'dirui_assistant_lang_v2';
const LOCAL_USERS_KEY = 'dirui_assistant_local_users_v1';
const LOCAL_VIDEOS_KEY = 'dirui_assistant_local_videos_v1';
const LOCAL_FORUM_KEY = 'dirui_assistant_local_forum_v1';
const LOCAL_QC_CAL_KEY = 'dirui_assistant_qc_cal_v1';
const FORUM_CHANNEL_NAME = 'dirui_forum_sync_v1';

const QC_CAL_CATEGORIES = [
  'Hematology',
  'Chemistry',
  'Urine',
  'Immunology',
  'Hemostatis',
  'Other'
];

const INITIAL_QC_CAL = [
  {
    id: 'qcc-1',
    recordType: 'QC',
    category: 'Hematology',
    instrument: 'BCC-3900',
    parameter: 'WBC / HGB / PLT (Level 2)',
    value: '7.42 / 14.1 / 245',
    unit: '10^9/L | g/dL | 10^9/L',
    targetRange: '6.50 - 8.20 | 13.5 - 15.0 | 210 - 280',
    lotNumber: 'LOT-HEM-2026A',
    effectiveDate: '2026-12-01',
    expiryDate: '2027-06-30',
    isLatest: true,
    fileName: '',
    fileUrl: '',
    fileSizeKb: 0,
    status: 'In Range',
    notes: 'QC harian pagi sebelum running sampel rutin.',
    recordedBy: 'Aziz Subarkah',
    createdAt: '2026-12-01'
  },
  {
    id: 'qcc-2',
    recordType: 'Calibrator',
    category: 'Urine',
    instrument: 'FUS-3000P',
    parameter: 'Focus & Strip Standard Calibration',
    value: 'Pass / Valid',
    unit: 'Index',
    targetRange: 'Pass',
    lotNumber: 'LOT-URI-CAL09',
    effectiveDate: '2026-12-01',
    expiryDate: '2027-06-30',
    isLatest: true,
    fileName: '',
    fileUrl: '',
    fileSizeKb: 0,
    status: 'Valid',
    notes: 'Kalibrasi standar strip & fokus sedimen selesai.',
    recordedBy: 'Aziz Subarkah',
    createdAt: '2026-12-01'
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
    serviceManagerLabel: 'Service Manager',
    cloudSync: 'Cloud Sync Aktif',
    publicMode: 'Mode Terbuka',
    searchPlaceholder: 'Cari alat, spesifikasi, artikel, video, atau berita DIRUI...',
    mainMenuTitle: 'LAYANAN UTAMA DIRUI ASSISTANT',
    manageLink: 'Kelola Konten',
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
      forum: 'Tanya Jawab',
      admin: 'Kelola',
      profile: 'Profil'
    },
    videoTitle: 'Pusat Video Teknis DIRUI',
    videoSub: 'Upload & unduh file video instalasi serta troubleshooting',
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
    publicMode: 'Open Mode',
    searchPlaceholder: 'Search instruments, specs, articles, videos, or DIRUI news...',
    mainMenuTitle: 'MAIN SERVICES • DIRUI ASSISTANT',
    manageLink: 'Manage Content',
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
      forum: 'Q&A Forum',
      admin: 'Manage',
      profile: 'Profile'
    },
    videoTitle: 'DIRUI Technical Video Hub',
    videoSub: 'Upload & download installation and troubleshooting video files',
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
    publicMode: '开放模式',
    searchPlaceholder: '搜索仪器、规格、临床文章、视频或迪瑞新闻...',
    mainMenuTitle: 'DIRUI ASSISTANT 核心服务',
    manageLink: '内容管理',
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
      forum: '问答论坛',
      admin: '管理',
      profile: '个人资料'
    },
    videoTitle: 'DIRUI 技术视频中心',
    videoSub: '上传与下载安装及故障排查视频文件',
    tabInstallVid: '安装视频',
    tabTroubleshootVid: '故障排查视频'
  }
};

const GUEST_PROFILE = {
  fullName: 'Partner / Tamu',
  role: 'User Other',
  company: 'PT DIRUI Indonesia',
  city: 'DKI Jakarta - Jakarta Timur (Cakung)',
  phone: '',
  bio: 'Akses katalog instrumen DIRUI, video teknis, jadwal aplikasi, dan forum tanya jawab AI.',
  photoUrl: '',
  photoUpdatedAt: 0,
  email: ''
};

const MANAGER_PROFILE = {
  fullName: 'Aziz Subarkah',
  role: 'Service Manager',
  company: 'PT DIRUI Indonesia',
  city: 'DKI Jakarta - Jakarta Timur (Cakung)',
  phone: '+62 812-0000-0001',
  bio: 'Service Manager & Administrator DIRUI Assistant.',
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

const INITIAL_USERS = [
  { id: 'u-1', fullName: 'Aziz Subarkah', role: 'Service Manager', company: 'PT DIRUI Indonesia', city: 'DKI Jakarta - Jakarta Timur (Cakung)' },
  { id: 'u-2', fullName: 'Budi Santoso', role: 'Teknisi', company: 'PT Medika Nusantara', city: 'Jawa Barat - Bandung' },
  { id: 'u-3', fullName: 'Rina Marlina', role: 'ATLM', company: 'RSUD Wilayah Timur', city: 'Sulawesi Selatan - Makassar' },
  { id: 'u-4', fullName: 'Hendro Wijaya', role: 'Distributor Partner', company: 'PT Mitra Diagnostik', city: 'Jawa Timur - Surabaya' }
];

const INITIAL_FORUM = [
  {
    id: 'fp-1',
    createdAtMs: 1735689600000,
    createdLabel: '08:00',
    instrument: 'FUS-3000P',
    category: 'Urinalysis',
    location: 'Jawa Barat - Bandung',
    title: 'FUS-3000P muncul peringatan E-312 saat running kontrol pagi, solusinya?',
    body: 'Unit FUS-3000P muncul E-312 setelah ganti Sheath Fluid.',
    authorLine: 'Oleh: Budi Santoso (Teknisi)',
    attachments: [],
    aiReply: 'Untuk peringatan E-312 pada FUS-3000P setelah penggantian Sheath Fluid: (1) pastikan botol Sheath Fluid terpasang rapat dan selang tidak terjepit/terlipat, (2) jalankan menu Maintenance -> Debubble sebanyak 2 siklus, (3) tunggu ±3 menit hingga gelembung mikro mereda, lalu jalankan Focus Calibration dan cek ulang kontrol.',
    syncStatus: 'Tersinkron Cloud',
    replies: [
      {
        id: 'rep-1',
        authorName: 'Aziz Subarkah',
        authorRole: 'Service Manager',
        text: 'Konfirmasi langkah AI tepat. Pastikan juga level cairan dan priming jalur berjalan normal sebelum running sampel rutin.',
        attachments: [],
        createdAt: '08:15'
      }
    ]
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
    fileName: 'Instalasi_FUS3000P_Panduan.mp4',
    videoUrl: '',
    summary: 'Cek grounding & jalur drainase, pasang Sheath Fluid & reagen, jalankan initial check dan focus calibration.'
  },
  {
    id: 'vid-inst-2',
    type: 'installation',
    instrument: 'BCC-3900',
    title: 'Unboxing, Penempatan & Setup Awal BCC-3900',
    duration: '05:30',
    fileName: 'Setup_BCC3900_Panduan.mp4',
    videoUrl: '',
    summary: 'Pastikan meja rata & suhu ruang stabil, hubungkan reagen hematologi, priming jalur, dan uji background.'
  },
  {
    id: 'vid-ts-1',
    type: 'troubleshooting',
    instrument: 'FUS-3000P',
    title: 'Penanganan Peringatan E-312 & Prosedur Debubble',
    duration: '04:20',
    fileName: 'Troubleshooting_FUS3000P_E312.mp4',
    videoUrl: '',
    summary: 'Periksa kondisi Sheath Fluid & selang, jalankan Debubble 2x di Maintenance, tunggu 3 menit, lalu cek ulang.'
  },
  {
    id: 'vid-ts-2',
    type: 'troubleshooting',
    instrument: 'CS-600B / CS-1200',
    title: 'Pengecekan Optik, Probe & Pembersihan Jalur Kimia Klinik',
    duration: '05:50',
    fileName: 'Troubleshooting_CS600B_Optik.mp4',
    videoUrl: '',
    summary: 'Lakukan wash cycle terjadwal, periksa kebersihan sample/reagent probe, dan verifikasi blank/kalibrasi.'
  }
];

async function askGeminiAssistant({ title, body, instrument, category, attachments = [] }) {
  const apiKey =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) ||
    (typeof process !== 'undefined' && process.env?.REACT_APP_GEMINI_API_KEY) ||
    '';

  const attachmentNames = attachments.map((a) => `${a.name} (${a.kind})`).join(', ');
  const promptText = `Anda adalah Asisten Teknis IVD DIRUI Assistant yang membantu Service Manager (Aziz Subarkah), Teknisi, ATLM, dan Distributor Partner di Indonesia.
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
        if (att.kind === 'image' && typeof att.dataUrl === 'string' && att.dataUrl.startsWith('data:image/')) {
          const [meta, base64Data] = att.dataUrl.split(',');
          const mimeType = meta.match(/data:(.*?);base64/)?.[1] || 'image/jpeg';
          if (base64Data) {
            parts.push({ inlineData: { mimeType, data: base64Data } });
          }
        }
      });

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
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
    return `Analisis awal (${instrument}): Cek sambungan Sheath Fluid & selang aliran, jalankan Debubble 2x dari menu Maintenance, tunggu 3 menit, lalu jalankan ulang Focus Calibration dan kontrol harian sebelum konfirmasi lanjutan dengan Service Manager (Aziz Subarkah).`;
  }
  if (combined.includes('kalibrasi') || combined.includes('qc') || combined.includes('kontrol')) {
    return `Saran pemeriksaan (${instrument}): Pastikan suhu reagen & ruang stabil, lot reagen/kontrol sesuai masa berlaku, jalankan wash/prime jalur, lalu ulangi QC sesuai SOP laboratorium.`;
  }
  return `Respons otomatis Gemini AI (${instrument} • ${category}): Catat pesan error/gejala lengkap, cek status reagen/fluida, daya/grounding, serta lampirkan foto layar atau dokumen log bila ada agar tim teknis & Aziz Subarkah dapat memberi tindak lanjut cepat.`;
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
        <Clock className="w-3.5 h-3.5 text-pink-200 shrink-0" />
        <span className="text-rose-100">{dateStr}</span>
        <span className="font-mono font-extrabold tracking-wider tabular-nums bg-white/15 px-2 py-0.5 rounded-full">
          {timeStr} WIB
        </span>
      </div>
    );
  }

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
  const [activeModuleMenu, setActiveModuleMenu] = useState(null);
  const [adminSubTab, setAdminSubTab] = useState('video_cms');
  const [forumFilter, setForumFilter] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regCompany, setRegCompany] = useState('PT DIRUI Indonesia');
  const [regCity, setRegCity] = useState(INDONESIA_REGIONS[10]);
  const [regRole, setRegRole] = useState('Teknisi');
  const [authMsg, setAuthMsg] = useState('');

  const [tools, setTools] = useState(INITIAL_TOOLS);
  const [usersList, setUsersList] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_USERS;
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
  const [videoTab, setVideoTab] = useState('installation');
  const [videoForm, setVideoForm] = useState({
    type: 'installation',
    instrument: 'FUS-3000P',
    title: '',
    duration: '05:00',
    fileName: '',
    videoUrl: '',
    summary: ''
  });
  const [editingVideoId, setEditingVideoId] = useState(null);
  const [videoStatusMsg, setVideoStatusMsg] = useState('');

  const [qcCalRecords, setQcCalRecords] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_QC_CAL_KEY) || '[]');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_QC_CAL;
    } catch {
      return INITIAL_QC_CAL;
    }
  });
  const [qcCalCategoryFilter, setQcCalCategoryFilter] = useState('Semua');
  const [qcCalTypeFilter, setQcCalTypeFilter] = useState('Semua');
  const [qcCalForm, setQcCalForm] = useState({
    recordType: 'QC',
    category: 'Hematology',
    instrument: 'BCC-3900',
    parameter: '',
    value: '',
    unit: '',
    targetRange: '',
    lotNumber: '',
    status: 'In Range',
    notes: ''
  });
  const [qcCalMsg, setQcCalMsg] = useState('');
  const [qcInsertFile, setQcInsertFile] = useState({
    fileName: '',
    fileUrl: '',
    fileSizeKb: 0,
    effectiveDate: new Date().toISOString().slice(0, 10),
    expiryDate: '',
    isLatest: true
  });

  const handleQcInsertFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setQcInsertFile((prev) => ({
        ...prev,
        fileName: file.name,
        fileUrl: String(reader.result || ''),
        fileSizeKb: Math.max(1, Math.round(file.size / 1024))
      }));
    };
    reader.readAsDataURL(file);
  };

  const [showToolModal, setShowToolModal] = useState(false);
  const [editingToolId, setEditingToolId] = useState(null);
  const [toolForm, setToolForm] = useState({ group: 'HEMATOLOGY', name: '', subtitle: '', throughput: '', docName: '' });

  const [showAskModal, setShowAskModal] = useState(false);
  const [askTitle, setAskTitle] = useState('');
  const [askBody, setAskBody] = useState('');
  const [askInstrument, setAskInstrument] = useState('FUS-3000P');
  const [askCategory, setAskCategory] = useState('Urinalysis');
  const [askAttachments, setAskAttachments] = useState([]);

  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyAttachments, setReplyAttachments] = useState({});

  const [moduleDocs, setModuleDocs] = useState(INITIAL_MODULE_DOCS);
  const [editingModuleId, setEditingModuleId] = useState(null);
  const [moduleForm, setModuleForm] = useState({
    menu: 'Spesification Alat',
    title: '',
    instrument: '',
    desc: '',
    fileName: '',
    fileUrl: ''
  });

  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    facility: '',
    city: INDONESIA_REGIONS[15],
    instrument: 'FUS-3000P',
    serviceType: 'Training Operator',
    preferredDate: ''
  });
  const [bookingList, setBookingList] = useState([
    {
      id: 'bk-1',
      facility: 'Labkesda / RS Partner',
      city: 'Jawa Barat - Bekasi',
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
      setAuthMsg('Hanya Aziz Subarkah (Service Manager) yang dapat mengelola/mengunggah konten.');
      return false;
    }
    return true;
  };

  useEffect(() => {
    try { localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(usersList)); } catch {}
  }, [usersList]);

  useEffect(() => {
    try { localStorage.setItem(LOCAL_VIDEOS_KEY, JSON.stringify(videoGuides)); } catch {}
  }, [videoGuides]);

  useEffect(() => {
    try { localStorage.setItem(LOCAL_FORUM_KEY, JSON.stringify(forumPosts)); } catch {}
  }, [forumPosts]);

  useEffect(() => {
    try { localStorage.setItem(LOCAL_QC_CAL_KEY, JSON.stringify(qcCalRecords)); } catch {}
  }, [qcCalRecords]);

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
      unsubs.push(onSnapshot(collection(db, 'users'), (s) => {
        if (!s.empty) {
          const cloudUsers = s.docs.map((d) => ({ id: d.id, ...d.data() }));
          setUsersList((prev) => {
            const byId = new Map(prev.map((u) => [u.id, u]));
            cloudUsers.forEach((cu) => byId.set(cu.id, { ...byId.get(cu.id), ...cu }));
            return Array.from(byId.values());
          });
        }
      }));
      unsubs.push(onSnapshot(collection(db, 'portal_forum'), (s) => {
        if (!s.empty) {
          const cloudPosts = s.docs
            .map((d) => ({ id: d.id, ...d.data(), syncStatus: 'Tersinkron Cloud' }))
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          setForumPosts(cloudPosts);
        }
      }));
      unsubs.push(onSnapshot(collection(db, 'portal_modules'), (s) => { if (!s.empty) setModuleDocs(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'portal_bookings'), (s) => { if (!s.empty) setBookingList(s.docs.map((d) => ({ id: d.id, ...d.data() }))); }));
      unsubs.push(onSnapshot(collection(db, 'portal_qc_calibrator'), (s) => {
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
      }));
      unsubs.push(onSnapshot(collection(db, 'portal_video_guides'), (s) => {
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
      }));
    } catch {}
    return () => unsubs.forEach((u) => u());
  }, [forumSyncTick]);

  const readFileAsAttachment = async (file) => {
    if (file.type.startsWith('image/')) {
      const dataUrl = await compressPhoto(file, 640, 0.72);
      return {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        kind: 'image',
        mimeType: 'image/jpeg',
        sizeKb: Math.max(1, Math.round(dataUrl.length * 0.75 / 1024)),
        dataUrl
      };
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file lampiran.'));
      reader.onload = () => {
        resolve({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          kind: 'file',
          mimeType: file.type || 'application/octet-stream',
          sizeKb: Math.max(1, Math.round(file.size / 1024)),
          dataUrl: String(reader.result || '')
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const prepareCloudAttachments = (atts = []) =>
    atts.map((a) => ({
      id: a.id,
      name: a.name,
      kind: a.kind,
      sizeKb: a.sizeKb,
      dataUrl: a.dataUrl && a.dataUrl.length < 220000 ? a.dataUrl : ''
    }));

  const handleVideoFileUpload = (e) => {
    if (!requireAdmin()) {
      e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const usableSrc = file.size <= 18 * 1024 * 1024 && dataUrl.startsWith('data:') ? dataUrl : objectUrl;
      setVideoForm((prev) => ({
        ...prev,
        fileName: file.name,
        videoUrl: usableSrc
      }));
      setVideoStatusMsg(`File "${file.name}" siap diunggah & diunduh user.`);
    };
    reader.readAsDataURL(file);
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
      fileName: videoForm.fileName.trim() || `${videoForm.title.trim().replace(/\s+/g, '_')}.mp4`,
      videoUrl: videoForm.videoUrl || '',
      summary: videoForm.summary.trim()
    };
    setVideoGuides((prev) =>
      editingVideoId ? prev.map((v) => (v.id === id ? payload : v)) : [payload, ...prev]
    );
    const firestorePayload = {
      ...payload,
      videoUrl: payload.videoUrl.startsWith('data:') && payload.videoUrl.length > 750000 ? '' : payload.videoUrl
    };
    setDoc(doc(db, 'portal_video_guides', id), firestorePayload, { merge: true }).catch(() => {});
    setEditingVideoId(null);
    setVideoForm({
      type: videoTab,
      instrument: 'FUS-3000P',
      title: '',
      duration: '05:00',
      fileName: '',
      videoUrl: '',
      summary: ''
    });
    setVideoStatusMsg('Panduan video berhasil disimpan.');
  };

  const handleSaveQcCal = async (e) => {
    e.preventDefault();
    if (
      !qcCalForm.instrument.trim() ||
      (!qcCalForm.parameter.trim() && !qcCalForm.value.trim() && !qcInsertFile.fileName)
    ) {
      return;
    }

    const id = `qcc-${Date.now()}`;
    const markLatest = Boolean(qcInsertFile.isLatest);
    const entry = {
      id,
      recordType: qcCalForm.recordType,
      category: qcCalForm.category,
      instrument: qcCalForm.instrument.trim(),
      parameter: qcCalForm.parameter.trim() || `${qcCalForm.recordType} Kit Insert`,
      value: qcCalForm.value.trim() || (qcInsertFile.fileName ? 'Kit Insert File' : '-'),
      unit: qcCalForm.unit.trim(),
      targetRange: qcCalForm.targetRange.trim(),
      lotNumber: qcCalForm.lotNumber.trim(),
      effectiveDate: qcInsertFile.effectiveDate || new Date().toISOString().slice(0, 10),
      expiryDate: qcInsertFile.expiryDate || '',
      isLatest: markLatest,
      fileName: qcInsertFile.fileName || '',
      fileUrl: qcInsertFile.fileUrl || '',
      fileSizeKb: qcInsertFile.fileSizeKb || 0,
      status: qcCalForm.status,
      notes: qcCalForm.notes.trim(),
      recordedBy: userProfile.fullName || 'User DIRUI',
      createdAt: new Date().toISOString().slice(0, 10)
    };

    const nextRecords = [
      entry,
      ...qcCalRecords.map((item) => {
        const sameGroup =
          markLatest &&
          item.recordType === entry.recordType &&
          item.category === entry.category &&
          item.instrument.toLowerCase() === entry.instrument.toLowerCase();
        return sameGroup ? { ...item, isLatest: false } : item;
      })
    ];

    setQcCalRecords(nextRecords);
    setQcCalForm((prev) => ({
      ...prev,
      parameter: '',
      value: '',
      targetRange: '',
      lotNumber: '',
      notes: ''
    }));
    setQcInsertFile((prev) => ({
      ...prev,
      fileName: '',
      fileUrl: '',
      fileSizeKb: 0,
      expiryDate: '',
      isLatest: true
    }));

    const firestoreEntry = {
      ...entry,
      fileUrl: entry.fileUrl && entry.fileUrl.length > 750000 ? '' : entry.fileUrl
    };

    try {
      await setDoc(doc(db, 'portal_qc_calibrator', id), firestoreEntry);
      setQcCalMsg(`Insert kit ${entry.recordType} (${entry.category}) tersimpan & tersinkron.`);
    } catch {
      setQcCalMsg(`Insert kit ${entry.recordType} (${entry.category}) tersimpan di perangkat.`);
    }
    setTimeout(() => setQcCalMsg(''), 3500);
  };

  const handleDeleteQcCal = async (id) => {
    if (!requireAdmin()) return;
    setQcCalRecords((prev) => prev.filter((item) => item.id !== id));
    deleteDoc(doc(db, 'portal_qc_calibrator', id)).catch(() => {});
  };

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

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    if (!askTitle.trim()) return;
    setCreatingQuestion(true);

    const nowMs = Date.now();
    const postId = `fp-${nowMs}`;
    const attachmentsSnapshot = [...askAttachments];

    const post = {
      id: postId,
      createdAtMs: nowMs,
      createdLabel: new Date(nowMs).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      instrument: askInstrument.trim() || 'DIRUI',
      category: askCategory,
      location: userProfile.city || INDONESIA_REGIONS[10],
      title: askTitle.trim(),
      body: askBody.trim(),
      authorLine: `Oleh: ${userProfile.fullName} (${userProfile.role})`,
      attachments: attachmentsSnapshot,
      aiReply: 'Gemini AI sedang menganalisis pertanyaan Anda...',
      replies: [],
      syncStatus: 'Menyimpan...'
    };

    setForumPosts((prev) => {
      const next = [post, ...prev];
      broadcastForum(next);
      return next;
    });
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
      authorLine: post.authorLine,
      attachments: prepareCloudAttachments(attachmentsSnapshot),
      aiReply: aiAnswer,
      replies: []
    };

    let syncLabel = 'Tersinkron Cloud';
    try {
      await setDoc(doc(db, 'portal_forum', postId), firestorePost);
    } catch {
      syncLabel = 'Lokal (Cek Rules Firestore)';
    }

    setForumPosts((prev) => {
      const next = prev.map((item) =>
        item.id === postId ? { ...item, aiReply: aiAnswer, syncStatus: syncLabel } : item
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
      const next = prev.map((item) => (item.id === post.id ? { ...item, aiReply: answer } : item));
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

    const newReply = {
      id: `rep-${Date.now()}`,
      authorName: currentUser ? userProfile.fullName : GUEST_PROFILE.fullName,
      authorRole: currentUser ? userProfile.role : GUEST_PROFILE.role,
      text: text || `Mengirim lampiran (${atts.length} file)`,
      attachments: prepareCloudAttachments(atts),
      createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };

    const target = forumPosts.find((p) => p.id === postId);
    const nextReplies = [...(target?.replies || []), newReply];

    setForumPosts((prev) => {
      const next = prev.map((p) => (p.id === postId ? { ...p, replies: nextReplies } : p));
      broadcastForum(next);
      return next;
    });
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    setReplyAttachments((prev) => ({ ...prev, [postId]: [] }));

    try {
      await updateDoc(doc(db, 'portal_forum', postId), { replies: nextReplies });
      setForumPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, syncStatus: 'Tersinkron Cloud' } : p))
      );
    } catch {
      setForumPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, syncStatus: 'Lokal (Cek Rules Firestore)' } : p))
      );
    }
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
      : (profileDraft.role || 'Teknisi');

    const payload = {
      ...profileDraft,
      role: safeRole,
      photoUpdatedAt: stamp,
      email: currentUser?.email || profileDraft.email || ''
    };
    setUserProfile((prev) => ({ ...prev, ...payload }));
    setProfileDraft(payload);

    if (currentUser) {
      setUsersList((prev) => {
        const exists = prev.some((u) => u.id === currentUser.uid);
        const entry = { id: currentUser.uid, ...payload };
        return exists ? prev.map((u) => (u.id === currentUser.uid ? entry : u)) : [entry, ...prev];
      });
      try {
        await setDoc(doc(db, 'users', currentUser.uid), payload, { merge: true });
        setProfileSavedMsg('Perubahan profil & foto berhasil disimpan.');
      } catch (err) {
        setProfileSavedMsg(`Profil diperbarui di perangkat: ${err.message}`);
      }
    } else {
      setProfileSavedMsg('Perubahan profil diperbarui di sesi ini.');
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
    const safeRole = isOwner
      ? 'Service Manager'
      : regRole === 'Service Manager'
      ? 'Teknisi'
      : regRole;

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

  const openMenuScreen = (menuLabel) => {
    setActiveModuleMenu(menuLabel);
    setModuleForm((prev) => ({ ...prev, menu: menuLabel }));
    setActiveNav('module_page');
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredTools = tools.filter(
    (item) =>
      !q ||
      item.name?.toLowerCase().includes(q) ||
      item.subtitle?.toLowerCase().includes(q) ||
      item.group?.toLowerCase().includes(q)
  );
  const filteredForum = forumPosts.filter(
    (fp) =>
      (forumFilter === 'Semua' || fp.category === forumFilter) &&
      (!q ||
        fp.title?.toLowerCase().includes(q) ||
        fp.body?.toLowerCase().includes(q) ||
        fp.instrument?.toLowerCase().includes(q))
  );
  const filteredVideos = videoGuides.filter(
    (v) =>
      v.type === videoTab &&
      (!q ||
        v.title?.toLowerCase().includes(q) ||
        v.instrument?.toLowerCase().includes(q) ||
        v.summary?.toLowerCase().includes(q))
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
    { id: 'catalog', label: t.nav.catalog, icon: FlaskConical },
    { id: 'forum', label: t.nav.forum, icon: MessageSquare },
    { id: 'admin', label: t.nav.admin, icon: SlidersHorizontal },
    { id: 'profile', label: t.nav.profile, icon: User }
  ];

  const menuTiles = [
    { key: 'spec', label: t.menus.spec, icon: FlaskConical },
    { key: 'pres', label: t.menus.pres, icon: Presentation },
    { key: 'klinis', label: t.menus.klinis, icon: FileText },
    { key: 'master', label: t.menus.master, icon: LayoutGrid },
    { key: 'berita', label: t.menus.berita, icon: Calendar },
    { key: 'qccal', label: 'QC & Calibrator', icon: Gauge }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#ffe4ea] via-[#ffd6e0] to-[#ffeef2] text-slate-900 pb-24 lg:pb-10">
      {/* SIDEBAR DESKTOP (Tampil khusus layar Desktop lg: ke atas) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-gradient-to-b from-[#8f0920] via-[#b80e2b] to-[#d61a3c] text-white shadow-xl z-40">
        <div className="p-5 border-b border-white/15 flex items-center gap-3">
          <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-sm shrink-0">
            <img
              src={logoSrc}
              alt="DIRUI"
              onError={() => setLogoSrc(DEFAULT_BRAND_SVG)}
              className="h-6 w-auto object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold truncate">{t.appName}</p>
            <p className="text-[11px] text-rose-100 truncate">Desktop Portal</p>
          </div>
        </div>

        <div className="p-4 border-b border-white/15">
          <button
            type="button"
            onClick={() => setActiveNav('profile')}
            className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 transition text-left"
          >
            <div className="w-11 h-11 rounded-xl bg-white text-[#c8102e] font-extrabold text-sm flex items-center justify-center overflow-hidden shrink-0">
              {activeAvatar ? (
                <img src={activeAvatar} alt="Foto Profil" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate">{userProfile.fullName}</p>
              <p className="text-[11px] text-rose-100 truncate">{userProfile.role}</p>
            </div>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-5">
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-rose-200">
              Navigasi Utama
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                    active
                      ? 'bg-white text-[#c8102e] shadow-sm'
                      : 'text-rose-50 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-rose-200">
              Layanan &amp; Modul
            </p>
            {menuTiles.map((tile) => {
              const Icon = tile.icon;
              const active = activeNav === 'module_page' && activeModuleMenu === tile.label;
              return (
                <button
                  key={tile.key}
                  type="button"
                  onClick={() => openMenuScreen(tile.label)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    active
                      ? 'bg-white/20 text-white font-extrabold'
                      : 'text-rose-100 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{tile.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-white/15 text-[11px] text-rose-100 space-y-1">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-pink-200 shrink-0" />
            <span className="truncate">{t.serviceManagerLabel}: <strong>{MANAGER_PROFILE.fullName}</strong></span>
          </div>
        </div>
      </aside>

      {/* AREA UTAMA (Full-Width Desktop dengan offset Sidebar lg:pl-64) */}
      <div className="lg:pl-64">
        {/* HEADER RESPONSIF: Tampilan HP di mobile, Top Bar Lebar di Desktop */}
        <header className="bg-gradient-to-b lg:bg-gradient-to-r from-[#9e0b24] via-[#c8102e] to-[#e11d48] text-white rounded-b-[32px] lg:rounded-none shadow-md px-4 lg:px-8 pt-4 pb-6 lg:py-4">
          <div className="max-w-7xl mx-auto">
            {/* Baris Atas */}
            <div className="flex items-center justify-between gap-3 mb-3.5 lg:mb-3">
              <div className="flex items-center gap-2.5 min-w-0 lg:hidden">
                <div className="bg-white rounded-xl px-2.5 py-1 flex items-center shadow-sm shrink-0">
                  <img
                    src={logoSrc}
                    alt="DIRUI"
                    onError={() => setLogoSrc(DEFAULT_BRAND_SVG)}
                    className="h-6 w-auto object-contain"
                  />
                </div>
                <span className="text-xs font-extrabold text-rose-100 truncate">{t.appName}</span>
              </div>

              {/* Info Sambutan & Status pada Desktop */}
              <div className="hidden lg:flex items-center gap-3 min-w-0">
                <div>
                  <h1 className="text-lg font-extrabold tracking-tight leading-tight">
                    {authReady ? `${t.greeting}, ${userProfile.fullName}` : t.loadingApp}
                  </h1>
                  <div className="flex items-center gap-2 text-xs text-rose-100 mt-0.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold">
                      {userProfile.role}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-pink-200" />
                      {userProfile.city}
                    </span>
                    <span>&bull;</span>
                    <span>{t.serviceManagerLabel}: <strong>{MANAGER_PROFILE.fullName}</strong></span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden lg:block">
                  <DigitalClock lang={lang} compact />
                </div>

                <span className="hidden lg:inline-block px-2.5 py-1 rounded-full bg-white/20 border border-white/30 text-white font-bold text-[11px]">
                  {currentUser ? t.cloudSync : t.publicMode}
                </span>

                <select
                  aria-label="Pilih Bahasa"
                  value={lang}
                  onChange={(e) => handleChangeLang(e.target.value)}
                  className="rounded-full bg-white/20 hover:bg-white/25 text-white text-xs font-bold px-2.5 py-1.5 border border-white/25 focus:outline-none cursor-pointer"
                >
                  <option value="id" className="text-slate-900">ID • Indonesia</option>
                  <option value="en" className="text-slate-900">EN • English</option>
                  <option value="zh" className="text-slate-900">中文 • 中文</option>
                </select>

                <button
                  type="button"
                  onClick={handleShare}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                  title="Bagikan Link"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-200" /> : <Share2 className="w-4 h-4" />}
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
                    onClick={() => { setAuthMode('login'); setShowAuthModal(true); }}
                    className="px-3 py-1.5 rounded-full bg-white text-[#c8102e] hover:bg-rose-50 text-xs font-extrabold shadow-sm"
                  >
                    {t.loginBtn}
                  </button>
                )}
              </div>
            </div>

            {/* Bagian Khusus Mobile */}
            <div className="lg:hidden">
              <DigitalClock lang={lang} />

              <div className="flex items-center gap-3.5 mb-3">
                <button
                  type="button"
                  onClick={() => setActiveNav('profile')}
                  className="w-14 h-14 rounded-2xl bg-white text-[#c8102e] font-extrabold text-base flex items-center justify-center shadow-md overflow-hidden border-2 border-white/70 shrink-0"
                  title="Buka Profil"
                >
                  {activeAvatar ? (
                    <img src={activeAvatar} alt="Foto Profil" className="w-full h-full object-cover" />
                  ) : (
                    initials
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <h1 className="text-[21px] font-extrabold tracking-tight leading-snug truncate">
                    {authReady ? `${t.greeting}, ${userProfile.fullName}` : t.loadingApp}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="px-3 py-0.5 rounded-full bg-white/20 text-white text-xs font-bold">
                      {userProfile.role}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-rose-100 truncate">
                      <MapPin className="w-3.5 h-3.5 text-pink-200 shrink-0" />
                      <span className="truncate">{userProfile.city}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 bg-[#7a071b]/70 border border-white/15 rounded-full px-3.5 py-2 mb-3.5 text-xs">
                <div className="flex items-center gap-1.5 truncate">
                  <ShieldCheck className="w-4 h-4 text-pink-200 shrink-0" />
                  <span className="truncate">
                    {t.serviceManagerLabel}: <strong>{MANAGER_PROFILE.fullName}</strong>
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-white font-bold text-[11px] shrink-0">
                  {currentUser ? t.cloudSync : t.publicMode}
                </span>
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative max-w-2xl">
              <Search className="w-4 h-4 text-rose-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 lg:py-2 rounded-2xl bg-white text-slate-800 placeholder:text-slate-400 text-sm shadow-sm focus:outline-none"
              />
            </div>
          </div>
        </header>

        {/* KONTEN UTAMA MULTI-KOLOM DI DESKTOP */}
        <main className="max-w-7xl mx-auto px-4 lg:px-8 mt-5 space-y-5">
          {/* BERANDA */}
          {activeNav === 'home' && (
            <div className="space-y-5">
              {/* Menu Utama -> 6 Kolom di Desktop */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-extrabold tracking-wider text-[#9e0b24] uppercase">{t.mainMenuTitle}</span>
                  <button
                    type="button"
                    onClick={() => { setActiveNav('admin'); setAdminSubTab('video_cms'); }}
                    className="text-xs font-bold text-[#c8102e] hover:underline"
                  >
                    {t.manageLink}
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {menuTiles.map((tile) => {
                    const Icon = tile.icon;
                    const count =
                      tile.label === 'Master Product'
                        ? moduleDocs.filter((m) => m.menu === tile.label).length + tools.length
                        : tile.label === 'QC & Calibrator'
                        ? qcCalRecords.length
                        : moduleDocs.filter((m) => m.menu === tile.label).length;
                    return (
                      <button
                        key={tile.key}
                        type="button"
                        onClick={() => openMenuScreen(tile.label)}
                        className="relative rounded-2xl p-3.5 shadow-sm border bg-white/95 border-rose-200/80 hover:bg-[#fff5f7] hover:border-[#c8102e] flex items-center justify-between gap-2 text-left transition"
                      >
                        <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#c8102e] text-white text-[10px] font-extrabold flex items-center justify-center">
                          {count}
                        </span>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-rose-100 text-[#c8102e] flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-extrabold text-slate-900 leading-snug">{tile.label}</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-rose-400 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Grid 12 Kolom Desktop: Kiri (Aksi Cepat, Jadwal, Forum AI) | Kanan (Pusat Video Teknis) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-5 space-y-4">
                  <section className="bg-white/95 rounded-3xl p-3.5 shadow-sm border border-rose-200/80 grid grid-cols-3 gap-2 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAskModal(true)}
                      className="p-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100/80 transition flex flex-col items-center gap-1"
                    >
                      <Sparkles className="w-5 h-5 text-[#c8102e]" />
                      <span className="text-[11px] font-extrabold text-slate-800">Tanya AI</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveNav('catalog')}
                      className="p-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100/80 transition flex flex-col items-center gap-1"
                    >
                      <FlaskConical className="w-5 h-5 text-[#c8102e]" />
                      <span className="text-[11px] font-extrabold text-slate-800">Katalog Alat</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowBookingForm((v) => !v)}
                      className="p-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100/80 transition flex flex-col items-center gap-1"
                    >
                      <GraduationCap className="w-5 h-5 text-[#c8102e]" />
                      <span className="text-[11px] font-extrabold text-slate-800">Jadwal Aplikasi</span>
                    </button>
                  </section>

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
                            city: bookingForm.city || userProfile.city || INDONESIA_REGIONS[10],
                            status: 'Menunggu Konfirmasi'
                          };
                          setBookingList((prev) => [item, ...prev]);
                          setDoc(doc(db, 'portal_bookings', item.id), item).catch(() => {});
                          setBookingForm({
                            facility: '',
                            city: INDONESIA_REGIONS[15],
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
                          <select
                            value={bookingForm.city}
                            onChange={(e) => setBookingForm({ ...bookingForm, city: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                          >
                            {INDONESIA_REGIONS.map((region) => (
                              <option key={region} value={region}>{region}</option>
                            ))}
                          </select>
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
                            <p className="text-[11px] text-slate-500 truncate">{bk.serviceType} &bull; {bk.city} {bk.preferredDate ? `(${bk.preferredDate})` : ''}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold shrink-0">
                            {bk.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-[#c8102e]">
                        <Sparkles className="w-3.5 h-3.5" /> FORUM TANYA &amp; GEMINI AI
                      </span>
                      <span className="text-[11px] font-bold text-slate-500">{forumPosts.length} Diskusi</span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900">Ada kendala alat atau pertanyaan aplikasi?</h3>
                    <p className="text-xs text-slate-500">
                      Terbuka untuk semua user, dijawab otomatis oleh Gemini AI dan didampingi {MANAGER_PROFILE.fullName}.
                    </p>
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setActiveNav('forum')}
                        className="font-extrabold text-[#c8102e]"
                      >
                        Buka Forum Tanya Jawab &rarr;
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAskModal(true)}
                        className="px-3 py-1.5 rounded-xl bg-[#c8102e] text-white font-bold"
                      >
                        + Buat Pertanyaan
                      </button>
                    </div>
                  </section>
                </div>

                {/* Kolom Kanan Desktop: Pusat Video Teknis */}
                <section className="lg:col-span-7 bg-white/95 rounded-3xl p-4 lg:p-5 shadow-sm border border-rose-200/80 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-rose-100 text-[#c8102e] flex items-center justify-center shrink-0">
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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {filteredVideos.map((vid) => {
                      const playableSrc = vid.videoUrl || '';
                      const downloadName = vid.fileName || `${vid.title.replace(/\s+/g, '_')}.mp4`;
                      return (
                        <div key={vid.id} className="p-3.5 rounded-2xl border border-rose-200/80 bg-rose-50/40 space-y-2.5 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <span className="px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                                    {vid.instrument}
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-400">{vid.duration}</span>
                                </div>
                                <h4 className="font-extrabold text-slate-900">{vid.title}</h4>
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">File: {downloadName}</p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {playableSrc && (
                                  <a
                                    href={playableSrc}
                                    download={downloadName}
                                    className="px-2.5 py-1.5 rounded-xl bg-[#c8102e] text-white font-bold text-[11px] inline-flex items-center gap-1"
                                  >
                                    <Download className="w-3.5 h-3.5" /> Unduh
                                  </a>
                                )}
                                {isAdmin && (
                                  <>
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
                                          fileName: vid.fileName || '',
                                          videoUrl: vid.videoUrl || '',
                                          summary: vid.summary || ''
                                        });
                                      }}
                                      className="px-2 py-1.5 rounded-xl bg-white border border-rose-200 font-bold text-[11px]"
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
                                      className="p-1.5 rounded-xl bg-rose-100 text-[#c8102e]"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            {playableSrc ? (
                              <video
                                src={playableSrc}
                                controls
                                className="w-full h-40 rounded-xl border border-rose-200 bg-black"
                              />
                            ) : (
                              <div className="p-3 rounded-xl bg-white border border-dashed border-rose-200 flex items-center gap-2 text-slate-500">
                                <PlayCircle className="w-5 h-5 text-[#c8102e] shrink-0" />
                                <span className="text-[11px]">
                                  Belum ada file video diunggah. Admin dapat mengunggah file video dari perangkat.
                                </span>
                              </div>
                            )}
                          </div>

                          {vid.summary && <p className="text-slate-600 leading-relaxed">{vid.summary}</p>}
                        </div>
                      );
                    })}
                  </div>

                  {isAdmin && (
                    <form onSubmit={handleSaveVideoGuide} className="pt-3 border-t border-rose-200/80 space-y-2 text-xs">
                      <p className="font-extrabold text-[#9e0b24]">
                        {editingVideoId ? 'Edit File Video Panduan' : `+ Upload File Video (${videoTab === 'installation' ? 'Instalasi' : 'Troubleshooting'})`}
                      </p>
                      {videoStatusMsg && (
                        <p className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-semibold">{videoStatusMsg}</p>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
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
                          required
                          placeholder="Seri Alat (mis. FUS-3000P)"
                          value={videoForm.instrument}
                          onChange={(e) => setVideoForm({ ...videoForm, instrument: e.target.value })}
                          className="px-3 py-2 rounded-xl border border-rose-200 bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Durasi (mis. 05:30)"
                          value={videoForm.duration}
                          onChange={(e) => setVideoForm({ ...videoForm, duration: e.target.value })}
                          className="px-3 py-2 rounded-xl border border-rose-200 bg-white"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Judul Panduan Video"
                          value={videoForm.title}
                          onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                        />
                        <label className="px-3 py-2 rounded-xl border border-dashed border-rose-300 bg-rose-50/70 font-bold flex items-center justify-center gap-1.5 cursor-pointer truncate">
                          <Upload className="w-4 h-4 text-[#c8102e] shrink-0" />
                          <span className="truncate">{videoForm.fileName || 'Pilih File Video (.mp4/.mov)'}</span>
                          <input
                            type="file"
                            accept="video/*"
                            onChange={handleVideoFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Ringkasan langkah instalasi / troubleshooting..."
                        value={videoForm.summary}
                        onChange={(e) => setVideoForm({ ...videoForm, summary: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                      />
                      <div className="flex gap-2">
                        <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                          {editingVideoId ? 'Simpan Perubahan Video' : 'Simpan & Publikasikan Video'}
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
                                fileName: '',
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
              </div>
            </div>
          )}

          {/* LAYAR TERPISAH UNTUK SETIAP MENU UTAMA */}
          {activeNav === 'module_page' && (
            <section className="bg-white/95 rounded-3xl p-4 lg:p-6 shadow-sm border border-rose-200 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-rose-100">
                <button
                  type="button"
                  onClick={() => setActiveNav('home')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-[#c8102e] text-xs font-extrabold"
                >
                  <ArrowLeft className="w-4 h-4" /> Kembali
                </button>
                <span className="text-[11px] font-extrabold uppercase text-[#9e0b24]">{t.appName}</span>
              </div>

              {activeModuleMenu === 'QC & Calibrator' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start text-xs">
                  <form
                    onSubmit={handleSaveQcCal}
                    className="lg:col-span-5 bg-rose-50/60 border border-rose-200/80 rounded-2xl p-4 space-y-3"
                  >
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">Upload Kit Insert Nilai QC &amp; Calibrator</h2>
                      <p className="text-[11px] text-slate-500">
                        Unggah file kit insert lot terbaru agar user dapat langsung mengunduh sesuai kategori &amp; seri alat.
                      </p>
                    </div>

                    {qcCalMsg && (
                      <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                        {qcCalMsg}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Jenis Data</label>
                        <select
                          value={qcCalForm.recordType}
                          onChange={(e) => setQcCalForm({ ...qcCalForm, recordType: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                        >
                          <option value="QC">QC (Quality Control)</option>
                          <option value="Calibrator">Calibrator</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Kategori</label>
                        <select
                          value={qcCalForm.category}
                          onChange={(e) => setQcCalForm({ ...qcCalForm, category: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                        >
                          {QC_CAL_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Seri / Nama Alat</label>
                        <input
                          type="text"
                          required
                          placeholder="Contoh: BCC-3900"
                          value={qcCalForm.instrument}
                          onChange={(e) => setQcCalForm({ ...qcCalForm, instrument: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Nomor Lot Terbaru</label>
                        <input
                          type="text"
                          placeholder="Contoh: LOT-2026-01"
                          value={qcCalForm.lotNumber}
                          onChange={(e) => setQcCalForm({ ...qcCalForm, lotNumber: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Parameter / Nama Kit Insert</label>
                      <input
                        type="text"
                        placeholder="Contoh: WBC / HGB / PLT atau Calibrator Kit Insert"
                        value={qcCalForm.parameter}
                        onChange={(e) => setQcCalForm({ ...qcCalForm, parameter: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Nilai Terukur / Ringkasan</label>
                        <input
                          type="text"
                          placeholder="Contoh: 7.42 atau Insert Lot Terbaru"
                          value={qcCalForm.value}
                          onChange={(e) => setQcCalForm({ ...qcCalForm, value: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Satuan</label>
                        <input
                          type="text"
                          placeholder="Contoh: 10^9/L, mg/dL, sec"
                          value={qcCalForm.unit}
                          onChange={(e) => setQcCalForm({ ...qcCalForm, unit: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Rentang Target / Ref</label>
                        <input
                          type="text"
                          placeholder="Contoh: 6.50 - 8.20"
                          value={qcCalForm.targetRange}
                          onChange={(e) => setQcCalForm({ ...qcCalForm, targetRange: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Status</label>
                        <select
                          value={qcCalForm.status}
                          onChange={(e) => setQcCalForm({ ...qcCalForm, status: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white font-semibold"
                        >
                          <option value="In Range">In Range</option>
                          <option value="Valid">Valid</option>
                          <option value="Out of Range">Out of Range</option>
                          <option value="Need Recalibration">Need Recalibration</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <label className="block font-bold text-slate-700">
                        Upload File Kit Insert (PDF / Gambar / Dokumen Lot)
                      </label>
                      <label className="w-full px-3 py-2.5 rounded-xl border border-dashed border-rose-300 bg-white font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-4 h-4 text-[#c8102e] shrink-0" />
                        <span className="truncate">
                          {qcInsertFile.fileName
                            ? `${qcInsertFile.fileName} (${qcInsertFile.fileSizeKb} KB)`
                            : 'Pilih File Kit Insert QC / Kalibrator (.pdf / .png / .jpg)'}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,image/*,.doc,.docx,.xls,.xlsx"
                          onChange={handleQcInsertFileChange}
                          className="hidden"
                        />
                      </label>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Tgl Efektif Lot</label>
                          <input
                            type="date"
                            value={qcInsertFile.effectiveDate}
                            onChange={(e) =>
                              setQcInsertFile((prev) => ({ ...prev, effectiveDate: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Expiry Date</label>
                          <input
                            type="date"
                            value={qcInsertFile.expiryDate}
                            onChange={(e) =>
                              setQcInsertFile((prev) => ({ ...prev, expiryDate: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                          />
                        </div>
                      </div>

                      <label className="flex items-center gap-2 pt-0.5 font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={qcInsertFile.isLatest}
                          onChange={(e) =>
                            setQcInsertFile((prev) => ({ ...prev, isLatest: e.target.checked }))
                          }
                          className="rounded border-rose-300 text-[#c8102e]"
                        />
                        <span>Tandai sebagai Lot Terbaru untuk alat &amp; kategori ini</span>
                      </label>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Catatan</label>
                      <textarea
                        rows={2}
                        placeholder="Catatan kontrol, kalibrator, atau tindakan korektif..."
                        value={qcCalForm.notes}
                        onChange={(e) => setQcCalForm({ ...qcCalForm, notes: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-extrabold"
                    >
                      Upload &amp; Simpan {qcCalForm.recordType}
                    </button>
                  </form>

                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {['Semua', 'QC', 'Calibrator'].map((tp) => (
                          <button
                            key={tp}
                            type="button"
                            onClick={() => setQcCalTypeFilter(tp)}
                            className={`px-3 py-1.5 rounded-full font-bold ${
                              qcCalTypeFilter === tp
                                ? 'bg-[#c8102e] text-white'
                                : 'bg-rose-50 text-slate-700 border border-rose-200'
                            }`}
                          >
                            {tp}
                          </button>
                        ))}
                      </div>
                      <span className="text-slate-500 font-semibold">{qcCalRecords.length} data tercatat</span>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {['Semua', ...QC_CAL_CATEGORIES].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setQcCalCategoryFilter(cat)}
                          className={`px-3 py-1 rounded-full font-bold shrink-0 ${
                            qcCalCategoryFilter === cat
                              ? 'bg-[#9e0b24] text-white'
                              : 'bg-white text-slate-700 border border-rose-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {qcCalRecords
                        .filter(
                          (item) =>
                            (qcCalTypeFilter === 'Semua' || item.recordType === qcCalTypeFilter) &&
                            (qcCalCategoryFilter === 'Semua' || item.category === qcCalCategoryFilter) &&
                            (!q ||
                              item.instrument?.toLowerCase().includes(q) ||
                              item.parameter?.toLowerCase().includes(q) ||
                              item.category?.toLowerCase().includes(q) ||
                              item.lotNumber?.toLowerCase().includes(q))
                        )
                        .map((item) => (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-2xl border border-rose-200/80 bg-rose-50/40 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded bg-[#c8102e] text-white text-[10px] font-extrabold">
                                  {item.recordType}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold">
                                  {item.category}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-white border border-rose-200 text-slate-700 text-[10px] font-bold">
                                  {item.status}
                                </span>
                              </div>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteQcCal(item.id)}
                                  className="p-1.5 rounded-lg bg-rose-100 text-[#c8102e]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <div>
                              <p className="font-extrabold text-slate-900">
                                {item.instrument} &bull; {item.parameter}
                              </p>
                              <p className="text-sm font-extrabold text-[#c8102e] mt-0.5">
                                {item.value}{' '}
                                {item.unit && (
                                  <span className="text-xs font-semibold text-slate-600">{item.unit}</span>
                                )}
                              </p>
                            </div>

                            <div className="text-[11px] text-slate-600 space-y-0.5">
                              {item.isLatest && (
                                <span className="inline-block mb-1 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold">
                                  LOT TERBARU
                                </span>
                              )}
                              {item.targetRange && <p>Target / Ref: <strong>{item.targetRange}</strong></p>}
                              {item.lotNumber && <p>Lot: <strong>{item.lotNumber}</strong></p>}
                              {item.effectiveDate && <p>Efektif: <strong>{item.effectiveDate}</strong></p>}
                              {item.expiryDate && <p>Expiry: <strong>{item.expiryDate}</strong></p>}
                              {item.notes && <p className="text-slate-500">{item.notes}</p>}
                              {item.fileUrl && (
                                <div className="pt-1.5">
                                  <a
                                    href={item.fileUrl}
                                    download={
                                      item.fileName ||
                                      `${item.instrument}_${item.lotNumber || 'insert_kit'}.pdf`
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#c8102e] text-white font-bold text-[11px]"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download {item.fileName || 'Insert Kit'}</span>
                                  </a>
                                </div>
                              )}
                              {!item.fileUrl && item.fileName && (
                                <p className="text-[10px] text-amber-700 font-semibold pt-1">
                                  File: {item.fileName} (unggah ulang di sesi ini untuk mengunduh langsung)
                                </p>
                              )}
                              <p className="text-[10px] text-slate-400 pt-1">
                                Oleh {item.recordedBy} &bull; {item.createdAt}
                              </p>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">{activeModuleMenu || 'Modul DIRUI'}</h2>
                    <p className="text-xs text-slate-500">Halaman khusus materi, dokumen, dan referensi {activeModuleMenu}</p>
                  </div>

                  {activeModuleMenu === 'Master Product' && (
                    <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200/80 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[#9e0b24]">Daftar Seri Katalog ({tools.length} Alat)</span>
                        <button type="button" onClick={() => setActiveNav('catalog')} className="font-bold text-[#c8102e] underline">
                          Lihat Katalog
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {tools.map((toolItem) => (
                          <div key={toolItem.id} className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-rose-100">
                            <span className="font-bold text-slate-800 truncate">{toolItem.name}</span>
                            <span className="text-[10px] font-bold text-[#c8102e] shrink-0 ml-2">{toolItem.throughput}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 text-xs">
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
                        <div key={item.id} className="p-3.5 rounded-2xl border border-rose-100 bg-rose-50/40 space-y-1.5 flex flex-col justify-between">
                          <div className="space-y-1.5">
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
                                        menu: item.menu || activeModuleMenu,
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
                          </div>
                          <div className="flex items-center justify-between pt-2">
                            <span className="text-[11px] text-slate-400 truncate">{item.fileName || 'Catatan teks teknis'}</span>
                            {item.fileUrl && (
                              <a
                                href={item.fileUrl}
                                download={item.fileName || `${item.title}.pdf`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 rounded-lg bg-[#c8102e] text-white font-bold text-[11px] shrink-0"
                              >
                                Unduh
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
                        const targetMenu = activeModuleMenu || moduleForm.menu;
                        const id = editingModuleId || `mod-${Date.now()}`;
                        const payload = {
                          id,
                          menu: targetMenu,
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
                        setModuleForm({
                          menu: targetMenu,
                          title: '',
                          instrument: '',
                          desc: '',
                          fileName: '',
                          fileUrl: ''
                        });
                      }}
                      className="pt-3 border-t border-rose-200/80 space-y-2 text-xs max-w-2xl"
                    >
                      <p className="font-extrabold text-[#9e0b24]">
                        {editingModuleId ? `Edit Dokumen (${activeModuleMenu})` : `+ Upload / Tambah ke ${activeModuleMenu}`}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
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
                          placeholder="Seri Alat / Kategori (mis. FUS-3000P, BCC-3900)"
                          value={moduleForm.instrument}
                          onChange={(e) => setModuleForm({ ...moduleForm, instrument: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Ringkasan spesifikasi / presentasi / artikel / berita..."
                        value={moduleForm.desc}
                        onChange={(e) => setModuleForm({ ...moduleForm, desc: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                      />
                      <label className="w-full px-3 py-2 rounded-xl border border-dashed border-rose-300 bg-rose-50/60 font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-4 h-4 text-[#c8102e]" />
                        <span className="truncate">{moduleForm.fileName || 'Pilih File (PDF / PPT / DOC / Gambar)'}</span>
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
                      <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                        {editingModuleId ? 'Simpan Perubahan' : 'Upload & Publikasikan'}
                      </button>
                    </form>
                  )}
                </>
              )}
            </section>
          )}

          {/* KATALOG -> Grid 3 Kolom di Desktop */}
          {activeNav === 'catalog' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pt-1">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Katalog Instrumen DIRUI</h2>
                  <p className="text-xs text-slate-600">{filteredTools.length} seri instrumen</p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openAddTool}
                    className="bg-[#c8102e] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /><span>Tambah Alat</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredTools.map((tool) => (
                  <div key={tool.id} className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-md bg-rose-100 text-[#9e0b24] text-[10px] font-extrabold uppercase">
                          {tool.group}
                        </span>
                        {isAdmin && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditTool(tool)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTool(tool.id)}
                              className="p-1.5 rounded-lg bg-rose-100 text-[#c8102e]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">{tool.name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{tool.subtitle}</p>
                      </div>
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
            </div>
          )}

          {/* FORUM TANYA JAWAB INTERAKTIF -> Grid 2 Kolom di Desktop */}
          {activeNav === 'forum' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pt-1">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Forum Tanya Jawab &amp; AI</h2>
                  <p className="text-xs text-slate-600">Terbuka untuk semua user • Sync lintas device &amp; tab</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setForumSyncTick((n) => n + 1)}
                    className="p-2 rounded-xl bg-white/95 border border-rose-200 text-[#c8102e]"
                    title="Segarkan Pesan"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAskModal(true)}
                    className="bg-[#c8102e] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /><span>Tanya</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {['Semua', 'Urinalysis', 'Hematology', 'Clinical Chemistry'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForumFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                      forumFilter === cat
                        ? 'bg-[#c8102e] text-white'
                        : 'bg-white/95 text-slate-700 border border-rose-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                {filteredForum.map((fp) => {
                  const draftAtts = replyAttachments[fp.id] || [];
                  return (
                    <div key={fp.id} className="bg-white/95 rounded-3xl p-4 shadow-sm border border-rose-200/80 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="px-2.5 py-0.5 rounded-md bg-rose-100 text-[#9e0b24] font-extrabold text-[11px] shrink-0">
                            {fp.instrument}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold truncate">
                            {fp.syncStatus || 'Aktif'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-slate-400 text-[11px] truncate max-w-[160px]">
                            {fp.createdLabel ? `${fp.createdLabel} • ` : ''}{fp.location}
                          </span>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteForumPost(fp.id)}
                              className="p-1.5 rounded-lg bg-rose-100 text-[#c8102e] hover:bg-rose-200"
                              title="Hapus Diskusi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">{fp.title}</h3>
                        {fp.body && <p className="text-xs text-slate-600 mt-1">{fp.body}</p>}
                        <p className="text-[11px] text-slate-400 mt-1.5">{fp.authorLine}</p>
                      </div>

                      {fp.attachments?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {fp.attachments.map((att) => (
                            <div key={att.id} className="rounded-xl border border-rose-200 bg-rose-50/60 p-2 text-[11px]">
                              {att.kind === 'image' && att.dataUrl ? (
                                <img src={att.dataUrl} alt={att.name} className="w-28 h-20 object-cover rounded-lg mb-1" />
                              ) : null}
                              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                                <Paperclip className="w-3.5 h-3.5 text-[#c8102e]" />
                                <span className="truncate max-w-[160px]">{att.name}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {fp.aiReply && (
                        <div className="rounded-2xl bg-rose-50/80 border border-rose-200 p-3 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-[#c8102e]" />
                              <span className="text-xs font-extrabold text-[#9e0b24]">Gemini AI Assistant</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleTriggerAiReply(fp)}
                              disabled={aiThinkingId === fp.id}
                              className="text-[10px] font-bold text-[#c8102e] underline"
                            >
                              {aiThinkingId === fp.id ? 'Memproses...' : 'Jawab Ulang AI'}
                            </button>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">{fp.aiReply}</p>
                        </div>
                      )}

                      {(fp.replies || []).length > 0 && (
                        <div className="space-y-2">
                          <p className="text-[11px] font-bold text-slate-500">
                            Balasan Diskusi ({(fp.replies || []).length})
                          </p>
                          {(fp.replies || []).map((rep) => (
                            <div key={rep.id} className="rounded-2xl bg-slate-50 border border-rose-100 p-3 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-slate-900">{rep.authorName}</span>
                                  <span className="px-2 py-0.5 rounded bg-[#c8102e] text-white text-[10px] font-bold">
                                    {rep.authorRole}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-slate-400">{rep.createdAt}</span>
                                  {isAdmin && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteReply(fp.id, rep.id)}
                                      className="text-[10px] font-bold text-[#c8102e] hover:underline"
                                    >
                                      Hapus
                                    </button>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-slate-700">{rep.text}</p>
                              {rep.attachments?.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {rep.attachments.map((att) => (
                                    <div key={att.id} className="rounded-xl border border-rose-200 bg-white p-1.5 text-[11px]">
                                      {att.kind === 'image' && att.dataUrl && (
                                        <img src={att.dataUrl} alt={att.name} className="w-24 h-16 object-cover rounded-lg mb-1" />
                                      )}
                                      <span className="font-semibold text-slate-700 inline-flex items-center gap-1">
                                        <Paperclip className="w-3 h-3 text-[#c8102e]" /> {att.name}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {draftAtts.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {draftAtts.map((att) => (
                            <span key={att.id} className="px-2.5 py-1 rounded-full bg-rose-100 text-[#9e0b24] font-bold inline-flex items-center gap-1">
                              {att.name}
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyAttachments((prev) => ({
                                    ...prev,
                                    [fp.id]: (prev[fp.id] || []).filter((x) => x.id !== att.id)
                                  }))
                                }
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        <label
                          className="w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 text-[#c8102e] flex items-center justify-center shrink-0 cursor-pointer border border-rose-200"
                          title="Lampirkan Foto atau Dokumen"
                        >
                          <Paperclip className="w-4 h-4" />
                          <input
                            type="file"
                            multiple
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                            onChange={async (e) => {
                              const files = Array.from(e.target.files || []);
                              const loaded = await Promise.all(files.map(readFileAsAttachment));
                              setReplyAttachments((prev) => ({
                                ...prev,
                                [fp.id]: [...(prev[fp.id] || []), ...loaded]
                              }));
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                        <input
                          type="text"
                          value={replyDrafts[fp.id] || ''}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [fp.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSendReply(fp.id);
                            }
                          }}
                          placeholder={`Balas sebagai ${userProfile.fullName}...`}
                          className="flex-1 px-3.5 py-2 rounded-full border border-rose-200 bg-rose-50/50 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendReply(fp.id)}
                          className="w-9 h-9 rounded-full bg-[#c8102e] text-white flex items-center justify-center shrink-0"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* KELOLA KONTEN */}
          {activeNav === 'admin' && !isAdmin && (
            <section className="bg-white/95 rounded-3xl p-6 shadow-sm border border-rose-200/80 space-y-3 text-center max-w-lg mx-auto">
              <SlidersHorizontal className="w-7 h-7 text-[#c8102e] mx-auto" />
              <h2 className="text-base font-extrabold text-slate-900">Kelola Konten (Khusus Admin)</h2>
              <p className="text-xs text-slate-500">
                Menu ini digunakan untuk mengunggah video panduan, mengelola katalog alat, materi modul, dan jadwal aplikasi oleh <strong>{MANAGER_PROFILE.fullName}</strong>.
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
            <div className="space-y-4">
              <section className="bg-gradient-to-br from-[#9e0b24] via-[#c8102e] to-[#e11d48] text-white rounded-3xl p-5 shadow-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase mb-1.5">
                    SERVICE MANAGER • KELOLA KONTEN
                  </span>
                  <h2 className="text-base lg:text-lg font-extrabold">{userProfile.fullName} &ndash; Kelola Konten DIRUI</h2>
                  <p className="text-xs text-rose-100 mt-0.5">Upload file video, kelola katalog, materi menu, jadwal &amp; logo</p>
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
                  { id: 'video_cms', label: `Video (${videoGuides.length})`, icon: Video },
                  { id: 'katalog_cms', label: `Katalog (${tools.length})`, icon: FlaskConical },
                  { id: 'users_cms', label: `Users (${usersList.length})`, icon: User },
                  { id: 'training_cms', label: `Jadwal (${bookingList.length})`, icon: GraduationCap },
                  { id: 'berita_cms', label: 'Materi Menu', icon: FolderOpen }
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = adminSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAdminSubTab(tab.id)}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 ${
                        active ? 'bg-[#c8102e] text-white' : 'bg-white/95 text-slate-700 border border-rose-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /><span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {adminSubTab === 'video_cms' && (
                <section className="bg-white/95 rounded-3xl p-5 shadow-sm border border-rose-200 space-y-4 text-xs">
                  <h3 className="text-sm font-extrabold">Upload &amp; Kelola File Video</h3>
                  <form onSubmit={handleSaveVideoGuide} className="space-y-2.5 max-w-3xl">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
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
                        required
                        placeholder="Seri Alat (mis. FUS-3000P)"
                        value={videoForm.instrument}
                        onChange={(e) => setVideoForm({ ...videoForm, instrument: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-rose-200 bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Durasi (mis. 05:30)"
                        value={videoForm.duration}
                        onChange={(e) => setVideoForm({ ...videoForm, duration: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-rose-200 bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Judul Panduan Video"
                        value={videoForm.title}
                        onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                      />
                      <label className="px-3 py-2 rounded-xl border border-dashed border-rose-300 bg-rose-50/70 font-bold flex items-center justify-center gap-1.5 cursor-pointer truncate">
                        <Upload className="w-4 h-4 text-[#c8102e] shrink-0" />
                        <span className="truncate">{videoForm.fileName || 'Pilih File Video'}</span>
                        <input type="file" accept="video/*" onChange={handleVideoFileUpload} className="hidden" />
                      </label>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Ringkasan langkah..."
                      value={videoForm.summary}
                      onChange={(e) => setVideoForm({ ...videoForm, summary: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white"
                    />
                    <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                      Simpan Video
                    </button>
                  </form>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2">
                    {videoGuides.map((vid) => (
                      <div key={vid.id} className="p-3 rounded-2xl border border-rose-200 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold truncate">{vid.title}</p>
                          <p className="text-[11px] text-slate-500 truncate">{vid.instrument} &bull; {vid.fileName || 'Tanpa file'}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setVideoGuides((prev) => prev.filter((item) => item.id !== vid.id));
                            deleteDoc(doc(db, 'portal_video_guides', vid.id)).catch(() => {});
                          }}
                          className="p-1.5 rounded-lg bg-rose-100 text-[#c8102e] shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {adminSubTab === 'katalog_cms' && (
                <section className="bg-white/95 rounded-3xl p-5 shadow-sm border border-rose-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold">Kelola Katalog Alat ({tools.length})</h3>
                    <button type="button" onClick={openAddTool} className="px-3 py-1.5 rounded-xl bg-[#c8102e] text-white font-bold">
                      + Tambah
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {tools.map((item) => (
                      <div key={item.id} className="p-3 rounded-2xl border border-rose-200 flex items-center justify-between">
                        <div><p className="font-bold">{item.name}</p><p className="text-slate-500">{item.throughput}</p></div>
                        <button type="button" onClick={() => openEditTool(item)} className="px-2.5 py-1 rounded-lg bg-rose-50 font-bold">Edit</button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {adminSubTab === 'users_cms' && (
                <section className="bg-white/95 rounded-3xl p-5 shadow-sm border border-rose-200 space-y-3 text-xs">
                  <h3 className="text-sm font-extrabold">Daftar Pengguna ({usersList.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {usersList.map((u) => (
                      <div key={u.id} className="p-3 rounded-2xl border border-rose-200">
                        <p className="font-extrabold">{u.fullName}</p>
                        <p className="text-slate-600">{u.role} &bull; {u.company}</p>
                        <p className="text-slate-500">Wilayah: <strong>{u.city}</strong></p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {adminSubTab === 'training_cms' && (
                <section className="bg-white/95 rounded-3xl p-5 shadow-sm border border-rose-200 space-y-3 text-xs">
                  <h3 className="text-sm font-extrabold">Permintaan Jadwal &amp; Training ({bookingList.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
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
                  </div>
                </section>
              )}

              {adminSubTab === 'berita_cms' && (
                <section className="bg-white/95 rounded-3xl p-5 shadow-sm border border-rose-200 space-y-3 text-xs">
                  <h3 className="text-sm font-extrabold">Materi Menu Aktif ({moduleDocs.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {moduleDocs.map((m) => (
                      <div key={m.id} className="p-3 rounded-2xl border border-rose-200 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-extrabold text-[#c8102e] uppercase">{m.menu}</span>
                          <p className="font-bold text-slate-900 truncate">{m.title}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openMenuScreen(m.menu)}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#c8102e] font-bold shrink-0"
                        >
                          Buka
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* PROFIL */}
          {activeNav === 'profile' && (
            <section className="bg-white/95 rounded-3xl p-4 lg:p-6 shadow-sm border border-rose-200/80 space-y-4 max-w-2xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-rose-100 text-[#c8102e] font-extrabold text-lg flex items-center justify-center overflow-hidden border border-rose-200 shrink-0">
                    {draftAvatar ? <img src={draftAvatar} alt="Foto Profil" className="w-full h-full object-cover" /> : initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold truncate">{profileDraft.fullName}</h2>
                    <p className="text-xs font-semibold text-slate-600 truncate">{profileDraft.role}</p>
                    <p className="text-xs text-slate-400 truncate">{profileDraft.city}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setAuthMode('register'); setShowAuthModal(true); }}
                  className="px-3 py-1.5 rounded-full bg-rose-100 text-[#c8102e] text-xs font-extrabold shrink-0"
                >
                  + Akun Baru
                </button>
              </div>
              {profileSavedMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">{profileSavedMsg}</div>
              )}
              <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="Nama Lengkap"
                    value={profileDraft.fullName}
                    onChange={(e) => setProfileDraft({ ...profileDraft, fullName: e.target.value })}
                    className="px-3 py-2 rounded-xl border"
                  />
                  <select
                    value={profileDraft.role}
                    onChange={(e) => setProfileDraft({ ...profileDraft, role: e.target.value })}
                    className="px-3 py-2 rounded-xl border bg-white font-semibold"
                  >
                    {isAdmin && <option value="Service Manager">Service Manager</option>}
                    <option value="Teknisi">Teknisi</option>
                    <option value="Distributor Partner">Distributor Partner</option>
                    <option value="ATLM">ATLM</option>
                    <option value="User Other">User Other</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <select
                    value={profileDraft.city}
                    onChange={(e) => setProfileDraft({ ...profileDraft, city: e.target.value })}
                    className="px-3 py-2 rounded-xl border bg-white font-semibold"
                  >
                    {INDONESIA_REGIONS.map((region) => (
                      <option key={region} value={region}>{region}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Instansi / RS / PT"
                    value={profileDraft.company}
                    onChange={(e) => setProfileDraft({ ...profileDraft, company: e.target.value })}
                    className="px-3 py-2 rounded-xl border"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 items-center">
                  <input
                    type="text"
                    placeholder="No. HP / WhatsApp"
                    value={profileDraft.phone}
                    onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                    className="px-3 py-2 rounded-xl border"
                  />
                  <label className="px-3 py-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer bg-rose-50/60">
                    <ImageIcon className="w-4 h-4 text-[#c8102e]" /><span>Upload Foto</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                </div>
                <textarea
                  rows={3}
                  placeholder="Bio / Wilayah Kerja"
                  value={profileDraft.bio}
                  onChange={(e) => setProfileDraft({ ...profileDraft, bio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border"
                />
                <button type="submit" disabled={savingProfile} className="w-full py-3 rounded-xl bg-[#c8102e] text-white font-bold">
                  {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
                </button>
              </form>
            </section>
          )}
        </main>
      </div>

      {/* Modal Tambah / Edit Alat */}
      {showToolModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm">{editingToolId ? 'Edit Instrumen DIRUI' : 'Tambah Instrumen DIRUI'}</h4>
              <button type="button" onClick={() => setShowToolModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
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

      {/* Modal Buat Pertanyaan + Lampiran Foto & Dokumen */}
      {showAskModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm">Ajukan Pertanyaan (Auto-Jawab Gemini AI)</h4>
              <button type="button" onClick={() => setShowAskModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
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

              <label className="w-full px-3 py-2 rounded-xl border border-dashed border-rose-300 bg-rose-50/60 font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                <Paperclip className="w-4 h-4 text-[#c8102e]" />
                <span>Lampirkan Foto / Dokumen</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    const loaded = await Promise.all(files.map(readFileAsAttachment));
                    setAskAttachments((prev) => [...prev, ...loaded]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              {askAttachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {askAttachments.map((att) => (
                    <span key={att.id} className="px-2.5 py-1 rounded-full bg-rose-100 text-[#9e0b24] font-bold inline-flex items-center gap-1">
                      {att.name}
                      <button
                        type="button"
                        onClick={() => setAskAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <button type="submit" disabled={creatingQuestion} className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                {creatingQuestion ? 'Memproses Gemini AI...' : 'Kirim & Dapatkan Jawaban AI'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Masuk / Daftar Akun */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-sm">{authMode === 'login' ? `Masuk Akun ${t.appName}` : 'Daftar User Baru'}</h4>
              <button type="button" onClick={() => setShowAuthModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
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
                    <input type="text" required placeholder="Perusahaan / RS / Lab" value={regCompany} onChange={(e) => setRegCompany(e.target.value)} className="px-3 py-2 rounded-xl border" />
                    <select value={regCity} onChange={(e) => setRegCity(e.target.value)} className="px-3 py-2 rounded-xl border bg-white font-semibold">
                      {INDONESIA_REGIONS.map((region) => (
                        <option key={region} value={region}>{region}</option>
                      ))}
                    </select>
                  </div>
                  <select value={regRole} onChange={(e) => setRegRole(e.target.value)} className="w-full px-3 py-2 rounded-xl border bg-white font-semibold">
                    <option value="Teknisi">Teknisi</option>
                    <option value="Distributor Partner">Distributor Partner</option>
                    <option value="ATLM">ATLM</option>
                    <option value="User Other">User Other</option>
                  </select>
                </>
              )}
              <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border" />
              <input type="password" required minLength={6} placeholder="Password (min. 6 karakter)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl border" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                {authMode === 'login' ? 'Masuk' : 'Daftar Akun'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Navigation (Khusus Layar HP, otomatis tersembunyi di Desktop lg:hidden) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 border-t border-rose-200/80 z-40">
        <div className="grid grid-cols-5 py-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`flex flex-col items-center justify-center py-1 gap-0.5 text-[11px] font-bold ${
                  active ? 'text-[#c8102e]' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" /><span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
