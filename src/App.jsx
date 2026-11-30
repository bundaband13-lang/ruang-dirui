import React, { useState, useEffect } from 'react';
import {
  Search, Share2, Check, Database, Plus, Trash2, Edit3, Upload,
  User, LogOut, MapPin, ShieldCheck, MessageSquare,
  Home, FlaskConical, FolderOpen, X, Send, GraduationCap,
  BookOpen, FileText, Presentation, LayoutGrid, Calendar, Image as ImageIcon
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

const LOGO_STORAGE_KEY = 'ruang_dirui_custom_logo_v1';

const DEFAULT_BRAND_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="48" viewBox="0 0 160 48">
      <rect width="160" height="48" rx="8" fill="#ffffff"/>
      <text x="14" y="33" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-style="italic" font-size="30" fill="#c8102e" letter-spacing="-1">DIRUI</text>
    </svg>`
  );

const GUEST_PROFILE = {
  fullName: 'Partner / Tamu',
  role: 'Publik',
  company: 'PT DIRUI Indonesia',
  city: 'Bekasi, Jawa Barat',
  phone: '',
  bio: 'Silakan masuk untuk mengakses profil akun, riwayat wilayah kerja, dan fitur manajemen data.',
  photoUrl: '',
  photoUpdatedAt: 0,
  email: ''
};

const MANAGER_DEFAULT_PROFILE = {
  fullName: 'Aziz Subarkah',
  role: 'Service Manager',
  company: 'PT DIRUI Indonesia',
  city: 'Bekasi, Jawa Barat',
  phone: '+62 812-0000-0001',
  bio: 'Service Manager & Super Administrator Ruang DIRUI. Mengkoordinasikan layanan teknis, commissioning, pelatihan FSE & Application Specialist.',
  photoUrl: '',
  photoUpdatedAt: 0,
  email: ''
};

// Kompres gambar di browser agar ringan & aman masuk ke dokumen Firestore
function compressImageFile(file, maxSize = 480, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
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
        if (!ctx) return reject(new Error('Canvas tidak tersedia.'));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function getDisplayPhotoSrc(photoUrl, photoUpdatedAt) {
  if (!photoUrl) return '';
  if (photoUrl.startsWith('data:')) {
    return `${photoUrl}#t=${photoUpdatedAt || 1}`;
  }
  const sep = photoUrl.includes('?') ? '&' : '?';
  return `${photoUrl}${sep}t=${photoUpdatedAt || 1}`;
}

const INITIAL_TOOLS = [
  {
    id: 'bcc-3900',
    group: 'HEMATOLOGY',
    name: 'BCC-3900 3-Part Hematology Analyzer',
    subtitle: '3-Part Differential Hematology Analyzer',
    category: 'Hematology',
    throughput: '60 tes/jam',
    docName: 'SpecSheet_BCC-3900.pdf',
    principle: 'Electrical Impedance & Cyanide-Free Colorimetry',
    reagents: 'Diluent B39, Lyse B39, Probe Cleanser',
    errors: 'HGB Blank Error, Aperture Clog'
  },
  {
    id: 'bf-6900-7200',
    group: 'HEMATOLOGY',
    name: 'BF-6900 / BF-7200 5-Part Hematology Analyzer',
    subtitle: '5-Part Differential Hematology Analyzer (Autoloader Option)',
    category: 'Hematology',
    throughput: '60 tes/jam (BF-6900) | 90 tes/jam (BF-7200)',
    docName: 'Brochure_BF-6900_BF-7200_5Part.pdf',
    principle: 'Laser Scatter + Flow Cytometry + Impedance',
    reagents: 'BF Diluent, BF Lyse, Retic/DIFF Reagents',
    errors: 'DIFF Scatter Warning, Sample Probe Obstruction'
  },
  {
    id: 'cs-600b-1200',
    group: 'CLINICAL CHEMISTRY',
    name: 'CS-600B / CS-1200 Auto Chemistry Analyzer',
    subtitle: 'Fully Automated Clinical Chemistry Analyzer',
    category: 'Clinical Chemistry',
    throughput: '600 tes/jam (CS-600B) | 1200 tes/jam (CS-1200)',
    docName: 'Brochure_CS-600B_CS-1200.pdf',
    principle: 'Spectrophotometry & ISE Module',
    reagents: 'DIRUI Clinical Chemistry Reagents & ISE Solutions',
    errors: 'Photometer Lamp Check, Cuvette Washing Alert'
  },
  {
    id: 'fus-3000p',
    group: 'URINALYSIS',
    name: 'DIRUI FUS-3000P Urine Analyzer',
    subtitle: 'Automated Urine Chemistry & Sediment Analyzer',
    category: 'Urinalysis',
    throughput: '240 tes/jam (Kimia) | 120 tes/jam (Sedimen)',
    docName: 'Brochure_FUS-3000P.pdf',
    principle: 'Reflectance Photometry & Flow Digital Imaging',
    reagents: 'FUS-Sheath, FUS-Clean, Strip H11-800 / H13-Cr',
    errors: 'E-312 (Auto-focus deviation), E012 (Sheath Fluid)'
  },
  {
    id: 'dr-7000d',
    group: 'CLINICAL CHEMISTRY',
    name: 'DIRUI DR-7000D Semi-Auto Chemistry',
    subtitle: 'Semi-Automated Clinical Chemistry Analyzer',
    category: 'Clinical Chemistry',
    throughput: 'Endpoint, Fixed-time, Kinetic (7 Filter)',
    docName: 'User_Guide_DR-7000D.pdf',
    principle: 'Absorbance Photometry with Peltier Temp Control',
    reagents: 'DIRUI Liquid Clinical Chemistry Reagents',
    errors: 'Lamp Energy Low, Aspiration Volume Low'
  },
  {
    id: 'hc-300',
    group: 'URINALYSIS',
    name: 'DIRUI HC-300 Urine Strip Analyzer',
    subtitle: 'Automated Urine Strip Reader',
    category: 'Urinalysis',
    throughput: '300 strip/jam',
    docName: 'Quick_Guide_HC-300.pdf',
    principle: 'Dual-Wavelength Reflectance Photometry',
    reagents: 'Urine Reagent Strips H10 / H11 / H11-MA / H13-Cr',
    errors: 'Strip Position Error'
  }
];

const INITIAL_SCHEMAS = [
  {
    id: 'log_instalasi_rs',
    collectionName: 'install_logs',
    tableName: 'Log Instalasi & Lokasi RS',
    description: 'Catatan instalasi, commissioning, dan lokasi RS/Lab partner DIRUI',
    columns: [
      { name: 'Rumah Sakit / Lab', type: 'Teks' },
      { name: 'Tipe Alat', type: 'Teks' },
      { name: 'Kota / Provinsi', type: 'Teks' },
      { name: 'Status', type: 'Teks' }
    ]
  },
  {
    id: 'spare_parts_catalog',
    collectionName: 'spare_parts_catalog',
    tableName: 'Spare Parts & Consumables',
    description: 'Database manual suku cadang & part number DIRUI yang dapat diupdate kapan saja',
    columns: [
      { name: 'Part Number', type: 'Teks' },
      { name: 'Nama Komponen', type: 'Teks' },
      { name: 'Kompatibel Alat', type: 'Teks' },
      { name: 'Stok', type: 'Angka' }
    ]
  }
];

const INITIAL_RECORDS = [
  {
    id: 'rec-inst-1',
    schemaId: 'log_instalasi_rs',
    recordCode: 'rec-inst-1',
    values: {
      'Rumah Sakit / Lab': 'RSUD / Labkesda Partner',
      'Tipe Alat': 'DIRUI FUS-3000P',
      'Kota / Provinsi': 'Bekasi, Jawa Barat',
      'Status': 'Commissioning Selesai'
    }
  },
  {
    id: 'rec-sp-1',
    schemaId: 'spare_parts_catalog',
    recordCode: 'rec-sp-1',
    values: {
      'Part Number': 'DR-SP-3001',
      'Nama Komponen': 'Flowcell Sedimen & Seal Kit',
      'Kompatibel Alat': 'DIRUI FUS-3000P',
      'Stok': '12'
    }
  },
  {
    id: 'rec-sp-2',
    schemaId: 'spare_parts_catalog',
    recordCode: 'rec-sp-2',
    values: {
      'Part Number': 'DR-RG-1108',
      'Nama Komponen': 'Urine Strip H11-800 & Sheath Fluid',
      'Kompatibel Alat': 'DIRUI FUS-3000P',
      'Stok': '25'
    }
  }
];

const INITIAL_USERS = [
  { id: 'u-1', fullName: 'Aziz Subarkah', role: 'Service Manager', company: 'PT DIRUI Indonesia', city: 'Bekasi, Jawa Barat', email: 'aziz.subarkah@dirui-portal.id' },
  { id: 'u-2', fullName: 'Budi Santoso', role: 'Teknisi Partner', company: 'PT Medika Nusantara', city: 'Bandung, Jawa Barat', email: 'budi.teknisi@dirui-portal.id' },
  { id: 'u-3', fullName: 'Siti Nurhaliza', role: 'Application Specialist', company: 'Lab Diagnostik Nusantara', city: 'Makassar, Sulawesi Selatan', email: 'siti.app@dirui-portal.id' }
];

const INITIAL_FORUM = [
  {
    id: 'fp-1',
    instrument: 'FUS-3000P',
    category: 'Urinalysis',
    location: 'Bandung, Jawa Barat',
    title: 'FUS-3000P muncul peringatan E-312 saat running kontrol pagi, solusinya?',
    body: 'Selamat pagi Pak Aziz. Unit FUS-3000P di RSUD hari ini muncul E-312 (Auto-focus deviation) setelah ganti jerigen Sheath Fluid baru.',
    authorLine: 'Oleh: Budi Santoso (Teknisi Partner · PT Medika Nusantara)',
    managerName: 'Aziz Subarkah',
    managerRole: 'Service Manager',
    reply: 'Halo Pak Budi. Silakan lakukan Debubble 2 kali di menu Maintenance, tunggu 3 menit agar mikrobubble naik, lalu jalankan Focus Calibration menggunakan FUS Focus Control.'
  }
];

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState(GUEST_PROFILE);

  const [logoSrc, setLogoSrc] = useState(() => {
    try {
      return localStorage.getItem(LOGO_STORAGE_KEY) || '/dirui-logo.png';
    } catch {
      return '/dirui-logo.png';
    }
  });

  const handleLogoImgError = () => {
    setLogoSrc(DEFAULT_BRAND_SVG);
  };

  const handleUploadLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setLogoSrc(dataUrl);
      try {
        localStorage.setItem(LOGO_STORAGE_KEY, dataUrl);
      } catch {
        // abaikan
      }
      if (currentUser) {
        setDoc(doc(db, 'portal_settings', 'branding'), { logoUrl: dataUrl }, { merge: true }).catch(() => {});
      }
    };
    reader.readAsDataURL(file);
  };

  // Navigasi Utama: 'home' | 'catalog' | 'forum' | 'admin' | 'profile'
  const [activeNav, setActiveNav] = useState('home');
  const [adminSubTab, setAdminSubTab] = useState('db_manual');
  const [forumFilter, setForumFilter] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [homeInfoBanner, setHomeInfoBanner] = useState('');

  // Modal Auth
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regCompany, setRegCompany] = useState('PT DIRUI Indonesia');
  const [regCity, setRegCity] = useState('');
  const [regRole, setRegRole] = useState('Teknisi');
  const [authMsg, setAuthMsg] = useState('');

  // State Data
  const [tools, setTools] = useState(INITIAL_TOOLS);
  const [schemas, setSchemas] = useState(INITIAL_SCHEMAS);
  const [selectedSchemaId, setSelectedSchemaId] = useState('spare_parts_catalog');
  const [records, setRecords] = useState(INITIAL_RECORDS);
  const [usersList, setUsersList] = useState(INITIAL_USERS);
  const [trainings, setTrainings] = useState([]);
  const [forumPosts, setForumPosts] = useState(INITIAL_FORUM);

  // Form Buat Tabel & Kolom
  const [showCreateTable, setShowCreateTable] = useState(false);
  const [newTableTitle, setNewTableTitle] = useState('');
  const [newTableCollection, setNewTableCollection] = useState('custom_collection');
  const [newTableColsRaw, setNewTableColsRaw] = useState('Kode, Nama Item, Unit, Status');
  const [newColumnName, setNewColumnName] = useState('');
  const [newColumnType, setNewColumnType] = useState('Teks');

  // Modal Record (Tambah / Edit)
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [recordValues, setRecordValues] = useState({});

  // Modal Tambah / Edit Alat Katalog
  const [showToolModal, setShowToolModal] = useState(false);
  const [editingToolId, setEditingToolId] = useState(null);
  const [toolForm, setToolForm] = useState({
    group: 'HEMATOLOGY',
    name: '',
    subtitle: '',
    category: 'Hematology',
    throughput: '',
    docName: '',
    principle: '',
    reagents: '',
    errors: ''
  });

  // Forum Form & Balasan
  const [showAskModal, setShowAskModal] = useState(false);
  const [askTitle, setAskTitle] = useState('');
  const [askBody, setAskBody] = useState('');
  const [askInstrument, setAskInstrument] = useState('FUS-3000P');
  const [askCategory, setAskCategory] = useState('Urinalysis');
  const [replyDrafts, setReplyDrafts] = useState({});

  // Profil Form
  const [profileDraft, setProfileDraft] = useState(GUEST_PROFILE);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const isAdmin =
    Boolean(currentUser) &&
    (userProfile.role === 'Service Manager' ||
      userProfile.role === 'Admin' ||
      currentUser.email?.toLowerCase().includes('aziz'));

  useEffect(() => {
    let unsubAuth = () => {};
    try {
      unsubAuth = onAuthStateChanged(auth, async (user) => {
        setCurrentUser(user);
        if (!user) {
          setUserProfile(GUEST_PROFILE);
          setProfileDraft(GUEST_PROFILE);
          setAuthReady(true);
          return;
        }

        const isAziz = user.email?.toLowerCase().includes('aziz');
        const baseFallback = isAziz
          ? { ...MANAGER_DEFAULT_PROFILE, email: user.email || '' }
          : {
              ...GUEST_PROFILE,
              fullName: user.email?.split('@')[0] || 'User DIRUI',
              role: 'Teknisi',
              email: user.email || ''
            };

        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (snap.exists()) {
            const p = snap.data();
            const merged = {
              ...baseFallback,
              ...p,
              photoUpdatedAt: p.photoUpdatedAt || Date.now()
            };
            setUserProfile(merged);
            setProfileDraft(merged);
          } else {
            setUserProfile(baseFallback);
            setProfileDraft(baseFallback);
          }
        } catch {
          setUserProfile(baseFallback);
          setProfileDraft(baseFallback);
        } finally {
          setAuthReady(true);
        }
      });
    } catch {
      setAuthReady(true);
    }
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    const unsubs = [];
    try {
      unsubs.push(
        onSnapshot(collection(db, 'portal_tools'), (snap) => {
          if (!snap.empty) setTools(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        })
      );
      unsubs.push(
        onSnapshot(collection(db, 'portal_schemas'), (snap) => {
          if (!snap.empty) setSchemas(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        })
      );
      unsubs.push(
        onSnapshot(collection(db, 'portal_records'), (snap) => {
          if (!snap.empty) setRecords(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        })
      );
      unsubs.push(
        onSnapshot(collection(db, 'users'), (snap) => {
          if (!snap.empty) setUsersList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        })
      );
      unsubs.push(
        onSnapshot(collection(db, 'portal_forum'), (snap) => {
          if (!snap.empty) setForumPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        })
      );
      unsubs.push(
        onSnapshot(collection(db, 'portal_trainings'), (snap) => {
          setTrainings(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        })
      );
    } catch {
      // abaikan
    }
    return () => unsubs.forEach((u) => u());
  }, []);

  const activeSchema = schemas.find((s) => s.id === selectedSchemaId) || schemas[0];
  const activeRecords = records.filter((r) => r.schemaId === activeSchema?.id);

  // Schema & Record Handlers
  const handleCreateNewTable = async (e) => {
    e.preventDefault();
    if (!newTableTitle.trim()) return;
    const cols = newTableColsRaw
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .map((name) => ({ name, type: 'Teks' }));
    const id = `tbl-${Date.now()}`;
    const newSchema = {
      id,
      collectionName: (newTableCollection || newTableTitle).toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
      tableName: newTableTitle.trim(),
      description: 'Database manual dibuat oleh Service Manager',
      columns: cols.length ? cols : [{ name: 'Item', type: 'Teks' }, { name: 'Keterangan', type: 'Teks' }]
    };
    setSchemas((prev) => [...prev, newSchema]);
    setSelectedSchemaId(id);
    setNewTableTitle('');
    setShowCreateTable(false);
    if (currentUser) setDoc(doc(db, 'portal_schemas', id), newSchema).catch(() => {});
  };

  const handleAddColumn = async (e) => {
    e.preventDefault();
    if (!newColumnName.trim() || !activeSchema) return;
    const updatedSchema = {
      ...activeSchema,
      columns: [...activeSchema.columns, { name: newColumnName.trim(), type: newColumnType }]
    };
    setSchemas((prev) => prev.map((s) => (s.id === activeSchema.id ? updatedSchema : s)));
    setNewColumnName('');
    if (currentUser) setDoc(doc(db, 'portal_schemas', activeSchema.id), updatedSchema).catch(() => {});
  };

  const openAddRecordModal = () => {
    setEditingRecordId(null);
    const initialVals = {};
    (activeSchema?.columns || []).forEach((c) => {
      initialVals[c.name] = '';
    });
    setRecordValues(initialVals);
    setShowRecordModal(true);
  };

  const openEditRecordModal = (rec) => {
    setEditingRecordId(rec.id);
    setRecordValues({ ...(rec.values || {}) });
    setShowRecordModal(true);
  };

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    if (!activeSchema) return;
    if (editingRecordId) {
      setRecords((prev) => prev.map((r) => (r.id === editingRecordId ? { ...r, values: recordValues } : r)));
      if (currentUser) updateDoc(doc(db, 'portal_records', editingRecordId), { values: recordValues }).catch(() => {});
    } else {
      const id = `rec-${Date.now()}`;
      const newRec = { id, schemaId: activeSchema.id, recordCode: id, values: recordValues };
      setRecords((prev) => [newRec, ...prev]);
      if (currentUser) setDoc(doc(db, 'portal_records', id), newRec).catch(() => {});
    }
    setShowRecordModal(false);
  };

  const handleDeleteRecord = async (id) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (currentUser) deleteDoc(doc(db, 'portal_records', id)).catch(() => {});
  };

  const handleDeleteSchema = async (id) => {
    if (schemas.length <= 1) return;
    const remaining = schemas.filter((s) => s.id !== id);
    setSchemas(remaining);
    if (selectedSchemaId === id) setSelectedSchemaId(remaining[0].id);
    if (currentUser) deleteDoc(doc(db, 'portal_schemas', id)).catch(() => {});
  };

  // Katalog Alat Handlers
  const openAddToolModal = () => {
    setEditingToolId(null);
    setToolForm({
      group: 'HEMATOLOGY',
      name: '',
      subtitle: '',
      category: 'Hematology',
      throughput: '',
      docName: '',
      principle: '',
      reagents: '',
      errors: ''
    });
    setShowToolModal(true);
  };

  const openEditToolModal = (tool) => {
    setEditingToolId(tool.id);
    setToolForm({
      group: tool.group || 'HEMATOLOGY',
      name: tool.name || '',
      subtitle: tool.subtitle || '',
      category: tool.category || 'Hematology',
      throughput: tool.throughput || '',
      docName: tool.docName || '',
      principle: tool.principle || '',
      reagents: tool.reagents || '',
      errors: tool.errors || ''
    });
    setShowToolModal(true);
  };

  const handleSaveTool = async (e) => {
    e.preventDefault();
    if (!toolForm.name.trim()) return;
    if (editingToolId) {
      const updated = { id: editingToolId, ...toolForm };
      setTools((prev) => prev.map((t) => (t.id === editingToolId ? updated : t)));
      if (currentUser) setDoc(doc(db, 'portal_tools', editingToolId), updated).catch(() => {});
    } else {
      const id = `tool-${Date.now()}`;
      const created = { id, ...toolForm };
      setTools((prev) => [created, ...prev]);
      if (currentUser) setDoc(doc(db, 'portal_tools', id), created).catch(() => {});
    }
    setShowToolModal(false);
  };

  const handleDeleteTool = async (id) => {
    setTools((prev) => prev.filter((t) => t.id !== id));
    if (currentUser) deleteDoc(doc(db, 'portal_tools', id)).catch(() => {});
  };

  // Forum Handlers
  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    if (!askTitle.trim()) return;
    const post = {
      id: `fp-${Date.now()}`,
      instrument: askInstrument,
      category: askCategory,
      location: userProfile.city || 'Indonesia',
      title: askTitle.trim(),
      body: askBody.trim(),
      authorLine: `Oleh: ${userProfile.fullName} (${userProfile.role} · ${userProfile.company})`,
      managerName: MANAGER_DEFAULT_PROFILE.fullName,
      managerRole: MANAGER_DEFAULT_PROFILE.role,
      reply: ''
    };
    setForumPosts((prev) => [post, ...prev]);
    setAskTitle('');
    setAskBody('');
    setShowAskModal(false);
    if (currentUser) setDoc(doc(db, 'portal_forum', post.id), post).catch(() => {});
  };

  const handleSendReply = async (postId) => {
    const text = (replyDrafts[postId] || '').trim();
    if (!text) return;
    const responderName = currentUser ? userProfile.fullName : MANAGER_DEFAULT_PROFILE.fullName;
    const responderRole = currentUser ? userProfile.role : MANAGER_DEFAULT_PROFILE.role;
    setForumPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, reply: text, managerName: responderName, managerRole: responderRole }
          : p
      )
    );
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    if (currentUser) {
      updateDoc(doc(db, 'portal_forum', postId), {
        reply: text,
        managerName: responderName,
        managerRole: responderRole
      }).catch(() => {});
    }
  };

  // Profil & Auth Handlers
  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileSavedMsg('Pilih berkas gambar (JPG, PNG, atau WEBP).');
      return;
    }
    try {
      const compressedDataUrl = await compressImageFile(file, 480, 0.78);
      const stamp = Date.now();
      setProfileDraft((prev) => ({
        ...prev,
        photoUrl: compressedDataUrl,
        photoUpdatedAt: stamp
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
    const payload = {
      ...profileDraft,
      photoUpdatedAt: stamp,
      email: currentUser?.email || profileDraft.email || ''
    };
    const updated = { ...userProfile, ...payload };
    setUserProfile(updated);
    setProfileDraft(payload);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid), payload, { merge: true });
