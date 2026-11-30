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
  const [userProfile, setUserProfile] = useState({
    fullName: 'Aziz Subarkah',
    role: 'Service Manager',
    company: 'PT DIRUI Indonesia',
    city: 'Bekasi, Jawa Barat',
    phone: '+62 812-0000-0001',
    bio: 'Service Manager & Super Administrator Ruang DIRUI. Mengkoordinasikan layanan teknis, commissioning, pelatihan FSE & Application Specialist.',
    photoUrl: '',
    email: ''
  });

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
  const [profileDraft, setProfileDraft] = useState({
    fullName: 'Aziz Subarkah',
    role: 'Service Manager',
    company: 'PT DIRUI Indonesia',
    city: 'Bekasi, Jawa Barat',
    phone: '+62 812-0000-0001',
    bio: 'Service Manager & Super Administrator Ruang DIRUI. Mengkoordinasikan layanan teknis, commissioning, pelatihan FSE & Application Specialist.',
    photoUrl: ''
  });
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  useEffect(() => {
    let unsubAuth = () => {};
    try {
      unsubAuth = onAuthStateChanged(auth, async (user) => {
        setCurrentUser(user);
        if (user) {
          try {
            const snap = await getDoc(doc(db, 'users', user.uid));
            if (snap.exists()) {
              const p = snap.data();
              setUserProfile((prev) => ({ ...prev, ...p }));
              setProfileDraft((prev) => ({ ...prev, ...p }));
            } else {
              const fallback = {
                fullName: user.email?.toLowerCase().includes('aziz') ? 'Aziz Subarkah' : user.email?.split('@')[0] || 'User DIRUI',
                role: user.email?.toLowerCase().includes('aziz') ? 'Service Manager' : 'Teknisi',
                company: 'PT DIRUI Indonesia',
                city: 'Bekasi, Jawa Barat',
                email: user.email || ''
              };
              setUserProfile((prev) => ({ ...prev, ...fallback }));
              setProfileDraft((prev) => ({ ...prev, ...fallback }));
            }
          } catch {
            // abaikan
          }
        }
      });
    } catch {
      // abaikan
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
      managerName: userProfile.fullName,
      managerRole: userProfile.role,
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
    setForumPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, reply: text, managerName: userProfile.fullName, managerRole: userProfile.role }
          : p
      )
    );
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    if (currentUser) {
      updateDoc(doc(db, 'portal_forum', postId), {
        reply: text,
        managerName: userProfile.fullName,
        managerRole: userProfile.role
      }).catch(() => {});
    }
  };

  // Profil & Auth Handlers
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setProfileDraft((prev) => ({ ...prev, photoUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const updated = { ...userProfile, ...profileDraft };
    setUserProfile(updated);
    setProfileSavedMsg('Perubahan profil berhasil disimpan.');
    setTimeout(() => setProfileSavedMsg(''), 2500);
    if (currentUser) {
      setDoc(doc(db, 'users', currentUser.uid), { ...profileDraft, email: currentUser.email }, { merge: true }).catch(() => {});
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthMsg('');
    try {
      if (authMode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        setUserProfile((prev) => ({
          ...prev,
          fullName: email.toLowerCase().includes('aziz') ? 'Aziz Subarkah' : prev.fullName || email.split('@')[0],
          email: cred.user.email
        }));
        setShowAuthModal(false);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const isAziz = email.toLowerCase().includes('aziz') || regName.toLowerCase().includes('aziz');
        const newProf = {
          ...userProfile,
          fullName: regName || 'User DIRUI',
          role: isAziz ? 'Service Manager' : regRole,
          company: regCompany || 'PT DIRUI Indonesia',
          city: regCity || 'Indonesia',
          email
        };
        setUserProfile(newProf);
        setProfileDraft(newProf);
        setUsersList((prev) => [{ id: cred.user.uid, ...newProf }, ...prev]);
        await setDoc(doc(db, 'users', cred.user.uid), newProf);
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

  const filteredTools = tools.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.name?.toLowerCase().includes(q) ||
      t.subtitle?.toLowerCase().includes(q) ||
      t.group?.toLowerCase().includes(q) ||
      t.throughput?.toLowerCase().includes(q) ||
      t.errors?.toLowerCase().includes(q)
    );
  });

  const filteredForum = forumPosts.filter((fp) => {
    const matchCat = forumFilter === 'Semua' || fp.category === forumFilter;
    if (!matchCat) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      fp.title?.toLowerCase().includes(q) ||
      fp.body?.toLowerCase().includes(q) ||
      fp.instrument?.toLowerCase().includes(q)
    );
  });

  const filteredRecords = activeRecords.filter((rec) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return Object.values(rec.values || {}).some((v) => String(v).toLowerCase().includes(q));
  });

  const initials = (userProfile.fullName || 'AS')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-900 pb-24">
      {/* HERO HEADER BIRU TUA */}
      <header className="bg-gradient-to-b from-[#0b1f4b] via-[#132c63] to-[#193572] text-white rounded-b-[32px] shadow-md max-w-xl mx-auto px-4 pt-4 pb-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="bg-white rounded-xl px-2.5 py-1 flex items-center shadow-sm">
              <img
                src={logoSrc}
                alt="DIRUI"
                onError={handleLogoImgError}
                className="h-6 w-auto object-contain"
              />
            </div>
            <span className="text-xs font-semibold text-blue-100 tracking-wide">Partner Hub</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleShare}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
              title="Bagikan Link"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Share2 className="w-4 h-4" />}
            </button>

            {currentUser ? (
              <button
                onClick={() => signOut(auth)}
                className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1 transition"
              >
                <LogOut className="w-3.5 h-3.5" /> Keluar
              </button>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-3.5 py-1.5 rounded-full bg-[#1e3f85] hover:bg-[#274ea1] border border-white/20 text-xs font-bold transition"
              >
                Masuk / Daftar
              </button>
            )}

            <button
              onClick={() => setActiveNav('profile')}
              className="w-8 h-8 rounded-full bg-white text-[#0b1f4b] font-extrabold text-xs flex items-center justify-center shadow"
              title="Profil"
            >
              {initials}
            </button>
          </div>
        </div>

        <div className="mb-3">
          <h1 className="text-[22px] font-extrabold tracking-tight leading-snug">
            Halo, {userProfile.fullName}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className="px-3 py-0.5 rounded-full bg-white/15 text-white text-xs font-bold">
              {userProfile.role}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-blue-100">
              <MapPin className="w-3.5 h-3.5 text-rose-300" />
              {userProfile.city}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 bg-[#0a1b3f]/75 border border-white/10 rounded-full px-3.5 py-2 mb-3.5 text-xs">
          <div className="flex items-center gap-1.5 truncate">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">
              Service Manager: <strong className="font-bold">{userProfile.fullName}</strong>
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold text-[11px] shrink-0">
            Cloud Sync Aktif
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari spesifikasi atau kode error, mis. FUS-3000P / E-312"
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white text-slate-800 placeholder:text-slate-400 text-sm shadow-sm focus:outline-none"
          />
        </div>
      </header>

      {/* BODY KONTEN */}
      <main className="max-w-xl mx-auto px-4 mt-4 space-y-4">
        {/* ================= TAB BERANDA ================= */}
        {activeNav === 'home' && (
          <>
            {homeInfoBanner && (
              <div className="bg-blue-50 border border-blue-200 text-[#0e224d] rounded-2xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
                <span>{homeInfoBanner}</span>
                <button onClick={() => setHomeInfoBanner('')}><X className="w-4 h-4" /></button>
              </div>
            )}

            {/* Training Customer Card */}
            <button
              onClick={() => {
                setActiveNav('admin');
                setAdminSubTab('training_cms');
              }}
              className="w-full text-left bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 flex items-center justify-between gap-3 hover:border-slate-300 transition"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-[#0e224d] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Training customer</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Ajukan verifikasi Application Specialist untuk mulai</p>
                </div>
              </div>
              <span className="text-slate-400 text-lg font-bold">&rsaquo;</span>
            </button>

            {/* MENU LAIN */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">MENU LAIN</span>
                <button
                  onClick={() => {
                    setActiveNav('admin');
                    setAdminSubTab('db_manual');
                  }}
                  className="text-xs font-bold text-[#c8102e] hover:underline"
                >
                  + Database Manual &amp; CMS
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Fitur alat', badge: tools.length, icon: FlaskConical, action: () => setActiveNav('catalog') },
                  { label: 'Belajar', badge: 2, icon: BookOpen, action: () => setHomeInfoBanner('Modul pembelajaran teknis & SOP DIRUI tersedia di menu Katalog/Admin.') },
                  { label: 'Artikel klinis', badge: 1, icon: FileText, action: () => setHomeInfoBanner('Catatan aplikasi klinis hematologi, kimia klinik & urinalisis DIRUI.') },
                  { label: 'Presentasi', badge: 1, icon: Presentation, action: () => setHomeInfoBanner('Deck presentasi produk & validasi analitik siap digunakan.') },
                  { label: 'Layout Lab', badge: 20, icon: LayoutGrid, action: () => setHomeInfoBanner('20 template layout laboratorium & instalasi instrumen DIRUI.') },
                  { label: 'Layar Event', badge: 1, icon: Calendar, action: () => setHomeInfoBanner('Agenda pelatihan & koordinasi teknis nasional DIRUI Indonesia.') }
                ].map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <button
                      key={tile.label}
                      onClick={tile.action}
                      className="relative bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 flex flex-col items-center justify-center gap-2.5 hover:border-slate-300 transition"
                    >
                      <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#e61938] text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                        {tile.badge}
                      </span>
                      <Icon className="w-6 h-6 text-[#0e224d]" />
                      <span className="text-xs font-bold text-slate-800 text-center">{tile.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* DATABASE KUSTOM MANUAL (2 TABEL) */}
            <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0e224d] uppercase tracking-wide">
                  <Database className="w-4 h-4 text-[#c8102e]" />
                  <span>DATABASE KUSTOM MANUAL ({schemas.length} TABEL)</span>
                </div>
                <button
                  onClick={() => {
                    setActiveNav('admin');
                    setAdminSubTab('db_manual');
                  }}
                  className="text-xs font-bold text-slate-700 underline hover:text-[#c8102e]"
                >
                  Buka Data
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {schemas.map((sc) => {
                  const cnt = records.filter((r) => r.schemaId === sc.id).length;
                  return (
                    <button
                      key={sc.id}
                      onClick={() => {
                        setSelectedSchemaId(sc.id);
                        setActiveNav('admin');
                        setAdminSubTab('db_manual');
                      }}
                      className="px-3.5 py-2 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 transition"
                    >
                      {sc.tableName} ({cnt})
                    </button>
                  );
                })}
              </div>
            </section>

            {/* HARI INI / FORUM TANYA */}
            <section className="space-y-2">
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="font-extrabold tracking-wider text-slate-500 uppercase">HARI INI</span>
                <button onClick={() => setActiveNav('forum')} className="font-bold text-slate-700 hover:underline">
                  Lihat semua ({forumPosts.length})
                </button>
              </div>

              <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3">
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#c8102e]">
                  FORUM TANYA
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Ada pertanyaan?</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Soal alat atau kasus lapangan DIRUI</p>
                </div>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    onClick={() => setActiveNav('forum')}
                    className="font-extrabold text-[#c8102e] hover:underline"
                  >
                    Tanya &rarr;
                  </button>
                  <span className="text-slate-400">Service Manager: {userProfile.fullName}</span>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ================= TAB KATALOG ================= */}
        {activeNav === 'catalog' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Katalog Instrumen DIRUI</h2>
                <p className="text-xs text-slate-500">
                  {filteredTools.length} seri instrumen &middot; Klik untuk detail &amp; brosur
                </p>
              </div>
              <button
                onClick={openAddToolModal}
                className="bg-[#0e224d] hover:bg-[#173575] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 shadow-sm shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Alat</span>
              </button>
            </div>

            {filteredTools.map((tool) => (
              <div
                key={tool.id}
                className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#0e224d] text-[10px] font-extrabold uppercase tracking-wider">
                    {tool.group || tool.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditToolModal(tool)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      onClick={() => handleDeleteTool(tool.id)}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-[#c8102e]"
                      title="Hapus Alat"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 leading-snug">{tool.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{tool.subtitle}</p>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 text-[#0e224d] flex items-center justify-center shrink-0">
                    <FlaskConical className="w-5 h-5" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-2.5">
                    <p className="text-[11px] text-slate-400 font-semibold">Throughput</p>
                    <p className="font-bold text-slate-800 mt-0.5 truncate">{tool.throughput || '-'}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-2.5">
                    <p className="text-[11px] text-slate-400 font-semibold">Dokumen</p>
                    <p className="font-bold text-[#0e224d] mt-0.5 truncate">{tool.docName || '-'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ================= TAB FORUM ================= */}
        {activeNav === 'forum' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Forum Tanya &amp; Kasus Teknis</h2>
                <p className="text-xs text-slate-500">Diskusi tim teknis &amp; partner dari berbagai daerah</p>
              </div>
              <button
                onClick={() => setShowAskModal(true)}
                className="bg-[#c8102e] hover:bg-[#a90c25] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 shadow-sm shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tanya</span>
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {['Semua', 'Urinalysis', 'Hematology', 'Clinical Chemistry'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setForumFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition ${
                    forumFilter === cat
                      ? 'bg-[#0e224d] text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredForum.map((fp) => (
              <div
                key={fp.id}
                className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#0e224d] font-extrabold text-[11px]">
                    {fp.instrument}
                  </span>
                  <span className="text-slate-400 inline-flex items-center gap-1 text-[11px]">
                    <MapPin className="w-3 h-3 text-[#c8102e]" /> {fp.location}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 leading-snug">{fp.title}</h3>
                  {fp.body && <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{fp.body}</p>}
                  <p className="text-[11px] text-slate-400 mt-2">{fp.authorLine}</p>
                </div>

                {fp.reply && (
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-slate-900">{fp.managerName}</span>
                      <span className="px-2 py-0.5 rounded bg-[#0e224d] text-white text-[10px] font-bold">
                        {fp.managerRole}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{fp.reply}</p>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={replyDrafts[fp.id] || ''}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [fp.id]: e.target.value }))}
                    placeholder={`Balas sebagai ${userProfile.fullName}...`}
                    className="flex-1 px-3.5 py-2 rounded-full border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:bg-white focus:border-[#0e224d]"
                  />
                  <button
                    onClick={() => handleSendReply(fp.id)}
                    className="w-9 h-9 rounded-full bg-[#0e224d] hover:bg-[#173575] text-white flex items-center justify-center shrink-0 transition"
                    title="Kirim Balasan"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ================= TAB ADMIN / DB ================= */}
        {activeNav === 'admin' && (
          <>
            <section className="bg-gradient-to-br from-[#0e224d] via-[#132d66] to-[#0b1b3d] text-white rounded-3xl p-4 shadow-md space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#e61938] text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
                    SUPER ADMIN &bull; SERVICE MANAGER
                  </span>
                  <h2 className="text-base font-extrabold leading-snug">
                    {userProfile.fullName} &ndash; Database &amp; CMS Studio
                  </h2>
                  <p className="text-xs text-blue-100/90 mt-0.5">
                    Buat tabel/database manual, tambah/edit data, &amp; ganti logo DIRUI
                  </p>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
                  <Database className="w-5 h-5 text-amber-300" />
                </div>
              </div>

              <div className="bg-[#1b3670]/90 border border-white/15 rounded-2xl p-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="bg-white rounded-xl px-2.5 py-1.5 shrink-0 flex items-center justify-center">
                    <img
                      src={logoSrc}
                      alt="DIRUI Brand"
                      onError={handleLogoImgError}
                      className="h-6 w-auto object-contain"
                    />
                  </div>
                  <span className="text-xs font-semibold text-blue-100 truncate">Logo Brand Aktif</span>
                </div>

                <label className="cursor-pointer bg-white hover:bg-slate-100 text-[#0e224d] font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0 shadow-sm transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Ganti Logo</span>
                  <input type="file" accept="image/*" onChange={handleUploadLogo} className="hidden" />
                </label>
              </div>
            </section>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {[
                { id: 'db_manual', label: 'Database Manual', icon: Database },
                { id: 'katalog_cms', label: 'Katalog Alat', icon: FlaskConical },
                { id: 'users_cms', label: `Users (${usersList.length})`, icon: User },
                { id: 'training_cms', label: `Training (${trainings.length})`, icon: ShieldCheck },
                { id: 'berita_cms', label: 'Berita/SOP', icon: FolderOpen }
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = adminSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setAdminSubTab(tab.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
                      isActive
                        ? 'bg-[#c8102e] text-white shadow-sm'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {adminSubTab === 'db_manual' && (
              <div className="space-y-4">
                <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        Manual Database &amp; Schema Builder
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        Buat database/tabel baru, tambah kolom, &amp; isi/update data manual
                      </p>
                    </div>
                    <button
                      onClick={() => setShowCreateTable((v) => !v)}
                      className="bg-[#0e224d] hover:bg-[#173575] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 shrink-0 shadow-sm transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Buat Tabel Baru</span>
                    </button>
                  </div>

                  {showCreateTable && (
                    <form
                      onSubmit={handleCreateNewTable}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-800">
                        <span>Buat Tabel / Database Baru</span>
                        <button type="button" onClick={() => setShowCreateTable(false)}>
                          <X className="w-4 h-4 text-slate-400" />
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="Nama Tabel (mis. Jadwal PM RS 2027)"
                        value={newTableTitle}
                        onChange={(e) => setNewTableTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Nama Collection (mis. pm_schedule)"
                        value={newTableCollection}
                        onChange={(e) => setNewTableCollection(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Kolom awal pisahkan koma (mis. Nama RS, Alat, Teknisi, Status)"
                        value={newTableColsRaw}
                        onChange={(e) => setNewTableColsRaw(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <button type="submit" className="px-4 py-2 rounded-xl bg-[#c8102e] text-white font-bold">
                        Simpan Tabel
                      </button>
                    </form>
                  )}

                  <div className="flex items-center gap-2 overflow-x-auto pt-1">
                    {schemas.map((sc) => {
                      const selected = activeSchema?.id === sc.id;
                      const count = records.filter((r) => r.schemaId === sc.id).length;
                      return (
                        <button
                          key={sc.id}
                          onClick={() => setSelectedSchemaId(sc.id)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 border transition ${
                            selected
                              ? 'bg-white text-slate-900 border-slate-900 shadow-xs'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {sc.tableName} ({count})
                        </button>
                      );
                    })}
                  </div>
                </section>

                {activeSchema && (
                  <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-mono text-slate-400">
                          collection: {activeSchema.collectionName}
                        </p>
                        <h4 className="text-base font-extrabold text-slate-900 mt-0.5">
                          {activeSchema.tableName}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          {activeSchema.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={openAddRecordModal}
                          className="bg-[#c8102e] hover:bg-[#a90c25] text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 shadow-sm transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+ Data</span>
                        </button>
                        {schemas.length > 1 && (
                          <button
                            onClick={() => handleDeleteSchema(activeSchema.id)}
                            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
                            title="Hapus Tabel"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <form
                      onSubmit={handleAddColumn}
                      className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3 space-y-2.5"
                    >
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        + TAMBAH KOLOM BARU KE &ldquo;{activeSchema.tableName}&rdquo;
                      </p>
                      <div className="grid grid-cols-5 gap-2">
                        <input
                          type="text"
                          placeholder="Nama Kolom (mis. Harga)"
                          value={newColumnName}
                          onChange={(e) => setNewColumnName(e.target.value)}
                          className="col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-[#0e224d]"
                        />
                        <select
                          value={newColumnType}
                          onChange={(e) => setNewColumnType(e.target.value)}
                          className="col-span-2 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                        >
                          <option value="Teks">Teks</option>
                          <option value="Angka">Angka</option>
                          <option value="Tanggal">Tanggal</option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-[#0e224d] hover:bg-[#173575] text-white text-xs font-bold transition"
                      >
                        Simpan Kolom Baru
                      </button>
                    </form>

                    <div className="space-y-2.5">
                      {filteredRecords.map((rec) => (
                        <div
                          key={rec.id}
                          className="rounded-2xl border border-slate-200 p-3.5 bg-white space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-slate-400">
                              ID: {rec.recordCode || rec.id}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => openEditRecordModal(rec)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
                              >
                                <Edit3 className="w-3 h-3" /> Edit
                              </button>
                              <button
                                onClick={() => handleDeleteRecord(rec.id)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-[#c8102e]"
                                title="Hapus Baris"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                            {activeSchema.columns.map((col) => (
                              <div key={col.name} className="truncate">
                                <span className="text-slate-500">{col.name}: </span>
                                <strong className="text-slate-800">{rec.values?.[col.name] || '-'}</strong>
                              </div>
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
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">Kelola Katalog Alat ({tools.length})</h3>
                  <button onClick={openAddToolModal} className="px-3 py-1.5 rounded-xl bg-[#0e224d] text-white font-bold">
                    + Tambah Alat
                  </button>
                </div>
                {tools.map((t) => (
                  <div key={t.id} className="p-3 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{t.name}</p>
                      <p className="text-slate-500">{t.throughput}</p>
                    </div>
                    <button onClick={() => openEditToolModal(t)} className="px-2.5 py-1 rounded-lg bg-slate-100 font-bold">
                      Edit
                    </button>
                  </div>
                ))}
              </section>
            )}

            {adminSubTab === 'users_cms' && (
              <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 space-y-2.5 text-xs">
                <h3 className="text-sm font-extrabold text-slate-900">Daftar Pengguna &amp; Asal Wilayah</h3>
                {usersList.map((u) => (
                  <div key={u.id} className="p-3 rounded-2xl border border-slate-200">
                    <p className="font-extrabold text-slate-900">{u.fullName}</p>
                    <p className="text-slate-600">{u.role} &bull; {u.company}</p>
                    <p className="text-slate-500 mt-0.5">Asal: <strong>{u.city}</strong></p>
                  </div>
                ))}
              </section>
            )}

            {adminSubTab === 'training_cms' && (
              <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 text-xs">
                <h3 className="text-sm font-extrabold text-slate-900 mb-1">Training Customer</h3>
                <p className="text-slate-500">Total pengajuan tercatat: {trainings.length}</p>
              </section>
            )}

            {adminSubTab === 'berita_cms' && (
              <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 space-y-2 text-xs">
                <h3 className="text-sm font-extrabold text-slate-900">Berita &amp; SOP Teknis</h3>
                <p className="text-slate-600">SOP instalasi, kalibrasi, dan panduan troubleshooting DIRUI IVD.</p>
              </section>
            )}
          </>
        )}

        {/* ================= TAB PROFIL ================= */}
        {activeNav === 'profile' && (
          <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-[#0e224d] font-extrabold text-lg flex items-center justify-center overflow-hidden shrink-0">
                  {profileDraft.photoUrl ? (
                    <img src={profileDraft.photoUrl} alt="Foto Profil" className="w-full h-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">{profileDraft.fullName}</h2>
                  <p className="text-xs font-semibold text-slate-600">{profileDraft.role}</p>
                  <p className="text-xs text-slate-400 inline-flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-[#c8102e]" /> {profileDraft.city}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setShowAuthModal(true);
                }}
                className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-[#c8102e] text-xs font-extrabold shrink-0"
              >
                + Akun Baru
              </button>
            </div>

            {profileSavedMsg && (
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">
                {profileSavedMsg}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={profileDraft.fullName}
                    onChange={(e) => setProfileDraft({ ...profileDraft, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Peran / Jabatan</label>
                  <select
                    value={profileDraft.role}
                    onChange={(e) => setProfileDraft({ ...profileDraft, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Service Manager">Service Manager</option>
                    <option value="Teknisi">Teknisi</option>
                    <option value="Application Specialist">Application Specialist</option>
                    <option value="Distributor Partner">Distributor Partner</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Asal Kota / Provinsi *</label>
                  <input
                    type="text"
                    required
                    value={profileDraft.city}
                    onChange={(e) => setProfileDraft({ ...profileDraft, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Instansi / RS / PT</label>
                  <input
                    type="text"
                    value={profileDraft.company}
                    onChange={(e) => setProfileDraft({ ...profileDraft, company: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 items-end">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. HP / WhatsApp</label>
                  <input
                    type="text"
                    value={profileDraft.phone}
                    onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Foto Profil</label>
                  <label className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-50">
                    <ImageIcon className="w-4 h-4 text-slate-500" />
                    <span>Upload Foto</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Bio / Catatan Wilayah Kerja</label>
                <textarea
                  rows={3}
                  value={profileDraft.bio}
                  onChange={(e) => setProfileDraft({ ...profileDraft, bio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white leading-relaxed"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#0e224d] hover:bg-[#173575] text-white font-bold transition"
              >
                Simpan Perubahan Profil
              </button>
            </form>
          </section>
        )}
      </main>

      {/* MODAL TAMBAH / EDIT RECORD */}
      {showRecordModal && activeSchema && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-slate-900 text-sm">
                {editingRecordId ? 'Edit Data' : `Tambah Data ke ${activeSchema.tableName}`}
              </h4>
              <button onClick={() => setShowRecordModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSaveRecord} className="space-y-2.5 text-xs">
              {activeSchema.columns.map((col) => (
                <div key={col.name}>
                  <label className="block font-bold text-slate-700 mb-1">
                    {col.name} <span className="text-slate-400 font-normal">({col.type})</span>
                  </label>
                  <input
                    type={col.type === 'Angka' ? 'number' : col.type === 'Tanggal' ? 'date' : 'text'}
                    required
                    value={recordValues[col.name] || ''}
                    onChange={(e) => setRecordValues({ ...recordValues, [col.name]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              ))}
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                Simpan Data
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT ALAT KATALOG */}
      {showToolModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-slate-900 text-sm">
                {editingToolId ? 'Edit Instrumen DIRUI' : 'Tambah Instrumen DIRUI'}
              </h4>
              <button onClick={() => setShowToolModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSaveTool} className="space-y-2.5 text-xs">
              <select
                value={toolForm.group}
                onChange={(e) => setToolForm({ ...toolForm, group: e.target.value, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border bg-white font-bold"
              >
                <option value="HEMATOLOGY">HEMATOLOGY</option>
                <option value="CLINICAL CHEMISTRY">CLINICAL CHEMISTRY</option>
                <option value="URINALYSIS">URINALYSIS</option>
              </select>
              <input
                type="text"
                required
                placeholder="Nama Instrumen (mis. BCC-3900 3-Part Hematology Analyzer)"
                value={toolForm.name}
                onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border"
              />
              <input
                type="text"
                placeholder="Subjudul / Deskripsi Singkat"
                value={toolForm.subtitle}
                onChange={(e) => setToolForm({ ...toolForm, subtitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border"
              />
              <input
                type="text"
                required
                placeholder="Throughput (mis. 60 tes/jam)"
                value={toolForm.throughput}
                onChange={(e) => setToolForm({ ...toolForm, throughput: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border"
              />
              <input
                type="text"
                placeholder="Nama Dokumen / Brosur (mis. SpecSheet_BCC-3900.pdf)"
                value={toolForm.docName}
                onChange={(e) => setToolForm({ ...toolForm, docName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0e224d] text-white font-bold">
                Simpan Instrumen
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL BUAT PERTANYAAN FORUM */}
      {showAskModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-slate-900 text-sm">Ajukan Pertanyaan Teknis</h4>
              <button onClick={() => setShowAskModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateQuestion} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Seri Alat (mis. FUS-3000P)"
                  value={askInstrument}
                  onChange={(e) => setAskInstrument(e.target.value)}
                  className="px-3 py-2 rounded-xl border"
                />
                <select
                  value={askCategory}
                  onChange={(e) => setAskCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl border bg-white"
                >
                  <option value="Urinalysis">Urinalysis</option>
                  <option value="Hematology">Hematology</option>
                  <option value="Clinical Chemistry">Clinical Chemistry</option>
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Judul Pertanyaan / Kode Error"
                value={askTitle}
                onChange={(e) => setAskTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border"
              />
              <textarea
                rows={3}
                required
                placeholder="Jelaskan kondisi alat atau gejala di lapangan..."
                value={askBody}
                onChange={(e) => setAskBody(e.target.value)}
                className="w-full p-3 rounded-xl border"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                Publikasikan Pertanyaan
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MASUK / DAFTAR */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-5 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-extrabold text-slate-900 text-sm">
                {authMode === 'login' ? 'Masuk Akun Ruang DIRUI' : 'Daftar User Baru'}
              </h4>
              <button onClick={() => setShowAuthModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`py-1.5 rounded-lg ${authMode === 'login' ? 'bg-white text-[#0e224d] shadow-xs' : 'text-slate-500'}`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`py-1.5 rounded-lg ${authMode === 'register' ? 'bg-white text-[#0e224d] shadow-xs' : 'text-slate-500'}`}
              >
                Daftar
              </button>
            </div>

            {authMsg && <p className="text-xs text-red-600 bg-red-50 p-2 rounded-xl">{authMsg}</p>}

            <form onSubmit={handleAuthSubmit} className="space-y-2.5 text-xs">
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
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Perusahaan / RS"
                      value={regCompany}
                      onChange={(e) => setRegCompany(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Kota / Wilayah Asal"
                      value={regCity}
                      onChange={(e) => setRegCity(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border"
                    />
                  </div>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border bg-white"
                  >
                    <option value="Teknisi">Teknisi</option>
                    <option value="Application Specialist">Application Specialist</option>
                    <option value="Distributor Partner">Distributor Partner</option>
                    <option value="Service Manager">Service Manager</option>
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
                minLength={6}
                placeholder="Password (min. 6 karakter)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#c8102e] text-white font-bold">
                {authMode === 'login' ? 'Masuk' : 'Daftar & Masuk'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* BOTTOM NAVIGATION */}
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
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                className={`flex flex-col items-center justify-center py-1 gap-0.5 text-[11px] font-bold transition ${
                  active ? 'text-[#c8102e]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}