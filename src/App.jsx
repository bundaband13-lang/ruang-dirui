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

const LOGO_KEY = 'ruang_dirui_custom_logo_v1';

const DEFAULT_BRAND_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="48" viewBox="0 0 160 48">
      <rect width="160" height="48" rx="8" fill="#ffffff"/>
      <text x="14" y="33" font-family="Arial, sans-serif" font-weight="900" font-style="italic" font-size="30" fill="#c8102e">DIRUI</text>
    </svg>`
  );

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
  bio: 'Service Manager & Super Administrator Ruang DIRUI.',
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
    description: 'Database manual suku cadang & part number DIRUI',
    columns: [
      { name: 'Part Number', type: 'Teks' },
      { name: 'Nama Komponen', type: 'Teks' },
      { name: 'Kompatibel Alat', type: 'Teks' },
      { name: 'Stok', type: 'Angka' }
    ]
  }
];

const INITIAL_RECORDS = [
  { id: 'rec-inst-1', schemaId: 'log_instalasi_rs', recordCode: 'rec-inst-1', values: { 'Rumah Sakit / Lab': 'RSUD / Labkesda Partner', 'Tipe Alat': 'DIRUI FUS-3000P', 'Kota / Provinsi': 'Bekasi, Jawa Barat', Status: 'Commissioning Selesai' } },
  { id: 'rec-sp-1', schemaId: 'spare_parts_catalog', recordCode: 'rec-sp-1', values: { 'Part Number': 'DR-SP-3001', 'Nama Komponen': 'Flowcell Sedimen & Seal Kit', 'Kompatibel Alat': 'DIRUI FUS-3000P', Stok: '12' } }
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
  const [homeInfoBanner, setHomeInfoBanner] = useState('');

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
  const [selectedSchemaId, setSelectedSchemaId] = useState('spare_parts_catalog');
  const [records, setRecords] = useState(INITIAL_RECORDS);
  const [usersList, setUsersList] = useState(INITIAL_USERS);
  const [trainings, setTrainings] = useState([]);
  const [forumPosts, setForumPosts] = useState(INITIAL_FORUM);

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
  const [moduleDocs, setModuleDocs] = useState([
    {
      id: 'mod-1',
      menu: 'Klinik Mandiri & Error Code',
      title: 'Cepat Atasi E-312 & Debubble FUS-3000P',
      instrument: 'FUS-3000P',
      desc: 'Cek Sheath Fluid, jalankan Debubble 2x, tunggu 3 menit, lalu Focus Calibration.',
      fileName: 'SOP_Error_FUS-3000P.pdf',
      fileUrl: ''
    },
    {
      id: 'mod-2',
      menu: 'Validasi & Catatan Klinis',
      title: 'Panduan Verifikasi QC & Parameter Hematologi',
      instrument: 'BCC-3900 / BF-6900',
      desc: 'Langkah kontrol kualitas harian dan evaluasi hasil parameter darah.',
      fileName: 'QC_Guide_Hematology.pdf',
      fileUrl: ''
    },
    {
      id: 'mod-3',
      menu: 'Kit Proposal & Deck Produk',
      title: 'Profil Solusi Instrumen DIRUI untuk RS & Lab',
      instrument: 'CS-600B / FUS-3000P / BCC-3900',
      desc: 'Ringkasan keunggulan operasional, throughput, dan efisiensi biaya tes.',
      fileName: 'DIRUI_Solution_Deck.pdf',
      fileUrl: ''
    },
    {
      id: 'mod-4',
      menu: 'Cek Kesiapan Pra-Instalasi',
      title: 'Standar Ruangan, Daya, Air & Limbah Instrumen',
      instrument: 'Semua Seri DIRUI',
      desc: 'Acuan persiapan lokasi sebelum tim teknis melakukan instalasi & commissioning.',
      fileName: 'PreInstall_Standard_DIRUI.pdf',
      fileUrl: ''
    },
    {
      id: 'mod-5',
      menu: 'Tur Teknis & Kalibrasi Wilayah',
      title: 'Agenda Kunjungan & Refreshment Operator Daerah',
      instrument: 'Nasional',
      desc: 'Jadwal pendampingan teknis dan kalibrasi berkala di wilayah mitra & RS.',
      fileName: 'Jadwal_Tur_Teknis.pdf',
      fileUrl: ''
    }
  ]);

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

  const [preInstallChecks, setPreInstallChecks] = useState({
    power: false,
    grounding: false,
    waterDrain: false,
    roomTemp: false,
    reagentReady: false
  });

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
            ? { ...fallback, ...snap.data(), role: isOwner ? 'Service Manager' : (snap.data().role === 'Service Manager' ? 'Teknisi' : (snap.data().role || 'Teknisi')), photoUpdatedAt: snap.data().photoUpdatedAt || Date.now() }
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
    } catch {}
    return () => unsubs.forEach((u) => u());
  }, []);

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
      description: 'Database manual Ruang DIRUI',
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

  const initials = (userProfile.fullName || 'PT').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const activeAvatar = getPhotoSrc(userProfile.photoUrl, userProfile.photoUpdatedAt);
  const draftAvatar = getPhotoSrc(profileDraft.photoUrl, profileDraft.photoUpdatedAt);

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-900 pb-24">
      <header className="bg-gradient-to-b from-[#0b1f4b] via-[#132c63] to-[#193572] text-white rounded-b-[32px] shadow-md max-w-xl mx-auto px-4 pt-4 pb-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="bg-white rounded-xl px-2.5 py-1 flex items-center shadow-sm">
              <img src={logoSrc} alt="DIRUI" onError={() => setLogoSrc(DEFAULT_BRAND_SVG)} className="h-6 w-auto object-contain" />
            </div>
            <span className="text-xs font-semibold text-blue-100">Ruang DIRUI</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={handleShare} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center" title="Bagikan Link">
              {copiedLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Share2 className="w-4 h-4" />}
            </button>
            {currentUser ? (
              <button onClick={() => signOut(auth)} className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1">
                <LogOut className="w-3.5 h-3.5" /> Keluar
              </button>
            ) : (
              <button onClick={() => { setAuthMode('login'); setShowAuthModal(true); }} className="px-3.5 py-1.5 rounded-full bg-[#1e3f85] hover:bg-[#274ea1] border border-white/20 text-xs font-bold">
                Masuk / Daftar
              </button>
            )}
            <button onClick={() => setActiveNav('profile')} className="w-8 h-8 rounded-full bg-white text-[#0b1f4b] font-extrabold text-xs flex items-center justify-center shadow overflow-hidden" title="Profil">
              {activeAvatar ? <img src={activeAvatar} alt="Profil" className="w-full h-full object-cover" /> : initials}
            </button>
          </div>
        </div>

        <div className="mb-3">
          <h1 className="text-[22px] font-extrabold tracking-tight">{authReady ? `Halo, ${userProfile.fullName}` : 'Memuat Ruang DIRUI...'}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="px-3 py-0.5 rounded-full bg-white/15 text-white text-xs font-bold">{userProfile.role}</span>
            <span className="inline-flex items-center gap-1 text-xs text-blue-100"><MapPin className="w-3.5 h-3.5 text-rose-300" />{userProfile.city}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 bg-[#0a1b3f]/75 border border-white/10 rounded-full px-3.5 py-2 mb-3.5 text-xs">
          <div className="flex items-center gap-1.5 truncate">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">Service Manager: <strong>{MANAGER_PROFILE.fullName}</strong></span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold text-[11px] shrink-0">
            {currentUser ? 'Cloud Sync Aktif' : 'Mode Publik'}
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari alat atau kode error, mis. FUS-3000P / E-312" className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white text-slate-800 placeholder:text-slate-400 text-sm shadow-sm focus:outline-none" />
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 mt-4 space-y-4">
        {activeNav === 'home' && (
          <>
            {homeInfoBanner && (
              <div className="bg-blue-50 border border-blue-200 text-[#0e224d] rounded-2xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
                <span>{homeInfoBanner}</span>
                <button onClick={() => setHomeInfoBanner('')}><X className="w-4 h-4" /></button>
              </div>
            )}

            <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#0e224d] flex items-center justify-center shrink-0">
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
                  className="px-3 py-2 rounded-xl bg-[#0e224d] text-white text-xs font-bold shrink-0"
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
                  className="pt-2 border-t border-slate-100 space-y-2 text-xs"
                >
                  <input
                    type="text"
                    required
                    placeholder="Nama RS / Lab / Klinik / Partner"
                    value={bookingForm.facility}
                    onChange={(e) => setBookingForm({ ...bookingForm, facility: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border bg-slate-50"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Kota / Provinsi"
                      value={bookingForm.city}
                      onChange={(e) => setBookingForm({ ...bookingForm, city: e.target.value })}
                      className="px-3 py-2 rounded-xl border bg-slate-50"
                    />
                    <input
                      type="date"
                      value={bookingForm.preferredDate}
                      onChange={(e) => setBookingForm({ ...bookingForm, preferredDate: e.target.value })}
                      className="px-3 py-2 rounded-xl border bg-slate-50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={bookingForm.instrument}
                      onChange={(e) => setBookingForm({ ...bookingForm, instrument: e.target.value })}
                      className="px-3 py-2 rounded-xl border bg-white font-semibold"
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
                      className="px-3 py-2 rounded-xl border bg-white font-semibold"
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
                  <div key={bk.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{bk.facility} &bull; {bk.instrument}</p>
                      <p className="text-[11px] text-slate-500">{bk.serviceType} &bull; {bk.city} {bk.preferredDate ? `(${bk.preferredDate})` : ''}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0e224d] text-[10px] font-extrabold shrink-0">
                      {bk.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">LAYANAN &amp; MODUL DIRUI</span>
                <button onClick={() => { setActiveNav('admin'); setAdminSubTab('db_manual'); }} className="text-xs font-bold text-[#c8102e] hover:underline">+ Database Manual &amp; CMS</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Klinik Mandiri & Error Code', badge: moduleDocs.filter((m) => m.menu === 'Klinik Mandiri & Error Code').length, icon: BookOpen, action: () => setActiveModuleMenu('Klinik Mandiri & Error Code') },
                  { label: 'Validasi & Catatan Klinis', badge: moduleDocs.filter((m) => m.menu === 'Validasi & Catatan Klinis').length, icon: FileText, action: () => setActiveModuleMenu('Validasi & Catatan Klinis') },
                  { label: 'Kit Proposal & Deck Produk', badge: moduleDocs.filter((m) => m.menu === 'Kit Proposal & Deck Produk').length, icon: Presentation, action: () => setActiveModuleMenu('Kit Proposal & Deck Produk') },
                  { label: 'Cek Kesiapan Pra-Instalasi', badge: moduleDocs.filter((m) => m.menu === 'Cek Kesiapan Pra-Instalasi').length, icon: LayoutGrid, action: () => setActiveModuleMenu('Cek Kesiapan Pra-Instalasi') },
                  { label: 'Tur Teknis & Kalibrasi Wilayah', badge: moduleDocs.filter((m) => m.menu === 'Tur Teknis & Kalibrasi Wilayah').length, icon: Calendar, action: () => setActiveModuleMenu('Tur Teknis & Kalibrasi Wilayah') },
                  { label: 'Katalog & Beban Tes Alat', badge: tools.length, icon: FlaskConical, action: () => setActiveNav('catalog') }
                ].map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <button key={tile.label} onClick={tile.action} className="relative bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200/80 flex items-center gap-3 text-left">
                      <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#e61938] text-white text-[10px] font-extrabold flex items-center justify-center">{tile.badge}</span>
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-[#0e224d] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-extrabold text-slate-800 leading-snug">{tile.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {activeModuleMenu && (
              <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase text-[#c8102e]">MODUL RUANG DIRUI</span>
                    <h3 className="text-base font-extrabold text-slate-900">{activeModuleMenu}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModuleMenu(null);
                      setEditingModuleId(null);
                      setModuleForm({ title: '', instrument: '', desc: '', fileName: '', fileUrl: '' });
                    }}
                    className="p-1.5 rounded-xl bg-slate-100 text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {activeModuleMenu === 'Cek Kesiapan Pra-Instalasi' && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-[#0e224d]">
                      <span>Checklist Kesiapan Lokasi Pelanggan</span>
                      <span>
                        {Object.values(preInstallChecks).filter(Boolean).length} / {Object.keys(preInstallChecks).length} Siap
                      </span>
                    </div>
                    {[
                      ['power', 'Daya listrik stabil & sesuai kebutuhan instrumen'],
                      ['grounding', 'Jalur grounding / arde terpasang & terukur aman'],
                      ['waterDrain', 'Akses air bersih & pembuangan limbah / drainase tersedia'],
                      ['roomTemp', 'Suhu & kelembaban ruang lab terkontrol, jauh dari sinar matahari langsung'],
                      ['reagentReady', 'Meja kerja kokoh & reagen / consumable utama siap']
                    ].map(([key, label]) => (
                      <label key={key} className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(preInstallChecks[key])}
                          onChange={(e) => setPreInstallChecks((prev) => ({ ...prev, [key]: e.target.checked }))}
                          className="rounded"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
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
                      <div key={item.id} className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-[#0e224d] text-[10px] font-extrabold mb-1">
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
                                className="px-2 py-1 rounded-lg bg-white border border-slate-200 font-bold"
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
                                className="p-1.5 rounded-lg bg-rose-50 text-[#c8102e]"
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
                              className="px-2.5 py-1 rounded-lg bg-[#0e224d] text-white font-bold text-[11px] shrink-0"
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
                    className="pt-3 border-t border-slate-200 space-y-2 text-xs"
                  >
                    <p className="font-extrabold text-[#0e224d]">
                      {editingModuleId ? `Edit Dokumen (${activeModuleMenu})` : `+ Upload / Tambah ke ${activeModuleMenu}`}
                    </p>
                    <input
                      type="text"
                      required
                      placeholder="Judul Dokumen / Materi / Jadwal"
                      value={moduleForm.title}
                      onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Seri Alat / Wilayah (mis. FUS-3000P, BCC-3900, Sulawesi)"
                      value={moduleForm.instrument}
                      onChange={(e) => setModuleForm({ ...moduleForm, instrument: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border bg-white"
                    />
                    <textarea
                      rows={2}
                      placeholder="Ringkasan panduan / catatan / jadwal..."
                      value={moduleForm.desc}
                      onChange={(e) => setModuleForm({ ...moduleForm, desc: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border bg-white"
                    />
                    <label className="w-full px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 font-bold flex items-center justify-center gap-1.5 cursor-pointer">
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
                          className="px-3 py-2.5 rounded-xl bg-slate-100 font-bold"
                        >
                          Batal
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </section>
            )}

            <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0e224d] uppercase">
                  <Database className="w-4 h-4 text-[#c8102e]" />
                  <span>DATABASE KUSTOM MANUAL ({schemas.length} TABEL)</span>
                </div>
                <button onClick={() => { setActiveNav('admin'); setAdminSubTab('db_manual'); }} className="text-xs font-bold text-slate-700 underline">Buka Data</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {schemas.map((sc) => {
                  const cnt = records.filter((r) => r.schemaId === sc.id).length;
                  return (
                    <button key={sc.id} onClick={() => { setSelectedSchemaId(sc.id); setActiveNav('admin'); setAdminSubTab('db_manual'); }} className="px-3.5 py-2 rounded-full border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800">
                      {sc.tableName} ({cnt})
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-2">
              <span className="inline-block text-[10px] font-extrabold uppercase text-[#c8102e]">KONSULTASI SERVICE MANAGER</span>
              <h3 className="text-base font-extrabold text-slate-900">Kendala alat atau kasus di lab?</h3>
              <p className="text-xs text-slate-500">Diskusikan langsung dengan tim &amp; Service Manager DIRUI</p>
              <div className="flex items-center justify-between pt-1 text-xs">
                <button onClick={() => setActiveNav('forum')} className="font-extrabold text-[#c8102e]">Buka Diskusi &rarr;</button>
                <span className="text-slate-400">Service Manager: {MANAGER_PROFILE.fullName}</span>
              </div>
            </section>
          </>
        )}

        {activeNav === 'catalog' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Katalog Instrumen DIRUI</h2>
                <p className="text-xs text-slate-500">{filteredTools.length} seri instrumen</p>
              </div>
              <button onClick={openAddTool} className="bg-[#0e224d] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /><span>Tambah Alat</span>
              </button>
            </div>
            {filteredTools.map((tool) => (
              <div key={tool.id} className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#0e224d] text-[10px] font-extrabold uppercase">{tool.group}</span>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => openEditTool(tool)} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1"><Edit3 className="w-3 h-3" /> Edit</button>
                    <button onClick={() => handleDeleteTool(tool.id)} className="p-1.5 rounded-lg bg-rose-50 text-[#c8102e]"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{tool.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{tool.subtitle}</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-2xl bg-slate-50 p-2.5">
                    <p className="text-[11px] text-slate-400 font-semibold">Throughput</p>
                    <p className="font-bold text-slate-800 mt-0.5 truncate">{tool.throughput || '-'}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-2.5">
                    <p className="text-[11px] text-slate-400 font-semibold">Dokumen</p>
                    <p className="font-bold text-[#0e224d] mt-0.5 truncate">{tool.docName || '-'}</p>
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
                <p className="text-xs text-slate-500">Diskusi tim teknis &amp; partner</p>
              </div>
              <button onClick={() => setShowAskModal(true)} className="bg-[#c8102e] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /><span>Tanya</span>
              </button>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {['Semua', 'Urinalysis', 'Hematology', 'Clinical Chemistry'].map((cat) => (
                <button key={cat} onClick={() => setForumFilter(cat)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${forumFilter === cat ? 'bg-[#0e224d] text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
                  {cat}
                </button>
              ))}
            </div>
            {filteredForum.map((fp) => (
              <div key={fp.id} className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#0e224d] font-extrabold text-[11px]">{fp.instrument}</span>
                  <span className="text-slate-400 text-[11px]">{fp.location}</span>
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">{fp.title}</h3>
                  {fp.body && <p className="text-xs text-slate-600 mt-1">{fp.body}</p>}
                  <p className="text-[11px] text-slate-400 mt-1.5">{fp.authorLine}</p>
                </div>
                {fp.reply && (
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-slate-900">{fp.managerName}</span>
                      <span className="px-2 py-0.5 rounded bg-[#0e224d] text-white text-[10px] font-bold">{fp.managerRole}</span>
                    </div>
                    <p className="text-xs text-slate-700">{fp.reply}</p>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input type="text" value={replyDrafts[fp.id] || ''} onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [fp.id]: e.target.value }))} placeholder={`Balas sebagai ${currentUser ? userProfile.fullName : MANAGER_PROFILE.fullName}...`} className="flex-1 px-3.5 py-2 rounded-full border border-slate-200 bg-slate-50 text-xs" />
                  <button onClick={() => handleSendReply(fp.id)} className="w-9 h-9 rounded-full bg-[#0e224d] text-white flex items-center justify-center shrink-0"><Send className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeNav === 'admin' && !isAdmin && (
          <section className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200/80 space-y-3 text-center">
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
              className="px-4 py-2 rounded-xl bg-[#0e224d] text-white text-xs font-bold"
            >
              Masuk Akun Admin
            </button>
          </section>
        )}

        {activeNav === 'admin' && isAdmin && (
          <>
            <section className="bg-gradient-to-br from-[#0e224d] via-[#132d66] to-[#0b1b3d] text-white rounded-3xl p-4 shadow-md space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#e61938] text-[10px] font-extrabold uppercase mb-1.5">
                    SUPER ADMIN • SERVICE MANAGER
                  </span>
                  <h2 className="text-base font-extrabold">{userProfile.fullName} &ndash; Database &amp; CMS Studio</h2>
                  <p className="text-xs text-blue-100/90 mt-0.5">Buat tabel manual, tambah/edit data, &amp; ganti logo DIRUI</p>
                </div>
                <Database className="w-5 h-5 text-amber-300 shrink-0" />
              </div>
              <div className="bg-[#1b3670]/90 border border-white/15 rounded-2xl p-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="bg-white rounded-xl px-2.5 py-1.5 shrink-0">
                    <img src={logoSrc} alt="DIRUI Brand" onError={() => setLogoSrc(DEFAULT_BRAND_SVG)} className="h-6 w-auto object-contain" />
                  </div>
                  <span className="text-xs font-semibold text-blue-100 truncate">Logo Brand Aktif</span>
                </div>
                <label className="cursor-pointer bg-white text-[#0e224d] font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0">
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
                  <button key={tab.id} onClick={() => setAdminSubTab(tab.id)} className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 ${active ? 'bg-[#c8102e] text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
                    <Icon className="w-3.5 h-3.5" /><span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {adminSubTab === 'db_manual' && (
              <div className="space-y-4">
                <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">Manual Database &amp; Schema Builder</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Buat tabel baru, tambah kolom, &amp; kelola data</p>
                    </div>
                    <button onClick={() => setShowCreateTable((v) => !v)} className="bg-[#0e224d] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 shrink-0">
                      <Plus className="w-3.5 h-3.5" /><span>Buat Tabel Baru</span>
                    </button>
                  </div>

                  {showCreateTable && (
                    <form onSubmit={handleCreateNewTable} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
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
                        <button key={sc.id} onClick={() => setSelectedSchemaId(sc.id)} className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 border ${sel ? 'bg-white text-slate-900 border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}>
                          {sc.tableName} ({cnt})
                        </button>
                      );
                    })}
                  </div>
                </section>

                {activeSchema && (
                  <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono text-slate-400">collection: {activeSchema.collectionName}</p>
                        <h4 className="text-base font-extrabold text-slate-900">{activeSchema.tableName}</h4>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button onClick={openAddRecord} className="bg-[#c8102e] text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1"><Plus className="w-3.5 h-3.5" /><span>+ Data</span></button>
                        {schemas.length > 1 && (
                          <button onClick={() => handleDeleteSchema(activeSchema.id)} className="p-2 rounded-xl border border-slate-200 text-slate-500"><Trash2 className="w-4 h-4" /></button>
                        )}
                      </div>
                    </div>

                    <form onSubmit={handleAddColumn} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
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
                      <button type="submit" className="w-full py-2 rounded-xl bg-[#0e224d] text-white text-xs font-bold">
                        Simpan Kolom Baru
                      </button>
                    </form>

                    <div className="space-y-2.5">
                      {filteredRecords.map((rec) => (
                        <div key={rec.id} className="rounded-2xl border border-slate-200 p-3.5 bg-white space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-mono text-slate-400">ID: {rec.recordCode || rec.id}</span>
                            <div className="flex items-center gap-1.5">
                              <button onClick={() => openEditRecord(rec)} className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-bold">Edit</button>
                              <button onClick={() => handleDeleteRecord(rec.id)} className="p-1.5 rounded-lg bg-rose-50 text-[#c8102e]"><Trash2 className="w-3.5 h-3.5" /></button>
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
              <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 space-y-2.5 text-xs">
                <h3 className="text-sm font-extrabold">Kelola Katalog Alat ({tools.length})</h3>
                {tools.map((t) => (
                  <div key={t.id} className="p-3 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div><p className="font-bold">{t.name}</p><p className="text-slate-500">{t.throughput}</p></div>
                    <button onClick={() => openEditTool(t)} className="px-2.5 py-1 rounded-lg bg-slate-100 font-bold">Edit</button>
                  </div>
                ))}
              </section>
            )}

            {adminSubTab === 'users_cms' && (
              <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 space-y-2.5 text-xs">
                <h3 className="text-sm font-extrabold">Daftar Pengguna</h3>
                {usersList.map((u) => (
                  <div key={u.id} className="p-3 rounded-2xl border border-slate-200">
                    <p className="font-extrabold">{u.fullName}</p>
                    <p className="text-slate-600">{u.role} &bull; {u.company}</p>
                    <p className="text-slate-500">Asal: <strong>{u.city}</strong></p>
                  </div>
                ))}
              </section>
            )}

            {adminSubTab === 'training_cms' && (
              <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 space-y-2 text-xs">
                <h3 className="text-sm font-extrabold">Permintaan Jadwal &amp; Training ({bookingList.length})</h3>
                {bookingList.map((bk) => (
                  <div key={bk.id} className="p-3 rounded-2xl border border-slate-200 flex items-center justify-between gap-2">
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
                      className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#0e224d] font-bold shrink-0"
                    >
                      {bk.status}
                    </button>
                  </div>
                ))}
              </section>
            )}

            {adminSubTab === 'berita_cms' && (
              <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 text-xs">
                <h3 className="text-sm font-extrabold mb-1">Berita &amp; SOP Teknis</h3>
                <p className="text-slate-600">SOP instalasi, kalibrasi, dan troubleshooting DIRUI IVD ({trainings.length + moduleDocs.length} materi aktif).</p>
              </section>
            )}
          </>
        )}

        {activeNav === 'profile' && (
          <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-[#0e224d] font-extrabold text-lg flex items-center justify-center overflow-hidden border border-slate-200">
                  {draftAvatar ? <img src={draftAvatar} alt="Foto Profil" className="w-full h-full object-cover" /> : initials}
                </div>
                <div>
                  <h2 className="text-base font-extrabold">{profileDraft.fullName}</h2>
                  <p className="text-xs font-semibold text-slate-600">{profileDraft.role}</p>
                  <p className="text-xs text-slate-400">{profileDraft.city}</p>
                </div>
              </div>
              <button type="button" onClick={() => { setAuthMode('register'); setShowAuthModal(true); }} className="px-3 py-1.5 rounded-full bg-rose-50 text-[#c8102e] text-xs font-extrabold">+ Akun Baru</button>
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
                <label className="px-3 py-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer bg-slate-50">
                  <ImageIcon className="w-4 h-4" /><span>Upload Foto</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <textarea rows={3} placeholder="Bio / Wilayah Kerja" value={profileDraft.bio} onChange={(e) => setProfileDraft({ ...profileDraft, bio: e.target.value })} className="w-full px-3 py-2 rounded-xl border" />
              <button type="submit" disabled={savingProfile} className="w-full py-3 rounded-xl bg-[#0e224d] text-white font-bold">{savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</button>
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
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0e224d] text-white font-bold">Simpan Instrumen</button>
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
              <h4 className="font-extrabold text-sm">{authMode === 'login' ? 'Masuk Akun Ruang DIRUI' : 'Daftar User Baru'}</h4>
              <button onClick={() => setShowAuthModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button type="button" onClick={() => setAuthMode('login')} className={`py-1.5 rounded-lg ${authMode === 'login' ? 'bg-white text-[#0e224d]' : 'text-slate-500'}`}>Masuk</button>
              <button type="button" onClick={() => setAuthMode('register')} className={`py-1.5 rounded-lg ${authMode === 'register' ? 'bg-white text-[#0e224d]' : 'text-slate-500'}`}>Daftar</button>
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

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40">
        <div className="max-w-xl mx-auto grid grid-cols-5 py-1.5">
          {[
            { id: 'home', label: 'Beranda', icon: Home },
            { id: 'catalog', label: 'Katalog', icon: FlaskConical },
            { id: 'forum', label: 'Forum', icon: MessageSquare },
            { id: 'admin', label: 'Admin/DB', icon: Database },
            { id: 'profile', label: 'Profil', icon: User }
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
