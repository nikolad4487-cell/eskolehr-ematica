import StudentWorkbook from "./components/registry/StudentWorkbook";
import ElectronicIdentity from './components/ElectronicIdentity';
import DataQuality from './components/registry/DataQuality';
import YearClosure from './components/registry/YearClosure';
import WorkflowOverview from './components/registry/WorkflowOverview';
import ExpertWorkspace from './components/registry/ExpertWorkspace';
import ActiveSchoolSwitcher from './components/registry/ActiveSchoolSwitcher';
import BulkEnrollment from './components/registry/BulkEnrollment';
import EmaticaClassImport from './components/EmaticaClassImport';
import BulkSchoolingVerification from './components/registry/BulkSchoolingVerification';
import ControlledYearTransition from './components/registry/ControlledYearTransition';
import { SchoolPermissions, LinkExistingStaff } from './components/registry/SchoolPermissions';
import { downloadRows } from './lib/exportData.mjs';
import CertificateSeals from './components/registry/CertificateSeals';
import ClassDetailsEditor from './components/registry/ClassDetailsEditor';
import DocumentArchive from './components/registry/DocumentArchive';
import StudentEducationEditor from './components/registry/StudentEducationEditor';
import { SchoolRegistryEditor, StaffRegistryEditor } from './components/registry/RegistryEditors';
import CreateSchoolUserForm from './components/CreateSchoolUserForm';
import { createSchoolUser } from './lib/createSchoolUser';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  RefreshCw,
  School,
  Search,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';
import { hasSupabaseConfig, supabase } from './lib/supabase';

const EMATICA_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'schools', label: 'Škole', icon: Building2 },
  { id: 'years', label: 'Školske godine', icon: CalendarDays },
  { id: 'programs', label: 'Programi', icon: BookOpen },
  { id: 'subjects', label: 'Predmeti', icon: BookOpen },
  { id: 'classes', label: 'Razredi', icon: School },
  { id: 'students', label: 'Učenici', icon: Users },
  { id: 'student-workbook', label: 'Excel unos učenika', icon: FileText },
  { id: 'users', label: 'Popis djelatnika', icon: UserPlus },
  { id: 'textbooks', label: 'Udžbenici', icon: BookOpen },
  { id: 'enrollments', label: 'Upisi', icon: UserPlus },
  { id: 'education-records', label: 'Obrazovanje učenika', icon: BookOpen },
  { id: 'admissions', label: 'e-Upisi', icon: GraduationCap },
  { id: 'transfers', label: 'Premještaji učenika', icon: ArrowRightLeft },
  { id: 'weekly-assignments', label: 'Tjedna zaduženja', icon: ClipboardList },
  { id: 'transport', label: 'Prijevoz učenika', icon: ArrowRightLeft },
  { id: 'transition', label: 'Prijelaz školske godine', icon: GraduationCap },
  { id: 'sync', label: 'Sinkronizacija e-Dnevnik', icon: Database },
  { id: 'documents', label: 'Potvrde i isprave', icon: FileText },
  { id: 'certificates', label: 'Zaključivanje i svjedodžbe', icon: FileText },
  { id: 'history', label: 'Povijest promjena', icon: FileText },
  { id: 'tasks', label: 'Zadaci i potpunost podataka', icon: ClipboardList },
  { id: 'reports', label: 'Izvještaji', icon: ClipboardList },
  { id: 'exports', label: 'Izvoz podataka', icon: Download },
  { id: 'help', label: 'Pomoć', icon: ShieldAlert },
  { id: 'access', label: 'Administratori škola', icon: ShieldAlert },
];

const HOMEROOM_NAV_ITEMS = [
  { id: 'dashboard', label: 'Razrednički pregled', icon: LayoutDashboard },
  { id: 'students', label: 'Učenici', icon: Users },
  { id: 'enrollments', label: 'Upisi', icon: UserPlus },
  { id: 'admissions', label: 'e-Upisi', icon: GraduationCap },
  { id: 'transfers', label: 'Premještaji učenika', icon: ArrowRightLeft },
  { id: 'transition', label: 'Prijelaz školske godine', icon: GraduationCap },
  { id: 'sync', label: 'Sinkronizacija e-Dnevnik', icon: Database },
  { id: 'certificates', label: 'Zaključivanje i svjedodžbe', icon: FileText },
];

const STUDENT_NAV_ITEMS = [
  { id: 'dashboard', label: 'Moj pregled', icon: LayoutDashboard },
  { id: 'admissions', label: 'Prijave i prioriteti', icon: GraduationCap },
];

const TEACHER_ADMISSIONS_NAV_ITEMS = [
  { id: 'dashboard', label: 'Pregled modula', icon: LayoutDashboard },
  { id: 'admissions', label: 'Kandidature i ponuda', icon: GraduationCap },
];

const LOCKED_NAV_ITEMS = [
  { id: 'locked', label: 'Pristup', icon: ShieldAlert },
];

const EMATICA_NAV_GROUPS = [
  {
    id: 'institutions',
    label: 'Ustanove',
    icon: Building2,
    items: ['dashboard', 'schools', 'classes', 'years', 'programs', 'subjects'],
  },
  {
    id: 'staff',
    label: 'Djelatnici',
    icon: UserPlus,
    items: ['users', 'weekly-assignments', 'access'],
  },
  {
    id: 'students',
    label: 'Učenici',
    icon: Users,
    items: ['students', 'student-workbook', 'enrollments', 'education-records', 'transport', 'transfers', 'transition'],
  },
  {
    id: 'textbooks',
    label: 'Udžbenici',
    icon: BookOpen,
    items: ['textbooks'],
  },
  {
    id: 'reports',
    label: 'Izvješća',
    icon: FileText,
    items: ['reports', 'documents', 'certificates', 'history', 'tasks'],
  },
  {
    id: 'import-export',
    label: 'Eksport/import podataka',
    icon: Database,
    items: ['exports', 'sync', 'admissions'],
  },
  {
    id: 'help',
    label: 'Pomoć',
    icon: ShieldAlert,
    items: ['help'],
  },
];

const EMATICA_ADMIN_MODULES = [
  ['schools', 'Škole', 'Ustanove, kontakti i status rada'],
  ['years', 'Školske godine', 'Aktivne godine i arhiva evidencija'],
  ['programs', 'Programi', 'Smjerovi, trajanje i upisne kvote'],
  ['subjects', 'Predmeti', 'Nastavni predmeti i šifre'],
  ['classes', 'Razredi', 'Razredni odjeli, razrednici i programi'],
  ['students', 'Učenici', 'Matični podaci, statusi i kartice učenika'],
  ['users', 'Djelatnici', 'Administratori, razrednici, djelatnici i školske uloge'],
  ['textbooks', 'Udžbenici', 'Evidencija udžbenika i školskih popisa'],
  ['enrollments', 'Upisi', 'Dodjela učenika razredima i statusi upisa'],
  ['education-records', 'Obrazovanje učenika', 'Program, matična ustanova, razdoblja i obrazovni podaci'],
  ['transfers', 'Premještaji', 'Prijelazi učenika između razreda i ustanova'],
  ['weekly-assignments', 'Tjedna zaduženja', 'Nastava, ostala zaduženja, praksa i vježbe'],
  ['transport', 'Prijevoz učenika', 'Evidencija relacija, prijevoznika i prava na prijevoz'],
  ['transition', 'Prijelaz godine', 'Završetak i prijenos u novu školsku godinu'],
  ['sync', 'Sinkronizacija', 'Povezivanje podataka iz e-Dnevnika'],
  ['documents', 'Potvrde i isprave', 'Potvrde o školovanju i digitalno pečatiranje'],
  ['certificates', 'Svjedodžbe', 'Zaključivanje i završni dokumenti'],
  ['reports', 'Izvještaji', 'Pregledi za administraciju škole'],
  ['exports', 'Izvoz podataka', 'CSV/XLSX izvozi podataka prikazanih na ekranima'],
  ['help', 'Pomoć', 'Upute, podrška i opis rada u e-Matici'],
  ['access', 'Administratori škola', 'Dodjela školskih administratora i opseg pristupa'],
];

const APP_SECTIONS = {
  ematica: {
    id: 'ematica',
    label: 'e-Matica',
    shortLabel: 'e-Matica',
    productName: 'e-Matica',
    loginSubtitle: 'Mati\u010dne evidencije, prijelazi i svjedod\u017ebe',
    subtitle: 'Administracija, matične evidencije i završni dokumenti',
  },
  srednja: {
    id: 'srednja',
    label: 'Upisi u srednju',
    shortLabel: 'Srednja',
    productName: 'Upisi u srednju',
    loginSubtitle: 'Prijava kandidata za upis u srednje \u0161kole',
    subtitle: 'Kandidature i rang-liste za srednje škole',
  },
  fakulteti: {
    id: 'fakulteti',
    label: 'Upisi na fakultete',
    shortLabel: 'Fakulteti',
    productName: 'Upisi na fakultete',
    loginSubtitle: 'Prijava kandidata za upis na fakultete',
    subtitle: 'Kandidature i rang-liste za visoka učilišta',
  },
};

const APP_MODE = import.meta.env.VITE_APP_MODULE ?? 'all';
const SESSION_PREFIX = `skolehr:${typeof window === 'undefined' ? 'server' : window.location.hostname}:${APP_MODE}`;
const SESSION_KEYS = {
  activePage: `${SESSION_PREFIX}:activePage`,
  activeSection: `${SESSION_PREFIX}:activeSection`,
  lastRoute: `${SESSION_PREFIX}:lastRoute`,
  loadedUserId: `${SESSION_PREFIX}:loadedUserId`,
  profile: `${SESSION_PREFIX}:profile`,
  access: `${SESSION_PREFIX}:access`,
  studentRecord: `${SESSION_PREFIX}:studentRecord`,
};

function readSessionValue(key, fallback = null) {
  if (typeof window === 'undefined') return fallback;
  try {
    const value = window.sessionStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function writeSessionValue(key, value) {
  if (typeof window === 'undefined') return;
  try {
    if (value === null || value === undefined) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // The application remains usable when storage is unavailable.
  }
}

function clearUserSessionCache() {
  Object.values(SESSION_KEYS)
    .filter((key) => ![SESSION_KEYS.activePage, SESSION_KEYS.activeSection, SESSION_KEYS.lastRoute].includes(key))
    .forEach((key) => window.sessionStorage.removeItem(key));
}

function useSessionState(key, fallback = '') {
  const [value, setValue] = useState(() => readSessionValue(key, fallback));
  useEffect(() => {
    writeSessionValue(key, value);
  }, [key, value]);
  return [value, setValue];
}

function withTimeout(promise, label, timeoutMs = 12000) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = window.setTimeout(
      () => reject(new Error(`${label} nije dovršen na vrijeme.`)),
      timeoutMs
    );
  });

  return Promise.race([Promise.resolve(promise), timeout])
    .finally(() => window.clearTimeout(timeoutId));
}

function appAllowsSection(sectionId) {
  if (APP_MODE === 'ematica') return sectionId === APP_SECTIONS.ematica.id;
  if (APP_MODE === 'upisi') return sectionId !== APP_SECTIONS.ematica.id;
  return true;
}

const EMATICA_WORKFLOW = [
  ['Evidencija', 'Škole, godine, programi, razredi i učenici'],
  ['Statusi', 'Aktivan, ispisan, prebačen ili završio'],
  ['Prijelazi', 'Prijenos razreda i prijenosi između ustanova'],
  ['Dokumenti', 'Zaključivanje, potvrde i svjedodžbe'],
];

const SECONDARY_ADMISSIONS_WORKFLOW = [
  ['Povlačenje', 'Razrednik povlači učenike 8. razreda'],
  ['Prioriteti', 'Učenik slaže 1-10 izbora srednjih škola i smjerova'],
  ['Rangiranje', 'Sustav računa bodove, rang i kvote'],
  ['Upis', 'Kandidat se upisuje samo u jedan program'],
];

const HIGHER_ADMISSIONS_WORKFLOW = [
  ['Povlačenje', 'Razrednik povlači učenike završnih razreda'],
  ['Prioriteti', 'Učenik slaže 1-10 izbora fakulteta i programa'],
  ['Rangiranje', 'Sustav računa bodove, rang i kvote'],
  ['Upis', 'Kandidat se upisuje samo u jedan studijski program'],
];

const STUDENT_STATUSES = {
  ACTIVE: 'Aktivan',
  DROPPED_OUT: 'Ispisan',
  TRANSFERRED: 'Prebačen',
  GRADUATED: 'Završio',
};

function getPreferredSectionFromHost() {
  if (typeof window === 'undefined') return APP_SECTIONS.ematica.id;
  if (APP_MODE === 'ematica') return APP_SECTIONS.ematica.id;

  const forced = getForcedSectionFromHost();
  if (forced) return forced;

  const host = window.location.hostname.toLowerCase();
  if (host.startsWith('e-matica.') || host.startsWith('ematica.')) return APP_SECTIONS.ematica.id;
  if (APP_MODE === 'upisi') return APP_SECTIONS.srednja.id;
  return APP_SECTIONS.ematica.id;
}

function getForcedSectionFromHost() {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname.toLowerCase();
  if (host.startsWith('srednja.')) return APP_SECTIONS.srednja.id;
  if (host.startsWith('fakulteti.')) return APP_SECTIONS.fakulteti.id;
  if (host.startsWith('e-matica.') || host.startsWith('ematica.')) return APP_SECTIONS.ematica.id;
  if (APP_MODE === 'ematica') return APP_SECTIONS.ematica.id;
  return null;
}

function useSupabaseQuery(loader, deps = []) {
  const [state, setState] = useState({ data: [], loading: true, error: null });
  const generation = useRef(0);

  const reload = async () => {
    const currentGeneration = ++generation.current;
    if (!hasSupabaseConfig) {
      setState({ data: [], loading: false, error: 'Nedostaje Supabase konfiguracija u .env datoteci.' });
      return;
    }

    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const result = await loader();
      if (currentGeneration !== generation.current) return;
      setState({ data: result.data ?? [], loading: false, error: result.error?.message ?? null });
    } catch (error) {
      if (currentGeneration === generation.current) {
        setState({ data: [], loading: false, error: error instanceof Error ? error.message : 'Dohvat podataka nije uspio.' });
      }
    }
  };

  useEffect(() => {
    reload();
    return () => { generation.current++; };
  }, deps);

  return { ...state, reload };
}

function isStudentProfile(profile) {
  if (!profile) return false;

  if (profile.is_student === true || profile.student === true) return true;

  const roleKeys = ['role', 'user_role', 'account_type', 'profile_type', 'type'];
  const roleText = roleKeys
    .map((key) => profile[key])
    .filter(Boolean)
    .join(' ');

  const allText = Object.values(profile)
    .filter((value) => typeof value === 'string')
    .join(' ');

  const normalized = `${roleText} ${allText}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  return normalized.includes('student') || normalized.includes('ucenik');
}

function isTeacherProfile(profile, access) {
  if (access?.is_teacher) return true;
  if (!profile) return false;
  return normalizedProfileText(profile).includes('teacher') || normalizedProfileText(profile).includes('nastavnik') || normalizedProfileText(profile).includes('professor');
}

function isAdminProfile(profile, access) {
  if (access?.is_admin) return true;
  if (!profile) return false;
  const normalized = normalizedProfileText(profile);
  return normalized.includes('super_admin')
    || normalized.includes('main_admin')
    || normalized.includes('school_admin')
    || normalized.includes('admin')
    || normalized.includes('administrator')
    || normalized.includes('ravnatelj')
    || normalized.includes('strucna_sluzba');
}

function isSuperAdminProfile(profile, access) {
  if (access?.is_super_admin) return true;
  const role = String(profile?.access_role ?? '').toLowerCase();
  return role === 'super_admin' || role === 'main_admin';
}

function normalizedProfileText(profile) {
  return Object.values(profile ?? {})
    .filter((value) => typeof value === 'string')
    .join(' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getAdmissionsTrack(profile, access) {
  const level = access?.active_school_level ?? profile?.active_school_level ?? profile?.education_level;
  if (level === 'ELEMENTARY') return 'SECONDARY';
  if (level === 'SECONDARY') return 'HIGHER_EDUCATION';
  if (level === 'HIGHER') return 'HIGHER_EDUCATION';
  return 'UNKNOWN';
}

function getActiveSchoolLevel(profile, access, studentRecord = null) {
  return access?.active_school_level
    ?? profile?.active_school_level
    ?? profile?.education_level
    ?? studentRecord?.school_level
    ?? studentRecord?.education_level
    ?? null;
}

function getClassGradeLevel(record) {
  const direct = Number(record?.grade_level);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const match = String(record?.class_name ?? '').match(/\d+/);
  return match ? Number(match[0]) : null;
}

function isDifferentialClass(record) {
  return String(record?.class_name ?? '').trim().toUpperCase() === '4.K';
}

function getProgramDurationYears(record) {
  const duration = Number(record?.program_duration_years ?? record?.duration_years ?? record?.program_duration);
  return Number.isFinite(duration) && duration > 0 ? duration : null;
}

function isSecondaryAdmissionsEligibleStudent(studentRecord, schoolLevel) {
  return Boolean(studentRecord)
    && schoolLevel === 'ELEMENTARY'
    && getClassGradeLevel(studentRecord) === 8
    && String(studentRecord.student_status ?? 'ACTIVE') === 'ACTIVE';
}

function isHigherAdmissionsEligibleStudent(studentRecord, schoolLevel) {
  if (!studentRecord || schoolLevel !== 'SECONDARY' || isDifferentialClass(studentRecord)) return false;
  const gradeLevel = getClassGradeLevel(studentRecord);
  const duration = getProgramDurationYears(studentRecord);
  const finalGrade = duration ?? 4;
  return gradeLevel === finalGrade && String(studentRecord.student_status ?? 'ACTIVE') === 'ACTIVE';
}

function isClassEligibleForAdmissions(record, track) {
  if (track === 'SECONDARY') return getClassGradeLevel(record) === 8;
  if (track === 'HIGHER_EDUCATION') {
    if (isDifferentialClass(record)) return false;
    const gradeLevel = getClassGradeLevel(record);
    const duration = getProgramDurationYears(record);
    return duration ? gradeLevel === duration : [4, 5].includes(gradeLevel);
  }
  return false;
}

function getDeniedLoginMessage(section, isStudent) {
  if (section === APP_SECTIONS.ematica.id) {
    return isStudent
      ? 'e-Matici mogu pristupiti samo administratori i razrednici.'
      : 'Nemate pravo pristupa e-Matici.';
  }

  if (isStudent) {
    return 'Administrator jo\u0161 nije povukao podatke iz e-Dnevnika, molimo obavijestiti razrednika.';
  }

  if (section === APP_SECTIONS.srednja.id) {
    return 'Nemate pravo pristupa portalu za upis u srednju \u0161kolu.';
  }

  if (section === APP_SECTIONS.fakulteti.id) {
    return 'Nemate pravo pristupa portalu za upis na fakultete.';
  }

  return 'Nemate pravo pristupa ovom sustavu.';
}

function App() {
  const [activePage, setActivePage] = useSessionState(SESSION_KEYS.activePage, 'dashboard');
  const [activeSection, setActiveSection] = useSessionState(
    SESSION_KEYS.activeSection,
    getPreferredSectionFromHost()
  );
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(() => readSessionValue(SESSION_KEYS.profile, null));
  const [access, setAccess] = useState(() => readSessionValue(SESSION_KEYS.access, null));
  const [studentRecord, setStudentRecord] = useState(() => readSessionValue(SESSION_KEYS.studentRecord, null));
  const [studentRecordLoading, setStudentRecordLoading] = useState(false);
  const [studentRecordChecked, setStudentRecordChecked] = useState(
    () => Boolean(readSessionValue(SESSION_KEYS.studentRecord, null))
  );
  const [profileLoading, setProfileLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState('');
  const [pinCheckLoading, setPinCheckLoading] = useState(false);
  const [admissionsPinVerified, setAdmissionsPinVerified] = useState(false);
  const [admissionsPinContext, setAdmissionsPinContext] = useState(null);
  const pinVerificationStarted = useRef('');
  const currentUserIdRef = useRef('');
  const loadedUserIdRef = useRef(readSessionValue(SESSION_KEYS.loadedUserId, ''));
  const cachedStudentRecordRef = useRef(Boolean(readSessionValue(SESSION_KEYS.studentRecord, null)));
  const [passwordRecovery, setPasswordRecovery] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash.includes('type=recovery')
      || new URLSearchParams(window.location.search).get('type') === 'recovery';
  });

  useEffect(() => {
    const handleVisibilityChange = () => {
      console.log('VISIBILITY CHANGE', document.visibilityState);
    };
    const handleWindowFocus = () => {
      console.log('WINDOW FOCUS');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);

    const lastRoute = readSessionValue(SESSION_KEYS.lastRoute, '');
    if (lastRoute && lastRoute !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, '', lastRoute);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  useEffect(() => {
    writeSessionValue(SESSION_KEYS.lastRoute, `${window.location.pathname}${window.location.search}`);
  }, [activePage, activeSection]);

  useEffect(() => {
    if (!hasSupabaseConfig) {
      setAuthLoading(false);
      return;
    }

    const initializeSession = async () => {
      try {
        const { data, error } = await withTimeout(
          supabase.auth.getSession(),
          'Provjera prijave'
        );
        if (error) console.warn('[AUTH] Initial session check failed', error.message);

        const nextSession = data.session ?? null;
        const nextUserId = nextSession?.user?.id ?? '';
        const hasCachedUser = Boolean(nextUserId && loadedUserIdRef.current === nextUserId && profile);

        if (nextUserId && loadedUserIdRef.current && loadedUserIdRef.current !== nextUserId) {
          loadedUserIdRef.current = '';
          cachedStudentRecordRef.current = false;
          clearUserSessionCache();
          setProfile(null);
          setAccess(null);
          setStudentRecord(null);
        }

        currentUserIdRef.current = nextUserId;
        setProfileLoading(Boolean(nextUserId) && !hasCachedUser);
        if (!hasCachedUser) setStudentRecordChecked(false);
        setSession(nextSession);
      } catch (error) {
        console.warn('[AUTH] Initial session check failed', error);
        setSession(null);
        setProfileLoading(false);
      } finally {
        setAuthLoading(false);
      }
    };

    initializeSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      console.log('[AUTH] Auth Event:', event);
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
      }

      const nextUserId = nextSession?.user?.id ?? '';
      const isSameUser = Boolean(nextUserId && currentUserIdRef.current === nextUserId);
      const isLoadedUser = Boolean(nextUserId && loadedUserIdRef.current === nextUserId);

      if (event === 'TOKEN_REFRESHED') {
        currentUserIdRef.current = nextUserId;
        setSession(nextSession);
        return;
      }

      if (event === 'SIGNED_IN' && isSameUser && isLoadedUser) {
        setSession(nextSession);
        return;
      }

      if (event === 'SIGNED_OUT' || !nextUserId) {
        currentUserIdRef.current = '';
        loadedUserIdRef.current = '';
        clearUserSessionCache();
        setProfile(null);
        setAccess(null);
        setStudentRecord(null);
        setStudentRecordChecked(false);
        setProfileLoading(false);
        setSession(null);
        return;
      }

      if (loadedUserIdRef.current && loadedUserIdRef.current !== nextUserId) {
        loadedUserIdRef.current = '';
        cachedStudentRecordRef.current = false;
        clearUserSessionCache();
        setProfile(null);
        setAccess(null);
        setStudentRecord(null);
      }

      currentUserIdRef.current = nextUserId;
      setProfileLoading(!isLoadedUser);
      if (!isLoadedUser) setStudentRecordChecked(false);
      setSession(nextSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const loadProfile = async () => {
      if (!session?.user?.id) {
        setProfile(null);
        setAccess(null);
        setProfileLoading(false);
        return;
      }

      if (loadedUserIdRef.current === session.user.id && profile) {
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      try {
        const { data, error } = await withTimeout(
          supabase
            .from('user_profiles')
            .select('*')
            .eq('auth_user_id', session.user.id)
            .maybeSingle(),
          'Učitavanje korisničkog profila'
        );

        const nextProfile = error ? null : data;
        setProfile(nextProfile);
        writeSessionValue(SESSION_KEYS.profile, nextProfile);

        if (data?.auth_user_id) {
          const { data: accessData } = await withTimeout(
            supabase
              .from('v_ematica_user_access')
              .select('*')
              .eq('auth_user_id', session.user.id)
              .maybeSingle(),
            'Učitavanje korisničkih ovlasti'
          );
          const { data: schoolRoles } = await withTimeout(
            supabase
              .from('user_school_roles')
              .select('school_id,role,status')
              .eq('user_id', data.id)
              .in('role', ['SCHOOL_ADMIN', 'ADMIN', 'MAIN_ADMIN', 'EXPERT', 'PRINCIPAL']),
            'Učitavanje administratorskih uloga iz e-Dnevnika'
          );
          const ednevnikAdminRole = (schoolRoles ?? []).find(
            (item) => !['EXPERT','PRINCIPAL'].includes(item.role) && (!item.status || String(item.status).toUpperCase() === 'ACTIVE')
          );
          const principalRole = (schoolRoles ?? []).find(item => item.role === 'PRINCIPAL' && item.status === 'ACTIVE');
          const expertRole = (schoolRoles ?? []).find(item => item.role === 'EXPERT' && item.status === 'ACTIVE');
          let roleSchool = null;
          if (ednevnikAdminRole?.school_id) {
            const { data: schoolData } = await withTimeout(
              supabase
                .from('schools')
                .select('id,name,education_level')
                .eq('id', ednevnikAdminRole.school_id)
                .maybeSingle(),
              'Učitavanje škole administratora'
            );
            roleSchool = schoolData ?? null;
          }
          const nextAccess = {
            ...(accessData ?? {}),
            profile_id: accessData?.profile_id ?? data.id,
            auth_user_id: accessData?.auth_user_id ?? data.auth_user_id,
            email: accessData?.email ?? data.email,
            active_school_id: accessData?.active_school_id ?? ednevnikAdminRole?.school_id ?? expertRole?.school_id ?? principalRole?.school_id ?? null,
            is_expert: Boolean(expertRole),
            is_principal: Boolean(principalRole),
            active_school_name: accessData?.active_school_name ?? roleSchool?.name ?? null,
            active_school_level: accessData?.active_school_level ?? roleSchool?.education_level ?? null,
            is_school_admin: Boolean(accessData?.is_school_admin || ednevnikAdminRole),
            is_admin: Boolean(accessData?.is_admin || ednevnikAdminRole),
          };
          setAccess(nextAccess);
          writeSessionValue(SESSION_KEYS.access, nextAccess);
        } else {
          setAccess(null);
          writeSessionValue(SESSION_KEYS.access, null);
        }
        loadedUserIdRef.current = session.user.id;
        writeSessionValue(SESSION_KEYS.loadedUserId, session.user.id);
      } catch (error) {
        console.warn('[AUTH] Profile loading failed', error);
      } finally {
        setProfileLoading(false);
      }
    };

    loadProfile();
  }, [session?.user?.id]);

  const isPrincipal = Boolean(access?.is_principal || String(profile?.role).toUpperCase() === 'PRINCIPAL');
  const selectObserverSchool=async id=>{
    const result=await supabase.from('user_profiles').update({active_school_id:id}).eq('id',profile.id);
    if(result.error)throw new Error('Aktivnu školu nije moguće promijeniti. Provjerite aktivaciju nadogradnje radnih tijekova.');
    const nextProfile={...profile,active_school_id:id},nextAccess={...access,active_school_id:id};
    setProfile(nextProfile);setAccess(nextAccess);writeSessionValue(SESSION_KEYS.profile,nextProfile);writeSessionValue(SESSION_KEYS.access,nextAccess);
  };
  const isExpert = Boolean(access?.is_expert || String(profile?.role).toUpperCase() === 'EXPERT');
  const isStudent = !isExpert && !isPrincipal && (access?.is_student || isStudentProfile(profile));
  const isTeacher = isTeacherProfile(profile, access);
  const isAdmin = !isExpert && !isPrincipal && isAdminProfile(profile, access);
  const isSuperAdmin = isSuperAdminProfile(profile, access);
  const isHomeroomTeacher = !isExpert && !isPrincipal && Boolean(access?.is_homeroom_teacher);
  const forcedSection = getForcedSectionFromHost();
  const activeSchoolLevel = getActiveSchoolLevel(profile, access, studentRecord);

  useEffect(() => {
    const loadStudentRecord = async () => {
      if (!isStudent || !session?.user?.id) {
        setStudentRecord(null);
        setStudentRecordLoading(false);
        setStudentRecordChecked(true);
        return;
      }

      if (cachedStudentRecordRef.current && loadedUserIdRef.current === session.user.id && studentRecord) {
        cachedStudentRecordRef.current = false;
        setStudentRecordLoading(false);
        setStudentRecordChecked(true);
        return;
      }

      setStudentRecordChecked(false);
      setStudentRecordLoading(true);
      try {
        let result = null;

        if (profile?.id) {
          result = await withTimeout(
            supabase
              .from('v_ematica_students_current')
              .select('*')
              .eq('ednevnik_student_id', profile.id)
              .maybeSingle(),
            'Učitavanje podataka učenika'
          );
        }

        if ((!result || (!result.data && !result.error)) && session?.user?.email) {
          result = await withTimeout(
            supabase
              .from('v_ematica_students_current')
              .select('*')
              .eq('email', session.user.email)
              .maybeSingle(),
            'Učitavanje podataka učenika'
          );
        }

        const nextStudentRecord = result?.data ?? null;
        setStudentRecord(nextStudentRecord);
        writeSessionValue(SESSION_KEYS.studentRecord, nextStudentRecord);
      } catch (error) {
        console.warn('[AUTH] Student record loading failed', error);
      } finally {
        setStudentRecordLoading(false);
        setStudentRecordChecked(true);
      }
    };

    loadStudentRecord();
  }, [isStudent, profile?.id, session?.user?.id, session?.user?.email]);

  const canUseEmatica = isAdmin || isHomeroomTeacher || isExpert || isPrincipal;
  const admissionsTrack = getAdmissionsTrack(profile, access);
  const canUseSecondaryAdmissions = isStudent
    ? isSecondaryAdmissionsEligibleStudent(studentRecord, activeSchoolLevel)
    : (
        (activeSchoolLevel === 'ELEMENTARY' && (isAdmin || isHomeroomTeacher))
        || (activeSchoolLevel === 'SECONDARY' && isAdmin)
      );
  const canUseHigherAdmissions = isStudent
    ? isHigherAdmissionsEligibleStudent(studentRecord, activeSchoolLevel)
    : (
        (activeSchoolLevel === 'SECONDARY' && (isAdmin || isHomeroomTeacher))
        || (activeSchoolLevel === 'HIGHER' && isAdmin)
      );
  const canUseEmaticaInApp = appAllowsSection(APP_SECTIONS.ematica.id) && canUseEmatica;
  const canUseAdmissionsInApp = (
    (appAllowsSection(APP_SECTIONS.srednja.id) && canUseSecondaryAdmissions)
    || (appAllowsSection(APP_SECTIONS.fakulteti.id) && canUseHigherAdmissions)
  );
  const canUseActiveAdmissionsSection = activeSection === APP_SECTIONS.srednja.id
    ? canUseSecondaryAdmissions
    : canUseHigherAdmissions;
  const accessChecksReady = Boolean(session)
    && !authLoading
    && !passwordRecovery
    && !profileLoading
    && !studentRecordLoading
    && (!isStudent || studentRecordChecked);
  const deniedLoginMessage = accessChecksReady && (
    activeSection === APP_SECTIONS.ematica.id
      ? !canUseEmaticaInApp
      : !canUseActiveAdmissionsSection
  )
    ? getDeniedLoginMessage(activeSection, isStudent)
    : '';
  const requiresAdmissionsPin = accessChecksReady
    && isStudent
    && activeSection !== APP_SECTIONS.ematica.id
    && canUseActiveAdmissionsSection;
  const adminScope = {
    schoolId: access?.active_school_id ?? profile?.active_school_id ?? '',
    schoolName: access?.active_school_name ?? '',
    isScoped: !isSuperAdmin && Boolean(access?.active_school_id ?? profile?.active_school_id),
  };

  useEffect(() => {
    if (!deniedLoginMessage || !session) return;

    let cancelled = false;

    const signOutDeniedUser = async () => {
      setAuthNotice(deniedLoginMessage);
      await supabase.auth.signOut();
      if (cancelled) return;
      setSession(null);
      setProfile(null);
      setAccess(null);
      setStudentRecord(null);
      setStudentRecordChecked(false);
    };

    signOutDeniedUser();

    return () => {
      cancelled = true;
    };
  }, [deniedLoginMessage, session]);

  useEffect(() => {
    if (!requiresAdmissionsPin || !session) {
      setPinCheckLoading(false);
      setAdmissionsPinVerified(false);
      setAdmissionsPinContext(null);
      return;
    }

    let cancelled = false;

    const checkPinStatus = async () => {
      setPinCheckLoading(true);
      const track = activeSection === APP_SECTIONS.fakulteti.id
        ? 'HIGHER_EDUCATION'
        : 'SECONDARY';
      const { data, error } = await supabase.rpc('get_my_admission_pin_status', {
        p_track: track,
      });

      if (cancelled) return;

      const status = Array.isArray(data) ? data[0] : data;
      if (error) {
        setAdmissionsPinContext({
          track,
          error: error.message,
          maskedPhone: '',
          pinAssigned: false,
          retryAfterSeconds: 0,
        });
        setAdmissionsPinVerified(false);
        setPinCheckLoading(false);
        return;
      }

      if (!status?.candidate_exists) {
        setAuthNotice('Administrator jo\u0161 nije povukao podatke iz e-Dnevnika, molimo obavijestiti razrednika.');
        await supabase.auth.signOut();
        return;
      }

      setAdmissionsPinContext({
        track,
        error: '',
        maskedPhone: status.masked_phone ?? '',
        pinAssigned: Boolean(status.pin_assigned),
        retryAfterSeconds: Number(status.retry_after_seconds ?? 0),
      });
      setAdmissionsPinVerified(Boolean(status.pin_verified));
      setPinCheckLoading(Boolean(status.pin_assigned) && !status.pin_verified);
    };

    checkPinStatus();

    return () => {
      cancelled = true;
    };
  }, [activeSection, requiresAdmissionsPin, session]);

  useEffect(() => {
    if (
      !requiresAdmissionsPin
      || !session?.user?.id
      || !admissionsPinContext?.pinAssigned
      || admissionsPinVerified
    ) {
      return;
    }

    const verificationKey = `${session.user.id}:${admissionsPinContext.track}:${session.access_token?.slice(-16) ?? ''}`;
    if (pinVerificationStarted.current === verificationKey) return;
    pinVerificationStarted.current = verificationKey;

    const verifyLoginPin = async () => {
      const pin = window.sessionStorage.getItem('admissions_login_pin') ?? '';
      window.sessionStorage.removeItem('admissions_login_pin');

      if (!/^\d{4}$/.test(pin)) {
        setAuthNotice('Za prijavu u e-Upise potrebno je unijeti trajni PIN.');
        await supabase.auth.signOut();
        return;
      }

      const { data, error } = await supabase.functions.invoke('verify-admissions-pin', {
        body: { track: admissionsPinContext.track, pin },
      });

      if (error || data?.error || !data?.verified) {
        setAuthNotice(await getEdgeFunctionErrorMessage(data, error, 'PIN nije ispravan.'));
        await supabase.auth.signOut();
        return;
      }

      setAdmissionsPinVerified(true);
      setPinCheckLoading(false);
    };

    verifyLoginPin();
  }, [
    admissionsPinContext,
    admissionsPinVerified,
    requiresAdmissionsPin,
    session?.user?.id,
  ]);

  const availableSections = useMemo(() => {
    if (forcedSection && appAllowsSection(forcedSection)) {
      return [forcedSection];
    }

    const sections = [];

    if (canUseEmaticaInApp) {
      sections.push(APP_SECTIONS.ematica.id);
    }

    if (appAllowsSection(APP_SECTIONS.srednja.id) && canUseSecondaryAdmissions) {
      sections.push(APP_SECTIONS.srednja.id);
    }

    if (appAllowsSection(APP_SECTIONS.fakulteti.id) && canUseHigherAdmissions) {
      sections.push(APP_SECTIONS.fakulteti.id);
    }

    return [...new Set(sections.filter(appAllowsSection))];
  }, [canUseEmaticaInApp, canUseHigherAdmissions, canUseSecondaryAdmissions, forcedSection]);

  useEffect(() => {
    if (!availableSections.length) return;
    if (!availableSections.includes(activeSection)) {
      setActiveSection(availableSections[0]);
    }
  }, [activeSection, availableSections]);

  useEffect(() => {
    const preferred = getPreferredSectionFromHost();
    if (availableSections.includes(preferred) && preferred !== activeSection) {
      setActiveSection(preferred);
    }
  }, [activeSection, availableSections]);

  const admissionsNavItems = isStudent ? STUDENT_NAV_ITEMS : TEACHER_ADMISSIONS_NAV_ITEMS;
  const adminNavItems = isSuperAdmin
    ? EMATICA_NAV_ITEMS
    : EMATICA_NAV_ITEMS.filter((item) => item.id !== 'access');
  const navItems = activeSection === APP_SECTIONS.ematica.id
    ? (canUseEmaticaInApp ? (isPrincipal ? [{id:'principal',label:'Pregled ravnatelja',icon:BookOpen},{id:'history',label:'Povijest promjena',icon:FileText}] : isExpert ? [{id:'expert',label:'Stručna služba',icon:BookOpen}] : isAdmin ? adminNavItems : HOMEROOM_NAV_ITEMS) : LOCKED_NAV_ITEMS)
    : (canUseActiveAdmissionsSection ? admissionsNavItems : LOCKED_NAV_ITEMS);
  const groupedNavigation = activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && isAdmin
    ? EMATICA_NAV_GROUPS
        .map((group) => ({
          ...group,
          items: group.items
            .map((id) => navItems.find((item) => item.id === id))
            .filter(Boolean),
        }))
        .filter((group) => group.items.length > 0)
    : [];
  const hasGroupedNavigation = groupedNavigation.length > 0;

  useEffect(() => {
    if (!navItems.some((item) => item.id === activePage)) {
      setActivePage(navItems[0]?.id ?? 'locked');
    }
  }, [activePage, navItems]);

  const page = navItems.find((item) => item.id === activePage) ?? navItems[0];
  const PageIcon = page.icon;
  const activeNavGroup = groupedNavigation.find((group) => group.items.some((item) => item.id === activePage)) ?? groupedNavigation[0];
  const activeSectionMeta = APP_SECTIONS[activeSection] ?? APP_SECTIONS.ematica;
  const admissionsTitle = activeSection === APP_SECTIONS.fakulteti.id ? 'Upisi na fakultete' : 'Upisi u srednju';

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = `${activeSectionMeta.label} | ŠkoleHR Admin`;
    }
  }, [activeSectionMeta]);

  if (authLoading) {
    return <Splash label="Provjera prijave" />;
  }

  if (!hasSupabaseConfig) {
    return <ConfigMissing />;
  }

  if (passwordRecovery && session) {
    return (
      <PasswordRecovery
        section={activeSectionMeta}
        onComplete={async () => {
          await supabase.auth.signOut();
          setPasswordRecovery(false);
          setAuthNotice('Lozinka je uspje\u0161no promijenjena. Mo\u017eete se prijaviti.');
        }}
      />
    );
  }

  if (!session) {
    return (
      <Login
        section={activeSectionMeta}
        notice={authNotice}
        onClearNotice={() => setAuthNotice('')}
      />
    );
  }

  if (profileLoading) {
    return <Splash label="Učitavanje korisničkog profila" />;
  }

  if (studentRecordLoading) {
    return <Splash label="Provjera prava pristupa" />;
  }

  if (deniedLoginMessage) {
    return <Splash label="Provjera prava pristupa" />;
  }

  if (requiresAdmissionsPin && pinCheckLoading) {
    return <Splash label="Provjera SMS PIN-a" />;
  }

  if (requiresAdmissionsPin && !admissionsPinContext?.pinAssigned) {
    return (
      <FirstAdmissionsActivation
        section={activeSectionMeta}
        context={admissionsPinContext}
        onComplete={async (message) => {
          setAuthNotice(message);
          await supabase.auth.signOut();
        }}
        onCancel={() => supabase.auth.signOut()}
      />
    );
  }

  return (
    <div className={`app-shell ${hasGroupedNavigation ? 'has-subnav' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <School size={26} />
          <div>
            <strong>{activeSectionMeta.productName}</strong>
            <span>Samostalni sustav za e-Maticu i upise</span>
          </div>
        </div>
        <nav className="nav-list" aria-label="Glavna navigacija">
          {(hasGroupedNavigation ? activeNavGroup?.items ?? [] : navItems).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={activePage === item.id ? 'active' : ''}
                onClick={() => setActivePage(item.id)}
                type="button"
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-footer__label">{hasGroupedNavigation ? 'Podizbornik' : 'Aktivni modul'}</div>
          <strong>{hasGroupedNavigation ? activeNavGroup?.label : activeSectionMeta.label}</strong>
          <span>{hasGroupedNavigation ? activeSectionMeta.label : activeSectionMeta.subtitle}</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-main">
            <div className="breadcrumb-line">e-Matica / Administracija</div>
            <div className="section-switcher" aria-label="Moduli sustava">
              {availableSections.map((sectionId) => {
                const section = APP_SECTIONS[sectionId];
                return (
                  <button
                    key={sectionId}
                    type="button"
                    className={activeSection === sectionId ? 'active' : ''}
                    onClick={() => setActiveSection(sectionId)}
                  >
                    {section.shortLabel}
                  </button>
                );
              })}
            </div>
            {hasGroupedNavigation && (
              <nav className="main-tabs" aria-label="Glavne kartice e-Matice">
                {groupedNavigation.map((group) => {
                  const Icon = group.icon;
                  const active = activeNavGroup?.id === group.id;
                  return (
                    <button
                      key={group.id}
                      className={active ? 'active' : ''}
                      type="button"
                      onClick={() => setActivePage(group.items[0].id)}
                    >
                      <Icon size={17} />
                      <span>{group.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
            <div className="page-title">
              <PageIcon size={24} />
              <h1>{page.label}</h1>
            </div>
            <p>{activeSectionMeta.subtitle}</p>
          </div>
          <div className="topbar-actions">
            {isAdmin&&<ActiveSchoolSwitcher currentSchoolId={profile?.active_school_id||access?.active_school_id}/>}
            <div className="user-chip">
              <span>Prijavljeni korisnik</span>
              <strong>{getProfileDisplayName(profile ?? session.user.user_metadata ?? { email: session.user.email })}</strong>
            </div>
            <button className="icon-text" type="button" onClick={() => supabase.auth.signOut()} title="Odjava">
              <LogOut size={18} />
              <span>Odjava</span>
            </button>
          </div>
        </header>

        <section className="content">
          {activeSection === APP_SECTIONS.ematica.id && (isAdmin || isPrincipal) && activePage === 'history' && <WorkflowOverview schoolId={adminScope.schoolId} history />}
          {activeSection === APP_SECTIONS.ematica.id && isAdmin && activePage === 'tasks' && <><DataQuality schoolId={adminScope.schoolId} onOpen={(id)=>{window.sessionStorage.setItem(`${SESSION_PREFIX}:students:selectedStudentId`,JSON.stringify(id));setActivePage('students');}}/><WorkflowOverview schoolId={adminScope.schoolId} /></>}

          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && isExpert && <ExpertWorkspace initialSchoolId={adminScope.schoolId} onSchoolChange={selectObserverSchool} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && isPrincipal && activePage !== 'history' && <ExpertWorkspace readOnly initialSchoolId={adminScope.schoolId} onSchoolChange={selectObserverSchool} />}
          {activeSection === APP_SECTIONS.ematica.id && !canUseEmaticaInApp && !isExpert && !isPrincipal && activePage === 'locked' && <AccessLocked section={activeSection} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && activePage === 'dashboard' && (isAdmin ? <Dashboard onNavigate={setActivePage} isSuperAdmin={isSuperAdmin} /> : <HomeroomDashboard profile={profile} />)}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'schools' && <Schools adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'years' && <SchoolYears adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'programs' && <Programs adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'subjects' && <Subjects adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'classes' && <Classes adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && activePage === 'students' && <Students scopeProfile={profile} isAdmin={isAdmin} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'student-workbook' && <StudentWorkbookPage />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'users' && <StaffDirectory adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'textbooks' && <ExtendedAdminModule type="textbooks" />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && activePage === 'enrollments' && <Enrollments isAdmin={isAdmin} adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'education-records' && <ExtendedAdminModule type="education-records" adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && activePage === 'admissions' && <AdmissionsModule track={admissionsTrack} profile={profile} session={session} access={access} isStudent={false} isManager />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && activePage === 'transfers' && <Transfers />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'weekly-assignments' && <ExtendedAdminModule type="weekly-assignments" adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'transport' && <ExtendedAdminModule type="transport" adminScope={adminScope} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && activePage === 'transition' && <YearTransition schoolId={adminScope.schoolId} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && activePage === 'sync' && <EdnevnikSync />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'documents' && <DocumentArchive />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && activePage === 'certificates' && <YearEndCertificates scopeProfile={profile} isAdmin={isAdmin} />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'reports' && <Reports />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'exports' && <ExportsHub />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isAdmin && activePage === 'help' && <ExtendedAdminModule type="help" />}
          {activeSection === APP_SECTIONS.ematica.id && canUseEmaticaInApp && !isExpert && !isPrincipal && isSuperAdmin && activePage === 'access' && <AccessManagement />}

          {activeSection !== APP_SECTIONS.ematica.id && canUseActiveAdmissionsSection && activePage === 'dashboard' && (
            <AdmissionsHome
              title={admissionsTitle}
              section={activeSectionMeta}
              isStudent={isStudent}
              isManager={!isStudent}
            />
          )}
          {activeSection !== APP_SECTIONS.ematica.id && canUseActiveAdmissionsSection && activePage === 'admissions' && (
            <AdmissionsModule
              track={activeSection === APP_SECTIONS.fakulteti.id ? 'HIGHER_EDUCATION' : 'SECONDARY'}
              profile={profile}
              session={session}
              access={access}
              isStudent={isStudent}
              isManager={!isStudent}
            />
          )}
          {activeSection !== APP_SECTIONS.ematica.id && !canUseActiveAdmissionsSection && activePage === 'locked' && <AccessLocked section={activeSection} />}
        </section>
      </main>
    </div>
  );
}

function normalizeLoginEmail(value) {
  let normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) return '';
  if (normalized === 'skole' || normalized === 'skole@skolehr.xyz') {
    return 'skola@skolehr.xyz';
  }
  if (!normalized.includes('@')) return `${normalized}@skolehr.xyz`;
  return normalized.replace(/@eskole\.(me|hr)$/i, '@skolehr.xyz');
}

function getAuthErrorMessage(error) {
  const message = String(error?.message ?? '').toLowerCase();
  if (message.includes('invalid login credentials')) {
    return 'Korisni\u010dko ime ili lozinka nisu ispravni.';
  }
  if (message.includes('email not confirmed')) {
    return 'E-mail adresa jo\u0161 nije potvr\u0111ena.';
  }
  if (message.includes('rate limit') || message.includes('too many requests')) {
    return 'Previ\u0161e poku\u0161aja. Pri\u010dekajte nekoliko minuta i poku\u0161ajte ponovno.';
  }
  return error?.message || 'Prijava trenutno nije dostupna.';
}

async function getEdgeFunctionErrorMessage(data, error, fallback) {
  if (data?.error) return data.error;

  try {
    const response = error?.context;
    if (response && typeof response.clone === 'function') {
      const body = await response.clone().json();
      if (body?.error) return body.error;
    }
  } catch {
    // Use the SDK error message below when the response body is unavailable.
  }

  return error?.message || fallback;
}

function Login({ section = APP_SECTIONS.ematica, notice = '', onClearNotice = () => {} }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [pinRequired, setPinRequired] = useState(false);
  const [pinRequirementLoading, setPinRequirementLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const hasEmailDomain = email.includes('@');
  const isAdmissionsLogin = section.id !== APP_SECTIONS.ematica.id;

  const checkPinRequirement = async (value = email) => {
    if (!isAdmissionsLogin || !String(value).trim()) {
      setPinRequired(false);
      return false;
    }

    setPinRequirementLoading(true);
    const { data, error: requirementError } = await supabase.rpc(
      'admission_login_requires_pin',
      { p_username: String(value).trim() },
    );
    setPinRequirementLoading(false);

    if (requirementError) return false;
    const required = Boolean(data);
    setPinRequired(required);
    return required;
  };

  useEffect(() => {
    if (!isAdmissionsLogin || !email.trim()) {
      setPinRequired(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      checkPinRequirement(email);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [email, isAdmissionsLogin]);

  const signIn = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    onClearNotice();
    const requiresPin = await checkPinRequirement();
    if (requiresPin && !/^\d{4}$/.test(pin)) {
      setLoading(false);
      setError('Unesite svoj četveroznamenkasti PIN.');
      return;
    }

    if (isAdmissionsLogin) {
      if (requiresPin) {
        window.sessionStorage.setItem('admissions_login_pin', pin);
      } else {
        window.sessionStorage.removeItem('admissions_login_pin');
      }
    }

    const normalizedEmail = normalizeLoginEmail(email);
    let { error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (authError && normalizedEmail.endsWith('@skolehr.xyz')) {
      const legacyEmail = normalizedEmail.replace(/@skolehr\.xyz$/i, '@eskole.me');
      ({ error: authError } = await supabase.auth.signInWithPassword({
        email: legacyEmail,
        password,
      }));
    }
    setLoading(false);
    if (authError) setError(getAuthErrorMessage(authError));
  };

  const requestPasswordReset = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    onClearNotice();

    const normalizedEmail = normalizeLoginEmail(email);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: window.location.origin,
    });

    setLoading(false);
    if (resetError) {
      setError(getAuthErrorMessage(resetError));
      return;
    }

    setMessage('Poveznica za promjenu lozinke poslana je na va\u0161 e-mail.');
  };

  return (
    <main className="auth-screen">
      <form className="auth-panel" onSubmit={resetMode ? requestPasswordReset : signIn}>
        <div className="auth-brand">
          <School size={34} />
          <span>ŠkoleHR</span>
        </div>
        <div className="auth-heading">
          <h1>{resetMode ? 'Promjena lozinke' : section.productName}</h1>
          <p>{resetMode ? 'Unesite korisni\u010dko ime ili e-mail adresu.' : section.loginSubtitle}</p>
        </div>
        <label>
          E-mail
          <div className="email-input">
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="text"
              inputMode="email"
              autoComplete="username"
              placeholder="ime.prezime"
              aria-label="E-mail ili korisnicko ime"
              required
            />
            {!hasEmailDomain && <span aria-hidden="true">@skolehr.xyz</span>}
          </div>
        </label>
        {!resetMode && (
          <label>
            Lozinka
            <div className="password-input">
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                title={showPassword ? 'Sakrij lozinku' : 'Prika\u017ei lozinku'}
                aria-label={showPassword ? 'Sakrij lozinku' : 'Prika\u017ei lozinku'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
        )}
        {!resetMode && isAdmissionsLogin && pinRequired && (
          <label>
            PIN
            <input
              className="pin-login-input"
              value={pin}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="0000"
              maxLength={4}
              required
            />
          </label>
        )}
        {notice && <p className="login-notice">{notice}</p>}
        {message && <p className="login-notice">{message}</p>}
        {error && <p className="error">{error}</p>}
        <button className="primary" type="submit" disabled={loading || pinRequirementLoading}>
          {loading || pinRequirementLoading ? <Loader2 className="spin" size={18} /> : <CheckCircle2 size={18} />}
          <span>{resetMode ? 'Po\u0161alji poveznicu' : 'Prijavi se'}</span>
        </button>
        <button
          className="auth-link"
          type="button"
          onClick={() => {
            setResetMode((current) => !current);
            setError('');
            setMessage('');
          }}
        >
          {resetMode ? 'Povratak na prijavu' : 'Zaboravili ste lozinku?'}
        </button>
      </form>
    </main>
  );
}

function FirstAdmissionsActivation({ section, context, onComplete, onCancel }) {
  const [phone, setPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('STUDENT_PHONE');
  const [error, setError] = useState(context?.error ?? '');
  const [sending, setSending] = useState(false);

  const sendPin = async (event) => {
    event.preventDefault();
    const digits = phone.replace(/\D/g, '');

    if (deliveryMethod === 'STUDENT_PHONE' && !/^\d{9}$/.test(digits)) {
      setError('Unesite broj mobitela od 9 znamenki, primjerice 915828966.');
      return;
    }

    setSending(true);
    setError('');
    const { data, error: functionError } = await supabase.functions.invoke('send-admissions-pin', {
      body: {
        track: context?.track,
        phone_number: deliveryMethod === 'STUDENT_PHONE' ? digits : undefined,
        delivery_method: deliveryMethod,
      },
    });
    setSending(false);

    if (functionError || data?.error || !data?.sent) {
      setError(await getEdgeFunctionErrorMessage(data, functionError, 'PIN nije moguće poslati.'));
      return;
    }

    await onComplete(deliveryMethod === 'SCHOOL_ADMIN_PHONE'
      ? 'PIN je poslan administratoru škole i prikazan je u e-Matici. Prepišite svoj PIN pa se ponovno prijavite.'
      : 'PIN je poslan SMS-om. Ponovno se prijavite korisničkim imenom, lozinkom i dobivenim PIN-om.');
  };

  return (
    <main className="auth-screen">
      <form className="auth-panel pin-panel" onSubmit={sendPin}>
        <div className="auth-brand">
          <School size={34} />
          <span>ŠkoleHR</span>
        </div>
        <div className="auth-heading">
          <h1>Aktivacija e-Upisa</h1>
          <p>{section.productName}</p>
        </div>
        <div className="pin-explanation">
          <ShieldAlert size={20} />
          <p>
            Ovo je vaša prva prijava. Odaberite kamo ćemo poslati vaš trajni
            četveroznamenkasti PIN.
          </p>
        </div>
        <div className="mode-switch" role="group" aria-label="Način dostave PIN-a">
          <button className={deliveryMethod === 'STUDENT_PHONE' ? 'active' : ''} type="button" onClick={() => setDeliveryMethod('STUDENT_PHONE')}>
            Moj broj mobitela
          </button>
          <button className={deliveryMethod === 'SCHOOL_ADMIN_PHONE' ? 'active' : ''} type="button" onClick={() => setDeliveryMethod('SCHOOL_ADMIN_PHONE')}>
            Broj administratora škole
          </button>
        </div>
        {deliveryMethod === 'STUDENT_PHONE' ? (
          <label>
            Broj mobitela
            <div className="phone-input">
              <span aria-hidden="true">+385</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 9))}
                type="text"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="915828966"
                maxLength={9}
                aria-label="Broj mobitela bez pozivnog broja"
                autoFocus
                required
              />
            </div>
          </label>
        ) : (
          <p className="notice">
            Sustav će automatski koristiti službeni broj glavnog administratora vaše škole
            za tekuću školsku godinu. PIN će administrator vidjeti uz vaše ime u e-Matici.
          </p>
        )}
        <p className="auth-help">
          Nakon slanja PIN-a sustav će vas odjaviti. Pri sljedećoj prijavi unesite
          korisničko ime, lozinku i PIN iz SMS poruke.
        </p>
        {error && <p className="error">{error}</p>}
        <button className="primary" type="submit" disabled={sending || (deliveryMethod === 'STUDENT_PHONE' && phone.length !== 9)}>
          {sending ? <Loader2 className="spin" size={18} /> : <CheckCircle2 size={18} />}
          <span>Pošalji PIN</span>
        </button>
        <button className="auth-link" type="button" onClick={onCancel}>
          Odustani i odjavi se
        </button>
      </form>
    </main>
  );
}

function AdmissionsPinChallenge({ section, context, onVerified, onCancel }) {
  const [pin, setPin] = useState('');
  const [maskedPhone, setMaskedPhone] = useState(context?.maskedPhone ?? '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(context?.error ?? '');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [retryAfter, setRetryAfter] = useState(Number(context?.retryAfterSeconds ?? 0));
  const initialRequestHandled = useRef(false);

  const sendPin = async () => {
    setSending(true);
    setError('');
    setMessage('');

    const { data, error: functionError } = await supabase.functions.invoke('send-admissions-pin', {
      body: { track: context?.track },
    });

    setSending(false);
    if (functionError || data?.error) {
      setError(await getEdgeFunctionErrorMessage(data, functionError, 'PIN nije mogu\u0107e poslati.'));
      if (data?.retry_after_seconds) setRetryAfter(Number(data.retry_after_seconds));
      return;
    }

    setMaskedPhone(data?.masked_phone ?? maskedPhone);
    setRetryAfter(60);
    setMessage('Vaš trajni PIN ponovno je poslan SMS-om.');
  };

  useEffect(() => {
    if (initialRequestHandled.current || context?.error) return;
    initialRequestHandled.current = true;
    if (!context?.pinAssigned) sendPin();
  }, [context?.error, context?.pinAssigned]);

  useEffect(() => {
    if (retryAfter <= 0) return undefined;
    const timer = window.setInterval(() => {
      setRetryAfter((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAfter]);

  const verifyPin = async (event) => {
    event.preventDefault();
    if (!/^\d{4}$/.test(pin)) {
      setError('PIN mora imati to\u010dno 4 znamenke.');
      return;
    }

    setVerifying(true);
    setError('');
    const { data, error: functionError } = await supabase.functions.invoke('verify-admissions-pin', {
      body: { track: context?.track, pin },
    });
    setVerifying(false);

    if (functionError || data?.error || !data?.verified) {
      setError(await getEdgeFunctionErrorMessage(data, functionError, 'PIN nije ispravan.'));
      setPin('');
      return;
    }

    onVerified();
  };

  return (
    <main className="auth-screen">
      <form className="auth-panel pin-panel" onSubmit={verifyPin}>
        <div className="auth-brand">
          <School size={34} />
          <span>ŠkoleHR</span>
        </div>
        <div className="auth-heading">
          <h1>SMS potvrda prijave</h1>
          <p>{section.productName}</p>
        </div>
        <div className="pin-explanation">
          <ShieldAlert size={20} />
          <p>
            Unesite svoj trajni četveroznamenkasti PIN. Ako ste ga zaboravili,
            isti PIN možete ponovno poslati na evidentirani broj
            {maskedPhone ? ` ${maskedPhone}` : ' mobitela'}.
          </p>
        </div>
        <label>
          PIN
          <input
            className="pin-input"
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="0000"
            maxLength={4}
            autoFocus
            required
          />
        </label>
        {message && <p className="login-notice">{message}</p>}
        {error && <p className="error">{error}</p>}
        <button className="primary" type="submit" disabled={verifying || sending || pin.length !== 4}>
          {verifying ? <Loader2 className="spin" size={18} /> : <CheckCircle2 size={18} />}
          <span>Potvrdi PIN</span>
        </button>
        <div className="pin-actions">
          <button
            className="auth-link"
            type="button"
            onClick={sendPin}
            disabled={sending || retryAfter > 0}
          >
            {sending
              ? 'Slanje...'
              : retryAfter > 0
                ? `Ponovno slanje za ${retryAfter} s`
                : 'Pošalji novi PIN'}
          </button>
          <button className="auth-link" type="button" onClick={onCancel}>
            Odustani i odjavi se
          </button>
        </div>
      </form>
    </main>
  );
}

function PasswordRecovery({ section = APP_SECTIONS.ematica, onComplete }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const savePassword = async (event) => {
    event.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Lozinka mora imati najmanje 8 znakova.');
      return;
    }

    if (password !== confirmation) {
      setError('Lozinke se ne podudaraju.');
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setLoading(false);
      setError(getAuthErrorMessage(updateError));
      return;
    }

    await onComplete();
  };

  return (
    <main className="auth-screen">
      <form className="auth-panel" onSubmit={savePassword}>
        <div className="auth-brand">
          <School size={34} />
          <span>ŠkoleHR</span>
        </div>
        <div className="auth-heading">
          <h1>Nova lozinka</h1>
          <p>{section.productName}</p>
        </div>
        <label>
          Nova lozinka
          <div className="password-input">
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              title={showPassword ? 'Sakrij lozinku' : 'Prika\u017ei lozinku'}
              aria-label={showPassword ? 'Sakrij lozinku' : 'Prika\u017ei lozinku'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </label>
        <label>
          Ponovite novu lozinku
          <input
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary" type="submit" disabled={loading}>
          {loading ? <Loader2 className="spin" size={18} /> : <CheckCircle2 size={18} />}
          <span>Spremi novu lozinku</span>
        </button>
      </form>
    </main>
  );
}

function AdmissionsHome({ title, section, isStudent, isManager }) {
  return (
    <div className="stack">
      <SectionHero
        eyebrow={section.label}
        title={title}
        description={section.subtitle}
        badges={[
          isStudent ? 'Korisnik: učenik' : 'Korisnik: djelatnik',
          isManager ? 'Rad s ponudom i kandidatima' : 'Rad s prijavama i prioritetima',
          'Samostalna aplikacija',
        ]}
      />
      <Panel title={title}>
        <div className="notice">
          <GraduationCap size={18} />
          {section.subtitle}
        </div>
        <div className="report-summary">
          <Metric label="Modul" value={section.label} />
          <Metric label="Korisnik" value={isStudent ? 'Učenik' : isManager ? 'Djelatnik / administrator' : 'Korisnik'} />
          <Metric label="Pristup" value={isStudent ? 'Prijave i prioriteti' : 'Upravljanje ponudom i kandidatima'} />
          <Metric label="Status" value="Samostalna aplikacija" tone="success" />
        </div>
      </Panel>

      <Panel title="Kako ovo sada radi">
        <Table
          columns={['Područje', 'Opis']}
          rows={[
            ['e-Matica', 'Vodi škole, razrede, programe, učenike, prijelaze i dokumente.'],
            ['Upisi u srednju', 'Osnovne škole i učenici 8. razreda rade prijave za srednje škole.'],
            ['Upisi na fakultete', 'Srednje škole i učenici završnih razreda rade prijave za fakultete.'],
            ['Povezivanje s e-Dnevnikom', 'Ostaje zaseban korak integracije između različitih repozitorija i sustava.'],
          ]}
        />
      </Panel>
    </div>
  );
}

function SectionHero({ eyebrow, title, description, badges = [] }) {
  return (
    <section className="hero-panel">
      <div className="hero-panel__eyebrow">{eyebrow}</div>
      <h2>{title}</h2>
      <p>{description}</p>
      <div className="hero-panel__badges">
        {badges.map((badge) => (
          <span key={badge}>{badge}</span>
        ))}
      </div>
    </section>
  );
}

function WorkflowBoard({ title, steps }) {
  return (
    <Panel title={title}>
      <div className="workflow-board">
        {steps.map(([stepTitle, description], index) => (
          <div className="workflow-step" key={stepTitle}>
            <div className="workflow-step__number">{index + 1}</div>
            <div>
              <strong>{stepTitle}</strong>
              <span>{description}</span>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function StudentDashboard({ profile, session }) {
  const record = useStudentRecord(profile, session);
  const student = Array.isArray(record.data) ? null : record.data;

  return (
    <div className="stack">
      <Panel title="Moj status">
        <DataState state={record}>
          {!student?.registry_student_id ? (
            <div className="notice">
              <ShieldAlert size={18} />
              Tvoj korisnički račun još nije povezan s e-Maticom.
            </div>
          ) : (
            <div className="student-summary">
              <Metric label="Status" value={STUDENT_STATUSES[student.student_status] ?? student.student_status} />
              <Metric label="Škola" value={student.school_name ?? '-'} />
              <Metric label="Razred" value={student.class_name ?? '-'} />
              <Metric label="e-Dnevnik" value={student.ednevnik_student_id ? 'Povezan' : 'Nije povezan'} />
            </div>
          )}
        </DataState>
      </Panel>
      <Panel title="Moji podaci">
        <DataState state={record}>
          {!student?.registry_student_id ? (
            <div className="notice">Obrati se administratoru škole za povezivanje računa.</div>
          ) : (
            <Table
              columns={['Učenik', 'OIB', 'Program', 'Školska godina', 'Blokada unosa']}
              rows={[[
                student.full_name,
                student.oib,
                student.program_name,
                student.school_year_label,
                student.data_entry_blocked ? 'Da' : 'Ne',
              ]]}
            />
          )}
        </DataState>
      </Panel>
    </div>
  );
}

function StudentEdnevnikStatus({ profile, session }) {
  const record = useStudentRecord(profile, session);
  const student = Array.isArray(record.data) ? null : record.data;

  const sync = useSupabaseQuery(async () => {
    if (!student?.registry_student_id) return { data: null, error: null };
    return supabase
      .from('v_ematica_sync_status')
      .select('*')
      .eq('registry_student_id', student.registry_student_id)
      .maybeSingle();
  }, [student?.registry_student_id]);

  const syncRow = Array.isArray(sync.data) ? null : sync.data;

  return (
    <Panel title="Moj e-Dnevnik status" action={<ReloadButton onClick={sync.reload} loading={sync.loading} />}>
      <DataState state={record}>
        {!student?.registry_student_id ? (
          <div className="notice">Tvoj račun još nije povezan s e-Maticom.</div>
        ) : (
          <DataState state={sync}>
            <Table
              columns={['Učenik', 'Status', 'Sync', 'Zadnja akcija', 'Zadnja poruka']}
              rows={[[
                student.full_name,
                STUDENT_STATUSES[student.student_status] ?? student.student_status,
                syncRow?.sync_state ?? '-',
                syncRow?.last_sync_action ?? '-',
                syncRow?.last_sync_message ?? '-',
              ]]}
            />
          </DataState>
        )}
      </DataState>
    </Panel>
  );
}

function useStudentRecord(profile, session) {
  return useSupabaseQuery(async () => {
    if (profile?.id) {
      const byProfile = await supabase
        .from('v_ematica_students_current')
        .select('*')
        .eq('ednevnik_student_id', profile.id)
        .maybeSingle();

      if (byProfile.data || byProfile.error) return byProfile;
    }

    if (session?.user?.email) {
      return supabase
        .from('v_ematica_students_current')
        .select('*')
        .eq('email', session.user.email)
        .maybeSingle();
    }

    return { data: null, error: null };
  }, [profile?.id, session?.user?.email]);
}

function AdmissionsModule({ track, profile, session, access, isStudent = false, isManager = false }) {
  const effectiveTrack = track === 'UNKNOWN' ? 'SECONDARY' : track;
  const title = effectiveTrack === 'SECONDARY' ? 'e-Upisi u srednje škole' : 'e-Upisi na fakultete';
  const activeSchoolId = access?.active_school_id ?? profile?.active_school_id ?? null;
  const activeSchoolLevel = access?.active_school_level ?? profile?.active_school_level ?? profile?.education_level;
  const targetInstitutionLevel = effectiveTrack === 'SECONDARY' ? 'SECONDARY' : 'HIGHER';
  const isTargetInstitutionManager = isManager && activeSchoolId && activeSchoolLevel === targetInstitutionLevel;
  const candidateView = effectiveTrack === 'SECONDARY' ? 'v_admissions_secondary_eligible' : 'v_admissions_higher_eligible';
  const eligibilityNote = effectiveTrack === 'SECONDARY'
    ? 'Razrednik povlači samo aktivne učenike 8. razreda. Učenik zatim sam slaže listu prioriteta za srednje škole.'
    : 'Razrednik povlači samo aktivne učenike završnih razreda srednje škole, uključujući 4. i 5. razred. Učenik zatim sam slaže listu prioriteta za fakultete.';
  const candidates = useSupabaseQuery(
    () => supabase.from('v_admission_candidates_detailed').select('*').eq('track', effectiveTrack).order('full_name'),
    [effectiveTrack]
  );
  const eligibleStudents = useSupabaseQuery(() => {
    let query = supabase.from(candidateView).select('*').order('full_name');
    if (activeSchoolId) query = query.eq('school_id', activeSchoolId);
    return query;
  }, [candidateView, activeSchoolId]);
  const offerings = useSupabaseQuery(
    () => {
      let query = supabase.from('v_admission_offerings').select('*').eq('admission_track', effectiveTrack).eq('admission_is_open', true).order('school_name').order('program_name');
      if (isTargetInstitutionManager) query = query.eq('school_id', activeSchoolId);
      return query;
    },
    [effectiveTrack, activeSchoolId, isTargetInstitutionManager]
  );
  const targetSchools = useSupabaseQuery(
    () => supabase.from('schools').select('id,name,education_level').eq('education_level', effectiveTrack === 'SECONDARY' ? 'SECONDARY' : 'HIGHER').order('name'),
    [effectiveTrack]
  );
  const years = useSupabaseQuery(() => supabase.from('school_years').select('id,label,name').order('label'), []);
  const classes = useSupabaseQuery(() => {
    let query = supabase.from('v_ematica_class_summary').select('*').order('class_name');
    if (activeSchoolId) query = query.eq('school_id', activeSchoolId);
    return query;
  }, [activeSchoolId]);
  const [candidateForm, setCandidateForm] = useState({ class_id: '', school_year_id: '' });
  const [enrollForm, setEnrollForm] = useState({ school_year_id: '' });
  const [enrolling, setEnrolling] = useState(false);
  const [enrollResults, setEnrollResults] = useState([]);
  const [choiceForm, setChoiceForm] = useState({ target_program_id: '', priority: 1 });
  const [workflowForm, setWorkflowForm] = useState({ candidate_id: '', points: '' });
  const [message, setMessage] = useState('');
  const eligibleClasses = classes.data.filter((item) => isClassEligibleForAdmissions(item, effectiveTrack));
  const currentCandidate = candidates.data.find((item) => item.ednevnik_student_id === profile?.id || item.email === session?.user?.email) ?? null;
  const choices = useSupabaseQuery(async () => {
    if (!currentCandidate?.candidate_id) return { data: [], error: null };
    return supabase.from('v_admission_choices_detailed').select('*').eq('candidate_id', currentCandidate.candidate_id).order('priority');
  }, [currentCandidate?.candidate_id]);
  const allChoices = useSupabaseQuery(
    () => {
      let query = supabase.from('v_admission_choices_detailed').select('*').eq('track', effectiveTrack).order('target_school_name').order('target_program_name').order('rank_position');
      if (isTargetInstitutionManager) query = query.eq('target_school_id', activeSchoolId);
      return query;
    },
    [effectiveTrack, activeSchoolId, isTargetInstitutionManager]
  );
  const offeringRows = offerings.data.map((item) => ({
    ...item,
    free_count: Math.max(Number(item.admission_capacity ?? 0) - Number(item.accepted_count ?? 0), 0),
  }));
  const workflowSteps = effectiveTrack === 'SECONDARY'
    ? SECONDARY_ADMISSIONS_WORKFLOW
    : HIGHER_ADMISSIONS_WORKFLOW;
  const submittedCount = candidates.data.filter((item) => ['SUBMITTED', 'VERIFIED', 'ACCEPTED'].includes(item.status)).length;
  const acceptedCount = candidates.data.filter((item) => item.status === 'ACCEPTED').length;
  const studentAcceptedChoice = choices.data.find((item) => item.is_accepted);
  const exportRows = candidates.data.map((item) => ({
    ucenik: item.full_name,
    smjer: item.track,
    status: item.status,
    bodovi: item.total_points,
    skolska_godina: item.school_year_label,
  }));

  const createCandidatesForClass = async (event) => {
    event.preventDefault();
    setMessage('');
    const { data, error } = await supabase.rpc('create_class_admission_candidates', {
      p_class_id: candidateForm.class_id,
      p_track: effectiveTrack,
      p_school_year_id: candidateForm.school_year_id || null,
    });

    const created = data?.filter((row) => row.result === 'CREATED').length ?? 0;
    const existing = data?.filter((row) => row.result === 'EXISTS').length ?? 0;
    setMessage(error ? error.message : `Kandidati su povučeni u e-Upise. Novo: ${created}, već postoji: ${existing}.`);
    if (!error) {
      setCandidateForm({ class_id: '', school_year_id: '' });
      candidates.reload();
    }
  };

  const addChoice = async (event) => {
    event.preventDefault();
    setMessage('');
    if (!currentCandidate?.candidate_id) {
      setMessage('Nisi povučen kao kandidat u ovaj upisni sustav.');
      return;
    }

    const { error } = await supabase.rpc('upsert_admission_choice', {
      p_candidate_id: currentCandidate.candidate_id,
      p_target_program_id: choiceForm.target_program_id,
      p_priority: Number(choiceForm.priority),
    });

    setMessage(error ? error.message : 'Izbor je spremljen na listu prioriteta.');
    if (!error) {
      setChoiceForm({ target_program_id: '', priority: 1 });
      choices.reload();
    }
  };

  const submitChoices = async () => {
    setMessage('');
    const { error } = await supabase.rpc('submit_admission_candidate', {
      p_candidate_id: currentCandidate.candidate_id,
    });
    setMessage(error ? error.message : 'Lista prioriteta je predana.');
    if (!error) {
      choices.reload();
      candidates.reload();
    }
  };

  const updateCandidateWorkflow = async (candidateId, status = null) => {
    setMessage('');
    const pointsValue = workflowForm.candidate_id === candidateId && workflowForm.points !== '' ? Number(workflowForm.points) : null;
    const { error } = await supabase.rpc('update_admission_candidate_workflow', {
      p_candidate_id: candidateId,
      p_status: status,
      p_total_points: pointsValue,
    });

    setMessage(error ? error.message : 'Kandidat je ažuriran.');
    if (!error) {
      setWorkflowForm({ candidate_id: '', points: '' });
      candidates.reload();
      allChoices.reload();
      choices.reload();
    }
  };

  const deleteChoice = async (choiceId) => {
    setMessage('');
    const { error } = await supabase.rpc('delete_admission_choice', {
      p_choice_id: choiceId,
    });
    setMessage(error ? error.message : 'Izbor je uklonjen s liste prioriteta.');
    if (!error) {
      choices.reload();
      candidates.reload();
    }
  };

  const calculateRankings = async () => {
    setMessage('');
    const { error } = await supabase.rpc('calculate_admission_rankings', {
      p_track: effectiveTrack,
    });
    setMessage(error ? error.message : 'Rangiranje je izračunato. Svaki kandidat može biti prihvaćen samo na najvišem prioritetu u kvoti.');
    if (!error) {
      candidates.reload();
      allChoices.reload();
    }
  };

  const enrollAccepted = async () => {
    if (enrolling) return;
    if (!enrollForm.school_year_id) { setMessage('Odaberite školsku godinu upisa u ciljnu ustanovu.'); return; }
    setEnrolling(true); setMessage(''); setEnrollResults([]);
    try {
    const { data, error } = await supabase.rpc('enroll_accepted_admission_candidates', {
      p_track: effectiveTrack,
      p_school_year_id: enrollForm.school_year_id || null,
      p_target_school_id: isTargetInstitutionManager ? activeSchoolId : null,
    });

    const enrolled = data?.filter((row) => row.result === 'ENROLLED').length ?? 0;
    const existing = data?.filter((row) => row.result === 'EXISTS').length ?? 0;
    if (error) throw error;
    const failed = data?.filter(row => String(row.result).startsWith('ERROR:')).length ?? 0;
    setEnrollResults(data ?? []);
    setMessage(data?.length
      ? `Upisi u e-Maticu: ${enrolled} novih, ${existing} postojećih, ${failed} neuspjelih. Škola zatim povlači učenike iz e-Matice u odgovarajući razred e-Dnevnika.`
      : 'Nema prihvaćenih kandidata za upis u odabranu ustanovu.');
    } catch (error) { setMessage(error.message || 'Provedba upisa nije uspjela.'); }
    finally { setEnrolling(false); }
  };

  return (
    <div className="stack">
      <SectionHero
        eyebrow={effectiveTrack === 'SECONDARY' ? 'Upisi u srednju' : 'Upisi na fakultete'}
        title={title}
        description={eligibilityNote}
        badges={[
          isManager ? 'Upravljanje kandidatima' : 'Moja lista prioriteta',
          effectiveTrack === 'SECONDARY' ? '8. razred osnovne škole' : 'Završni razredi srednje škole',
          'Jedan kandidat - jedan konacni upis',
        ]}
      />

      <WorkflowBoard title="Proces upisa" steps={workflowSteps} />

      <div className="metric-grid">
        {isManager ? (
          <>
            <Metric label="Kandidati" value={candidates.data.length} />
            <Metric label="Predane prijave" value={submittedCount} />
            <Metric label="Ponudeni programi" value={offerings.data.length} />
            <Metric label="Prihvaceni" value={acceptedCount} tone="success" />
          </>
        ) : (
          <>
            <Metric label="Moj status" value={currentCandidate?.status ?? 'Nije kandidat'} />
            <Metric label="Moji izbori" value={choices.data.length} />
            <Metric label="Bodovi" value={currentCandidate?.total_points ?? '-'} />
            <Metric label="Prihvaćen izbor" value={studentAcceptedChoice?.target_program_name ?? '-'} tone={studentAcceptedChoice ? 'success' : 'default'} />
          </>
        )}
      </div>

      <Panel title={title}>
        {track === 'UNKNOWN' && (
          <p className="notice">
            Škola korisnika nema postavljen tip. Administrator treba postaviti `education_level` škole.
          </p>
        )}
        <p className="notice">{eligibilityNote}</p>
        {message && <p className="notice">{message}</p>}
      </Panel>

      {isManager && (
        <>
          <Panel title="Povlačenje kandidata po razredu">
            <form className="inline-form" onSubmit={createCandidatesForClass}>
              <select value={candidateForm.class_id} onChange={(e) => setCandidateForm({ ...candidateForm, class_id: e.target.value })} required>
                <option value="">Razred</option>
                {eligibleClasses.map((item) => <option key={item.class_id} value={item.class_id}>{item.class_name} - {item.school_name}</option>)}
              </select>
              <select value={candidateForm.school_year_id} onChange={(e) => setCandidateForm({ ...candidateForm, school_year_id: e.target.value })}>
                <option value="">Školska/akademska godina</option>
                {years.data.map((year) => <option key={year.id} value={year.id}>{year.label ?? year.name}</option>)}
              </select>
              <button className="primary" type="submit"><Users size={18} /><span>Povuci kandidate</span></button>
            </form>
          </Panel>

          <Panel title="Ponuda i kvote">
            <DataState state={offerings}>
              <Table
                columns={['Ustanova', 'Program', 'Trajanje', 'Mjesta', 'Izbora', 'Prvi izbor', 'Prihvaćeno', 'Slobodno', 'Min. bodovi']}
                rows={offeringRows.map((item) => [
                  item.school_name,
                  item.program_name,
                  item.duration_years ?? '-',
                  item.admission_capacity ?? 0,
                  item.choice_count ?? 0,
                  item.first_choice_count ?? 0,
                  item.accepted_count ?? 0,
                  item.free_count,
                  item.admission_min_points ?? '-',
                ])}
              />
            </DataState>
          </Panel>

          <Panel title="Kandidati" action={<ExportButton filename="e-upisi-kandidati.csv" rows={exportRows} />}>
            <DataState state={candidates}>
              <Table
                columns={['Kandidat', 'Status', 'Izvorna škola', 'Razred', 'Bodovi', 'Godina', 'Akcije']}
                rows={candidates.data.map((item) => [
                  item.full_name,
                  <ApplicationStatusBadge key={`${item.candidate_id}-status`} value={item.status} />,
                  item.source_school_name ?? '-',
                  item.source_class_name ?? '-',
                  item.total_points ?? '-',
                  item.school_year_label ?? '-',
                  <div className="application-actions" key={`${item.candidate_id}-actions`}>
                    <input
                      className="mini-input"
                      placeholder="Bodovi"
                      value={workflowForm.candidate_id === item.candidate_id ? workflowForm.points : ''}
                      onChange={(e) => setWorkflowForm({ candidate_id: item.candidate_id, points: e.target.value })}
                    />
                    <button className="small-button" type="button" onClick={() => updateCandidateWorkflow(item.candidate_id)}>Spremi bodove</button>
                    <button className="small-button" type="button" onClick={() => updateCandidateWorkflow(item.candidate_id, 'VERIFIED')}>Provjeri</button>
                    <button className="small-button" type="button" onClick={() => updateCandidateWorkflow(item.candidate_id, 'RETURNED')}>Vrati</button>
                    <button className="small-button danger" type="button" onClick={() => updateCandidateWorkflow(item.candidate_id, 'REJECTED')}>Odbij</button>
                  </div>,
                ])}
              />
            </DataState>
          </Panel>

          <Panel title="Rangiranje" action={<button className="primary" type="button" onClick={calculateRankings}><CheckCircle2 size={18} /><span>Izračunaj rang</span></button>}>
            <DataState state={allChoices}>
              <Table
                columns={['Kandidat', 'Prioritet', 'Ustanova', 'Program', 'Bodovi', 'Rang', 'U kvoti', 'Prihvaćen']}
                rows={allChoices.data.map((item) => [
                  item.full_name,
                  item.priority,
                  item.target_school_name,
                  item.target_program_name,
                  item.points ?? '-',
                  item.rank_position ?? '-',
                  item.is_in_quota ? 'Da' : 'Ne',
                  item.is_accepted ? 'Da' : 'Ne',
                ])}
              />
            </DataState>
          </Panel>

          <Panel title="Provedba upisa">
            <div className="inline-form compact">
              <select aria-label="Školska godina konačnog upisa" disabled={enrolling} value={enrollForm.school_year_id} onChange={(e) => setEnrollForm({ ...enrollForm, school_year_id: e.target.value })}>
                <option value="">Odaberite godinu upisa u ciljnu ustanovu</option>
                {years.data.map((year) => <option key={year.id} value={year.id}>{year.label ?? year.name}</option>)}
              </select>
              <button className="primary" type="button" disabled={enrolling || !enrollForm.school_year_id || (!isTargetInstitutionManager && !!activeSchoolId)} onClick={enrollAccepted}>
                <CheckCircle2 size={18} />
                <span>{enrolling ? 'Upis u tijeku…' : 'Potvrdi upis i prenesi u e-Maticu'}</span>
              </button>
            </div>
            <p className="notice">
              Konačni upis provodi ciljna ustanova ili glavni administrator. Odaberite godinu početka školovanja; za srednju školu to je godina nakon završetka osnovne. Potvrdom učenik ulazi u e-Maticu upisane škole i programa. Nakon toga škola odabire razred i povlači učenika u e-Dnevnik. Ponovljeni prijenos ne stvara duplikate.
            </p>
            {enrollResults.length > 0 && (
              <Table
                columns={['Učenik ID', 'Upis ID', 'Rezultat']}
                rows={enrollResults.map((item) => [item.registry_student_id, item.school_enrollment_id ?? '-', item.result])}
              />
            )}
          </Panel>
        </>
      )}

      {isStudent && (
        <>
          <Panel title="Moja lista prioriteta">
            {!currentCandidate ? (
              <div className="notice">Još nisi povučen kao kandidat u ovaj upisni sustav.</div>
            ) : (
              <>
                <div className="student-summary">
                  <Metric label="Kandidat" value={currentCandidate.full_name} />
                  <Metric label="Status" value={currentCandidate.status} />
                  <Metric label="Bodovi" value={currentCandidate.total_points ?? '-'} />
                  <Metric label="Pravo upisa" value={choices.data.find((item) => item.is_accepted)?.target_program_name ?? '-'} />
                </div>
                <form className="inline-form" onSubmit={addChoice}>
                  <select value={choiceForm.target_program_id} onChange={(e) => setChoiceForm({ ...choiceForm, target_program_id: e.target.value })} required>
                    <option value="">Škola/fakultet i program</option>
                    {offerings.data.map((item) => (
                      <option key={item.program_id} value={item.program_id}>
                        {item.school_name} - {item.program_name} ({item.admission_capacity} mjesta)
                      </option>
                    ))}
                  </select>
                  <input type="number" min="1" max="10" value={choiceForm.priority} onChange={(e) => setChoiceForm({ ...choiceForm, priority: e.target.value })} />
                  <button className="primary" type="submit"><UserPlus size={18} /><span>Dodaj izbor</span></button>
                  <button className="primary" type="button" onClick={submitChoices}><CheckCircle2 size={18} /><span>Predaj listu</span></button>
                </form>
              </>
            )}
          </Panel>

          <Panel title="Odabrani prioriteti">
            <DataState state={choices}>
              <Table
                columns={['Prioritet', 'Ustanova', 'Program', 'Bodovi', 'Rang', 'U kvoti', 'Prihvaćen', 'Akcije']}
                rows={choices.data.map((item) => [
                  item.priority,
                  item.target_school_name,
                  item.target_program_name,
                  item.points ?? currentCandidate?.total_points ?? '-',
                  item.rank_position ?? '-',
                  item.is_in_quota ? 'Da' : 'Ne',
                  item.is_accepted ? 'Da' : 'Ne',
                  <button className="small-button danger" type="button" onClick={() => deleteChoice(item.choice_id)} key={`${item.choice_id}-delete`}>Ukloni</button>,
                ])}
              />
            </DataState>
          </Panel>
        </>
      )}
    </div>
  );
}

function AccessLocked({ section = null }) {
  const message = section === APP_SECTIONS.ematica.id
    ? 'e-Matici mogu pristupiti samo administratori i razrednici.'
    : section === APP_SECTIONS.srednja.id
      ? 'Upisi u srednju dostupni su samo učenicima 8. razreda osnovne škole i ovlaštenim razrednicima/adminima.'
      : section === APP_SECTIONS.fakulteti.id
        ? 'Upisi na fakultete dostupni su samo učenicima završnog razreda srednje škole i ovlaštenim razrednicima/adminima.'
        : 'Korisnik nema dodijeljenu ulogu za ovaj sustav.';

  return (
    <Panel title="Pristup nije dodijeljen">
      <div className="empty-detail">
        <ShieldAlert size={34} />
        <p>{message}</p>
      </div>
    </Panel>
  );
}

function YearEndCertificates({ scopeProfile = null, isAdmin = true }) {
  const activeSchoolId = scopeProfile?.active_school_id ?? null;
  const classes = useSupabaseQuery(() => {
    let query = supabase.from('v_ematica_class_summary').select('*').order('class_name');
    if (activeSchoolId) query = query.eq('school_id', activeSchoolId);
    if (!isAdmin && scopeProfile?.id) {
      query = query.or(`homeroom_teacher_id.eq.${scopeProfile.id},deputy_teacher_id.eq.${scopeProfile.id},deputy_homeroom_teacher_id.eq.${scopeProfile.id}`);
    }
    return query;
  }, [activeSchoolId, isAdmin, scopeProfile?.id]);
  const summaries = useSupabaseQuery(() => {
    let query = supabase.from('v_ematica_year_end_summaries').select('*').order('full_name');
    if (activeSchoolId) query = query.eq('school_id', activeSchoolId);
    return query;
  }, [activeSchoolId]);
  const [selectedClassId, setSelectedClassId] = useSessionState(
    `${SESSION_PREFIX}:certificates:selectedClassId`,
    ''
  );
  const [selectedSummary, setSelectedSummary] = useState(null);
  const [documentPreview, setDocumentPreview] = useState(null);
  const [subjectNameMap, setSubjectNameMap] = useState({});
  const [certificateNumbers, setCertificateNumbers] = useState({});
  const [message, setMessage] = useState('');
  const selectedClass = classes.data.find((item) => item.class_id === selectedClassId) ?? null;
  const visibleSummaries = summaries.data.filter((item) => !selectedClassId || item.class_id === selectedClassId);
  const selectedGrades = extractGrades(selectedSummary);
  let selectedNotesText = '';
  if (typeof selectedSummary?.notes === 'string') {
    selectedNotesText = selectedSummary.notes;
  } else if (selectedSummary?.notes && typeof selectedSummary.notes === 'object') {
    const noteKeys = Object.keys(selectedSummary.notes);
    const isTechnicalPullNote = noteKeys.every((key) => ['source', 'pulled_at'].includes(key));
    if (!isTechnicalPullNote) {
      selectedNotesText = JSON.stringify(selectedSummary.notes);
    }
  }
  const exportRows = visibleSummaries.map((item) => ({
    ucenik: item.full_name,
    oib: item.oib,
    skola: item.school_name,
    razred: item.class_name,
    uspjeh: item.final_success_text,
    prosjek: item.final_grade_average,
    svjedodzba_status: item.certificate_status,
    broj_svjedodzbe: item.certificate_number,
  }));

  useEffect(() => {
    let cancelled = false;

    const loadSubjectNames = async () => {
      const grades = extractGrades(selectedSummary);
      const subjectIds = [...new Set(grades.map((grade) => grade?.subject_id).filter(Boolean))];

      if (!selectedSummary?.class_id || !subjectIds.length) {
        if (!cancelled) setSubjectNameMap({});
        return;
      }

      const nextMap = {};

      const [directSubjectsResult, classSubjectsResult] = await Promise.all([
        supabase.from('subjects').select('id,name').in('id', subjectIds),
        supabase.from('class_subjects').select('id,subject_id').eq('class_id', selectedSummary.class_id),
      ]);

      directSubjectsResult.data?.forEach((subject) => {
        if (subject?.id && subject?.name) nextMap[subject.id] = subject.name;
      });

      const relatedSubjectIds = [
        ...new Set((classSubjectsResult.data ?? []).map((item) => item?.subject_id).filter(Boolean)),
      ];

      let relatedSubjectsById = {};
      if (relatedSubjectIds.length) {
        const relatedSubjectsResult = await supabase.from('subjects').select('id,name').in('id', relatedSubjectIds);
        relatedSubjectsById = Object.fromEntries(
          (relatedSubjectsResult.data ?? [])
            .filter((subject) => subject?.id && subject?.name)
            .map((subject) => [subject.id, subject.name])
        );
      }

      (classSubjectsResult.data ?? []).forEach((item) => {
        const subjectName = relatedSubjectsById[item.subject_id];
        if (!subjectName) return;
        if (item.id) nextMap[item.id] = subjectName;
        if (item.subject_id) nextMap[item.subject_id] = subjectName;
      });

      if (!cancelled) setSubjectNameMap(nextMap);
    };

    loadSubjectNames();
    return () => {
      cancelled = true;
    };
  }, [selectedSummary]);

  const openSummaryDetails = (summary) => {
    setSelectedSummary(summary);
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    });
  };

  const pullClass = async (event) => {
    event.preventDefault();
    setMessage('');
    const { data, error } = await supabase.rpc('pull_class_year_end_to_ematica', {
      p_class_id: selectedClassId,
    });

    const pulled = data?.filter((row) => row.result === 'PULLED').length ?? 0;
    const failed = (data?.length ?? 0) - pulled;
    setMessage(error ? error.message : `Povlačenje je završeno. Uspješno: ${pulled}, greške: ${failed}.`);
    if (!error) summaries.reload();
  };

  const generateCertificate = async (summaryId) => {
    setMessage('');
    const { error } = await supabase.rpc('generate_student_certificate', {
      p_summary_id: summaryId,
    });
    setMessage(error ? error.message : 'Svjedodžba je generirana i spremna za izdavanje.');
    if (!error) summaries.reload();
  };

  const generateClassCertificates = async () => {
    if (!selectedClassId) {
      setMessage('Odaberi razred prije masovnog generiranja svjedodžbi.');
      return;
    }

    const targets = visibleSummaries.filter((item) => !item.certificate_id);
    if (!targets.length) {
      setMessage('Svi prikazani ucenici vec imaju generiranu svjedodzbu.');
      return;
    }

    setMessage('');
    let created = 0;
    const errors = [];
    for (const item of targets) {
      const { error } = await supabase.rpc('generate_student_certificate', {
        p_summary_id: item.summary_id,
      });
      if (error) {
        errors.push(`${item.full_name}: ${error.message}`);
      } else {
        created += 1;
      }
    }

    setMessage(`Generiranje je završeno. Generirano: ${created}, greške: ${errors.length}.${errors.length ? ` ${errors.slice(0, 3).join(' | ')}` : ''}`);
    summaries.reload();
  };

  const issueCertificate = async (certificateId) => {
    const number = certificateNumbers[certificateId]?.trim();
    if (!number) {
      setMessage('Upiši broj svjedodžbe prije izdavanja.');
      return;
    }

    setMessage('');
    const { error } = await supabase.rpc('issue_student_certificate', {
      p_certificate_id: certificateId,
      p_certificate_number: number,
    });
    setMessage(error ? error.message : 'Svjedodžba je izdana.');
    if (!error) summaries.reload();
  };

  const updateCertificateStatus = async (certificateId, status, reason = null) => {
    setMessage('');
    const { error } = await supabase.rpc('update_student_certificate_status', {
      p_certificate_id: certificateId,
      p_status: status,
      p_reason: reason,
    });
    setMessage(error ? error.message : 'Status svjedodžbe je ažuriran.');
    if (!error) summaries.reload();
  };

  const deleteCertificate = async (certificateId) => {
    const confirmed = window.confirm('Obrisati ovu svjedodžbu?');
    if (!confirmed) return;

    setMessage('');
    const { error } = await supabase.rpc('delete_student_certificate', {
      p_certificate_id: certificateId,
    });
    setMessage(error ? error.message : 'Svjedodžba je obrisana.');
    if (!error) {
      summaries.reload();
      setSelectedSummary(null);
    }
  };

  const openCertificateDocument = (summary) => {
    const enrichedSummary = enrichSummaryGradeNames(summary, subjectNameMap);
    setDocumentPreview(enrichedSummary);
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    });
  };

  const downloadCertificateDocument = async (summary) => {
    try {
      const enrichedSummary = enrichSummaryGradeNames(summary, subjectNameMap);
      const bytes = await buildCertificatePdf(enrichedSummary);
      const url = URL.createObjectURL(new Blob([bytes], {type:'application/pdf'}));
      const link = document.createElement('a');link.href=url;link.download=buildCertificateFileName(enrichedSummary);link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setMessage('PDF je preuzet. Dokument nema kvalificirani elektronički pečat.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Dokument nije moguće generirati.');
    }
  };

  return (
    <div className="stack">
      <Panel title="Kraj školske godine">
        <form className="inline-form" onSubmit={pullClass}>
          <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} required>
            <option value="">Razred</option>
            {classes.data.map((item) => <option key={item.class_id} value={item.class_id}>{item.class_name} - {item.school_name}</option>)}
          </select>
          <button className="primary" type="submit"><RefreshCw size={18} /><span>Povuci iz e-Dnevnika</span></button>
          <button className="secondary" type="button" onClick={generateClassCertificates}><FileText size={18} /><span>Generiraj za razred</span></button>
        </form>
        <p className="notice">
          Na kraju godine razrednik povlači zaključne podatke iz e-Dnevnika u e-Maticu. Nakon toga se iz e-Matice generiraju i izdaju svjedodžbe.
        </p>
        {selectedClass && (
          <div className="report-summary">
            <Metric label="Razred" value={selectedClass.class_name} />
            <Metric label="Škola" value={selectedClass.school_name ?? '-'} />
            <Metric label="Aktivni" value={selectedClass.active_student_count ?? 0} tone="success" />
            <Metric label="Zaključeno" value={visibleSummaries.length} />
          </div>
        )}
        {message && <p className="notice">{message}</p>}
      </Panel>

      {isAdmin && <CertificateSeals classId={selectedClassId} />}
      <Panel title="Zaključni podaci i svjedodžbe" action={<ExportButton filename="svjedodzbe.csv" rows={exportRows} />}>
        <DataState state={summaries}>
          <Table
            columns={['Učenik', 'OIB', 'Razred', 'Uspjeh', 'Prosjek', 'Svjedodžba', 'Broj', 'Akcije']}
            rows={visibleSummaries.map((item) => [
              item.full_name,
              item.oib ?? '-',
              item.class_name ?? '-',
              item.final_success_text ?? '-',
              item.final_grade_average ?? '-',
              <span key={`${item.summary_id}-certificate`} className={`status-badge application-${String(item.certificate_status ?? 'DRAFT').toLowerCase()}`}>
                {item.certificate_status ?? 'Nije generirana'}
              </span>,
              item.certificate_number ?? '-',
              <div className="application-actions" key={`${item.summary_id}-actions`}>
                <button className="small-button" type="button" onClick={() => openSummaryDetails(item)}>Detalji</button>
                {item.certificate_id && <button className="small-button" type="button" onClick={() => openCertificateDocument(item)}>Dokument</button>}
                <button className="small-button" type="button" onClick={() => generateCertificate(item.summary_id)}>Generiraj</button>
                {item.certificate_id && item.certificate_status !== 'ISSUED' && (
                  <>
                    <input
                      className="mini-input"
                      placeholder="Broj"
                      value={certificateNumbers[item.certificate_id] ?? ''}
                      onChange={(e) => setCertificateNumbers({ ...certificateNumbers, [item.certificate_id]: e.target.value })}
                    />
                    <button className="small-button" type="button" onClick={() => issueCertificate(item.certificate_id)}>Izdaj</button>
                  </>
                )}
                {item.certificate_id && item.certificate_status === 'ISSUED' && (
                  <button className="small-button" type="button" onClick={() => updateCertificateStatus(item.certificate_id, 'CANCELLED', 'Stornirano kroz e-Maticu')}>Storniraj</button>
                )}
                {item.certificate_id && item.certificate_status === 'CANCELLED' && (
                  <button className="small-button" type="button" onClick={() => updateCertificateStatus(item.certificate_id, 'READY')}>Vrati u spremno</button>
                )}
                {item.certificate_id && item.certificate_status !== 'ISSUED' && (
                  <button className="small-button danger" type="button" onClick={() => deleteCertificate(item.certificate_id)}>Obriši</button>
                )}
              </div>,
            ])}
          />
        </DataState>
      </Panel>

      {selectedSummary && (
        <Panel
          title="Detalji svjedodžbe"
          action={(
            <div className="application-actions">
              <button className="small-button" type="button" onClick={() => openCertificateDocument(selectedSummary)}>Pregled</button>
              <button className="small-button" type="button" onClick={() => downloadCertificateDocument(selectedSummary)}>Preuzmi PDF</button>
              <button className="small-button" type="button" onClick={() => setSelectedSummary(null)}>Zatvori</button>
            </div>
          )}
        >
          <div className="report-summary">
            <Metric label="Učenik" value={selectedSummary.full_name ?? '-'} />
            <Metric label="OIB" value={selectedSummary.oib ?? '-'} />
            <Metric label="Razred" value={selectedSummary.class_name ?? '-'} />
            <Metric label="Godina" value={selectedSummary.school_year_label ?? '-'} />
            <Metric label="Prosjek" value={selectedSummary.final_grade_average ?? '-'} />
            <Metric label="Uspjeh" value={selectedSummary.final_success_text ?? '-'} />
            <Metric label="Status" value={selectedSummary.certificate_status ?? 'Nije generirana'} />
            <Metric label="Broj" value={selectedSummary.certificate_number ?? '-'} />
          </div>
          <Table
            columns={['Predmet', 'Ocjena', 'Razdoblje', 'Napomena']}
            rows={selectedGrades.map((grade, index) => [
              getGradeSubjectLabel(grade, index, subjectNameMap),
              grade.value ?? grade.grade ?? '-',
              grade.term ?? grade.period ?? '-',
              grade.note ?? '-',
            ])}
          />
          {!selectedGrades.length && <p className="notice">Nema spremljenih zaključnih ocjena za odabranog učenika.</p>}
          {selectedNotesText && <p className="notice">{selectedNotesText}</p>}
        </Panel>
      )}

      {documentPreview && (
        <Panel
          title="Dokument za ispis"
          action={<button className="small-button" type="button" onClick={() => setDocumentPreview(null)}>Zatvori</button>}
        >
          <p className="notice">Ovo je pregled dokumenta unutar aplikacije. Za pouzdano spremanje koristi gumb "Preuzmi HTML", zatim otvori datoteku u pregledniku i od tamo ispiši ili spremi kao PDF.</p>
          <div className="document-preview">
            <CertificatePrintSurface summary={documentPreview} />
          </div>
        </Panel>
      )}
    </div>
  );
}


function Reports() {
  const [reportType, setReportType] = useState('students');
  const students = useSupabaseQuery(() => supabase.from('v_ematica_students_current').select('*').order('full_name'), []);
  const classes = useSupabaseQuery(() => supabase.from('v_ematica_class_summary').select('*').order('class_name'), []);
  const sync = useSupabaseQuery(() => supabase.from('v_ematica_sync_status').select('*').order('full_name'), []);
  const applications = useSupabaseQuery(() => supabase.from('v_admission_applications_detailed').select('*').order('created_at', { ascending: false }), []);
  const transfers = useSupabaseQuery(() => supabase.from('v_ematica_transfers_detailed').select('*').order('created_at', { ascending: false }), []);
  const certificates = useSupabaseQuery(() => supabase.from('v_ematica_year_end_summaries').select('*').order('full_name'), []);
  const report = getReportConfig(reportType, { students, classes, sync, applications, transfers, certificates });

  return (
    <div className="stack">
      <Panel
        title="Izvještaji"
        action={
          <div className="toolbar">
            <select value={reportType} onChange={(event) => setReportType(event.target.value)}>
              <option value="students">Učenici</option>
              <option value="classes">Razredi</option>
              <option value="sync">e-Dnevnik sync</option>
              <option value="applications">e-Upisi prijave</option>
              <option value="transfers">Premještaji</option>
              <option value="certificates">Svjedodžbe</option>
            </select>
            <ExportButton filename={report.filename} rows={report.exportRows} />
          </div>
        }
      >
        <div className="report-summary">
          {report.metrics.map((metric) => (
            <Metric key={metric.label} label={metric.label} value={metric.value} tone={metric.tone} />
          ))}
        </div>
      </Panel>

      <Panel title={report.title}>
        <DataState state={report.state}>
          <Table columns={report.columns} rows={report.rows} />
        </DataState>
      </Panel>
    </div>
  );
}

const DOCUMENTED_ADMIN_AREAS = {
  'education-records': {
    eyebrow: 'Matična evidencija',
    title: 'Obrazovanje učenika',
    description: 'Administracija nastavnog programa, obrazovnih razdoblja, matične ustanove, programa i obrazovnih podataka učenika.',
    badges: ['Program učenika', 'Matična ustanova', 'Promjene obrazovanja'],
    steps: [
      ['Odabir učenika', 'Pretraga po OIB-u, imenu, razredu ili programu.'],
      ['Program i ustanova', 'Dodavanje ili promjena nastavnog programa i matične ustanove.'],
      ['Obrazovni podaci', 'Evidencija obrazovanja kroz školsku godinu i prethodne godine.'],
      ['Kontrola', 'Provjera prije prijelaza godine, svjedodžbi i upisnih procesa.'],
    ],
    fields: [
      ['Učenik', 'OIB, datum rođenja, kontakt, status'],
      ['Program', 'Nastavni program, godina obrazovanja, matični program'],
      ['Ustanova', 'Matična ustanova, područna ustanova, umjetnička škola'],
      ['Razdoblje', 'Školska godina, datum početka, datum promjene'],
    ],
  },
  'weekly-assignments': {
    eyebrow: 'Zaduženja',
    title: 'Tjedna zaduženja i praktična nastava',
    description: 'Evidencija tjednih zaduženja u nastavi, ostalih zaduženja, praktične nastave, vježbi i praktikuma.',
    badges: ['Tjedna norma', 'Praktična nastava', 'Vježbe'],
    steps: [
      ['Nastavna zaduženja', 'Predmeti, razredi, fond sati i razdoblje izvođenja.'],
      ['Ostala zaduženja', 'Razredništvo, stručni poslovi i ostale obveze.'],
      ['Praksa i vježbe', 'Programi praktične nastave, vježbe i praktikumi.'],
      ['Izvoz', 'Pregled i izvoz zaduženja za ustanovu i djelatnika.'],
    ],
    fields: [
      ['Djelatnik', 'Ime, prezime, ustanova, radno mjesto'],
      ['Predmet/zaduženje', 'Naziv, vrsta, razdoblje, grupa'],
      ['Fond sati', 'Tjedno, godišnje, ukupno po zaduženju'],
      ['Program', 'Razred, program, praksa ili praktikum'],
    ],
  },
  transport: {
    eyebrow: 'Učenici',
    title: 'Prijevoz učenika',
    description: 'Evidencija prava na prijevoz, relacija, prijevoznika i podataka potrebnih za izvještavanje.',
    badges: ['Relacija', 'Prijevoznik', 'Status prava'],
    steps: [
      ['Odabir učenika', 'Pretraga učenika i provjera trenutnog razreda.'],
      ['Relacija', 'Mjesto polaska, odredište, udaljenost i vrsta prijevoza.'],
      ['Prijevoznik', 'Dodjela prijevoznika i razdoblja korištenja.'],
      ['Pregled', 'Filtriranje i izvoz evidencije prijevoza.'],
    ],
    fields: [
      ['Učenik', 'Razred, program, školska godina'],
      ['Relacija', 'Polazište, odredište, kilometraža'],
      ['Prijevoz', 'Vrsta prijevoza, prijevoznik, cijena'],
      ['Status', 'Aktivno, završeno, napomena'],
    ],
  },
  textbooks: {
    eyebrow: 'Udžbenici',
    title: 'Evidencija udžbenika',
    description: 'Pregled i održavanje udžbenika, popisa i nastavnih materijala vezanih uz programe, razrede i predmete.',
    badges: ['Popis udžbenika', 'Programi', 'Predmeti'],
    steps: [
      ['Odabir ustanove', 'Rad se filtrira prema školi i aktivnoj školskoj godini.'],
      ['Odabir programa', 'Udžbenici se vežu uz program, razred i predmet.'],
      ['Uređivanje popisa', 'Dodavanje, promjena i provjera udžbeničkih zapisa.'],
      ['Izvoz/pregled', 'Pregled popisa za razred, program ili ustanovu.'],
    ],
    fields: [
      ['Udžbenik', 'Naziv, izdavač, šifra, predmet'],
      ['Program', 'Škola, smjer, razred i školska godina'],
      ['Status', 'Aktivan, arhiviran, preporučen'],
      ['Izvoz', 'Popis za razred ili ustanovu'],
    ],
  },
  documents: {
    eyebrow: 'Dokumenti',
    title: 'Potvrde i digitalne isprave',
    description: 'Ispis potvrda o školovanju, priprema svjedodžbi, statusi isprava i digitalno pečatiranje.',
    badges: ['Potvrde', 'Svjedodžbe', 'Digitalni pečat'],
    steps: [
      ['Odabir učenika/razreda', 'Filtriranje po školskoj godini, ustanovi i razredu.'],
      ['Priprema dokumenta', 'Generiranje potvrde ili isprave iz matičnih podataka.'],
      ['Digitalno pečatiranje', 'Pojedinačno ili grupno pečatiranje dokumenata.'],
      ['Arhiva', 'Pregled statusa, brojeva i izdanih dokumenata.'],
    ],
    fields: [
      ['Dokument', 'Vrsta, broj, status, datum izdavanja'],
      ['Učenik', 'Identitet, razred, program, školska godina'],
      ['Potpis/pečat', 'Status pripreme, pečatiranja i izdavanja'],
      ['Izvoz', 'PDF, CSV i pregled za arhivu'],
    ],
  },
  exports: {
    eyebrow: 'Izvoz',
    title: 'Izvoz podataka',
    description: 'Centralno mjesto za izvoz prikazanih evidencija iz e-Matice u CSV/XLSX formatu.',
    badges: ['CSV', 'XLSX', 'Filtrirani podaci'],
    steps: [
      ['Odabir evidencije', 'Učenici, razredi, upisi, korisnici, svjedodžbe ili sinkronizacija.'],
      ['Filtriranje', 'Primjena škole, školske godine, razreda i statusa.'],
      ['Provjera', 'Pregled podataka koji će se izvesti.'],
      ['Izvoz', 'Preuzimanje datoteke s trenutno prikazanim podacima.'],
    ],
    fields: [
      ['Evidencija', 'Izvor podataka i aktivni filteri'],
      ['Format', 'CSV ili XLSX'],
      ['Opseg', 'Svi zapisi ili samo filtrirani prikaz'],
      ['Vrijeme', 'Datum izvoza i korisnik koji izvozi'],
    ],
  },
  help: {
    eyebrow: 'Pomoć',
    title: 'Pomoć i korisničke upute',
    description: 'Mjesto za upute, videozapise, podršku korisnicima i poveznice na postupke rada u e-Matici.',
    badges: ['Video upute', 'Dokumentacija', 'Podrška'],
    steps: [
      ['Odabir teme', 'Ustanove, djelatnici, učenici, svjedodžbe, izvoz ili početak godine.'],
      ['Pregled uputa', 'Prikaz kratkih koraka i poveznica na detaljne materijale.'],
      ['Podrška', 'Kontakt i upute za prijavu problema.'],
      ['Evidencija', 'Bilježenje često korištenih postupaka za administratore.'],
    ],
    fields: [
      ['Upute', 'PDF dokumenti i videozapisi'],
      ['Kontakt', 'CARNET/MZOM podrška i lokalni administrator'],
      ['Tema', 'Kategorija postupka i povezani modul'],
      ['Status', 'Ažurno, u pripremi, arhivirano'],
    ],
  },
};

function DocumentedAdminArea({ type }) {
  const config = DOCUMENTED_ADMIN_AREAS[type] ?? DOCUMENTED_ADMIN_AREAS.exports;

  return (
    <div className="stack">
      <SectionHero
        eyebrow={config.eyebrow}
        title={config.title}
        description={config.description}
        badges={config.badges}
      />
      <div className="split-grid">
        <WorkflowBoard title="Tijek rada prema e-Matici" steps={config.steps} />
        <Panel title="Podaci koje modul vodi">
          <Table columns={['Skupina podataka', 'Sadržaj']} rows={config.fields} />
        </Panel>
      </div>
      <Panel title="Status implementacije">
        <div className="implementation-note">
          <CheckCircle2 size={22} />
          <div>
            <strong>Modul je dodan u administraciju.</strong>
            <span>
              Ekran je složen prema službenim uputama i spreman je za idući korak:
              povezivanje s konkretnim tablicama i akcijama gdje podaci još nisu u bazi.
            </span>
          </div>
        </div>
      </Panel>
    </div>
  );
}

const EXTENDED_ADMIN_CONFIGS = {
  'education-records': {
    title: 'Obrazovanje učenika',
    table: 'student_education_records',
    view: 'v_student_education_records_detailed',
    filename: 'obrazovanje-ucenika.csv',
    fields: [
      { name: 'registry_student_id', type: 'select', source: 'students', placeholder: 'Učenik', required: true },
      { name: 'school_id', type: 'select', source: 'schools', placeholder: 'Škola' },
      { name: 'school_year_id', type: 'select', source: 'years', placeholder: 'Školska godina' },
      { name: 'program_id', type: 'select', source: 'programs', placeholder: 'Program' },
      { name: 'class_id', type: 'select', source: 'classes', placeholder: 'Razred' },
      {
        name: 'record_type',
        type: 'select',
        placeholder: 'Vrsta zapisa',
        required: true,
        defaultValue: 'PROMJENA_PROGRAMA',
        options: [
          ['PROMJENA_PROGRAMA', 'Promjena programa'],
          ['NASTAVAK_OBRAZOVANJA', 'Nastavak obrazovanja'],
          ['MATIČNA_EVIDENCIJA', 'Matična evidencija'],
          ['ZAVRŠETAK', 'Završetak obrazovanja'],
        ],
      },
      { name: 'effective_on', type: 'date', placeholder: 'Datum primjene', defaultValue: todayIso() },
      { name: 'description', type: 'textarea', placeholder: 'Opis promjene' },
      {
        name: 'status',
        type: 'select',
        placeholder: 'Status',
        defaultValue: 'AKTIVNO',
        options: [['AKTIVNO', 'Aktivno'], ['U_PRIPREMI', 'U pripremi'], ['ARHIVIRANO', 'Arhivirano']],
      },
    ],
    columns: [
      ['Učenik', (row) => row.full_name],
      ['Razred', (row) => row.class_name],
      ['Program', (row) => row.program_name],
      ['Vrsta', (row) => row.record_type],
      ['Datum', (row) => formatDate(row.effective_on)],
      ['Status', (row) => row.status],
      ['Opis', (row) => row.description],
    ],
    exportRow: (row) => ({
      ucenik: row.full_name,
      razred: row.class_name,
      program: row.program_name,
      vrsta: row.record_type,
      datum: row.effective_on,
      status: row.status,
      opis: row.description,
    }),
  },
  'weekly-assignments': {
    title: 'Tjedna zaduženja',
    table: 'weekly_assignments',
    view: 'v_weekly_assignments_detailed',
    filename: 'tjedna-zaduzenja.csv',
    fields: [
      { name: 'school_id', type: 'select', source: 'schools', placeholder: 'Škola' },
      { name: 'school_year_id', type: 'select', source: 'years', placeholder: 'Školska godina' },
      { name: 'staff_profile_id', type: 'select', source: 'profiles', placeholder: 'Djelatnik', required: true },
      { name: 'subject_id', type: 'select', source: 'subjects', placeholder: 'Predmet' },
      { name: 'class_id', type: 'select', source: 'classes', placeholder: 'Razred' },
      {
        name: 'assignment_type',
        type: 'select',
        placeholder: 'Vrsta zaduženja',
        defaultValue: 'REDOVNA_NASTAVA',
        options: [
          ['REDOVNA_NASTAVA', 'Redovna nastava'],
          ['DOPUNSKA_NASTAVA', 'Dopunska nastava'],
          ['DODATNA_NASTAVA', 'Dodatna nastava'],
          ['RAZREDNIŠTVO', 'Razredništvo'],
          ['OSTALO', 'Ostalo'],
          ['PRAKTIČNA_NASTAVA','Praktična nastava'],['LABORATORIJSKE_VJEŽBE','Vježbe u praktikumima i laboratorijima'],['ZDRAVSTVENE_VJEŽBE','Zdravstvene vježbe'],
        ],
      },
      { name: 'weekly_hours', type: 'number', placeholder: 'Sati tjedno' },
      { name: 'annual_hours', type: 'number', placeholder: 'Sati godišnje' },
      { name: 'school_hours', type:'number', placeholder:'Od toga sati u školi' },
      { name: 'group_count', type:'number', placeholder:'Broj grupa' },
      { name: 'participant_count', type:'number', placeholder:'Broj polaznika (automatski iz upisa)', readOnly:true },
      { name: 'program_id', type:'select',source:'programs',placeholder:'Program' },
      { name: 'category', type:'text',placeholder:'Kategorija ostalog zaduženja' },
      { name: 'starts_on', type: 'date', placeholder: 'Od datuma', required:true },
      { name: 'ends_on', type: 'date', placeholder: 'Do datuma' },
      { name: 'note', type: 'textarea', placeholder: 'Napomena' },
    ],
    columns: [
      ['Djelatnik', (row) => row.staff_name || row.staff_email],
      ['Predmet', (row) => row.subject_name],
      ['Razred', (row) => row.class_name],
      ['Vrsta', (row) => row.assignment_type],
      ['Tjedno', (row) => row.weekly_hours],
      ['Godišnje', (row) => row.annual_hours],
      ['Razdoblje', (row) => [formatDate(row.starts_on), formatDate(row.ends_on)].filter((value) => value !== '-').join(' - ') || '-'],
    ],
    exportRow: (row) => ({
      djelatnik: row.staff_name || row.staff_email,
      predmet: row.subject_name,
      razred: row.class_name,
      vrsta: row.assignment_type,
      tjedno: row.weekly_hours,
      godisnje: row.annual_hours,
      od: row.starts_on,
      do: row.ends_on,
      napomena: row.note,
    }),
  },
  transport: {
    title: 'Prijevoz učenika',
    table: 'student_transport_records',
    view: 'v_student_transport_records_detailed',
    filename: 'prijevoz-ucenika.csv',
    fields: [
      { name: 'registry_student_id', type: 'select', source: 'students', placeholder: 'Učenik', required: true },
      { name: 'school_id', type: 'select', source: 'schools', placeholder: 'Škola' },
      { name: 'school_year_id', type: 'select', source: 'years', placeholder: 'Školska godina' },
      { name: 'class_id', type: 'select', source: 'classes', placeholder: 'Razred' },
      { name: 'route_from', type: 'text', placeholder: 'Polazište' },
      { name: 'route_to', type: 'text', placeholder: 'Odredište' },
      { name: 'distance_km', type: 'number', placeholder: 'Udaljenost km' },
      {
        name: 'transport_type',
        type: 'select',
        placeholder: 'Vrsta prijevoza',
        defaultValue: 'AUTOBUS',
        options: [['AUTOBUS', 'Autobus'], ['VLAK', 'Vlak'], ['KOMBINIRANO', 'Kombinirano'], ['OSTALO', 'Ostalo']],
      },
      { name: 'carrier', type: 'text', placeholder: 'Prijevoznik' },
      { name:'subsidy_category',type:'select',placeholder:'Kategorija subvencije',options:[['75','75%'],['100_SOCIAL','100% zajamčena minimalna naknada'],['100_VETERANS','100% branitelji / civilni stradalnici'],['OTHER','Ostalo']] },
      { name:'benefit_evidence',type:'text',placeholder:'Dokaz / akt nadležnog tijela za posebno pravo' },
      { name:'valid_until',type:'date',placeholder:'Vrijedi do' },
      { name:'is_practice',type:'checkbox',placeholder:'Relacija za praksu' },
      { name:'is_boarding',type:'checkbox',placeholder:'Smještaj u učeničkom domu' },
      { name:'is_special_transport',type:'checkbox',placeholder:'Poseban prijevoz' },
      { name: 'price', type: 'number', placeholder: 'Cijena' },
      {
        name: 'status',
        type: 'select',
        placeholder: 'Status',
        defaultValue: 'AKTIVNO',
        options: [['AKTIVNO', 'Aktivno'], ['U_OBRADI', 'U obradi'], ['ARHIVIRANO', 'Arhivirano']],
      },
    ],
    columns: [
      ['Učenik', (row) => row.full_name],
      ['Razred', (row) => row.class_name],
      ['Relacija', (row) => [row.route_from, row.route_to].filter(Boolean).join(' - ')],
      ['Km', (row) => row.distance_km],
      ['Vrsta', (row) => row.transport_type],
      ['Prijevoznik', (row) => row.carrier],
      ['Status', (row) => row.status],
    ],
    exportRow: (row) => ({
      ucenik: row.full_name,
      razred: row.class_name,
      polaziste: row.route_from,
      odrediste: row.route_to,
      kilometara: row.distance_km,
      vrsta: row.transport_type,
      prijevoznik: row.carrier,
      cijena: row.price,
      status: row.status,
    }),
  },
  textbooks: {
    title: 'Udžbenici',
    table: 'textbook_records',
    view: 'v_textbook_records_detailed',
    filename: 'udzbenici.csv',
    fields: [
      { name: 'school_id', type: 'select', source: 'schools', placeholder: 'Škola' },
      { name: 'school_year_id', type: 'select', source: 'years', placeholder: 'Školska godina' },
      { name: 'program_id', type: 'select', source: 'programs', placeholder: 'Program' },
      { name: 'class_id', type: 'select', source: 'classes', placeholder: 'Razred' },
      { name: 'subject_id', type: 'select', source: 'subjects', placeholder: 'Predmet' },
      { name: 'title', type: 'text', placeholder: 'Naziv udžbenika', required: true },
      { name: 'publisher', type: 'text', placeholder: 'Nakladnik' },
      { name: 'code', type: 'text', placeholder: 'Šifra/kataloški broj' },
      { name: 'grade_level', type: 'number', placeholder: 'Razred' },
      {
        name: 'status',
        type: 'select',
        placeholder: 'Status',
        defaultValue: 'AKTIVNO',
        options: [['AKTIVNO', 'Aktivno'], ['U_PRIPREMI', 'U pripremi'], ['ARHIVIRANO', 'Arhivirano']],
      },
    ],
    columns: [
      ['Naziv', (row) => row.title],
      ['Predmet', (row) => row.subject_name],
      ['Razred', (row) => row.class_name || row.grade_level],
      ['Program', (row) => row.program_name],
      ['Nakladnik', (row) => row.publisher],
      ['Status', (row) => row.status],
    ],
    exportRow: (row) => ({
      naziv: row.title,
      predmet: row.subject_name,
      razred: row.class_name || row.grade_level,
      program: row.program_name,
      nakladnik: row.publisher,
      sifra: row.code,
      status: row.status,
    }),
  },
  documents: {
    title: 'Potvrde i isprave',
    table: 'school_document_records',
    view: 'v_school_document_records_detailed',
    filename: 'potvrde-i-isprave.csv',
    fields: [
      { name: 'school_id', type: 'select', source: 'schools', placeholder: 'Škola' },
      { name: 'school_year_id', type: 'select', source: 'years', placeholder: 'Školska godina' },
      { name: 'registry_student_id', type: 'select', source: 'students', placeholder: 'Učenik' },
      { name: 'class_id', type: 'select', source: 'classes', placeholder: 'Razred' },
      {
        name: 'document_type',
        type: 'select',
        placeholder: 'Vrsta dokumenta',
        defaultValue: 'POTVRDA_O_SKOLOVANJU',
        options: [
          ['POTVRDA_O_SKOLOVANJU', 'Potvrda o školovanju'],
          ['SVJEDODŽBA', 'Svjedodžba'],
          ['PRIJEPIS_OCJENA', 'Prijepis ocjena'],
          ['OSTALO', 'Ostalo'],
        ],
      },
      { name: 'document_number', type: 'text', placeholder: 'Urudžbeni / broj dokumenta' },
      { name: 'issued_on', type: 'date', placeholder: 'Datum izdavanja' },
      {
        name: 'status',
        type: 'select',
        placeholder: 'Status',
        defaultValue: 'NACRT',
        options: [['NACRT', 'Nacrt'], ['IZDANO', 'Izdano'], ['PONIŠTENO', 'Poništeno']],
      },
      { name: 'note', type: 'textarea', placeholder: 'Napomena' },
    ],
    columns: [
      ['Dokument', (row) => row.document_type],
      ['Broj', (row) => row.document_number],
      ['Učenik', (row) => row.full_name],
      ['Razred', (row) => row.class_name],
      ['Datum', (row) => formatDate(row.issued_on)],
      ['Status', (row) => row.status],
    ],
    exportRow: (row) => ({
      dokument: row.document_type,
      broj: row.document_number,
      ucenik: row.full_name,
      razred: row.class_name,
      datum: row.issued_on,
      status: row.status,
      napomena: row.note,
    }),
  },
  help: {
    title: 'Pomoć',
    table: 'help_resources',
    view: 'help_resources',
    filename: 'pomoc.csv',
    fields: [
      { name: 'title', type: 'text', placeholder: 'Naziv upute', required: true },
      { name: 'category', type: 'text', placeholder: 'Kategorija', defaultValue: 'Upute' },
      {
        name: 'resource_type',
        type: 'select',
        placeholder: 'Vrsta',
        defaultValue: 'PDF',
        options: [['PDF', 'PDF'], ['VIDEO', 'Video'], ['POVEZNICA', 'Poveznica'], ['NAPOMENA', 'Napomena']],
      },
      { name: 'url', type: 'text', placeholder: 'Poveznica' },
      { name: 'description', type: 'textarea', placeholder: 'Opis' },
      {
        name: 'status',
        type: 'select',
        placeholder: 'Status',
        defaultValue: 'AKTIVNO',
        options: [['AKTIVNO', 'Aktivno'], ['U_PRIPREMI', 'U pripremi'], ['ARHIVIRANO', 'Arhivirano']],
      },
    ],
    columns: [
      ['Naziv', (row) => row.title],
      ['Kategorija', (row) => row.category],
      ['Vrsta', (row) => row.resource_type],
      ['Poveznica', (row) => row.url ? <a href={row.url} target="_blank" rel="noreferrer">Otvori</a> : '-'],
      ['Status', (row) => row.status],
      ['Opis', (row) => row.description],
    ],
    exportRow: (row) => ({
      naziv: row.title,
      kategorija: row.category,
      vrsta: row.resource_type,
      poveznica: row.url,
      status: row.status,
      opis: row.description,
    }),
  },
};

function ExtendedAdminModule({ type, adminScope = {} }) {
  const config = EXTENDED_ADMIN_CONFIGS[type] ?? EXTENDED_ADMIN_CONFIGS.help;
  const records = useSupabaseQuery(() => loadDetailedRows(config.view, config.table), [config.view, config.table]);
  const schools = useSupabaseQuery(() => supabase.from('schools').select('id,name,is_active').eq('is_active', true).order('name'), []);
  const years = useSupabaseQuery(() => supabase.from('school_years').select('id,label,name,school_id').order('label'), []);
  const programs = useSupabaseQuery(() => supabase.from('programs').select('id,name,school_id,is_active').eq('is_active', true).order('name'), []);
  const subjects = useSupabaseQuery(() => supabase.from('subjects').select('id,name,code,school_id').order('name'), []);
  const classes = useSupabaseQuery(() => supabase.from('v_ematica_class_summary').select('class_id,class_name,school_id,school_name,school_year_id,school_year_label,is_active').eq('is_active', true).order('class_name'), []);
  const students = useSupabaseQuery(() => supabase.from('v_ematica_students_current').select('registry_student_id,full_name,class_id,class_name,school_id,school_year_id,school_name').order('full_name'), []);
  const profiles = useSupabaseQuery(() => supabase.from('user_profiles').select('id,name,email,oib,mobile,role,access_role,school_id,active_school_id').order('email'), []);
  const initial = () => ({...buildExtendedInitialForm(config),...(adminScope.isScoped?{school_id:adminScope.schoolId}:{})});
  const [form, setForm] = useState(initial);
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState('');
  const [filterYear,setFilterYear]=useState(''),[filterStatus,setFilterStatus]=useState(''),[filterDate,setFilterDate]=useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setForm(initial());
    setEditingId(null);
    setMessage('');
    setQuery('');
  }, [type]);

  useEffect(()=>{if(type==='weekly-assignments'&&form.class_id){let active=true;supabase.from('student_class_enrollments').select('id',{count:'exact',head:true}).eq('class_id',form.class_id).eq('status','ACTIVE').then(r=>{if(active&&!r.error)setForm(old=>({...old,participant_count:r.count||0}))});return()=>{active=false}}},[type,form.class_id]);
  const collections = { schools, years, programs, subjects, classes, students, profiles };
  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    return records.data.filter(record=>(!adminScope.isScoped||record.school_id===adminScope.schoolId)&&(!filterYear||record.school_year_id===filterYear)&&(!filterStatus||record.status===filterStatus)&&(!filterDate||((!record.starts_on||record.starts_on<=filterDate)&&(!record.ends_on||record.ends_on>=filterDate)))&&(!value||JSON.stringify(record).toLowerCase().includes(value)));
  }, [records.data, query, filterYear, filterStatus, filterDate, adminScope.schoolId, adminScope.isScoped]);
  const exportRows = filtered.map(config.exportRow);

  const create = async (event) => {
    event.preventDefault();
    setMessage('');
    const payload = {};
    config.fields.forEach((field) => {
      const rawValue = form[field.name];
      if (field.type === 'checkbox') {
        payload[field.name] = Boolean(rawValue);
      } else if (field.type === 'number') {
        payload[field.name] = rawValue === '' || rawValue === null || rawValue === undefined ? null : Number(rawValue);
      } else {
        payload[field.name] = String(rawValue ?? '').trim() || null;
      }
    });

    const { error } = editingId ? await supabase.from(config.table).update(payload).eq('id',editingId) : await supabase.from(config.table).insert(payload);
    if (error) {
      setMessage(isMissingSchemaError(error) ? getMissingMigrationMessage(config.title) : error.message);
      return;
    }

    setMessage('Zapis je spremljen.');
    setForm(initial());
    setEditingId(null);
    records.reload();
  };

  const remove = async (record) => {
    const confirmed = window.confirm('Obrisati ovaj zapis?');
    if (!confirmed) return;
    setMessage('');
    const { error } = await supabase.from(config.table).delete().eq('id', record.id);
    setMessage(error ? error.message : 'Zapis je obrisan.');
    if (!error) records.reload();
  };

  return (
    <CrudLayout
      title={config.title}
      form={
        <form className="inline-form compact" onSubmit={create}>
          {config.fields.map((field) => <label key={field.name}>{field.placeholder}{renderExtendedField({...field,...(field.name==='school_id'?{required:true,disabled:adminScope.isScoped}:{})}, form, setForm, collections)}</label>)}
          <button className="primary" type="submit"><CheckCircle2 size={18} /><span>{editingId?'Spremi izmjene':'Spremi'}</span></button>
          {editingId&&<button className="small-button" type="button" onClick={()=>{setEditingId(null);setForm(initial())}}>Odustani</button>}
        </form>
      }
      toolbar={
        <div className="toolbar">
          <SearchBox value={query} onChange={setQuery} />
          <select aria-label="Filtriraj školsku godinu" value={filterYear} onChange={e=>setFilterYear(e.target.value)}><option value="">Sve godine</option>{years.data.map(y=><option key={y.id} value={y.id}>{y.label||y.name}</option>)}</select>
          <select aria-label="Filtriraj status" value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}><option value="">Svi statusi</option>{[...new Set(records.data.map(r=>r.status).filter(Boolean))].map(s=><option key={s}>{s}</option>)}</select>
          {type==='weekly-assignments'&&<label>Stanje na datum<input type="date" value={filterDate} onChange={e=>setFilterDate(e.target.value)}/></label>}
          <ReloadButton onClick={records.reload} loading={records.loading} />
          <ExportButton rows={exportRows} filename={config.filename} />
        </div>
      }
    >
      {message && <p className="notice">{message}</p>}
      <DataState state={records}>
        <Table
          columns={[...config.columns.map(([label]) => label), 'Akcije']}
          rows={filtered.map((record) => [
            ...config.columns.map(([, value]) => value(record)),
            <div className="row-actions" key={`${record.id}-actions`}>
              <button className="small-button" type="button" onClick={()=>{setEditingId(record.id);setForm(Object.fromEntries(config.fields.map(f=>[f.name,record[f.name]??f.defaultValue??''])));setMessage('')}}>Uredi</button>
              <button className="small-button danger" type="button" onClick={() => remove(record)}>Obriši</button>
            </div>,
          ])}
        />
      </DataState>
    </CrudLayout>
  );
}

function ExportsHub() {
  const students = useSupabaseQuery(() => supabase.from('v_ematica_students_current').select('*').order('full_name'), []);
  const classes = useSupabaseQuery(() => supabase.from('v_ematica_class_summary').select('*').order('class_name'), []);
  const education = useSupabaseQuery(() => loadDetailedRows('v_student_education_records_detailed', 'student_education_records'), []);
  const weekly = useSupabaseQuery(() => loadDetailedRows('v_weekly_assignments_detailed', 'weekly_assignments'), []);
  const transport = useSupabaseQuery(() => loadDetailedRows('v_student_transport_records_detailed', 'student_transport_records'), []);
  const textbooks = useSupabaseQuery(() => loadDetailedRows('v_textbook_records_detailed', 'textbook_records'), []);
  const documents = useSupabaseQuery(() => loadDetailedRows('v_school_document_records_detailed', 'school_document_records'), []);
  const sync = useSupabaseQuery(() => supabase.from('v_ematica_sync_status').select('*').order('full_name'), []);
  const sources = [
    ['Učenici', students, 'ucenici.csv'],
    ['Razredi', classes, 'razredi.csv'],
    ['Obrazovanje učenika', education, 'obrazovanje-ucenika.csv'],
    ['Tjedna zaduženja', weekly, 'tjedna-zaduzenja.csv'],
    ['Prijevoz učenika', transport, 'prijevoz-ucenika.csv'],
    ['Udžbenici', textbooks, 'udzbenici.csv'],
    ['Potvrde i isprave', documents, 'potvrde-i-isprave.csv'],
    ['Sinkronizacija e-Dnevnik', sync, 'ednevnik-sync.csv'],
  ];
  const loading = sources.some(([, state]) => state.loading);
  const error = sources.find(([, state]) => state.error)?.[1]?.error;

  return (
    <div className="stack">
      <SectionHero
        eyebrow="Eksport/import podataka"
        title="Izvoz podataka"
        description="Centralno mjesto za izvoz matičnih evidencija, zaduženja, prijevoza, udžbenika, dokumenata i statusa sinkronizacije."
        badges={['CSV izvoz', 'Matične evidencije', 'Administracija']}
      />
      <div className="metrics-grid">
        <Metric label="Učenici" value={students.data.length} />
        <Metric label="Razredi" value={classes.data.length} />
        <Metric label="Dokumenti" value={documents.data.length} />
        <Metric label="Sync zapisi" value={sync.data.length} />
      </div>
      <Panel title="Dostupni izvozi">
        {loading && <div className="loading"><Loader2 className="spin" size={18} /> Učitavanje</div>}
        {error && <div className="error-row"><ShieldAlert size={18} /> {error}</div>}
        {!loading && !error && (
          <Table
            columns={['Skup podataka', 'Zapisa', 'Status', 'Akcije']}
            rows={sources.map(([label, state, filename]) => [
              label,
              state.data.length,
              state.data.length ? 'Spremno' : 'Nema podataka',
              <ExportButton key={filename} rows={state.data} filename={filename} label="Izvezi CSV" />,
            ])}
          />
        )}
      </Panel>
    </div>
  );
}

function buildExtendedInitialForm(config) {
  return Object.fromEntries(config.fields.map((field) => [field.name, field.defaultValue ?? '']));
}

async function loadDetailedRows(viewName, tableName) {
  const [detailed, basic] = await Promise.all([
    supabase.from(viewName).select('*').order('created_at', { ascending: false }),
    supabase.from(tableName).select('*').order('created_at', { ascending: false }),
  ]);
  if (basic.error && !isMissingSchemaError(basic.error)) return basic;
  if (detailed.error && !isMissingSchemaError(detailed.error)) return detailed;
  if (basic.error && detailed.error) return basic;
  const raw = new Map((basic.data || []).map(row => [row.id,row]));
  return {data:(detailed.data || basic.data || []).map(row=>({...row,...raw.get(row.id)})),error:null};
}

function isQueryTimeout(error) {
  return error?.code === '57014' || /statement timeout/i.test(error?.message ?? '');
}

async function loadStudentsCurrent(classId) {
  let ids;
  if (classId) {
    const roster = await supabase.rpc('registry_workbook_students', { class_id: classId });
    if (roster.error) return roster;
    ids = roster.data.map((student) => student.ucenik_id);
    if (!ids.length) return { data: [], error: null };
    if (ids.length > 200) return { data: null, error: { message: 'Razred ima više od 200 upisa. Osvježite odabir razreda.' } };
  }
  const load = (view) => {
    const query = supabase.from(view).select('*').order('last_name');
    return ids ? query.in('registry_student_id', ids) : query;
  };
  const extended = await load('v_ematica_students_current_extended');
  if (!isMissingSchemaError(extended.error)) return extended;
  return load('v_ematica_students_current');
}

function isMissingSchemaError(error) {
  return /schema cache|could not find the table|could not find/i.test(error?.message ?? '');
}

function getMissingMigrationMessage(moduleName) {
  return `${moduleName}: baza još nema nove e-Matica tablice. Primijeni Supabase migracije 034 i 035 pa će unos i tablica raditi.`;
}

function renderExtendedField(field, form, setForm, collections) {
  const value = form[field.name] ?? '';
  const setValue = (nextValue) => setForm((current) => ({
    ...current,
    [field.name]: nextValue,
    ...(field.name === 'school_id' ? { program_id: '', class_id: '', school_year_id:'', registry_student_id:'',staff_profile_id:'',subject_id:'' } : {}),
    ...(field.name === 'school_year_id' ? { class_id: '' } : {}),
  }));
  const common = {
    key: field.name,
    value,
    required: Boolean(field.required),
    disabled: Boolean(field.disabled),
    readOnly: Boolean(field.readOnly),
    onChange: (event) => setValue(event.target.value),
  };

  if (field.type === 'checkbox') return <input type="checkbox" checked={Boolean(value)} onChange={event=>setValue(event.target.checked)} />;
  if (field.type === 'select') {
    return (
      <select {...common}>
        <option value="">{field.placeholder}</option>
        {getExtendedFieldOptions(field, collections, form).map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    );
  }

  if (field.type === 'textarea') {
    return <textarea {...common} placeholder={field.placeholder} rows={2} />;
  }

  return <input {...common} type={field.type === 'number' ? 'number' : field.type || 'text'} step={field.type === 'number' ? '0.01' : undefined} placeholder={field.placeholder} />;
}

function getExtendedFieldOptions(field, collections, form = {}) {
  if (field.options) return field.options.map(([value, label]) => ({ value, label }));
  const data = collections[field.source]?.data ?? [];
  const activeSchoolIds = new Set((collections.schools?.data ?? []).map((item) => item.id));
  if (field.source === 'schools') return data.filter((item) => item.is_active !== false).map((item) => ({ value: item.id, label: item.name }));
  if (field.source === 'years') return data.filter(item=>!form.school_id||item.school_id===form.school_id).map((item) => ({ value: item.id, label: item.label ?? item.name }));
  if (field.source === 'programs') {
    const uniquePrograms = new Map();
    data
      .filter((item) => item.is_active !== false)
      .filter((item) => !form.school_id || item.school_id === form.school_id)
      .filter((item) => item.school_id && activeSchoolIds.has(item.school_id))
      .forEach((item) => {
        const key = `${item.school_id}:${String(item.name ?? '').toLocaleLowerCase('hr')}`;
        if (!uniquePrograms.has(key)) uniquePrograms.set(key, item);
      });
    return [...uniquePrograms.values()].map((item) => ({ value: item.id, label: item.name }));
  }
  if (field.source === 'subjects') return data.filter(item=>!form.school_id||item.school_id===form.school_id).map((item) => ({ value: item.id, label: item.name }));
  if (field.source === 'classes') {
    return data
      .filter((item) => item.is_active !== false)
      .filter((item) => !form.school_id || item.school_id === form.school_id)
      .filter((item) => !form.school_year_id || item.school_year_id === form.school_year_id)
      .map((item) => ({ value: item.class_id, label: `${item.class_name} - ${item.school_name ?? '-'}` }));
  }
  if (field.source === 'students') return data.filter(item=>(!form.school_id||item.school_id===form.school_id)&&(!form.school_year_id||item.school_year_id===form.school_year_id)&&(!form.class_id||item.class_id===form.class_id)).map((item) => ({ value: item.registry_student_id, label: `${item.full_name} - ${item.class_name ?? 'bez razreda'}` }));
  if (field.source === 'profiles') return data.map((item) => ({ value: item.id, label: getProfileDisplayName(item) }));
  return [];
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function getReportConfig(type, sources) {
  if (type === 'classes') {
    return {
      title: 'Izvještaj razreda',
      filename: 'izvjestaj-razredi.csv',
      state: sources.classes,
      columns: ['Razred', 'Škola', 'Školska godina', 'Program', 'Aktivni', 'Ispisani', 'Završili'],
      rows: sources.classes.data.map((item) => [item.class_name, item.school_name, item.school_year_label ?? item.school_year, item.program_name, item.active_student_count, item.dropped_out_student_count, item.graduated_student_count]),
      exportRows: sources.classes.data.map((item) => ({
        razred: item.class_name,
        skola: item.school_name,
        skolska_godina: item.school_year_label ?? item.school_year,
        program: item.program_name,
        aktivni: item.active_student_count,
        ispisani: item.dropped_out_student_count,
        zavrsili: item.graduated_student_count,
      })),
      metrics: [
        { label: 'Razredi', value: sources.classes.data.length },
        { label: 'Aktivni učenici', value: sources.classes.data.reduce((sum, item) => sum + Number(item.active_student_count ?? 0), 0), tone: 'success' },
        { label: 'Ispisani', value: sources.classes.data.reduce((sum, item) => sum + Number(item.dropped_out_student_count ?? 0), 0), tone: 'warning' },
        { label: 'Završili', value: sources.classes.data.reduce((sum, item) => sum + Number(item.graduated_student_count ?? 0), 0) },
      ],
    };
  }

  if (type === 'sync') {
    return {
      title: 'Izvještaj e-Dnevnik sinkronizacije',
      filename: 'izvjestaj-ednevnik-sync.csv',
      state: sources.sync,
      columns: ['Učenik', 'Status učenika', 'Sync', 'Blokada unosa', 'Zadnja poruka'],
      rows: sources.sync.data.map((item) => [
        item.full_name,
        <StatusBadge key={`${item.registry_student_id}-report-status`} value={item.student_status} />,
        <SyncBadge key={`${item.registry_student_id}-report-sync`} value={item.sync_state} />,
        item.ednevnik_data_entry_blocked ? 'Da' : 'Ne',
        item.last_sync_message ?? '-',
      ]),
      exportRows: sources.sync.data.map((item) => ({
        ucenik: item.full_name,
        status_ucenika: item.student_status,
        sync: item.sync_state,
        blokada_unosa: item.ednevnik_data_entry_blocked ? 'Da' : 'Ne',
        zadnja_poruka: item.last_sync_message,
      })),
      metrics: [
        { label: 'Povezani', value: sources.sync.data.filter((item) => item.sync_state === 'SYNCED').length, tone: 'success' },
        { label: 'Nisu povezani', value: sources.sync.data.filter((item) => item.sync_state === 'NOT_LINKED').length, tone: 'warning' },
        { label: 'Greške', value: sources.sync.data.filter((item) => item.sync_state === 'FAILED').length, tone: 'danger' },
        { label: 'Blokirani', value: sources.sync.data.filter((item) => item.ednevnik_data_entry_blocked).length, tone: 'danger' },
      ],
    };
  }

  if (type === 'applications') {
    return {
      title: 'Izvještaj e-Upisi prijava',
      filename: 'izvjestaj-e-upisi-prijave.csv',
      state: sources.applications,
      columns: ['Kandidat', 'Smjer', 'Status', 'Ciljna ustanova', 'Program', 'Bodovi'],
      rows: sources.applications.data.map((item) => [item.full_name ?? '-', item.track, <ApplicationStatusBadge key={`${item.id}-report-app-status`} value={item.status} />, item.target_school_name ?? '-', item.target_program_name ?? '-', item.points ?? '-']),
      exportRows: sources.applications.data.map((item) => ({
        kandidat: item.full_name,
        smjer: item.track,
        status: item.status,
        ciljna_ustanova: item.target_school_name,
        program: item.target_program_name,
        bodovi: item.points,
      })),
      metrics: [
        { label: 'Prijave', value: sources.applications.data.length },
        { label: 'Predane', value: sources.applications.data.filter((item) => item.status === 'SUBMITTED').length },
        { label: 'Prihvaćene', value: sources.applications.data.filter((item) => item.status === 'ACCEPTED').length, tone: 'success' },
        { label: 'Odbijene', value: sources.applications.data.filter((item) => item.status === 'REJECTED').length, tone: 'danger' },
      ],
    };
  }

  if (type === 'transfers') {
    return {
      title: 'Izvještaj premještaja',
      filename: 'izvjestaj-premjestaji.csv',
      state: sources.transfers,
      columns: ['Učenik', 'Iz', 'U', 'Status', 'Završeno'],
      rows: sources.transfers.data.map((item) => [item.full_name, `${item.from_school_name ?? '-'} / ${item.from_class_name ?? '-'}`, `${item.to_school_name ?? '-'} / ${item.to_class_name ?? '-'}`, item.status, formatDateTime(item.completed_at)]),
      exportRows: sources.transfers.data.map((item) => ({
        ucenik: item.full_name,
        iz: `${item.from_school_name ?? '-'} / ${item.from_class_name ?? '-'}`,
        u: `${item.to_school_name ?? '-'} / ${item.to_class_name ?? '-'}`,
        status: item.status,
        zavrseno: formatDateTime(item.completed_at),
      })),
      metrics: [
        { label: 'Premještaji', value: sources.transfers.data.length },
        { label: 'Završeni', value: sources.transfers.data.filter((item) => item.status === 'COMPLETED').length, tone: 'success' },
        { label: 'U tijeku', value: sources.transfers.data.filter((item) => ['PENDING', 'APPROVED'].includes(item.status)).length, tone: 'warning' },
        { label: 'Odbijeni', value: sources.transfers.data.filter((item) => item.status === 'REJECTED').length, tone: 'danger' },
      ],
    };
  }

  if (type === 'certificates') {
    return {
      title: 'Izvještaj svjedodžbi',
      filename: 'izvjestaj-svjedodzbe.csv',
      state: sources.certificates,
      columns: ['Učenik', 'Škola', 'Razred', 'Uspjeh', 'Prosjek', 'Status', 'Broj'],
      rows: sources.certificates.data.map((item) => [item.full_name, item.school_name ?? '-', item.class_name ?? '-', item.final_success_text ?? '-', item.final_grade_average ?? '-', item.certificate_status ?? 'Nije generirana', item.certificate_number ?? '-']),
      exportRows: sources.certificates.data.map((item) => ({
        ucenik: item.full_name,
        skola: item.school_name,
        razred: item.class_name,
        uspjeh: item.final_success_text,
        prosjek: item.final_grade_average,
        status: item.certificate_status,
        broj: item.certificate_number,
      })),
      metrics: [
        { label: 'Zaključeno', value: sources.certificates.data.length },
        { label: 'Spremno', value: sources.certificates.data.filter((item) => item.certificate_status === 'READY').length, tone: 'warning' },
        { label: 'Izdano', value: sources.certificates.data.filter((item) => item.certificate_status === 'ISSUED').length, tone: 'success' },
        { label: 'Bez svjedodžbe', value: sources.certificates.data.filter((item) => !item.certificate_status).length, tone: 'danger' },
      ],
    };
  }

  return {
    title: 'Izvještaj učenika',
    filename: 'izvjestaj-ucenici.csv',
    state: sources.students,
    columns: ['Učenik', 'OIB', 'Status', 'Škola', 'Razred', 'Program', 'e-Dnevnik'],
    rows: sources.students.data.map((item) => [item.full_name, item.oib, <StatusBadge key={`${item.registry_student_id}-report-student-status`} value={item.student_status} />, item.school_name ?? '-', item.class_name ?? '-', item.program_name ?? '-', item.ednevnik_student_id ? 'Povezan' : 'Nije povezan']),
    exportRows: sources.students.data.map((item) => ({
      ucenik: item.full_name,
      oib: item.oib,
      status: item.student_status,
      skola: item.school_name,
      razred: item.class_name,
      program: item.program_name,
      ednevnik: item.ednevnik_student_id ? 'Povezan' : 'Nije povezan',
    })),
    metrics: [
      { label: 'Učenici', value: sources.students.data.length },
      { label: 'Aktivni', value: sources.students.data.filter((item) => item.student_status === 'ACTIVE').length, tone: 'success' },
      { label: 'Ispisani', value: sources.students.data.filter((item) => item.student_status === 'DROPPED_OUT').length, tone: 'warning' },
      { label: 'Nisu povezani', value: sources.students.data.filter((item) => !item.ednevnik_student_id).length, tone: 'danger' },
    ],
  };
}

function AccessManagement() {
  const profiles = useSupabaseQuery(
    () => supabase
      .from('user_profiles')
      .select('*')
      .in('access_role', ['school_admin', 'admin', 'administrator'])
      .order('email'),
    []
  );
  const ednevnikAdminRoles = useSupabaseQuery(
    () => supabase
      .from('user_school_roles')
      .select('id,user_id,school_id,role,status,user:user_profiles(id,auth_user_id,name,email,oib,mobile,role,access_role,school_id,active_school_id)')
      .in('role', ['SCHOOL_ADMIN', 'ADMIN', 'MAIN_ADMIN'])
      .order('school_id'),
    []
  );
  const schools = useSupabaseQuery(() => supabase.from('schools').select('id,name,education_level').order('name'), []);
  const [form, setForm] = useState({
    school_id: '',
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    pin: '1234',
  });
  const [selectedSchoolId, setSelectedSchoolId] = useSessionState(
    `${SESSION_PREFIX}:access:selectedSchoolId`,
    ''
  );
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const selectedSchool = schools.data.find((school) => school.id === selectedSchoolId) ?? null;
  const schoolProfiles = useMemo(() => {
    const merged = new Map();

    profiles.data.forEach((profile) => {
      if (!profile.active_school_id) return;
      merged.set(`${profile.id}:${profile.active_school_id}`, {
        ...profile,
        admin_source: 'ematica',
        school_role_id: null,
        school_role: null,
      });
    });

    ednevnikAdminRoles.data
      .filter((item) => !item.status || String(item.status).toUpperCase() === 'ACTIVE')
      .forEach((item) => {
        const profile = Array.isArray(item.user) ? item.user[0] : item.user;
        if (!profile || !item.school_id) return;

        const key = `${profile.id}:${item.school_id}`;
        const existing = merged.get(key);
        merged.set(key, {
          ...profile,
          ...existing,
          active_school_id: item.school_id,
          access_role: item.role === 'SCHOOL_ADMIN'
            ? 'school_admin'
            : String(item.role ?? '').toLowerCase(),
          admin_source: existing ? 'ematica_ednevnik' : 'ednevnik',
          school_role_id: item.id,
          school_role: item.role,
        });
      });

    const allProfiles = [...merged.values()];
    const rows = selectedSchoolId
      ? allProfiles.filter((profile) => profile.active_school_id === selectedSchoolId)
      : allProfiles;
    return [...rows].sort(compareProfilesByLastName);
  }, [profiles.data, ednevnikAdminRoles.data, selectedSchoolId]);

  const createSchoolAdmin = async (event) => {
    event.preventDefault();
    setMessage('');
    setSaving(true);
    try {
      await createSchoolUser(supabase, {schoolId: form.school_id, name: form.first_name, surname: form.last_name, email: form.email, password: form.password, pin: form.pin, roles: ['SCHOOL_ADMIN']});
      setMessage('Administrator škole je stvoren i povezan s e-Dnevnikom.');
      setForm({school_id:'', first_name:'', last_name:'', email:'', password:'', pin:'1234'});
      profiles.reload(); ednevnikAdminRoles.reload();
    } catch(error) { setMessage(error.message); }
    finally { setSaving(false); }
  };

  const clearProfileAccess = async (profile) => {
    const confirmed = window.confirm(`Ukloniti administratorske ovlasti korisniku ${getProfileDisplayName(profile)}?`);
    if (!confirmed) return;

    setMessage('');
    let roleError = null;
    if (profile.school_role_id) {
      const result = await supabase
        .from('user_school_roles')
        .delete()
        .eq('id', profile.school_role_id);
      roleError = result.error;
    } else {
      const result = await supabase
        .from('user_school_roles')
        .delete()
        .eq('user_id', profile.id)
        .eq('school_id', profile.active_school_id)
        .in('role', ['SCHOOL_ADMIN', 'ADMIN', 'MAIN_ADMIN']);
      roleError = result.error;
    }

    let profileError = null;
    if (!roleError && ['ematica', 'ematica_ednevnik'].includes(profile.admin_source)) {
      const result = await supabase
        .from('user_profiles')
        .update({ access_role: null, active_school_id: null })
        .eq('id', profile.id)
        .eq('active_school_id', profile.active_school_id);
      profileError = result.error;
    }

    const error = roleError || profileError;
    if (!error) {
      profiles.reload();
      ednevnikAdminRoles.reload();
    }
    setMessage(error ? error.message : 'Administratorske ovlasti su uklonjene.');
  };

  return (
    <div className="stack">
      <Panel title="Novi glavni administrator škole">
        <form className="inline-form compact" onSubmit={createSchoolAdmin}>
          <select value={form.school_id} onChange={(e) => setForm({ ...form, school_id: e.target.value })} required>
            <option value="">Odaberi školu</option>
            {schools.data.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
          </select>
          <input placeholder="Ime" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required />
          <input placeholder="Prezime" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required />
          <input
            placeholder="korisnicko.ime ili e-mail"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <input
            type="password"
            minLength={6}
            autoComplete="new-password"
            aria-label="Privremena lozinka"
            placeholder="Privremena lozinka (najmanje 6 znakova)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          <input type="password" inputMode="numeric" pattern="\d{4}" minLength={4} maxLength={4} aria-label="Početni PIN" placeholder="Početni PIN (4 znamenke)" value={form.pin} onChange={e => setForm({...form, pin: e.target.value})} required />
          <p className="notice">Lozinka i PIN su odvojeni. Za prijavu djelatnika u e-Dnevnik koristi se PIN i autentifikator.</p>
          <button className="primary" type="submit" disabled={saving}>
            <UserPlus size={18} />
            <span>{saving ? 'Stvaranje...' : 'Stvori administratora'}</span>
          </button>
        </form>
        {message && <p className="notice">{message}</p>}
      </Panel>

      <Panel title="Administratori po školi">
        <div className="inline-form compact">
          <select value={selectedSchoolId} onChange={(e) => setSelectedSchoolId(e.target.value)}>
            <option value="">Sve škole</option>
            {schools.data.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
          </select>
          <div className="readout">
            <span>Odabrana škola</span>
            <strong>{selectedSchool?.name ?? 'Sve škole'}</strong>
          </div>
          <div className="readout">
            <span>Tip škole</span>
            <strong>{formatSchoolLevel(selectedSchool?.education_level)}</strong>
          </div>
        </div>
      </Panel>

      <RoleUsersPanel title="Administratori škola iz e-Dnevnika i e-Matice" profiles={schoolProfiles} schools={schools.data} onClearAccess={clearProfileAccess} />
    </div>
  );
}

function RoleUsersPanel({ title, profiles, schools, onClearAccess }) {
  return (
    <Panel title={`${title} (${profiles.length})`}>
      <Table
        columns={['Prezime i ime', 'E-mail', 'Škola', 'Uloga', 'Akcije']}
        rows={profiles.map((profile) => [
          getProfileDisplayName(profile),
          profile.email ?? '-',
          schools.find((school) => school.id === profile.active_school_id)?.name ?? '-',
          profile.school_role === 'MAIN_ADMIN'
            ? 'Glavni administrator'
            : profile.access_role === 'school_admin'
              ? 'Administrator škole'
              : profile.school_role === 'ADMIN'
                ? 'Administrator'
                : profile.access_role,
          <div className="row-actions" key={`${profile.id}-actions`}>
            <button className="small-button danger" type="button" onClick={() => onClearAccess(profile)}>Ukloni ovlasti</button>
          </div>,
        ])}
      />
    </Panel>
  );
}

const STAFF_ROLE_LABELS = {
  EXPERT: 'Stručni suradnik',
  REGISTRAR: 'Školska referada',
  MAIN_ADMIN: 'Glavni administrator',
  SCHOOL_ADMIN: 'Administrator ustanove',
  ADMIN: 'Administrator',
  DIRECTOR: 'Ravnatelj',
  PRINCIPAL: 'Ravnatelj',
  TEACHER: 'Nastavnik',
  HOMEROOM: 'Razrednik',
  HOMEROOM_TEACHER: 'Razrednik',
  DEPUTY: 'Zamjenik razrednika',
  COUNSELOR: 'Stručni suradnik',
  PEDAGOGUE: 'Pedagog',
  PEDAGOG: 'Pedagog',
  PSYCHOLOGIST: 'Psiholog',
  LIBRARIAN: 'Knjižničar',
  SECRETARY: 'Tajnik',
  ACCOUNTANT: 'Računovođa',
  STAFF: 'Stručno osoblje',
};

const NON_STAFF_ROLES = new Set(['STUDENT', 'PARENT']);

function normalizeStaffRole(value) {
  return String(value ?? '').trim().toUpperCase();
}

function getStaffRoleLabel(value) {
  const normalized = normalizeStaffRole(value);
  return STAFF_ROLE_LABELS[normalized] ?? normalized.replaceAll('_', ' ').toLocaleLowerCase('hr');
}

function StaffDirectory({ adminScope = {} }) {
  const schools = useSupabaseQuery(() => {
    let query = supabase.from('schools').select('id,name,education_level').order('name');
    if (adminScope.isScoped) query = query.eq('id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const roles = useSupabaseQuery(
    () => supabase
      .from('user_school_roles')
      .select('id,user_id,school_id,role,status,user:user_profiles(id,auth_user_id,name,email,oib,mobile,role,access_role,school_id,active_school_id)')
      .order('school_id'),
    []
  );
  const [schoolId, setSchoolId] = useSessionState(
    `${SESSION_PREFIX}:users:schoolId`,
    adminScope.isScoped ? adminScope.schoolId : ''
  );
  const [roleFilter, setRoleFilter] = useSessionState(`${SESSION_PREFIX}:users:role`, 'ALL');
  const [search, setSearch] = useState('');
  const [editForm, setEditForm] = useState({
    id: '',
    school_id: '',
    name: '',
    email: '',
    oib: '',
    mobile: '',
  });
  const [message, setMessage] = useState('');
  const [registryProfile, setRegistryProfile] = useState(null);
  const [identityProfile,setIdentityProfile]=useState(null);
  useEffect(()=>setIdentityProfile(null),[schoolId,adminScope.schoolId]);
  const [permissionsProfile, setPermissionsProfile] = useState(null);

  useEffect(() => {
    if (adminScope.isScoped && schoolId !== adminScope.schoolId) {
      setSchoolId(adminScope.schoolId);
    }
  }, [adminScope.isScoped, adminScope.schoolId, schoolId]);

  const staff = useMemo(() => {
    const merged = new Map();

    roles.data.forEach((row) => {
      if (row.status && String(row.status).toUpperCase() !== 'ACTIVE') return;
      if (adminScope.isScoped && row.school_id !== adminScope.schoolId) return;
      if (schoolId && row.school_id !== schoolId) return;

      const role = normalizeStaffRole(row.role);
      if (!role || NON_STAFF_ROLES.has(role)) return;

      const profile = Array.isArray(row.user) ? row.user[0] : row.user;
      if (!profile?.id) return;

      const key = `${profile.id}:${row.school_id}`;
      const current = merged.get(key) ?? {
        ...profile,
        school_id: row.school_id,
        roles: [],
        role_records: [],
      };
      if (!current.roles.includes(role)) current.roles.push(role);
      current.role_records.push({ id: row.id, role });
      merged.set(key, current);
    });

    const query = search.trim().toLocaleLowerCase('hr');
    return [...merged.values()]
      .filter((profile) => roleFilter === 'ALL' || profile.roles.includes(roleFilter))
      .filter((profile) => {
        if (!query) return true;
        return [
          getProfileDisplayName(profile),
          profile.email,
          profile.oib,
          schools.data.find((school) => school.id === profile.school_id)?.name,
          ...profile.roles.map(getStaffRoleLabel),
        ].filter(Boolean).join(' ').toLocaleLowerCase('hr').includes(query);
      })
      .sort(compareProfilesByLastName);
  }, [roles.data, roleFilter, schoolId, schools.data, search, adminScope.isScoped, adminScope.schoolId]);

  const availableRoles = useMemo(
    () => [...new Set(roles.data
      .map((row) => normalizeStaffRole(row.role))
      .filter((role) => role && !NON_STAFF_ROLES.has(role)))]
      .sort((a, b) => getStaffRoleLabel(a).localeCompare(getStaffRoleLabel(b), 'hr')),
    [roles.data]
  );
  const exportRows = staff.map((profile) => ({
    ime_i_prezime: getProfileDisplayName(profile),
    email: profile.email ?? '',
    oib: profile.oib ?? '',
    ustanova: schools.data.find((school) => school.id === profile.school_id)?.name ?? '',
    uloge: profile.roles.map(getStaffRoleLabel).join(', '),
    status: 'Aktivan',
  }));

  const startEdit = (profile) => {
    setMessage('');
    setEditForm({
      id: profile.id,
      school_id: profile.school_id,
      name: getProfileDisplayName(profile),
      email: profile.email ?? '',
      oib: profile.oib ?? '',
      mobile: profile.mobile ?? profile.phone ?? '',
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    setMessage('');
    const email = normalizeLoginEmail(editForm.email);
    const { error } = await supabase
      .from('user_profiles')
      .update({
        name: editForm.name.trim(),
        email: email || null,
        oib: editForm.oib.trim() || null,
        mobile: editForm.mobile.trim() || null,
      })
      .eq('id', editForm.id);

    setMessage(error ? error.message : 'Korisnički podaci su ažurirani.');
    if (!error) {
      setEditForm({ id: '', school_id: '', name: '', email: '', oib: '', mobile: '' });
      roles.reload();
    }
  };

  const deleteFromInstitution = async (profile) => {
    const institutionName = schools.data.find((school) => school.id === profile.school_id)?.name ?? 'odabrane ustanove';
    const confirmed = window.confirm(
      `Obrisati korisnika ${getProfileDisplayName(profile)} iz ustanove ${institutionName}? Uloge u drugim ustanovama ostat će sačuvane.`
    );
    if (!confirmed) return;

    setMessage('');
    const roleIds = profile.role_records.map((record) => record.id).filter(Boolean);
    const result = roleIds.length
      ? await supabase.from('user_school_roles').delete().in('id', roleIds)
      : await supabase
          .from('user_school_roles')
          .delete()
          .eq('user_id', profile.id)
          .eq('school_id', profile.school_id);

    setMessage(result.error ? result.error.message : 'Korisnik je uklonjen iz ustanove.');
    if (!result.error) {
      if (editForm.id === profile.id && editForm.school_id === profile.school_id) {
        setEditForm({ id: '', school_id: '', name: '', email: '', oib: '', mobile: '' });
      }
      roles.reload();
    }
  };

  return (
    <div className="stack">
      {identityProfile&&<ElectronicIdentity key={identityProfile.id+identityProfile.school_id} profileId={identityProfile.id} schoolId={identityProfile.school_id} onClose={()=>setIdentityProfile(null)}/>}
      {registryProfile && <StaffRegistryEditor key={`${registryProfile.id}:${registryProfile.school_id}`} profile={registryProfile} onClose={() => setRegistryProfile(null)} />}
      <LinkExistingStaff schoolId={adminScope.isScoped?adminScope.schoolId:schoolId} onSaved={roles.reload}/>
      {permissionsProfile&&<SchoolPermissions profile={permissionsProfile} onSaved={roles.reload} onClose={()=>setPermissionsProfile(null)}/>}
      <Panel title="Novi korisnik">
        <CreateSchoolUserForm schools={schools.data} adminScope={adminScope} onCreated={school => {setSchoolId(school);setRoleFilter('ALL');setSearch('');roles.reload();}} />
      </Panel>
      {editForm.id && (
        <Panel title="Uredi korisnika">
          <form className="inline-form" onSubmit={saveEdit}>
            <input placeholder="Ime i prezime" value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} required />
            <input placeholder="E-mail" value={editForm.email} readOnly title="E-mail računa mijenja se kroz upravljanje prijavom." />
            <input placeholder="OIB" value={editForm.oib} onChange={(event) => setEditForm({ ...editForm, oib: event.target.value.replace(/\D/g, '').slice(0, 11) })} />
            <input placeholder="Mobitel" value={editForm.mobile} onChange={(event) => setEditForm({ ...editForm, mobile: event.target.value })} />
            <button className="primary" type="submit"><CheckCircle2 size={18} /><span>Spremi</span></button>
            <button className="small-button" type="button" onClick={() => setEditForm({ id: '', school_id: '', name: '', email: '', oib: '', mobile: '' })}>Odustani</button>
          </form>
        </Panel>
      )}
      <Panel
        title={`Nastavnici i stručno osoblje (${staff.length})`}
        action={(
          <div className="row-actions">
            <ExportButton rows={exportRows} filename="ematica-korisnici.csv" />
            <ReloadButton onClick={roles.reload} loading={roles.loading} />
          </div>
        )}
      >
        <div className="toolbar users-toolbar">
          <SearchBox value={search} onChange={setSearch} />
          <select value={schoolId} onChange={(event) => setSchoolId(event.target.value)} disabled={adminScope.isScoped}>
            <option value="">Sve ustanove</option>
            {schools.data.map((school) => (
              <option key={school.id} value={school.id}>{school.name}</option>
            ))}
          </select>
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
            <option value="ALL">Sve uloge</option>
            {availableRoles.map((role) => (
              <option key={role} value={role}>{getStaffRoleLabel(role)}</option>
            ))}
          </select>
        </div>
        {adminScope.isScoped && (
          <p className="notice">Prikazuju se samo korisnici ustanove {adminScope.schoolName || adminScope.schoolId}.</p>
        )}
        <DataState state={roles}>
          <Table className="staff-table"
            columns={['Prezime i ime', 'E-mail', 'OIB', 'Ustanova', 'Uloge', 'Status', 'Akcije']}
            rows={staff.map((profile) => [
              getProfileDisplayName(profile),
              profile.email ?? '-',
              profile.oib ?? '-',
              schools.data.find((school) => school.id === profile.school_id)?.name ?? '-',
              <div className="role-badges" key={`${profile.id}-${profile.school_id}-roles`}>
                {profile.roles
                  .sort((a, b) => getStaffRoleLabel(a).localeCompare(getStaffRoleLabel(b), 'hr'))
                  .map((role) => <span key={role}>{getStaffRoleLabel(role)}</span>)}
              </div>,
              <span className="status-badge active" key={`${profile.id}-${profile.school_id}-status`}>Aktivan</span>,
              <div className="row-actions" key={`${profile.id}-${profile.school_id}-actions`}>
                <button className="small-button" type="button" onClick={() => startEdit(profile)}>Uredi</button>
                <button className="small-button" type="button" onClick={() => setRegistryProfile(profile)}>Radni i obrazovni podaci</button>
                {profile.roles.some(r=>["TEACHER","HOMEROOM","HOMEROOM_TEACHER","DEPUTY"].includes(r))&&<button className="small-button" type="button" onClick={()=>setIdentityProfile(profile)}>Elektronički identitet / nova lozinka</button>}
                <button className="small-button" type="button" onClick={() => setPermissionsProfile(profile)}>Prava u ustanovi</button>
                <button className="small-button danger" type="button" onClick={() => deleteFromInstitution(profile)}>Obriši</button>
              </div>,
            ])}
          />
        </DataState>
        {message && <p className="notice">{message}</p>}
      </Panel>
    </div>
  );
}

function Dashboard({ onNavigate, isSuperAdmin = false }) {
  const stats = useSupabaseQuery(() => supabase.from('v_ematica_dashboard_stats').select('*').single(), []);
  const sync = useSupabaseQuery(
    () => supabase.from('v_ematica_sync_status').select('*').order('last_sync_at', { ascending: false }).limit(8),
    []
  );
  const syncIssues = useSupabaseQuery(
    () => supabase.from('v_ematica_sync_status').select('*').in('sync_state', ['NOT_LINKED', 'FAILED']).order('full_name').limit(8),
    []
  );
  const transition = useSupabaseQuery(
    () => supabase.from('v_ematica_transition_candidates').select('*').order('from_class_name').limit(8),
    []
  );

  const data = stats.data ?? {};
  return (
    <div className="stack">
      <SectionHero
        eyebrow="e-Matica"
        title="Administrativno središte sustava"
        description="Jedno mjesto za administraciju ustanova, školskih godina, programa, razreda, učenika, korisnika, upisa, premještaja, sinkronizacije i završnih dokumenata."
        badges={["Korisnici", "Razredi", "Učenici", "Školske godine", "Dokumenti"]}
      />
      <div className="metric-grid">
        <Metric label="Aktivni učenici" value={data.active_students_count} />
        <Metric label="Ispisani" value={data.dropped_out_students_count} tone="warning" />
        <Metric label="Završili" value={data.graduated_students_count} />
        <Metric label="Nisu povezani" value={data.not_linked_to_ednevnik_count} tone="danger" />
      </div>
      <AdminModuleGrid onNavigate={onNavigate} isSuperAdmin={isSuperAdmin} />
      <div className="split-grid">
        <Panel title="Temeljni tok rada">
          <Table
            columns={['Korak', 'Opis']}
            rows={[
              ['1. Evidencije', 'Unos i održavanje škola, godina, programa, razreda i učenika.'],
              ['2. Promjene statusa', 'Upisi, ispisi, premještaji i završetak školovanja ostaju u jednoj evidenciji.'],
              ['3. Prijelaz godine', 'Na kraju godine pripremaju se prijelazi razreda i završni statusi učenika.'],
              ['4. Dokumenti', 'Iz podataka se generiraju svjedodžbe, potvrde i druga administrativna dokumentacija.'],
            ]}
          />
        </Panel>
        <Panel title="Odvojeni moduli">
          <Table
            columns={['Modul', 'Namjena']}
            rows={[
              ['e-Matica', 'Administrativna jezgra sustava i službena evidencija.'],
              ['Upisi u srednju', 'Prijavni proces za učenike osnovnih škola i srednje škole.'],
              ['Upisi na fakultete', 'Prijavni proces za maturante i visoka učilišta.'],
              ['Integracije', 'Povezivanje s e-Dnevnikom ostaje zaseban, kontrolirani sloj.'],
            ]}
          />
        </Panel>
      </div>
      <Panel title="Zadnji sync statusi" action={<ReloadButton onClick={sync.reload} loading={sync.loading} />}>
        <DataState state={sync}>
          <Table
            columns={['Učenik', 'Status učenika', 'Sync', 'Zadnja akcija', 'Vrijeme']}
            rows={sync.data.map((row) => [
              row.full_name,
              <StatusBadge key={`${row.registry_student_id}-student-status`} value={row.student_status} />,
              <SyncBadge key={`${row.registry_student_id}-sync-status`} value={row.sync_state} />,
              row.last_sync_action ?? '-',
              formatDateTime(row.last_sync_at),
            ])}
          />
        </DataState>
      </Panel>
      <div className="split-grid">
        <Panel title="Za riješiti: e-Dnevnik povezivanje">
          <DataState state={syncIssues}>
            <Table
              columns={['Učenik', 'Status', 'Sync']}
              rows={syncIssues.data.map((row) => [
                row.full_name,
                <StatusBadge key={`${row.registry_student_id}-issue-status`} value={row.student_status} />,
                <SyncBadge key={`${row.registry_student_id}-issue-sync`} value={row.sync_state} />,
              ])}
            />
          </DataState>
        </Panel>
        <Panel title="Prijelaz školske godine">
          <DataState state={transition}>
            <Table
              columns={['Razred', 'Cilj', 'Status', 'Aktivni']}
              rows={transition.data.map((row) => [
                row.from_class_name,
                row.suggested_to_class_name ?? '-',
                row.transition_status,
                row.active_student_count,
              ])}
            />
          </DataState>
        </Panel>
      </div>
    </div>
  );
}

function HomeroomDashboard({ profile }) {
  const classes = useSupabaseQuery(
    () => supabase
      .from('v_ematica_class_summary')
      .select('*')
      .or(`homeroom_teacher_id.eq.${profile?.id},deputy_teacher_id.eq.${profile?.id},deputy_homeroom_teacher_id.eq.${profile?.id}`)
      .order('class_name'),
    [profile?.id]
  );
  const totalStudents = classes.data.reduce((sum, item) => sum + Number(item.active_student_count ?? 0), 0);

  return (
    <div className="stack">
      <SectionHero
        eyebrow="Razredništvo"
        title="Pregled razrednika"
        description="Brzi uvid u razrede, aktivne učenike i ključne administrativne promjene za razredništvo."
        badges={['Moji razredi', 'Statusi učenika', 'Prijelaz godine']}
      />
      <div className="metric-grid">
        <Metric label="Moji razredi" value={classes.data.length} />
        <Metric label="Aktivni učenici" value={totalStudents} />
        <Metric label="Ispisani" value={classes.data.reduce((sum, item) => sum + Number(item.dropped_out_student_count ?? 0), 0)} tone="warning" />
        <Metric label="Završili" value={classes.data.reduce((sum, item) => sum + Number(item.graduated_student_count ?? 0), 0)} />
      </div>
      <Panel title="Moji razredi">
        <DataState state={classes}>
          <Table
            columns={['Razred', 'Škola', 'Program', 'Aktivni', 'Ispisani', 'Završili']}
            rows={classes.data.map((item) => [
              item.class_name,
              item.school_name,
              item.program_name,
              item.active_student_count,
              item.dropped_out_student_count,
              item.graduated_student_count,
            ])}
          />
        </DataState>
      </Panel>
    </div>
  );
}

function AdminModuleGrid({ onNavigate, isSuperAdmin = false }) {
  const modules = EMATICA_ADMIN_MODULES.filter(([id]) => isSuperAdmin || id !== 'access');

  return (
    <section className="module-grid" aria-label="Administracijski moduli">
      {modules.map(([id, title, description]) => {
        const navItem = EMATICA_NAV_ITEMS.find((item) => item.id === id);
        const Icon = navItem?.icon ?? LayoutDashboard;
        return (
          <button key={id} className="module-card" type="button" onClick={() => onNavigate?.(id)}>
            <span className="module-card__icon"><Icon size={20} /></span>
            <span className="module-card__body">
              <strong>{title}</strong>
              <span>{description}</span>
            </span>
          </button>
        );
      })}
    </section>
  );
}

function Schools({ adminScope = {} }) {
  const schools = useSupabaseQuery(() => {
    let query = supabase.from('schools').select('*').order('name');
    if (adminScope.isScoped) query = query.eq('id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const [form, setForm] = useState({ name: '', code: '', city: '', email: '', education_level: 'SECONDARY' });
  const [editForm, setEditForm] = useState({ id: '', name: '', code: '', city: '', email: '', education_level: 'SECONDARY', is_active: true });
  const [message, setMessage] = useState('');
  const [registrySchool, setRegistrySchool] = useState(null);
  const [registrySection, setRegistrySection] = useState('BASIC');
  const [registryOpenVersion, setRegistryOpenVersion] = useState(0);
  const registryPanelRef = useRef(null);
  useEffect(() => {
    if (registrySchool) registryPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [registrySchool, registrySection, registryOpenVersion]);
  const openRegistry = (school, section = 'BASIC') => {
    setRegistrySchool(school);
    setRegistrySection(section);
    setRegistryOpenVersion(version => version + 1);
  };

  const create = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase.from('schools').insert({
      id: crypto.randomUUID(),
      ...form,
      type: form.education_level === 'ELEMENTARY'
        ? 'PRIMARY'
        : form.education_level === 'HIGHER'
          ? 'HIGHER'
          : 'SECONDARY',
    });
    setMessage(error ? error.message : 'Škola je dodana.');
    if (!error) {
      setForm({ name: '', code: '', city: '', email: '', education_level: 'SECONDARY' });
      schools.reload();
    }
  };

  const startEdit = (school) => {
    setEditForm({
      id: school.id,
      name: school.name ?? '',
      code: school.code ?? '',
      city: school.city ?? '',
      email: school.email ?? '',
      education_level: school.education_level ?? 'SECONDARY',
      is_active: school.is_active !== false,
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase
      .from('schools')
      .update({
        name: editForm.name,
        code: editForm.code || null,
        city: editForm.city || null,
        email: editForm.email || null,
        education_level: editForm.education_level,
        type: editForm.education_level === 'ELEMENTARY'
          ? 'PRIMARY'
          : editForm.education_level === 'HIGHER'
            ? 'HIGHER'
            : 'SECONDARY',
        is_active: editForm.is_active,
      })
      .eq('id', editForm.id);

    setMessage(error ? error.message : 'Škola je ažurirana.');
    if (!error) {
      setEditForm({ id: '', name: '', code: '', city: '', email: '', education_level: 'SECONDARY', is_active: true });
      schools.reload();
    }
  };

  const deleteSchool = async (school) => {
    const confirmed = window.confirm(`Obrisati školu ${school.name}?`);
    if (!confirmed) return;

    setMessage('');
    const { error } = await supabase.from('schools').delete().eq('id', school.id);
    setMessage(error ? error.message : 'Škola je obrisana.');
    if (!error) schools.reload();
  };

  return (
    <div className="stack">
      {registrySchool && <div ref={registryPanelRef}><SchoolRegistryEditor key={`${registrySchool.id}-${registrySection}-${registryOpenVersion}`} school={registrySchool} initialSection={registrySection} onClose={() => setRegistrySchool(null)} /></div>}
      <Panel title="Nova škola">
        {adminScope.isScoped ? (
          <p className="notice">Administriraš samo aktivnu ustanovu: {adminScope.schoolName || adminScope.schoolId}.</p>
        ) : (
          <form className="inline-form" onSubmit={create}>
            <input placeholder="Naziv škole" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input placeholder="Šifra" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <input placeholder="Grad" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <input placeholder="E-mail" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <select value={form.education_level} onChange={(e) => setForm({ ...form, education_level: e.target.value })}>
              <option value="ELEMENTARY">Osnovna škola</option>
              <option value="SECONDARY">Srednja škola</option>
              <option value="HIGHER">Fakultet/visoko učilište</option>
              <option value="OTHER">Ostalo</option>
            </select>
            <button className="primary" type="submit"><UserPlus size={18} /><span>Dodaj</span></button>
          </form>
        )}
        {message && <p className="notice">{message}</p>}
      </Panel>

      {editForm.id && (
        <Panel title="Uredi školu">
          <form className="inline-form" onSubmit={saveEdit}>
            <input placeholder="Naziv škole" readOnly={adminScope.isScoped} value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
            <input placeholder="Šifra" readOnly={adminScope.isScoped} value={editForm.code} onChange={(e) => setEditForm({ ...editForm, code: e.target.value })} />
            <input placeholder="Grad" value={editForm.city} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} />
            <input placeholder="E-mail" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
            <select disabled={adminScope.isScoped} value={editForm.education_level} onChange={(e) => setEditForm({ ...editForm, education_level: e.target.value })}>
              <option value="ELEMENTARY">Osnovna škola</option>
              <option value="SECONDARY">Srednja škola</option>
              <option value="HIGHER">Fakultet/visoko učilište</option>
              <option value="OTHER">Ostalo</option>
            </select>
            <label className="checkbox-control">
              <input type="checkbox" disabled={adminScope.isScoped} checked={editForm.is_active} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} />
              Aktivna
            </label>
            <button className="primary" type="submit"><CheckCircle2 size={18} /><span>Spremi</span></button>
            <button className="small-button" type="button" onClick={() => setEditForm({ id: '', name: '', code: '', city: '', email: '', education_level: 'SECONDARY', is_active: true })}>Odustani</button>
          </form>
        </Panel>
      )}

      <Panel title="Škole">
        <DataState state={schools}>
          <Table columns={['Naziv', 'Tip', 'Šifra', 'Grad', 'E-mail', 'Aktivna', 'Akcije']} rows={schools.data.map((s) => [
            s.name,
            formatSchoolLevel(s.education_level),
            s.code,
            s.city,
            s.email,
            s.is_active ? 'Da' : 'Ne',
            <div className="row-actions" key={`${s.id}-actions`}>
              <button className="small-button" type="button" onClick={() => startEdit(s)}>Uredi</button>
              <button className="small-button" type="button" onClick={() => openRegistry(s)}>Podaci ustanove</button>
              <button className="small-button" type="button" onClick={() => openRegistry(s, 'CERTIFICATES')}>Ovjera referade</button>
              <button className="small-button danger" type="button" onClick={() => deleteSchool(s)}>Obriši</button>
            </div>,
          ])} />
        </DataState>
      </Panel>
    </div>
  );
}

function SchoolYears({ adminScope = {} }) {
  const years = useSupabaseQuery(() => {
    let query = supabase.from('school_years').select('*').order('label');
    if (adminScope.isScoped) query = query.eq('school_id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const schools = useSupabaseQuery(() => {
    let query = supabase.from('schools').select('id,name').order('name');
    if (adminScope.isScoped) query = query.eq('id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const [form, setForm] = useState({ school_id: '', name: '', is_active: false });
  const [editForm, setEditForm] = useState({ id: '', school_id: '', name: '', is_active: false });
  const [message, setMessage] = useState('');

  const create = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase.from('school_years').insert({
      school_id: adminScope.isScoped ? adminScope.schoolId : form.school_id,
      name: form.name,
      label: form.name,
      is_active: form.is_active,
    });

    setMessage(error ? error.message : 'Školska godina je dodana.');
    if (!error) {
      setForm({ school_id: '', name: '', is_active: false });
      years.reload();
    }
  };

  const startEdit = (year) => {
    setEditForm({
      id: year.id,
      school_id: year.school_id ?? '',
      name: year.label ?? year.name ?? '',
      is_active: year.is_active === true,
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase
      .from('school_years')
      .update({
        school_id: adminScope.isScoped ? adminScope.schoolId : editForm.school_id,
        name: editForm.name,
        label: editForm.name,
        is_active: editForm.is_active,
      })
      .eq('id', editForm.id);

    setMessage(error ? error.message : 'Školska godina je ažurirana.');
    if (!error) {
      setEditForm({ id: '', school_id: '', name: '', is_active: false });
      years.reload();
    }
  };

  const deleteYear = async (year) => {
    const confirmed = window.confirm(`Obrisati školsku godinu ${year.label ?? year.name}?`);
    if (!confirmed) return;

    setMessage('');
    const { error } = await supabase.from('school_years').delete().eq('id', year.id);
    setMessage(error ? error.message : 'Školska godina je obrisana.');
    if (!error) years.reload();
  };

  return (
    <div className="stack">
      <Panel title="Nova školska godina">
        <form className="inline-form compact" onSubmit={create}>
          <select value={adminScope.isScoped ? adminScope.schoolId : form.school_id} onChange={(e) => setForm({ ...form, school_id: e.target.value })} required disabled={adminScope.isScoped}>
            <option value="">Škola</option>
            {schools.data.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
          </select>
          <input placeholder="Naziv, npr. 2026./2027." value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <label className="checkbox-control">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Aktivna
          </label>
          <button className="primary" type="submit"><UserPlus size={18} /><span>Dodaj</span></button>
        </form>
        {message && <p className="notice">{message}</p>}
      </Panel>
      {editForm.id && (
        <Panel title="Uredi školsku godinu">
          <form className="inline-form compact" onSubmit={saveEdit}>
            <select value={adminScope.isScoped ? adminScope.schoolId : editForm.school_id} onChange={(e) => setEditForm({ ...editForm, school_id: e.target.value })} required disabled={adminScope.isScoped}>
              <option value="">Škola</option>
              {schools.data.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
            </select>
            <input placeholder="Naziv" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
            <label className="checkbox-control">
              <input type="checkbox" checked={editForm.is_active} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} />
              Aktivna
            </label>
            <button className="primary" type="submit"><CheckCircle2 size={18} /><span>Spremi</span></button>
            <button className="small-button" type="button" onClick={() => setEditForm({ id: '', school_id: '', name: '', is_active: false })}>Odustani</button>
          </form>
        </Panel>
      )}
      <Panel title="Školske godine">
        <DataState state={years}>
          <Table columns={['Naziv', 'Škola', 'Aktivna', 'Akcije']} rows={years.data.map((y) => [
            y.label ?? y.name,
            schools.data.find((school) => school.id === y.school_id)?.name ?? y.school_id ?? '-',
            y.is_active === false ? 'Ne' : 'Da',
            <div className="row-actions" key={`${y.id}-actions`}>
              <button className="small-button" type="button" onClick={() => startEdit(y)}>Uredi</button>
              <button className="small-button danger" type="button" onClick={() => deleteYear(y)}>Obriši</button>
            </div>,
          ])} />
        </DataState>
      </Panel>
    </div>
  );
}

function Programs({ adminScope = {} }) {
  const programs = useSupabaseQuery(() => {
    let query = supabase.from('programs').select('*').order('name');
    if (adminScope.isScoped) query = query.eq('school_id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const schools = useSupabaseQuery(() => {
    let query = supabase.from('schools').select('id,name,education_level').order('name');
    if (adminScope.isScoped) query = query.eq('id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const [form, setForm] = useState({ school_id: '', name: '', code: '', duration_years: 3, admission_capacity: 0, admission_min_points: '', admission_is_open: true });
  const [editForm, setEditForm] = useState({ id: '', name: '', code: '', duration_years: 3, admission_capacity: 0, admission_min_points: '', admission_is_open: true });
  const [message, setMessage] = useState('');

  const create = async (event) => {
    event.preventDefault();
    setMessage('');
    const schoolId = adminScope.isScoped ? adminScope.schoolId : form.school_id;
    const selectedSchool = schools.data.find((school) => school.id === schoolId);
    const { error } = await supabase.from('programs').insert({
      ...form,
      school_id: schoolId,
      duration_years: Number(form.duration_years),
      admission_capacity: Number(form.admission_capacity),
      admission_min_points: form.admission_min_points === '' ? null : Number(form.admission_min_points),
      admission_track: selectedSchool?.education_level === 'HIGHER' ? 'HIGHER_EDUCATION' : 'SECONDARY',
    });
    setMessage(error ? error.message : 'Program je dodan.');
    if (!error) {
      setForm({ school_id: '', name: '', code: '', duration_years: 3, admission_capacity: 0, admission_min_points: '', admission_is_open: true });
      programs.reload();
    }
  };

  const deleteProgram = async (program) => {
    const confirmed = window.confirm(`Obrisati program ${program.name}? Ako se koristi u razredima ili upisima, baza će odbiti brisanje.`);
    if (!confirmed) return;

    setMessage('');
    const { error } = await supabase.from('programs').delete().eq('id', program.id);
    setMessage(error ? error.message : 'Program je obrisan.');
    if (!error) programs.reload();
  };

  const startEdit = (program) => {
    setMessage('');
    setEditForm({
      id: program.id,
      name: program.name ?? '',
      code: program.code ?? '',
      duration_years: program.duration_years ?? 3,
      admission_capacity: program.admission_capacity ?? 0,
      admission_min_points: program.admission_min_points ?? '',
      admission_is_open: program.admission_is_open !== false,
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase
      .from('programs')
      .update({
        name: editForm.name,
        code: editForm.code || null,
        duration_years: Number(editForm.duration_years),
        admission_capacity: Number(editForm.admission_capacity),
        admission_min_points: editForm.admission_min_points === '' ? null : Number(editForm.admission_min_points),
        admission_is_open: editForm.admission_is_open,
      })
      .eq('id', editForm.id);

    setMessage(error ? error.message : 'Program je ažuriran.');
    if (!error) {
      setEditForm({ id: '', name: '', code: '', duration_years: 3, admission_capacity: 0, admission_min_points: '', admission_is_open: true });
      programs.reload();
    }
  };

  return (
    <div className="stack">
      <Panel title="Novi program">
        <form className="inline-form" onSubmit={create}>
          <select value={adminScope.isScoped ? adminScope.schoolId : form.school_id} onChange={(e) => setForm({ ...form, school_id: e.target.value })} required disabled={adminScope.isScoped}>
            <option value="">Škola</option>
            {schools.data.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
          </select>
          <input placeholder="Naziv programa" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input placeholder="Šifra" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <input type="number" min="1" max="5" value={form.duration_years} onChange={(e) => setForm({ ...form, duration_years: e.target.value })} />
          <input type="number" min="0" placeholder="Upisna mjesta" value={form.admission_capacity} onChange={(e) => setForm({ ...form, admission_capacity: e.target.value })} />
          <input type="number" min="0" step="0.01" placeholder="Minimalni bodovi" value={form.admission_min_points} onChange={(e) => setForm({ ...form, admission_min_points: e.target.value })} />
          <label className="checkbox-control">
            <input type="checkbox" checked={form.admission_is_open} onChange={(e) => setForm({ ...form, admission_is_open: e.target.checked })} />
            Otvoren za e-Upise
          </label>
          <button className="primary" type="submit"><UserPlus size={18} /><span>Dodaj</span></button>
        </form>
        {message && <p className="notice">{message}</p>}
      </Panel>

      {editForm.id && (
        <Panel title="Uredi program">
          <form className="inline-form" onSubmit={saveEdit}>
            <input placeholder="Naziv programa" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
            <input placeholder="Šifra" value={editForm.code} onChange={(e) => setEditForm({ ...editForm, code: e.target.value })} />
            <input type="number" min="1" max="5" value={editForm.duration_years} onChange={(e) => setEditForm({ ...editForm, duration_years: e.target.value })} />
            <input type="number" min="0" placeholder="Upisna mjesta" value={editForm.admission_capacity} onChange={(e) => setEditForm({ ...editForm, admission_capacity: e.target.value })} />
            <input type="number" min="0" step="0.01" placeholder="Minimalni bodovi" value={editForm.admission_min_points} onChange={(e) => setEditForm({ ...editForm, admission_min_points: e.target.value })} />
            <label className="checkbox-control">
              <input type="checkbox" checked={editForm.admission_is_open} onChange={(e) => setEditForm({ ...editForm, admission_is_open: e.target.checked })} />
              Otvoren za e-Upise
            </label>
            <button className="primary" type="submit"><CheckCircle2 size={18} /><span>Spremi</span></button>
            <button className="small-button" type="button" onClick={() => setEditForm({ id: '', name: '', code: '', duration_years: 3, admission_capacity: 0, admission_min_points: '', admission_is_open: true })}>Odustani</button>
          </form>
        </Panel>
      )}

      <Panel title="Programi">
      <DataState state={programs}>
        <Table columns={['Program', 'Škola', 'Šifra', 'Trajanje', 'Mjesta', 'Min. bodovi', 'e-Upisi', 'Akcije']} rows={programs.data.map((p) => [
          p.name,
          schools.data.find((school) => school.id === p.school_id)?.name ?? p.school_id,
          p.code,
          p.duration_years,
          p.admission_capacity ?? 0,
          p.admission_min_points ?? '-',
          p.admission_is_open ? 'Da' : 'Ne',
          <div className="row-actions" key={`${p.id}-actions`}>
            <button className="small-button" type="button" onClick={() => startEdit(p)}>Uredi</button>
            <button className="small-button danger" type="button" onClick={() => deleteProgram(p)}>Obriši</button>
          </div>,
        ])} />
      </DataState>
      </Panel>
    </div>
  );
}

function Subjects({ adminScope = {} }) {
  const subjects = useSupabaseQuery(() => {
    let query = supabase.from('subjects').select('*').order('name');
    if (adminScope.isScoped) query = query.eq('school_id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const schools = useSupabaseQuery(() => {
    let query = supabase.from('schools').select('id,name').order('name');
    if (adminScope.isScoped) query = query.eq('id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const [form, setForm] = useState({ school_id: '', name: '', code: '' });
  const [editForm, setEditForm] = useState({ id: '', school_id: '', name: '', code: '' });
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('hr');
    if (!query) return subjects.data;
    return subjects.data.filter((subject) => [
      subject.name,
      subject.code,
      schools.data.find((school) => school.id === subject.school_id)?.name,
    ].filter(Boolean).join(' ').toLocaleLowerCase('hr').includes(query));
  }, [subjects.data, schools.data, search]);

  const create = async (event) => {
    event.preventDefault();
    setMessage('');
    const schoolId = adminScope.isScoped ? adminScope.schoolId : form.school_id;
    const { error } = await supabase.from('subjects').insert({
      id: crypto.randomUUID(),
      school_id: schoolId,
      name: form.name.trim(),
      code: form.code.trim() || null,
    });

    setMessage(error ? error.message : 'Predmet je dodan.');
    if (!error) {
      setForm({ school_id: '', name: '', code: '' });
      subjects.reload();
    }
  };

  const startEdit = (subject) => {
    setEditForm({
      id: subject.id,
      school_id: subject.school_id ?? '',
      name: subject.name ?? '',
      code: subject.code ?? '',
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase
      .from('subjects')
      .update({
        school_id: adminScope.isScoped ? adminScope.schoolId : editForm.school_id,
        name: editForm.name.trim(),
        code: editForm.code.trim() || null,
      })
      .eq('id', editForm.id);

    setMessage(error ? error.message : 'Predmet je ažuriran.');
    if (!error) {
      setEditForm({ id: '', school_id: '', name: '', code: '' });
      subjects.reload();
    }
  };

  const deleteSubject = async (subject) => {
    const confirmed = window.confirm(
      `Obrisati predmet ${subject.name}? Ako je predmet povezan s nastavom, ocjenama ili razredima, baza može odbiti brisanje.`
    );
    if (!confirmed) return;

    setMessage('');
    const { error } = await supabase.from('subjects').delete().eq('id', subject.id);
    setMessage(error ? error.message : 'Predmet je obrisan.');
    if (!error) subjects.reload();
  };

  return (
    <div className="stack">
      <Panel title="Novi predmet">
        <form className="inline-form compact" onSubmit={create}>
          <select
            value={adminScope.isScoped ? adminScope.schoolId : form.school_id}
            onChange={(event) => setForm({ ...form, school_id: event.target.value })}
            required
            disabled={adminScope.isScoped}
          >
            <option value="">Ustanova</option>
            {schools.data.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
          </select>
          <input placeholder="Naziv predmeta" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
          <input placeholder="Šifra predmeta" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
          <button className="primary" type="submit"><UserPlus size={18} /><span>Dodaj</span></button>
        </form>
        {message && <p className="notice">{message}</p>}
      </Panel>

      {editForm.id && (
        <Panel title="Uredi predmet">
          <form className="inline-form compact" onSubmit={saveEdit}>
            <select
              value={adminScope.isScoped ? adminScope.schoolId : editForm.school_id}
              onChange={(event) => setEditForm({ ...editForm, school_id: event.target.value })}
              required
              disabled={adminScope.isScoped}
            >
              <option value="">Ustanova</option>
              {schools.data.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
            </select>
            <input placeholder="Naziv predmeta" value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} required />
            <input placeholder="Šifra predmeta" value={editForm.code} onChange={(event) => setEditForm({ ...editForm, code: event.target.value })} />
            <button className="primary" type="submit"><CheckCircle2 size={18} /><span>Spremi</span></button>
            <button className="small-button" type="button" onClick={() => setEditForm({ id: '', school_id: '', name: '', code: '' })}>Odustani</button>
          </form>
        </Panel>
      )}

      <Panel
        title={`Predmeti (${filtered.length})`}
        action={(
          <div className="toolbar">
            <SearchBox value={search} onChange={setSearch} />
            <ReloadButton onClick={subjects.reload} loading={subjects.loading} />
          </div>
        )}
      >
        <DataState state={subjects}>
          <Table
            columns={['Predmet', 'Šifra', 'Ustanova', 'Akcije']}
            rows={filtered.map((subject) => [
              subject.name,
              subject.code ?? '-',
              schools.data.find((school) => school.id === subject.school_id)?.name ?? subject.school_id,
              <div className="row-actions" key={`${subject.id}-actions`}>
                <button className="small-button" type="button" onClick={() => startEdit(subject)}>Uredi</button>
                <button className="small-button danger" type="button" onClick={() => deleteSubject(subject)}>Obriši</button>
              </div>,
            ])}
          />
        </DataState>
      </Panel>
    </div>
  );
}

function Classes({ adminScope = {} }) {
  const classes = useSupabaseQuery(() => {
    let query = supabase.from('v_ematica_class_summary').select('*').order('school_year_label', { ascending: false }).order('class_name');
    if (adminScope.isScoped) query = query.eq('school_id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const schools = useSupabaseQuery(() => {
    let query = supabase.from('schools').select('id,name').order('name');
    if (adminScope.isScoped) query = query.eq('id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const years = useSupabaseQuery(() => {
    let query = supabase.from('school_years').select('id,label,name,school_id').order('label');
    if (adminScope.isScoped) query = query.eq('school_id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const programs = useSupabaseQuery(() => {
    let query = supabase.from('programs').select('id,name,school_id').order('name');
    if (adminScope.isScoped) query = query.eq('school_id', adminScope.schoolId);
    return query;
  }, [adminScope.schoolId, adminScope.isScoped]);
  const profiles = useSupabaseQuery(() => supabase.from('user_profiles').select('id,name,email,oib,mobile,role,access_role,school_id,active_school_id').order('email'), []);
  const [form, setForm] = useState({
    school_id: '',
    school_year_id: '',
    program_id: '',
    grade_level: 1,
    section: 'A',
  });
  const [teacherForm, setTeacherForm] = useState({ class_id: '', homeroom_teacher_id: '', deputy_homeroom_teacher_id: '' });
  const [editForm, setEditForm] = useState({ id: '', school_year_id: '', program_id: '', grade_level: 1, section: 'A', is_active: true });
  const [message, setMessage] = useState('');

  const selectedSchoolId = adminScope.isScoped ? adminScope.schoolId : form.school_id;
  const filteredPrograms = programs.data.filter((program) => !selectedSchoolId || program.school_id === selectedSchoolId);
  const teacherOptions = [...profiles.data]
    .filter((profile) => ['teacher', 'admin'].includes(profile.access_role))
    .sort(compareProfilesByLastName);
  const exportRows = classes.data.map((item) => ({
    razred: item.class_name,
    skola: item.school_name,
    skolska_godina: item.school_year_label ?? item.school_year,
    program: item.program_name,
    aktivni: item.active_student_count,
    ispisani: item.dropped_out_student_count,
    prebaceni: item.transferred_student_count,
    zavrsili: item.graduated_student_count,
    ukupno: item.total_student_count,
  }));

  const create = async (event) => {
    event.preventDefault();
    setMessage('');

    const selectedYear = years.data.find((year) => year.id === form.school_year_id);
    const section = form.section.trim().toUpperCase();
    const { error } = await supabase.from('classes').insert({
      school_id: selectedSchoolId,
      school_year_id: form.school_year_id,
      school_year: selectedYear?.label ?? selectedYear?.name ?? null,
      program_id: form.program_id || null,
      grade_level: Number(form.grade_level),
      section,
      name: `${Number(form.grade_level)}.${section}`,
      status: 'ACTIVE',
      is_active: true,
    });

    setMessage(error ? error.message : 'Razred je dodan.');
    if (!error) {
      setForm({ school_id: '', school_year_id: '', program_id: '', grade_level: 1, section: 'A' });
      classes.reload();
    }
  };

  const assignHomeroom = async (event) => {
    event.preventDefault();
    setMessage('');

    const { error } = await supabase
      .from('classes')
      .update({
        homeroom_teacher_id: teacherForm.homeroom_teacher_id || null,
        deputy_teacher_id: teacherForm.deputy_homeroom_teacher_id || null,
        deputy_homeroom_teacher_id: teacherForm.deputy_homeroom_teacher_id || null,
      })
      .eq('id', teacherForm.class_id);

    setMessage(error ? error.message : 'Razrednik i zamjenik su spremljeni.');
    if (!error) {
      setTeacherForm({ class_id: '', homeroom_teacher_id: '', deputy_homeroom_teacher_id: '' });
      classes.reload();
    }
  };

  const startEdit = (item) => {
    setEditForm({
      id: item.class_id,
      school_year_id: item.school_year_id ?? '',
      program_id: item.program_id ?? '',
      grade_level: item.grade_level ?? Number(String(item.class_name ?? '1').split('.')[0]) ?? 1,
      section: item.section ?? String(item.class_name ?? '1.A').split('.')[1] ?? 'A',
      is_active: item.is_active !== false,
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    setMessage('');
    const selectedYear = years.data.find((year) => year.id === editForm.school_year_id);
    const { error } = await supabase
      .from('classes')
      .update({
        school_year_id: editForm.school_year_id,
        school_year: selectedYear?.label ?? selectedYear?.name ?? null,
        program_id: editForm.program_id || null,
        grade_level: Number(editForm.grade_level),
        section: editForm.section.trim().toUpperCase(),
        is_active: editForm.is_active,
      })
      .eq('id', editForm.id);

    setMessage(error ? error.message : 'Razred je ažuriran.');
    if (!error) {
      setEditForm({ id: '', school_year_id: '', program_id: '', grade_level: 1, section: 'A', is_active: true });
      classes.reload();
    }
  };

  const deleteClass = async (item) => {
    const confirmed = window.confirm(`Obrisati razred ${item.class_name}? Ako ima učenike ili upise, baza će odbiti brisanje.`);
    if (!confirmed) return;

    setMessage('');
    const { error } = await supabase.from('classes').delete().eq('id', item.class_id);
    setMessage(error ? error.message : 'Razred je obrisan.');
    if (!error) classes.reload();
  };

  return (
    <div className="stack">
      <ClassDetailsEditor classes={classes.data} />
      <Panel title="Novi razred">
        <form className="inline-form" onSubmit={create}>
          <select value={selectedSchoolId} onChange={(e) => setForm({ ...form, school_id: e.target.value, program_id: '' })} required disabled={adminScope.isScoped}>
            <option value="">Škola</option>
            {schools.data.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
          </select>
          <select value={form.school_year_id} onChange={(e) => setForm({ ...form, school_year_id: e.target.value })} required>
            <option value="">Školska godina</option>
            {years.data.map((year) => <option key={year.id} value={year.id}>{year.label ?? year.name}</option>)}
          </select>
          <select value={form.program_id} onChange={(e) => setForm({ ...form, program_id: e.target.value })}>
            <option value="">Program</option>
            {filteredPrograms.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
          </select>
          <input type="number" min="1" max="5" value={form.grade_level} onChange={(e) => setForm({ ...form, grade_level: e.target.value })} />
          <input placeholder="Odjeljenje" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} required />
          <button className="primary" type="submit"><UserPlus size={18} /><span>Dodaj</span></button>
        </form>
        {message && <p className="notice">{message}</p>}
      </Panel>

      <Panel title="Razrednik i zamjenik">
        <form className="inline-form compact" onSubmit={assignHomeroom}>
          <select value={teacherForm.class_id} onChange={(e) => setTeacherForm({ ...teacherForm, class_id: e.target.value })} required>
            <option value="">Razred</option>
            {classes.data.map((item) => <option key={item.class_id} value={item.class_id}>{item.class_name} - {item.school_name}</option>)}
          </select>
          <select value={teacherForm.homeroom_teacher_id} onChange={(e) => setTeacherForm({ ...teacherForm, homeroom_teacher_id: e.target.value })}>
            <option value="">Razrednik</option>
            {teacherOptions.map((profile) => <option key={profile.id} value={profile.id}>{getProfileDisplayName(profile)}</option>)}
          </select>
          <select value={teacherForm.deputy_homeroom_teacher_id} onChange={(e) => setTeacherForm({ ...teacherForm, deputy_homeroom_teacher_id: e.target.value })}>
            <option value="">Zamjenik</option>
            {teacherOptions.map((profile) => <option key={profile.id} value={profile.id}>{getProfileDisplayName(profile)}</option>)}
          </select>
          <button className="primary" type="submit"><CheckCircle2 size={18} /><span>Spremi</span></button>
        </form>
        {message && <p className="notice">{message}</p>}
      </Panel>

      {editForm.id && (
        <Panel title="Uredi razred">
          <form className="inline-form" onSubmit={saveEdit}>
            <select value={editForm.school_year_id} onChange={(e) => setEditForm({ ...editForm, school_year_id: e.target.value })} required>
              <option value="">Školska godina</option>
              {years.data.map((year) => <option key={year.id} value={year.id}>{year.label ?? year.name}</option>)}
            </select>
            <select value={editForm.program_id} onChange={(e) => setEditForm({ ...editForm, program_id: e.target.value })}>
              <option value="">Program</option>
              {filteredPrograms.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
            </select>
            <input type="number" min="1" max="5" value={editForm.grade_level} onChange={(e) => setEditForm({ ...editForm, grade_level: e.target.value })} />
            <input placeholder="Odjeljenje" value={editForm.section} onChange={(e) => setEditForm({ ...editForm, section: e.target.value })} required />
            <label className="checkbox-control">
              <input type="checkbox" checked={editForm.is_active} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} />
              Aktivan
            </label>
            <button className="primary" type="submit"><CheckCircle2 size={18} /><span>Spremi</span></button>
            <button className="small-button" type="button" onClick={() => setEditForm({ id: '', school_year_id: '', program_id: '', grade_level: 1, section: 'A', is_active: true })}>Odustani</button>
          </form>
        </Panel>
      )}

      <Panel title="Razredi" action={<ExportButton filename="razredi.csv" rows={exportRows} />}>
        <DataState state={classes}>
          <Table
            columns={['Razred', 'Škola', 'Školska godina', 'Program', 'Razrednik', 'Zamjenik', 'Aktivni', 'Ispisani', 'Završili', 'Akcije']}
            rows={classes.data.map((item) => [
              item.class_name,
              item.school_name,
              item.school_year_label ?? item.school_year,
              item.program_name,
              getProfileDisplayName(profiles.data.find((profile) => profile.id === item.homeroom_teacher_id) ?? {}),
              getProfileDisplayName(profiles.data.find((profile) => profile.id === item.deputy_homeroom_teacher_id || profile.id === item.deputy_teacher_id) ?? {}),
              item.active_student_count,
              item.dropped_out_student_count,
              item.graduated_student_count,
              <div className="row-actions" key={`${item.class_id}-actions`}>
                <button className="small-button" type="button" onClick={() => startEdit(item)}>Uredi</button>
                <button className="small-button danger" type="button" onClick={() => deleteClass(item)}>Obriši</button>
              </div>,
            ])}
          />
        </DataState>
      </Panel>
    </div>
  );
}

function StudentWorkbookPage() {
  const [message, setMessage] = useState('');
  return (
    <Panel title="Excel unos učenika">
      {message && <p role="status" className="notice">{message}</p>}
      <StudentWorkbook onSaved={setMessage} />
    </Panel>
  );
}

function Students({ scopeProfile = null, isAdmin = true }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [syncFilter, setSyncFilter] = useState('ALL');
  const [classId, setClassId] = useState('');
  const classes = useSupabaseQuery(
    () => isAdmin ? supabase.rpc('registry_workbook_classes', {}) : Promise.resolve({ data: [], error: null }),
    [isAdmin]
  );
  const students = useSupabaseQuery(async () => {
    const result = await loadStudentsCurrent(isAdmin ? classId : '');
    if (!isQueryTimeout(result.error)) return result;
    return {
      data: null,
      error: { message: isAdmin && !classId
        ? 'Učitavanje cijelog popisa trajalo je predugo. Odaberite razred ili otvorite Excel unos učenika.'
        : 'Dohvat učenika trajao je predugo. Pokušajte osvježiti popis.' },
    };
  }, [isAdmin, classId]);
  const scopedClasses = useSupabaseQuery(
    async () => {
      if (isAdmin || !scopeProfile?.id) return { data: [], error: null };
      return supabase
        .from('v_ematica_class_summary')
        .select('class_id')
        .or(`homeroom_teacher_id.eq.${scopeProfile.id},deputy_teacher_id.eq.${scopeProfile.id},deputy_homeroom_teacher_id.eq.${scopeProfile.id}`);
    },
    [isAdmin, scopeProfile?.id]
  );
  const [form, setForm] = useState({ first_name: '', last_name: '', oib: '', email: '' });
  const [selectedStudentId, setSelectedStudentId] = useSessionState(
    `${SESSION_PREFIX}:students:selectedStudentId`,
    ''
  );
  const [message, setMessage] = useState(null);
  const showMessage = (text, failed = false) => setMessage(text ? { text, failed } : null);
  const filtered = useMemo(() => {
    const value = query.toLowerCase();
    const scopedClassIds = new Set(scopedClasses.data.map((item) => item.class_id));
    return students.data.filter((student) => {
      if (!isAdmin && scopedClassIds.size === 0) return false;
      if (!isAdmin && scopedClassIds.size > 0 && !scopedClassIds.has(student.class_id)) return false;
      const matchesSearch = `${student.full_name} ${student.oib ?? ''} ${student.email ?? ''}`.toLowerCase().includes(value);
      const matchesStatus = statusFilter === 'ALL' || student.student_status === statusFilter;
      const linked = Boolean(student.ednevnik_student_id);
      const matchesSync = syncFilter === 'ALL' || (syncFilter === 'LINKED' ? linked : !linked);
      return matchesSearch && matchesStatus && matchesSync;
    });
  }, [students.data, scopedClasses.data, query, statusFilter, syncFilter, isAdmin]);
  const selectedStudent = filtered.find((student) => student.registry_student_id === selectedStudentId) ?? filtered[0] ?? null;
  const exportRows = filtered.map((student) => ({
    ucenik: student.full_name,
    oib: student.oib,
    status: STUDENT_STATUSES[student.student_status] ?? student.student_status,
    skola: student.school_name,
    razred: student.class_name,
    program: student.program_name,
    skolska_godina: student.school_year_label,
    ednevnik: student.ednevnik_student_id ? 'Povezan' : 'Nije povezan',
  }));

  const create = async (event) => {
    event.preventDefault();
    showMessage('');
    const payload = {
      ...form,
      oib: form.oib.trim() || null,
      email: form.email.trim() || null,
    };
    const { error } = await supabase.from('registry_students').insert(payload);
    showMessage(error?.message ?? 'Učenik je dodan u e-Maticu.', !!error);
    if (!error) {
      setForm({ first_name: '', last_name: '', oib: '', email: '' });
      students.reload();
    }
  };

  const markDroppedOut = async (student) => {
    const confirmed = window.confirm(`Označiti učenika ${student.full_name} kao ispisanog?`);
    if (!confirmed) return;

    showMessage('');
    const { error } = await supabase.rpc('mark_registry_student_dropped_out', {
      p_registry_student_id: student.registry_student_id,
      p_exit_reason: 'Ispis evidentiran kroz e-Upisi aplikaciju.',
      p_exited_on: new Date().toISOString().slice(0, 10),
    });

    showMessage(error?.message ?? 'Učenik je označen kao ispisan.', !!error);
    students.reload();
  };

  const refreshStudents = () => {
    students.reload();
  };

  return (
    <div className="stack">
      <Panel title="Novi zapis: Učenici">
        <form className="inline-form" onSubmit={create}>
          <input placeholder="Ime" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required />
          <input placeholder="Prezime" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required />
          <input placeholder="OIB" value={form.oib} onChange={(e) => setForm({ ...form, oib: e.target.value })} />
          <input placeholder="E-mail" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <button className="primary" type="submit"><UserPlus size={18} /><span>Dodaj</span></button>
        </form>
      </Panel>

      {isAdmin && (
        <StudentWorkbook onSaved={(status) => {
          showMessage(status);
          refreshStudents();
        }} />
      )}

      <div className="master-detail">
        <Panel
          title="Učenici"
          action={
            <div className="toolbar">
              {isAdmin && classes.data.length > 0 && (
                <select aria-label="Ograniči popis na razred" value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">Svi razredi</option>
                  {classes.data.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.school}</option>)}
                </select>
              )}
              <ReloadButton onClick={refreshStudents} loading={students.loading} />
              <SearchBox value={query} onChange={setQuery} />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">Svi statusi</option>
                <option value="ACTIVE">Aktivni</option>
                <option value="DROPPED_OUT">Ispisani</option>
                <option value="TRANSFERRED">Prebačeni</option>
                <option value="GRADUATED">Završili</option>
              </select>
              <select value={syncFilter} onChange={(e) => setSyncFilter(e.target.value)}>
                <option value="ALL">Svi sync statusi</option>
                <option value="LINKED">Povezani</option>
                <option value="UNLINKED">Nisu povezani</option>
              </select>
              <ExportButton filename="ucenici.csv" rows={exportRows} />
            </div>
          }
        >
          {message && <p role={message.failed ? "alert" : "status"} className={message.failed ? "error-row" : "notice"}>{message.text}</p>}
          <DataState state={students}>
            <Table
              columns={['Učenik', 'OIB', 'Status', 'Škola', 'Razred', 'e-Dnevnik', 'Akcije']}
              rows={filtered.map((s) => [
                s.full_name,
                s.oib,
                <StatusBadge key={`${s.registry_student_id}-status`} value={s.student_status} />,
                s.school_name ?? '-',
                s.class_name ?? '-',
                s.ednevnik_student_id ? 'Povezan' : 'Nije povezan',
                <div className="row-actions" key={`${s.registry_student_id}-actions`}>
                  <button className="small-button" type="button" onClick={() => setSelectedStudentId(s.registry_student_id)}>
                    Otvori
                  </button>
                  <button className="small-button danger" type="button" onClick={() => markDroppedOut(s)} disabled={s.student_status === 'DROPPED_OUT'}>
                    Ispiši
                  </button>
                </div>,
              ])}
            />
          </DataState>
        </Panel>

        <StudentDetailPanel
          isAdmin={isAdmin}
          student={selectedStudent}
          onMessage={showMessage}
          onRefresh={refreshStudents}
        />
      </div>
    </div>
  );
}

function StudentDetailPanel({ student, onMessage, onRefresh, isAdmin }) {
  const classes = useSupabaseQuery(() => supabase.from('v_ematica_class_summary').select('*').order('class_name'), []);
  const [edit, setEdit] = useState(() => buildStudentCardEdit(null));
  const [action, setAction] = useState({ status: '', class_id: '', reason: '' });

  useEffect(() => {
    if (!student) return;
    setEdit(buildStudentCardEdit(student));
  }, [student?.registry_student_id]);

  if (!student) {
    return (
      <Panel title="Profil učenika">
        <div className="empty-detail">
          <Users size={30} />
          <p>Odaberi učenika iz popisa.</p>
        </div>
      </Panel>
    );
  }

  const save = async (event) => {
    event.preventDefault();
    onMessage('');

    const { error } = await supabase
      .from('registry_students')
      .update(buildStudentCardPayload(edit, student))
      .eq('id', student.registry_student_id);

    onMessage(error?.message ?? 'Podaci učenika su spremljeni.', !!error);
    if (!error) onRefresh();
  };

  const changeStatus = async (event) => {
    event.preventDefault();
    if (!action.status) return;
    onMessage('');

    const { error } = await supabase.rpc('set_registry_student_status', {
      p_registry_student_id: student.registry_student_id,
      p_status: action.status,
    });

    onMessage(error?.message ?? 'Status učenika je promijenjen.', !!error);
    if (!error) {
      setAction((current) => ({ ...current, status: '' }));
      onRefresh();
    }
  };

  const transferToClass = async (event) => {
    event.preventDefault();
    if (!action.class_id) return;
    onMessage('');

    const { error } = await supabase.rpc('transfer_registry_student', {
      p_registry_student_id: student.registry_student_id,
      p_to_class_id: action.class_id,
      p_reason: action.reason || 'Premještaj evidentiran kroz profil učenika.',
    });

    onMessage(error?.message ?? 'Učenik je premješten u odabrani razred.', !!error);
    if (!error) {
      setAction((current) => ({ ...current, class_id: '', reason: '' }));
      onRefresh();
      classes.reload();
    }
  };

  const deleteStudent = async () => {
    const confirmed = window.confirm(`Obrisati učenika ${student.full_name} iz e-Matice?`);
    if (!confirmed) return;

    onMessage('');
    const { error } = await supabase
      .from('registry_students')
      .delete()
      .eq('id', student.registry_student_id);

    onMessage(error?.message ?? 'Učenik je obrisan iz e-Matice.', !!error);
    if (!error) onRefresh();
  };

  const selectPhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setEdit((current) => ({ ...current, photo_url: String(reader.result ?? '') }));
    };
    reader.readAsDataURL(file);
  };
  const educationFlags = getStudentEducationFlagRules(student.class_name);
  const effectiveEdit = applyStudentEducationFlagRules(edit, student);

  return (
    <Panel title="Profil učenika">
      {isAdmin&&student.ednevnik_student_id&&student.school_id&&<ElectronicIdentity key={student.ednevnik_student_id+student.school_id} profileId={student.ednevnik_student_id} schoolId={student.school_id} schoolYearId={student.school_year_id}/>}
      <div className="detail-hero">
        {student.photo_url ? (
          <img className="avatar photo" src={student.photo_url} alt={student.full_name} />
        ) : (
          <div className="avatar">{getInitials(student.full_name)}</div>
        )}
        <div>
          <h3>{student.full_name}</h3>
          <div className="detail-badges">
            <StatusBadge value={student.student_status} />
            <span className={`status-badge ${student.ednevnik_student_id ? 'active' : 'dropped_out'}`}>
              {student.ednevnik_student_id ? 'e-Dnevnik povezan' : 'e-Dnevnik nije povezan'}
            </span>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div>
          <span>Škola</span>
          <strong>{student.school_name ?? '-'}</strong>
        </div>
        <div>
          <span>Razred</span>
          <strong>{student.class_name ?? '-'}</strong>
        </div>
        <div>
          <span>Program</span>
          <strong>{student.program_name ?? '-'}</strong>
        </div>
        <div>
          <span>Školska godina</span>
          <strong>{student.school_year_label ?? '-'}</strong>
        </div>
        <div>
          <span>Datum i mjesto rođenja</span>
          <strong>{[formatDate(student.date_of_birth), student.birth_place].filter((value) => value && value !== '-').join(', ') || '-'}</strong>
        </div>
        <div>
          <span>Državljanstvo</span>
          <strong>{student.citizenship ?? '-'}</strong>
        </div>
      </div>

      {isAdmin && <StudentEducationEditor key={student.registry_student_id} studentId={student.registry_student_id} />}

      <form className="detail-form" onSubmit={save}>
        <h3>Osobni podaci</h3>
        <label>
          Ime
          <input value={edit.first_name} onChange={(e) => setEdit({ ...edit, first_name: e.target.value })} required />
        </label>
        <label>
          Prezime
          <input value={edit.last_name} onChange={(e) => setEdit({ ...edit, last_name: e.target.value })} required />
        </label>
        <label>
          OIB
          <input value={edit.oib} onChange={(e) => setEdit({ ...edit, oib: e.target.value })} />
        </label>
        <label>
          Datum rođenja
          <input type="date" value={edit.date_of_birth} onChange={(e) => setEdit({ ...edit, date_of_birth: e.target.value })} />
        </label>
        <label>
          Mjesto rođenja
          <input value={edit.birth_place} onChange={(e) => setEdit({ ...edit, birth_place: e.target.value })} />
        </label>
        <label>
          Država rođenja
          <input value={edit.birth_country} onChange={(e) => setEdit({ ...edit, birth_country: e.target.value })} />
        </label>
        <label>
          Stranac/država
          <input value={edit.foreigner_country} onChange={(e) => setEdit({ ...edit, foreigner_country: e.target.value })} />
        </label>
        <label>
          Državljanstvo
          <input value={edit.citizenship} onChange={(e) => setEdit({ ...edit, citizenship: e.target.value })} />
        </label>
        <label>
          Spol
          <select value={edit.gender} onChange={(e) => setEdit({ ...edit, gender: e.target.value })}>
            <option value="">Nije upisano</option>
            <option value="M">M</option>
            <option value="Ž">Ž</option>
          </select>
        </label>
        <label>
          E-mail
          <input value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
        </label>
        <label>
          URL fotografije
          <input value={edit.photo_url} onChange={(e) => setEdit({ ...edit, photo_url: e.target.value })} />
        </label>
        <label>
          Odaberi fotografiju
          <input type="file" accept="image/*" onChange={selectPhoto} />
        </label>
        {edit.photo_url && (
          <button className="small-button" type="button" onClick={() => setEdit({ ...edit, photo_url: '' })}>
            Ukloni fotografiju
          </button>
        )}
        <label className="checkbox-control detail-checkbox">
          <input type="checkbox" checked={edit.gifted_direct_art_academy} onChange={(e) => setEdit({ ...edit, gifted_direct_art_academy: e.target.checked })} />
          Nadareni učenik s direktnim upisom na umjetničke akademije
        </label>
        <label className="checkbox-control detail-checkbox">
          <input
            type="checkbox"
            checked={effectiveEdit.adult_education_candidate}
            disabled={educationFlags.lockAdultEducation}
            onChange={(e) => setEdit({ ...edit, adult_education_candidate: e.target.checked })}
          />
          Obrazovanje odraslih
        </label>
        <label className="checkbox-control detail-checkbox">
          <input
            type="checkbox"
            checked={effectiveEdit.continuing_education}
            disabled={educationFlags.lockContinuingEducation}
            onChange={(e) => setEdit({ ...edit, continuing_education: e.target.checked })}
          />
          Nastavak obrazovanja
        </label>
        <h3>Adresa</h3>
        <label>
          Država
          <input value={edit.address_country} onChange={(e) => setEdit({ ...edit, address_country: e.target.value })} />
        </label>
        <label>
          Mjesto
          <input value={edit.city} onChange={(e) => setEdit({ ...edit, city: e.target.value })} />
        </label>
        <label>
          Poštanski broj
          <input value={edit.postal_code} onChange={(e) => setEdit({ ...edit, postal_code: e.target.value })} />
        </label>
        <label>
          Ulica i broj
          <input value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} />
        </label>
        <h3>Roditelji</h3>
        <label>
          Ime majke
          <input value={edit.mother_first_name} onChange={(e) => setEdit({ ...edit, mother_first_name: e.target.value })} />
        </label>
        <label>
          Ime majke u genitivu
          <input value={edit.mother_first_name_genitive} onChange={(e) => setEdit({ ...edit, mother_first_name_genitive: e.target.value })} />
        </label>
        <label>
          Prezime majke
          <input value={edit.mother_last_name} onChange={(e) => setEdit({ ...edit, mother_last_name: e.target.value })} />
        </label>
        <label>
          Ime oca
          <input value={edit.father_first_name} onChange={(e) => setEdit({ ...edit, father_first_name: e.target.value })} />
        </label>
        <label>
          Ime oca u genitivu
          <input value={edit.father_first_name_genitive} onChange={(e) => setEdit({ ...edit, father_first_name_genitive: e.target.value })} />
        </label>
        <label>
          Prezime oca
          <input value={edit.father_last_name} onChange={(e) => setEdit({ ...edit, father_last_name: e.target.value })} />
        </label>
        <h3>Mobitel</h3>
        <label>
          Pozivni broj države
          <input value={edit.phone_country_code} onChange={(e) => setEdit({ ...edit, phone_country_code: e.target.value })} />
        </label>
        <label>
          Mreža
          <input value={edit.phone_network} onChange={(e) => setEdit({ ...edit, phone_network: e.target.value })} />
        </label>
        <label>
          Broj
          <input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
        </label>
        <label>
          Broj bez pozivnog
          <input value={edit.phone_number} onChange={(e) => setEdit({ ...edit, phone_number: e.target.value })} />
        </label>
        <h3>Prethodno obrazovanje</h3>
        <label>
          Škola
          <input value={edit.finished_school_name} onChange={(e) => setEdit({ ...edit, finished_school_name: e.target.value })} />
        </label>
        <label>
          Država škole
          <input value={edit.finished_school_country} onChange={(e) => setEdit({ ...edit, finished_school_country: e.target.value })} />
        </label>
        <label>
          Školska godina u kojoj je završena srednja škola
          <input value={edit.finished_secondary_school_year} onChange={(e) => setEdit({ ...edit, finished_secondary_school_year: e.target.value })} />
        </label>
        <button className="primary" type="submit">
          <CheckCircle2 size={18} />
          <span>Spremi</span>
        </button>
      </form>

      <div className="detail-actions">
        <form onSubmit={changeStatus}>
          <strong>Promjena statusa</strong>
          <select value={action.status} onChange={(e) => setAction({ ...action, status: e.target.value })}>
            <option value="">Odaberi status</option>
            <option value="ACTIVE">Aktivan</option>
            <option value="DROPPED_OUT">Ispisan</option>
            <option value="TRANSFERRED">Prebačen</option>
            <option value="GRADUATED">Završio</option>
          </select>
          <button className="small-button" type="submit" disabled={!action.status}>Primijeni</button>
        </form>

        <form onSubmit={transferToClass}>
          <strong>Premještaj u razred</strong>
          <select value={action.class_id} onChange={(e) => setAction({ ...action, class_id: e.target.value })}>
            <option value="">Ciljni razred</option>
            {classes.data.map((item) => (
              <option key={item.class_id} value={item.class_id}>
                {item.class_name} - {item.school_name ?? 'Škola nije upisana'}
              </option>
            ))}
          </select>
          <input placeholder="Razlog" value={action.reason} onChange={(e) => setAction({ ...action, reason: e.target.value })} />
          <button className="small-button" type="submit" disabled={!action.class_id}>Premjesti</button>
        </form>

        <div>
          <strong>Brisanje</strong>
          <button className="small-button danger" type="button" onClick={deleteStudent}>Obriši učenika</button>
        </div>
      </div>
    </Panel>
  );
}

function buildStudentCardEdit(student) {
  return {
    first_name: student?.first_name ?? '',
    last_name: student?.last_name ?? '',
    oib: student?.oib ?? '',
    date_of_birth: student?.date_of_birth ?? '',
    birth_place: student?.birth_place ?? '',
    birth_country: student?.birth_country ?? 'Hrvatska',
    foreigner_country: student?.foreigner_country ?? '',
    citizenship: student?.citizenship ?? 'hrvatsko',
    gender: student?.gender ?? '',
    gifted_direct_art_academy: Boolean(student?.gifted_direct_art_academy),
    adult_education_candidate: Boolean(student?.adult_education_candidate),
    continuing_education: Boolean(student?.continuing_education),
    email: student?.email ?? '',
    photo_url: student?.photo_url ?? '',
    address_country: student?.address_country ?? student?.country ?? 'Hrvatska',
    city: student?.city ?? '',
    postal_code: student?.postal_code ?? '',
    address: student?.address ?? '',
    mother_first_name: student?.mother_first_name ?? '',
    mother_first_name_genitive: student?.mother_first_name_genitive ?? '',
    mother_last_name: student?.mother_last_name ?? '',
    father_first_name: student?.father_first_name ?? '',
    father_first_name_genitive: student?.father_first_name_genitive ?? '',
    father_last_name: student?.father_last_name ?? '',
    phone_country_code: student?.phone_country_code ?? '',
    phone_network: student?.phone_network ?? '',
    phone: student?.phone ?? '',
    phone_number: student?.phone_number ?? '',
    finished_school_name: student?.finished_school_name ?? '',
    finished_school_country: student?.finished_school_country ?? 'Hrvatska',
    finished_secondary_school_year: student?.finished_secondary_school_year ?? '',
  };
}

function buildStudentCardPayload(edit, student = null) {
  const nullable = (value) => String(value ?? '').trim() || null;
  const educationEdit = applyStudentEducationFlagRules(edit, student);
  return {
    first_name: edit.first_name.trim(),
    last_name: edit.last_name.trim(),
    oib: nullable(edit.oib),
    date_of_birth: nullable(edit.date_of_birth),
    birth_place: nullable(edit.birth_place),
    birth_country: nullable(edit.birth_country),
    foreigner_country: nullable(edit.foreigner_country),
    citizenship: nullable(edit.citizenship),
    gender: nullable(edit.gender),
    gifted_direct_art_academy: Boolean(edit.gifted_direct_art_academy),
    adult_education_candidate: Boolean(educationEdit.adult_education_candidate),
    continuing_education: Boolean(educationEdit.continuing_education),
    email: nullable(edit.email),
    photo_url: nullable(edit.photo_url),
    address_country: nullable(edit.address_country),
    city: nullable(edit.city),
    postal_code: nullable(edit.postal_code),
    address: nullable(edit.address),
    mother_first_name: nullable(edit.mother_first_name),
    mother_first_name_genitive: nullable(edit.mother_first_name_genitive),
    mother_last_name: nullable(edit.mother_last_name),
    father_first_name: nullable(edit.father_first_name),
    father_first_name_genitive: nullable(edit.father_first_name_genitive),
    father_last_name: nullable(edit.father_last_name),
    phone_country_code: nullable(edit.phone_country_code),
    phone_network: nullable(edit.phone_network),
    phone: nullable(edit.phone),
    phone_number: nullable(edit.phone_number),
    finished_school_name: nullable(edit.finished_school_name),
    finished_school_country: nullable(edit.finished_school_country),
    finished_secondary_school_year: nullable(edit.finished_secondary_school_year),
  };
}

function normalizeClassName(className) {
  return String(className ?? '').trim().toUpperCase();
}

function getStudentEducationFlagRules(className) {
  const normalizedClassName = normalizeClassName(className);
  return {
    lockAdultEducation: ['4.A', '4.B'].includes(normalizedClassName),
    lockContinuingEducation: normalizedClassName === '4.I',
  };
}

function applyStudentEducationFlagRules(edit, student = null) {
  const flags = getStudentEducationFlagRules(student?.class_name);
  return {
    ...edit,
    adult_education_candidate: flags.lockAdultEducation ? true : Boolean(edit.adult_education_candidate),
    continuing_education: flags.lockContinuingEducation ? true : Boolean(edit.continuing_education),
  };
}

function Enrollments({ isAdmin = false, adminScope = {} }) {
  const classes = useSupabaseQuery(() => supabase.from('v_ematica_class_summary').select('*').order('class_name'), []);
  const students = useSupabaseQuery(() => supabase.from('v_ematica_students_current').select('*').order('full_name'), []);
  const enrollments = useSupabaseQuery(() => supabase.from('v_student_class_enrollments_detailed').select('*').order('school_year_label', { ascending: false }).order('class_name').order('full_name'), []);
  const [form, setForm] = useState({ registry_student_id: '', class_id: '' });
  const [filters, setFilters] = useState({ class_id: '', status: 'ALL' });
  const [statusForm, setStatusForm] = useState({ enrollment_id: '', status: '', reason: '' });
  const [message, setMessage] = useState('');
  const unassignedStudents = students.data.filter((student) => !student.class_id);
  const filteredEnrollments = enrollments.data.filter((item) => {
    const matchesClass = !filters.class_id || item.class_id === filters.class_id;
    const matchesStatus = filters.status === 'ALL' || item.enrollment_status === filters.status;
    return matchesClass && matchesStatus;
  });
  const exportRows = filteredEnrollments.map((item) => ({
    ucenik: item.full_name,
    oib: item.oib,
    status_ucenika: item.student_status,
    status_upisa: item.enrollment_status,
    skola: item.school_name,
    razred: item.class_name,
    program: item.program_name,
    skolska_godina: item.school_year_label,
  }));

  const enroll = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase.rpc('sync_registry_student_to_ednevnik_class', {
      p_registry_student_id: form.registry_student_id,
      p_class_id: form.class_id,
      p_school_enrollment_id: null,
    });

    setMessage(error ? error.message : 'Učenik je upisan u razred.');
    if (!error) {
      setForm({ registry_student_id: '', class_id: '' });
      classes.reload();
      students.reload();
      enrollments.reload();
    }
  };

  const updateEnrollmentStatus = async (enrollmentId, status) => {
    setMessage('');
    const { error } = await supabase.rpc('update_student_class_enrollment_status', {
      p_class_enrollment_id: enrollmentId,
      p_status: status,
      p_exit_reason: statusForm.enrollment_id === enrollmentId ? statusForm.reason || null : null,
    });

    setMessage(error ? error.message : 'Status upisa je ažuriran.');
    if (!error) {
      setStatusForm({ enrollment_id: '', status: '', reason: '' });
      enrollments.reload();
      classes.reload();
    }
  };

  const deleteEnrollment = async (item) => {
    const confirmed = window.confirm(`Obrisati upis učenika ${item.full_name} u ${item.class_name}?`);
    if (!confirmed) return;

    setMessage('');
    const { error } = await supabase.rpc('delete_student_class_enrollment', {
      p_class_enrollment_id: item.class_enrollment_id,
    });

    setMessage(error ? error.message : 'Upis je obrisan.');
    if (!error) {
      enrollments.reload();
      classes.reload();
      students.reload();
    }
  };

  return (
    <div className="stack">
      {isAdmin && <BulkSchoolingVerification key={adminScope.schoolId} adminScope={adminScope} />}
      {isAdmin && <EmaticaClassImport key={adminScope.schoolId || 'global'} client={supabase}
        classes={classes.data.filter(c => !adminScope.schoolId || c.school_id === adminScope.schoolId)
          .map(c => ({ id: c.class_id, name: c.class_name, school_year: c.school_year_label, school_name: c.school_name }))}
        onSaved={() => { students.reload(); enrollments.reload(); classes.reload(); }} />}
      <BulkEnrollment students={unassignedStudents} classes={classes.data} onSaved={()=>{students.reload();enrollments.reload();classes.reload()}}/>
      <Panel title="Upis učenika u razred">
        <form className="inline-form compact" onSubmit={enroll}>
          <select value={form.registry_student_id} onChange={(e) => setForm({ ...form, registry_student_id: e.target.value })} required>
            <option value="">Učenik</option>
            {unassignedStudents.map((student) => (
              <option key={student.registry_student_id} value={student.registry_student_id}>
                {student.full_name} {student.oib ? `(${student.oib})` : ''}
              </option>
            ))}
          </select>
          <select value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })} required>
            <option value="">Razred</option>
            {classes.data.map((item) => (
              <option key={item.class_id} value={item.class_id}>
                {item.class_name} - {item.school_name ?? 'Škola nije upisana'}
              </option>
            ))}
          </select>
          <button className="primary" type="submit">
            <UserPlus size={18} />
            <span>Upiši</span>
          </button>
        </form>
        {!students.loading && unassignedStudents.length === 0 && (
          <p className="notice">Svi učenici su već dodijeljeni razredu.</p>
        )}
        {message && <p className="notice">{message}</p>}
      </Panel>
      <Panel title="Upisi po razredima">
        <DataState state={classes}>
          <Table columns={['Razred', 'Škola', 'Program', 'Aktivni', 'Ispisani', 'Završili']} rows={classes.data.map((c) => [c.class_name, c.school_name, c.program_name, c.active_student_count, c.dropped_out_student_count, c.graduated_student_count])} />
        </DataState>
      </Panel>
      <Panel
        title="Pojedinačni upisi"
        action={
          <div className="toolbar">
            <select value={filters.class_id} onChange={(e) => setFilters({ ...filters, class_id: e.target.value })}>
              <option value="">Svi razredi</option>
              {classes.data.map((item) => <option key={item.class_id} value={item.class_id}>{item.class_name} - {item.school_name}</option>)}
            </select>
            <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="ALL">Svi statusi</option>
              <option value="ACTIVE">Aktivni</option>
              <option value="DROPPED_OUT">Ispisani</option>
              <option value="TRANSFERRED">Prebačeni</option>
              <option value="GRADUATED">Završili</option>
            </select>
            <ExportButton filename="pojedinacni-upisi.csv" rows={exportRows} />
          </div>
        }
      >
        <DataState state={enrollments}>
          <Table
            columns={['Učenik', 'OIB', 'Razred', 'Program', 'Godina', 'Status upisa', 'Akcije']}
            rows={filteredEnrollments.map((item) => [
              item.full_name || item.registry_student_id || item.ednevnik_or_legacy_student_id,
              item.oib ?? '-',
              item.class_name ?? '-',
              item.program_name ?? '-',
              item.school_year_label ?? '-',
              <StatusBadge key={`${item.class_enrollment_id}-status`} value={item.enrollment_status} />,
              <div className="application-actions" key={`${item.class_enrollment_id}-actions`}>
                <input
                  className="mini-input"
                  placeholder="Razlog"
                  value={statusForm.enrollment_id === item.class_enrollment_id ? statusForm.reason : ''}
                  onChange={(e) => setStatusForm({ enrollment_id: item.class_enrollment_id, status: statusForm.status, reason: e.target.value })}
                />
                <button className="small-button" type="button" onClick={() => updateEnrollmentStatus(item.class_enrollment_id, 'ACTIVE')}>Aktivan</button>
                <button className="small-button" type="button" onClick={() => updateEnrollmentStatus(item.class_enrollment_id, 'TRANSFERRED')}>Prebačen</button>
                <button className="small-button" type="button" onClick={() => updateEnrollmentStatus(item.class_enrollment_id, 'GRADUATED')}>Završio</button>
                <button className="small-button danger" type="button" onClick={() => updateEnrollmentStatus(item.class_enrollment_id, 'DROPPED_OUT')}>Ispisan</button>
                <button className="small-button danger" type="button" onClick={() => deleteEnrollment(item)}>Obriši</button>
              </div>,
            ])}
          />
        </DataState>
      </Panel>
    </div>
  );
}

function Transfers() {
  const transfers = useSupabaseQuery(() => supabase.from('v_ematica_transfers_detailed').select('*').order('created_at', { ascending: false }), []);
  const students = useSupabaseQuery(() => supabase.from('v_ematica_students_current').select('*').order('full_name'), []);
  const classes = useSupabaseQuery(() => supabase.from('v_ematica_class_summary').select('*').order('class_name'), []);
  const [form, setForm] = useState({ registry_student_id: '', class_id: '', reason: '' });
  const [filters, setFilters] = useState({ status: 'ALL' });
  const [workflow, setWorkflow] = useState({ transfer_id: '', reason: '' });
  const [message, setMessage] = useState('');
  const filteredTransfers = transfers.data.filter((item) => filters.status === 'ALL' || item.status === filters.status);
  const exportRows = filteredTransfers.map((item) => ({
    ucenik: item.full_name,
    iz_skole: item.from_school_name,
    iz_razreda: item.from_class_name,
    u_skolu: item.to_school_name,
    u_razred: item.to_class_name,
    status: item.status,
    razlog: item.reason,
    zavrseno: formatDateTime(item.completed_at),
  }));

  const transfer = async (event) => {
    event.preventDefault();
    setMessage('');

    const { error } = await supabase.rpc('transfer_registry_student', {
      p_registry_student_id: form.registry_student_id,
      p_to_class_id: form.class_id,
      p_reason: form.reason || 'Premještaj evidentiran kroz stranicu Premještaji.',
    });

    setMessage(error ? error.message : 'Premještaj je evidentiran.');
    if (!error) {
      setForm({ registry_student_id: '', class_id: '', reason: '' });
      transfers.reload();
      students.reload();
      classes.reload();
    }
  };

  const updateTransfer = async (transferId, status) => {
    setMessage('');
    const { error } = await supabase.rpc('update_student_transfer_workflow', {
      p_transfer_id: transferId,
      p_status: status,
      p_reason: workflow.transfer_id === transferId ? workflow.reason || null : null,
    });

    setMessage(error ? error.message : 'Status premještaja je ažuriran.');
    if (!error) {
      setWorkflow({ transfer_id: '', reason: '' });
      transfers.reload();
    }
  };

  const deleteTransfer = async (item) => {
    const confirmed = window.confirm(`Obrisati zapis premještaja za ${item.full_name}?`);
    if (!confirmed) return;

    setMessage('');
    const { error } = await supabase.rpc('delete_student_transfer', {
      p_transfer_id: item.transfer_id,
    });

    setMessage(error ? error.message : 'Premještaj je obrisan.');
    if (!error) transfers.reload();
  };

  return (
    <div className="stack">
      <Panel title="Novi premještaj">
        <form className="inline-form compact" onSubmit={transfer}>
          <select value={form.registry_student_id} onChange={(e) => setForm({ ...form, registry_student_id: e.target.value })} required>
            <option value="">Učenik</option>
            {students.data.map((student) => (
              <option key={student.registry_student_id} value={student.registry_student_id}>
                {student.full_name} - {student.class_name ?? 'bez razreda'}
              </option>
            ))}
          </select>
          <select value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })} required>
            <option value="">Ciljni razred</option>
            {classes.data.map((item) => (
              <option key={item.class_id} value={item.class_id}>
                {item.class_name} - {item.school_name ?? 'Škola nije upisana'}
              </option>
            ))}
          </select>
          <input placeholder="Razlog" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <button className="primary" type="submit">
            <ArrowRightLeft size={18} />
            <span>Premjesti</span>
          </button>
        </form>
        {message && <p className="notice">{message}</p>}
      </Panel>

      <Panel
        title="Premještaji učenika"
        action={
          <div className="toolbar">
            <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="ALL">Svi statusi</option>
              <option value="PENDING">U tijeku</option>
              <option value="APPROVED">Odobreni</option>
              <option value="COMPLETED">Završeni</option>
              <option value="REJECTED">Odbijeni</option>
              <option value="CANCELLED">Otkazani</option>
            </select>
            <ExportButton filename="premjestaji.csv" rows={exportRows} />
          </div>
        }
      >
        <DataState state={transfers}>
          <Table
            columns={['Učenik', 'Iz', 'U', 'Status', 'Razlog', 'Završeno', 'Akcije']}
            rows={filteredTransfers.map((t) => [
              t.full_name,
              `${t.from_school_name ?? '-'} / ${t.from_class_name ?? '-'}`,
              `${t.to_school_name ?? '-'} / ${t.to_class_name ?? '-'}`,
              t.status,
              t.reason,
              formatDateTime(t.completed_at),
              <div className="application-actions" key={`${t.transfer_id}-actions`}>
                <input
                  className="mini-input"
                  placeholder="Razlog"
                  value={workflow.transfer_id === t.transfer_id ? workflow.reason : ''}
                  onChange={(e) => setWorkflow({ transfer_id: t.transfer_id, reason: e.target.value })}
                />
                <button className="small-button" type="button" onClick={() => updateTransfer(t.transfer_id, 'PENDING')}>U tijeku</button>
                <button className="small-button" type="button" onClick={() => updateTransfer(t.transfer_id, 'APPROVED')}>Odobri</button>
                <button className="small-button" type="button" onClick={() => updateTransfer(t.transfer_id, 'COMPLETED')}>Završi</button>
                <button className="small-button danger" type="button" onClick={() => updateTransfer(t.transfer_id, 'REJECTED')}>Odbij</button>
                <button className="small-button danger" type="button" onClick={() => updateTransfer(t.transfer_id, 'CANCELLED')}>Otkaži</button>
                <button className="small-button danger" type="button" onClick={() => deleteTransfer(t)}>Obriši</button>
              </div>,
            ])}
          />
        </DataState>
      </Panel>
    </div>
  );
}

function YearTransition({schoolId}) {
  const candidates = useSupabaseQuery(() => supabase.from('v_ematica_transition_candidates').select('*').order('from_class_name'), []);
  const years = useSupabaseQuery(() => supabase.from('school_years').select('id,label,name').order('label'), []);
  const students = useSupabaseQuery(() => supabase.from('v_ematica_students_current').select('*').order('full_name'), []);
  const classes = useSupabaseQuery(() => supabase.from('v_ematica_class_summary').select('*').order('class_name'), []);
  const [fromYear, setFromYear] = useState('');
  const [toYear, setToYear] = useState('');
  const [paid, setPaid] = useState({ registry_student_id: '', class_id: '' });
  const [targetForm, setTargetForm] = useState({ from_class_id: '', to_class_id: '' });
  const [message, setMessage] = useState('');

  const runTransition = async () => {
    setMessage('');
    const { error } = await supabase.rpc('promote_school_year_students', {
      p_from_school_year_id: fromYear,
      p_to_school_year_id: toYear,
    });
    setMessage(error ? error.message : 'Prijelaz školske godine je pokrenut.');
    candidates.reload();
    students.reload();
    classes.reload();
  };

  const prepareClasses = async () => {
    setMessage('');
    const { error } = await supabase.rpc('create_next_school_year_classes', {
      p_from_school_year_id: fromYear,
      p_to_school_year_id: toYear,
      p_school_id: null,
    });

    setMessage(error ? error.message : 'Ciljni razredi su pripremljeni.');
    candidates.reload();
    classes.reload();
  };

  const runPaidContinuation = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase.rpc('continue_paid_education', {
      p_registry_student_id: paid.registry_student_id,
      p_to_class_id: paid.class_id,
      p_school_enrollment_id: null,
    });

    setMessage(error ? error.message : 'Plaćeni nastavak je evidentiran.');
    if (!error) {
      setPaid({ registry_student_id: '', class_id: '' });
      candidates.reload();
      students.reload();
      classes.reload();
    }
  };

  const setTargetClass = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase.rpc('set_transition_target_class', {
      p_from_class_id: targetForm.from_class_id,
      p_to_class_id: targetForm.to_class_id || null,
    });

    setMessage(error ? error.message : 'Ciljni razred je spremljen.');
    if (!error) {
      setTargetForm({ from_class_id: '', to_class_id: '' });
      candidates.reload();
      classes.reload();
    }
  };

  const clearTargetClass = async (fromClassId) => {
    setMessage('');
    const { error } = await supabase.rpc('set_transition_target_class', {
      p_from_class_id: fromClassId,
      p_to_class_id: null,
    });

    setMessage(error ? error.message : 'Ciljni razred je uklonjen.');
    if (!error) {
      candidates.reload();
      classes.reload();
    }
  };

  return (
    <div className="stack">
      <YearClosure schoolId={schoolId} />
      <ControlledYearTransition classes={classes.data} onSaved={()=>{candidates.reload();students.reload();classes.reload()}}/>
      <Panel title="Pokretanje prijelaza">
        <div className="inline-form">
          <select value={fromYear} onChange={(e) => setFromYear(e.target.value)}>
            <option value="">Iz školske godine</option>
            {years.data.map((year) => <option key={year.id} value={year.id}>{year.label ?? year.name}</option>)}
          </select>
          <select value={toYear} onChange={(e) => setToYear(e.target.value)}>
            <option value="">U školsku godinu</option>
            {years.data.map((year) => <option key={year.id} value={year.id}>{year.label ?? year.name}</option>)}
          </select>
          <button className="icon-text" type="button" onClick={prepareClasses} disabled={!fromYear || !toYear}>
            <School size={18} />
            <span>Pripremi razrede</span>
          </button>
        </div>
        {message && <p className="notice">{message}</p>}
      </Panel>
      <Panel title="Plaćeni nastavak obrazovanja">
        <form className="inline-form compact" onSubmit={runPaidContinuation}>
          <select value={paid.registry_student_id} onChange={(e) => setPaid({ ...paid, registry_student_id: e.target.value })} required>
            <option value="">Učenik iz 3.A, 3.B ili 3.C</option>
            {students.data
              .filter((student) => ['3.A', '3.B', '3.C'].includes(String(student.class_name ?? '').toUpperCase()))
              .map((student) => (
                <option key={student.registry_student_id} value={student.registry_student_id}>
                  {student.full_name} - {student.class_name}
                </option>
              ))}
          </select>
          <select value={paid.class_id} onChange={(e) => setPaid({ ...paid, class_id: e.target.value })} required>
            <option value="">Ciljni 4. razred</option>
            {classes.data
              .filter((item) => ['4.A', '4.B', '4.C', '4.K'].includes(String(item.class_name ?? '').toUpperCase()))
              .map((item) => (
                <option key={item.class_id} value={item.class_id}>
                  {item.class_name} - {item.school_name ?? 'Škola nije upisana'}
                </option>
              ))}
          </select>
          <button className="primary" type="submit">
            <GraduationCap size={18} />
            <span>Evidentiraj</span>
          </button>
        </form>
      </Panel>
      <Panel title="Ručno povezivanje ciljnog razreda">
        <form className="inline-form compact" onSubmit={setTargetClass}>
          <select value={targetForm.from_class_id} onChange={(e) => setTargetForm({ ...targetForm, from_class_id: e.target.value })} required>
            <option value="">Polazni razred</option>
            {candidates.data.map((item) => (
              <option key={item.from_class_id} value={item.from_class_id}>
                {item.from_class_name} - {item.school_name} ({item.from_school_year_label ?? '-'})
              </option>
            ))}
          </select>
          <select value={targetForm.to_class_id} onChange={(e) => setTargetForm({ ...targetForm, to_class_id: e.target.value })}>
            <option value="">Bez ciljnog razreda</option>
            {classes.data.map((item) => (
              <option key={item.class_id} value={item.class_id}>
                {item.class_name} - {item.school_name ?? 'Škola nije upisana'} ({item.school_year_label ?? item.school_year ?? '-'})
              </option>
            ))}
          </select>
          <button className="primary" type="submit"><CheckCircle2 size={18} /><span>Spremi cilj</span></button>
        </form>
      </Panel>
      <Panel title="Kandidati za prijelaz">
        <DataState state={candidates}>
          <Table
            columns={['Razred', 'Predloženi razred', 'Ciljna godina', 'Status', 'Aktivni učenici', 'Akcije']}
            rows={candidates.data.map((c) => [
              c.from_class_name,
              c.suggested_to_class_name ?? '-',
              c.to_school_year_label ?? '-',
              c.transition_status,
              c.active_student_count,
              <div className="row-actions" key={`${c.from_class_id}-actions`}>
                <button className="small-button" type="button" onClick={() => setTargetForm({ from_class_id: c.from_class_id, to_class_id: c.next_class_id ?? '' })}>Uredi cilj</button>
                <button className="small-button danger" type="button" onClick={() => clearTargetClass(c.from_class_id)} disabled={!c.next_class_id}>Ukloni cilj</button>
              </div>,
            ])}
          />
        </DataState>
      </Panel>
    </div>
  );
}

function EdnevnikSync() {
  const sync = useSupabaseQuery(() => supabase.from('v_ematica_sync_status').select('*').order('full_name'), []);
  const students = useSupabaseQuery(() => supabase.from('registry_students').select('id, first_name, last_name, email, ednevnik_student_id').order('last_name'), []);
  const profiles = useSupabaseQuery(() => supabase.from('user_profiles').select('id,name,email,oib,mobile,role,access_role,school_id,active_school_id').order('email'), []);
  const classes = useSupabaseQuery(() => supabase.from('v_ematica_class_summary').select('*').order('class_name'), []);
  const [form, setForm] = useState({ registry_student_id: '', ednevnik_student_id: '' });
  const [pullForm, setPullForm] = useState({ class_id: '' });
  const [pullResults, setPullResults] = useState([]);
  const [syncFilter, setSyncFilter] = useState('ALL');
  const [syncSearch, setSyncSearch] = useState('');
  const [message, setMessage] = useState('');
  const syncStats = useMemo(() => {
    const rows = sync.data ?? [];
    return {
      total: rows.length,
      synced: rows.filter((row) => row.sync_state === 'SYNCED').length,
      notLinked: rows.filter((row) => row.sync_state === 'NOT_LINKED').length,
      failed: rows.filter((row) => row.sync_state === 'FAILED').length,
      blocked: rows.filter((row) => row.ednevnik_data_entry_blocked).length,
    };
  }, [sync.data]);
  const filteredSyncRows = useMemo(() => {
    const search = syncSearch.trim().toLowerCase();
    return (sync.data ?? []).filter((row) => {
      const matchesFilter =
        syncFilter === 'ALL' ||
        (syncFilter === 'BLOCKED' ? row.ednevnik_data_entry_blocked : row.sync_state === syncFilter);
      const searchable = [
        row.full_name,
        row.oib,
        row.email,
        row.ednevnik_student_id,
        row.sync_state,
        row.last_sync_message,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return matchesFilter && (!search || searchable.includes(search));
    });
  }, [sync.data, syncFilter, syncSearch]);
  const syncFilters = [
    ['ALL', `Svi (${syncStats.total})`],
    ['SYNCED', `Povezani (${syncStats.synced})`],
    ['NOT_LINKED', `Nisu povezani (${syncStats.notLinked})`],
    ['FAILED', `Greške (${syncStats.failed})`],
    ['BLOCKED', `Blokirani (${syncStats.blocked})`],
  ];

  const link = async (event) => {
    event.preventDefault();
    setMessage('');
    const { error } = await supabase.rpc('link_registry_student_to_ednevnik', {
      p_registry_student_id: form.registry_student_id,
      p_ednevnik_student_id: form.ednevnik_student_id,
    });

    setMessage(error ? error.message : 'Učenik je povezan s e-Dnevnikom.');
    if (!error) {
      setForm({ registry_student_id: '', ednevnik_student_id: '' });
      sync.reload();
      students.reload();
    }
  };

  const pullFromEdnevnik = async (event) => {
    event.preventDefault();
    setMessage('');
    const { data, error } = await supabase.rpc('sync_ednevnik_class_to_ematica', {
      p_class_id: pullForm.class_id,
    });

    const synced = data?.filter((row) => row.result === 'SYNCED').length ?? 0;
    const failed = (data?.length ?? 0) - synced;
    setPullResults(data ?? []);
    setMessage(error ? error.message : `Povlačenje iz e-Dnevnika je završeno. Sinkronizirano: ${synced}, greške: ${failed}.`);
    if (!error) {
      setPullForm({ class_id: '' });
      sync.reload();
      students.reload();
      classes.reload();
    }
  };

  return (
    <div className="stack">
      <div className="metric-grid">
        <Metric label="Zapisi za provjeru" value={syncStats.total} />
        <Metric label="Povezani" value={syncStats.synced} />
        <Metric label="Nisu povezani" value={syncStats.notLinked} tone="warning" />
        <Metric label="Greške / blokade" value={syncStats.failed + syncStats.blocked} tone="danger" />
      </div>

      <Panel title="Povuci učenike iz e-Dnevnika u e-Maticu">
        <form className="inline-form compact" onSubmit={pullFromEdnevnik}>
          <select value={pullForm.class_id} onChange={(e) => setPullForm({ ...pullForm, class_id: e.target.value })} required>
            <option value="">e-Dnevnik razred</option>
            {classes.data.map((item) => (
              <option key={item.class_id} value={item.class_id}>
                {item.class_name} - {item.school_name ?? 'Škola nije upisana'}
              </option>
            ))}
          </select>
          <button className="primary" type="submit">
            <RefreshCw size={18} />
            <span>Povuci iz e-Dnevnika</span>
          </button>
        </form>
        <p className="notice">
          Ako učenik već postoji u e-Matici, povezat će se po e-Dnevnik ID-u, OIB-u ili e-mailu. Ako ne postoji, sustav će ga stvoriti i povezati s razredom.
        </p>
      </Panel>

      <Panel title="Poveži učenika s e-Dnevnikom">
        <form className="inline-form compact" onSubmit={link}>
          <select value={form.registry_student_id} onChange={(e) => setForm({ ...form, registry_student_id: e.target.value })} required>
            <option value="">e-Matica učenik</option>
            {students.data.map((student) => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name} {student.ednevnik_student_id ? '(povezan)' : ''}
              </option>
            ))}
          </select>
          <select value={form.ednevnik_student_id} onChange={(e) => setForm({ ...form, ednevnik_student_id: e.target.value })} required>
            <option value="">e-Dnevnik profil</option>
            {profiles.data.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {getProfileDisplayName(profile)}
              </option>
            ))}
          </select>
          <button className="primary" type="submit">
            <Database size={18} />
            <span>Poveži</span>
          </button>
        </form>
        {message && <p className="notice">{message}</p>}
        {pullResults.some((row) => row.result !== 'SYNCED') && (
          <div className="sync-errors">
            {pullResults
              .filter((row) => row.result !== 'SYNCED')
              .slice(0, 8)
              .map((row) => (
                <p key={row.ednevnik_student_id}>
                  <strong>{row.ednevnik_student_id}</strong>: {row.result}
                </p>
              ))}
          </div>
        )}
      </Panel>
      <Panel title="Povlačenje u e-Dnevnik" action={<ReloadButton onClick={sync.reload} loading={sync.loading} />}>
        <DataState state={sync}>
          <div className="sync-toolbar">
            <div className="sync-filters" aria-label="Filter statusa sinkronizacije">
              {syncFilters.map(([value, label]) => (
                <button
                  key={value}
                  className={syncFilter === value ? 'active' : ''}
                  type="button"
                  onClick={() => setSyncFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="search-box">
              <Search size={17} />
              <input
                value={syncSearch}
                onChange={(event) => setSyncSearch(event.target.value)}
                placeholder="Pretraži učenika, OIB ili e-Dnevnik ID"
              />
            </label>
          </div>
          <Table columns={['Učenik', 'Status', 'e-Dnevnik ID', 'Sync', 'Blokada unosa', 'Zadnja poruka']} rows={filteredSyncRows.map((s) => [s.full_name, <StatusBadge key={`${s.registry_student_id}-status`} value={s.student_status} />, s.ednevnik_student_id ?? '-', s.sync_state, s.ednevnik_data_entry_blocked ? 'Da' : 'Ne', s.last_sync_message ?? '-'])} />
        </DataState>
      </Panel>
    </div>
  );
}

function CrudLayout({ title, form, toolbar, children }) {
  return (
    <div className="stack">
      <Panel title={`Novi zapis: ${title}`}>{form}</Panel>
      <Panel title={title} action={toolbar}>{children}</Panel>
    </div>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value, tone = 'default' }) {
  return (
    <div className={`metric ${tone}`}>
      <span>{label}</span>
      <strong>{value ?? 0}</strong>
    </div>
  );
}

function StatusBadge({ value }) {
  const label = STUDENT_STATUSES[value] ?? value ?? '-';
  const tone = String(value ?? '').toLowerCase();
  return <span className={`status-badge ${tone}`}>{label}</span>;
}

function SyncBadge({ value }) {
  const label = value ?? '-';
  const tone = String(value ?? '').toLowerCase();
  return <span className={`status-badge sync-${tone}`}>{label}</span>;
}

function ApplicationStatusBadge({ value }) {
  const labels = {
    DRAFT: 'Skica',
    SUBMITTED: 'Predano',
    VERIFIED: 'Provjereno',
    RETURNED: 'Vraćeno',
    ACCEPTED: 'Prihvaćeno',
    REJECTED: 'Odbijeno',
    WITHDRAWN: 'Povučeno',
  };
  const tone = String(value ?? '').toLowerCase();
  return <span className={`status-badge application-${tone}`}>{labels[value] ?? value ?? '-'}</span>;
}

function Table({ columns, rows, className = '' }) {
  return (
    <div className={`table-wrap ${className}`} tabIndex={0} role="region" aria-label="Tablica podataka">
      <table>
        <thead>
          <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length} className="empty">Nema podataka</td></tr>
          ) : rows.map((row, index) => (
            <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex} data-label={columns[cellIndex]}>{cell ?? '-'}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DataState({ state, children }) {
  if (state.loading) return <div className="loading"><Loader2 className="spin" size={18} /> Učitavanje</div>;
  if (state.error) return <div className="error-row"><ShieldAlert size={18} /> {state.error}</div>;
  return children;
}

function ReloadButton({ onClick, loading }) {
  return (
    <button className="icon-button" type="button" onClick={onClick} disabled={loading} title="Osvježi">
      <RefreshCw className={loading ? 'spin' : ''} size={18} />
    </button>
  );
}

function ExportButton({ rows, filename, label = 'Izvezi' }) {
  return <span className="row-actions"><button className="icon-text" type="button" onClick={()=>downloadRows(rows,filename,'csv')} disabled={!rows?.length}><Download size={18}/><span>{label.replace(/CSV/i,'').trim()} CSV</span></button><button className="icon-text" type="button" onClick={()=>downloadRows(rows,filename,'xlsx')} disabled={!rows?.length}>XLSX</button></span>;
}

function SearchBox({ value, onChange }) {
  return (
    <label className="search-box">
      <Search size={17} />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder="Pretraži" />
    </label>
  );
}

function Splash({ label }) {
  return <main className="auth-screen"><div className="loading"><Loader2 className="spin" size={20} /> {label}</div></main>;
}

function ConfigMissing() {
  return (
    <main className="auth-screen">
      <div className="auth-panel">
        <ShieldAlert size={34} />
        <h1>Nedostaje Supabase konfiguracija</h1>
        <p>Postavi `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY` u `.env` datoteci.</p>
      </div>
    </main>
  );
}

function formatDate(value) {
  return value ? new Intl.DateTimeFormat('hr-HR').format(new Date(value)) : '-';
}

function formatDateTime(value) {
  return value ? new Intl.DateTimeFormat('hr-HR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : '-';
}

function buildCertificateFileName(summary) {
  const rawName = String(summary?.full_name ?? 'svjedodzba')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `svjedodzba-${rawName || 'ucenik'}.pdf`;
}

function extractGrades(summary) {
  if (Array.isArray(summary?.final_grades)) return summary.final_grades;
  if (typeof summary?.final_grades === 'string') {
    try {
      const parsed = JSON.parse(summary.final_grades);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function getGradeSubjectLabel(grade, index = 0, subjectNameMap = {}) {
  const explicitName = typeof grade?.subject_name === 'string' ? grade.subject_name.trim() : '';
  if (explicitName) return explicitName;

  const fallbackName = typeof grade?.subject === 'string' ? grade.subject.trim() : '';
  if (fallbackName) return fallbackName;

  const mappedName = grade?.subject_id ? subjectNameMap?.[grade.subject_id] : '';
  if (mappedName) return mappedName;

  return `Predmet ${index + 1}`;
}

function enrichSummaryGradeNames(summary, subjectNameMap = {}) {
  return {
    ...summary,
    final_grades: extractGrades(summary).map((grade, index) => ({
      ...grade,
      subject_name: getGradeSubjectLabel(grade, index, subjectNameMap),
    })),
  };
}

async function buildCertificatePdf(summary) {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const {default:fontkit} = await import('@pdf-lib/fontkit');
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const width = page.getWidth();
  const height = page.getHeight();
  const margin = 42;
  pdfDoc.registerFontkit(fontkit);
  const fonts = await Promise.all(['/fonts/NotoSans-Regular.ttf','/fonts/NotoSans-Bold.ttf'].map(async path=>{const response=await fetch(path);if(!response.ok)throw new Error('Font za hrvatske znakove nije dostupan.');return response.arrayBuffer()}));
  const regular = await pdfDoc.embedFont(fonts[0],{subset:true});
  const bold = await pdfDoc.embedFont(fonts[1],{subset:true});
  const kind = detectCertificateKind(summary);
  const palette = getCertificatePalette(kind, rgb);
  const lineColor = rgb(0.72, 0.75, 0.8);
  const textColor = rgb(0.14, 0.15, 0.18);
  const mutedColor = rgb(0.33, 0.35, 0.38);

  let y = height - margin;
  const drawText = (text, x, nextY, options = {}) => {
    page.drawText(String(text ?? ''), {
      x,
      y: nextY,
      size: options.size ?? 11,
      font: options.font ?? regular,
      color: options.color ?? textColor,
    });
  };
  const drawLine = (lineY) => {
    page.drawLine({
      start: { x: margin, y: lineY },
      end: { x: width - margin, y: lineY },
      thickness: 1,
      color: lineColor,
    });
  };
  const grades = extractGrades(summary);
  const details = normalizeCertificateDetails(summary);

  drawCertificateFrame(page, width, height, margin, palette, kind, rgb);

  drawCenteredText(page, 'REPUBLIKA HRVATSKA', width / 2, y - 6, bold, 9.5, mutedColor);
  y -= 24;
  drawLine(y);
  y -= 18;
  drawCenteredText(page, details.schoolName, width / 2, y, bold, 12.5, textColor);
  y -= 12;
  drawLine(y);
  y -= 26;

  drawText(`OIB škole: ${details.schoolOib}`, margin + 10, y, { size: 9.5 });
  drawText(details.leftReferenceLine, margin + 10, y - 16, { size: 9.5 });
  drawText(details.classaLine, width - margin - 130, y, { size: 9.5 });
  drawText(details.urbrojLine, width - margin - 130, y - 16, { size: 9.5 });
  y -= 54;

  drawCenteredText(page, details.documentTitle, width / 2, y, bold, 25, textColor);
  if (details.documentSubtitle) {
    y -= 28;
    drawCenteredText(page, details.documentSubtitle, width / 2, y, bold, 13, textColor);
  }
  y -= 40;

  drawCenteredText(page, details.studentName, width / 2, y, regular, 21, textColor);
  y -= 24;
  drawCenteredText(page, `OIB: ${details.studentOib}`, width / 2, y, regular, 10.5, textColor);
  if (details.genderText) {
    drawText(details.genderText, width - margin - 54, y, { size: 10.5 });
  }
  y -= 28;

  const narrativeLines = buildCertificateNarrative(details, kind);
  narrativeLines.forEach((line) => {
    drawText(line, margin + 10, y, { size: 9.8 });
    y -= 18;
  });
  y -= 8;

  if (kind === 'YEAR_END') {
    y = drawYearEndCertificateBody(page, drawText, drawLine, regular, bold, rgb, details, grades, width, margin, y, lineColor, palette);
  } else if (kind === 'FINAL_WORK') {
    y = drawFinalWorkCertificateBody(page, drawText, regular, bold, rgb, details, width, height, margin, y, palette);
  } else {
    y = drawExamConfirmationBody(page, drawText, regular, bold, details, grades, width, margin, y, lineColor);
  }

  y -= 10;
  drawCenteredText(page, `${details.cityText}, ${details.issueDateText}.`, width / 2, y, regular, 10.5, textColor);
  y -= 48;

  drawText(details.leftSignerRole, margin + 24, y, { size: 10.5 });
  drawText('Ravnatelj', width - margin - 110, y, { size: 10.5 });
  y -= 26;
  page.drawLine({ start: { x: margin + 10, y }, end: { x: margin + 150, y }, thickness: 1, color: lineColor });
  page.drawLine({ start: { x: width - margin - 150, y }, end: { x: width - margin - 10, y }, thickness: 1, color: lineColor });
  drawCircularStamp(page, width / 2, y + 6, palette.stamp, regular, bold, rgb);
  y -= 14;
  drawText(details.leftSignerName, margin + 26, y, { size: 9.8 });
  drawText(details.rightSignerName, width - margin - 140, y, { size: 9.8 });

  const footerLines = getCertificateFooterLines(kind);
  let footerY = 42;
  footerLines.forEach((line) => {
    drawText(line, margin + 6, footerY, { size: 6.8, color: mutedColor });
    footerY -= 9;
  });
  drawText(details.formCode, width - margin - 42, 28, { size: 7.2, color: mutedColor });

  if(summary?.certificate_status!=='ISSUED')page.drawText('PROBNI ISPIS — DOKUMENT NIJE IZDAN',{x:130,y:60,font:bold,size:10,color:rgb(.65,.15,.15)});
  const shown=kind==='YEAR_END'?26:kind==='EXAM_CONFIRMATION'?10:grades.length;
  for(let start=shown;start<grades.length;start+=32){
    const extra=pdfDoc.addPage([595.28,841.89]);
    extra.drawText('PRILOG — NASTAVAK POPISA PREDMETA',{x:50,y:790,font:bold,size:12});
    extra.drawText(details.studentName,{x:50,y:765,font:regular,size:11});
    extra.drawText(`${details.schoolName} · ${details.schoolYearLabel}`,{x:50,y:745,font:regular,size:9});
    extra.drawText(`${details.classaLine} · ${details.urbrojLine}`,{x:50,y:727,font:regular,size:8});
    grades.slice(start,start+32).forEach((g,i)=>{const text=`${getGradeSubjectLabel(g,start+i)}: ${toCroatianGradeLabel(g.value??g.grade??'—')}`;let size=10;while(size>5.5&&regular.widthOfTextAtSize(text,size)>495)size-=.25;if(regular.widthOfTextAtSize(text,size)>495)throw new Error('Naziv predmeta je predug.');extra.drawText(text,{x:50,y:700-i*18,font:regular,size})});
    extra.drawText('Prilog pripada dokumentu s navedenom klasom i urudžbenim brojem.',{x:50,y:65,font:regular,size:8});
  }
  return pdfDoc.save();
}

function detectCertificateKind(summary) {
  const payload = summary?.certificate_payload && typeof summary.certificate_payload === 'object' ? summary.certificate_payload : {};
  const explicitKind = String(payload.template_type ?? payload.document_type ?? '').toUpperCase();
  if (explicitKind === 'FINAL_WORK') return 'FINAL_WORK';
  if (explicitKind === 'EXAM_CONFIRMATION') return 'EXAM_CONFIRMATION';
  return 'YEAR_END';
}

function getCertificatePalette(kind, rgb) {
  if (kind === 'FINAL_WORK') {
    return {
      border: rgb(0.88, 0.72, 0.34),
      borderLight: rgb(0.95, 0.89, 0.66),
      watermark: rgb(0.95, 0.87, 0.66),
      stamp: rgb(0.21, 0.46, 0.82),
    };
  }
  if (kind === 'EXAM_CONFIRMATION') {
    return {
      border: rgb(0.78, 0.78, 0.8),
      borderLight: rgb(0.91, 0.91, 0.92),
      watermark: rgb(0.96, 0.96, 0.97),
      stamp: rgb(0.18, 0.52, 0.82),
    };
  }
  return {
    border: rgb(0.54, 0.84, 0.84),
    borderLight: rgb(0.83, 0.96, 0.96),
    watermark: rgb(0.84, 0.96, 0.96),
    stamp: rgb(0.22, 0.47, 0.84),
  };
}

function normalizeCertificateDetails(summary) {
  const payload = summary?.certificate_payload && typeof summary.certificate_payload === 'object' ? summary.certificate_payload : {};
  const gender = resolveStudentGender(summary, payload);
  return {
    schoolName: summary?.school_name ?? 'ŠKOLA NIJE UPISANA',
    schoolOib: summary?.school_oib ?? payload.school_oib ?? '________________',
    schoolYearLabel: summary?.school_year_label ?? '',
    studentName: summary?.full_name ?? 'Nepoznat učenik',
    studentOib: summary?.oib ?? '___________',
    dateOfBirth: summary?.date_of_birth ?? payload.date_of_birth ?? null,
    birthPlace: summary?.birth_place ?? payload.birth_place ?? '________________',
    birthCountry: summary?.birth_country ?? payload.birth_country ?? '________________',
    citizenship: summary?.citizenship ?? payload.citizenship ?? '________________',
    parentGuardianName: summary?.parent_guardian_name ?? payload.parent_guardian_name ?? '________________',
    className: summary?.class_name ?? '-',
    classLevelText: getClassLevelText(summary?.class_name ?? payload.class_name ?? summary?.grade_level),
    programName: payload.program_name ?? payload.qualification_name ?? 'programa obrazovanja',
    qualificationName: payload.qualification_name ?? payload.program_name ?? '',
    schoolNameCity: payload.school_city ?? '________________',
    finalSuccessText: summary?.final_success_text ?? payload.final_success_text ?? '-',
    finalAverage: summary?.final_grade_average ?? payload.final_average ?? '-',
    certificateNumber: summary?.certificate_number ?? '',
    issueDateText: formatDate(summary?.issued_at ?? payload.certificate_date ?? null),
    cityText: payload.issue_city ?? payload.school_city ?? '________________',
    gender,
    genderText: getGenderDisplayText(gender),
    classaLine: `KLASA: ${payload.classa ?? '______________'}`,
    urbrojLine: `URBROJ: ${payload.urbroj ?? '______________'}`,
    leftReferenceLine: payload.student_registry_number ? `Matični broj učenika: ${payload.student_registry_number}` : `Školska godina: ${summary?.school_year_label ?? '-'}`,
    absencesLine: payload.absences_line ?? 'Izostanci nisu evidentirani',
    behaviorLine: payload.behavior_line ?? 'Vladanje nije evidentirano',
    leftSignerRole: payload.left_signer_role ?? 'Razrednik',
    leftSignerName: payload.left_signer_name ?? '',
    rightSignerName: payload.right_signer_name ?? '',
    finalWorkMadeGrade: payload.final_work_written_grade ?? 'nije evidentirano',
    finalWorkDefenseGrade: payload.final_work_defense_grade ?? 'nije evidentirano',
    examTypeLabel: payload.exam_type_label ?? 'Razlikovni ispit/Dopunski ispit',
    examPeriodLabel: payload.exam_period_label ?? '',
    examGradeLevelLabel: payload.exam_grade_level_label ?? '',
    documentTitle: payload.document_title ?? 'SVJEDODŽBA',
    documentSubtitle: payload.document_subtitle ?? '',
    formCode: payload.form_code ?? (detectCertificateKind(summary) === 'FINAL_WORK' ? 'Obrazac 6' : detectCertificateKind(summary) === 'EXAM_CONFIRMATION' ? 'Potvrda' : 'Obrazac 4'),
  };
}

function resolveStudentGender(summary, payload) {
  const raw = String(
    payload.gender ?? payload.sex ?? payload.spol ?? summary?.gender ?? summary?.sex ?? summary?.spol ?? ''
  ).trim().toUpperCase();
  const key = ['F','Z','Ž','ŽENSKO','ZENSKO','FEMALE'].includes(raw)?'F':['M','MUŠKO','MUSKO','MALE'].includes(raw)?'M':null;
  return {key,display:key==='F'?'Ž':key==='M'?'M':'',words:getGenderedCertificateWords(key)};
}

function getGenderDisplayText(gender) {
  return gender?.display ? `spol: ${gender.display}` : '';
}

function getGenderedCertificateWords(gender) {
  const key = typeof gender === 'string' ? gender : gender?.key;
  if (!key) return {student:'Učenik/ca',studentLower:'učenik/ca',born:'rođen/a',enrolled:'upisao/la',achieved:'postigao/la',finished:'završio/la',acquired:'stekao/la'};
  if (key === 'F') {
    return {
      student: 'Učenica',
      studentLower: 'učenica',
      born: 'rođena',
      enrolled: 'upisala',
      achieved: 'postigla',
      finished: 'završila',
      acquired: 'stekla',
    };
  }
  return {
    student: 'Učenik',
    studentLower: 'učenik',
    born: 'rođen',
    enrolled: 'upisao',
    achieved: 'postigao',
    finished: 'završio',
    acquired: 'stekao',
  };
}

function buildCertificateNarrative(details, kind) {
  const words = getGenderedCertificateWords(details.gender);
  if (kind === 'FINAL_WORK') {
    return [
      `${words.born} ${formatDate(details.dateOfBirth) || '____________'} godine u ${details.birthPlace}, ${details.birthCountry}, državljanstvo ${details.citizenship},`,
      `ime i prezime roditelja/skrbnika: ${details.parentGuardianName}. Nakon završenoga razreda ${words.studentLower} je ${words.acquired} uvjete`,
      `za obranu završnog rada i ${words.achieved} sljedeći uspjeh:`,
    ];
  }
  if (kind === 'EXAM_CONFIRMATION') {
    return [
      `${words.born} ${formatDate(details.dateOfBirth) || '____________'} godine u ${details.birthPlace}, ${details.birthCountry}, državljanstvo ${details.citizenship}`,
      `Vrsta ispita: ${details.examTypeLabel}`,
      `Razdoblje polaganja ispita: ${details.examPeriodLabel || '________________'}.`,
      `Naziv programa obrazovanja prema kojem se ispit polaže: ${details.programName}.`,
      `Razred za koji se ispit polaže: ${details.examGradeLevelLabel || '________________'}.`,
    ];
  }
  return [
    `${words.born} ${formatDate(details.dateOfBirth) || '____________'} godine u ${details.birthPlace}, ${details.birthCountry}, državljanstvo ${details.citizenship},`,
    `ime i prezime roditelja/skrbnika: ${details.parentGuardianName}, ${words.enrolled} je školske godine ${details.schoolYearLabel || '____________'}`,
    `razred programa obrazovanja ${details.programName} i ${words.achieved} sljedeći uspjeh:`,
  ];
}

function drawCertificateFrame(page, width, height, margin, palette, kind, rgb) {
  if (kind === 'EXAM_CONFIRMATION') {
    page.drawRectangle({
      x: margin - 18,
      y: margin - 12,
      width: width - (margin - 18) * 2,
      height: height - (margin - 12) * 2,
      borderColor: palette.borderLight,
      borderWidth: 1,
    });
    drawSimpleCoatOfArms(page, margin + 10, height - margin - 26, 28, rgb);
    return;
  }

  for (let i = 0; i < 3; i += 1) {
    page.drawRectangle({
      x: margin - 18 + i * 5,
      y: margin - 12 + i * 5,
      width: width - (margin - 18) * 2 - i * 10,
      height: height - (margin - 12) * 2 - i * 10,
      borderColor: i % 2 === 0 ? palette.border : palette.borderLight,
      borderWidth: 1.4,
    });
  }

  if (kind === 'FINAL_WORK') {
    drawShieldWatermark(page, width / 2, height / 2 - 40, 140, palette.watermark, rgb);
  } else {
    drawSoftGridWatermark(page, width / 2, height / 2 - 20, 240, 210, palette.watermark, rgb);
  }
}

function drawYearEndCertificateBody(page, drawText, drawLine, regular, bold, rgb, details, grades, width, margin, y, lineColor, palette) {
  const leftX = margin + 12;
  const tableTop = y;
  const tableHeight = 292;
  const tableWidth = width - margin * 2 - 8;
  const splitX = leftX + tableWidth * 0.49;

  page.drawRectangle({ x: leftX, y: tableTop - tableHeight, width: tableWidth, height: tableHeight, borderColor: lineColor, borderWidth: 1 });
  page.drawLine({ start: { x: splitX, y: tableTop }, end: { x: splitX, y: tableTop - tableHeight }, thickness: 1, color: lineColor });
  drawText('Nastavni predmeti', leftX + 8, tableTop - 18, {size:10,font:bold});
  drawText('Nastavni predmeti — nastavak', splitX + 8, tableTop - 18, {size:9,font:bold});
  grades.slice(0,26).forEach((grade,index)=>{
    const column=index<13?0:1,row=index%13,currentY=tableTop-42-row*18;
    const x=column===0?leftX+8:splitX+8,gradeX=column===0?splitX-52:leftX+tableWidth-52;
    const label=getGradeSubjectLabel(grade,index);let size=9;
    while(size>5.5&&regular.widthOfTextAtSize(label,size)>gradeX-x-6)size-=.25;
    if(regular.widthOfTextAtSize(label,size)>gradeX-x-6)throw new Error('Naziv predmeta je predug za ispis svjedodžbe.');
    drawText(label,x,currentY,{size,font:regular});
    drawText(String(grade.value??grade.grade??'—'),gradeX,currentY,{size:9,font:regular});
  });

  y = tableTop - tableHeight - 18;
  drawText(details.absencesLine, margin + 10, y, { size: 10 });
  drawText(details.behaviorLine, width - margin - 120, y, { size: 10, font: bold });
  y -= 22;
  drawCenteredText(page, `${details.gender.words.student} je s ${String(details.finalSuccessText).toLowerCase()} (${details.finalAverage}) uspjehom ${details.gender.words.finished} ${details.classLevelText}.`, width / 2, y, bold, 10.5, rgb(0.16, 0.16, 0.18));
  return y - 12;
}

function drawFinalWorkCertificateBody(page, drawText, regular, bold, rgb, details, width, height, margin, y, palette) {
  drawText(`Izrada završnog rada........................ ${details.finalWorkMadeGrade}`, width / 2 - 86, y - 12, { size: 10.6, font: bold });
  drawText(`Obrana završnog rada....................... ${details.finalWorkDefenseGrade}`, width / 2 - 86, y - 48, { size: 10.6, font: bold });
  drawCenteredText(page, 'OPĆI USPJEH', width / 2, y - 96, bold, 17, rgb(0.28, 0.24, 0.18));
  drawCenteredText(page, String(details.finalSuccessText).toLowerCase(), width / 2, y - 126, bold, 15, rgb(0.28, 0.24, 0.18));
  drawCenteredText(page, `${details.gender.words.student} je ${details.gender.words.acquired} zanimanje/kvalifikaciju`, width / 2, y - 168, regular, 10.4, rgb(0.28, 0.24, 0.18));
  drawCenteredText(page, details.qualificationName || details.programName, width / 2, y - 198, bold, 15, rgb(0.28, 0.24, 0.18));
  return y - 222;
}

function drawExamConfirmationBody(page, drawText, regular, bold, details, grades, width, margin, y, lineColor) {
  const leftX = margin + 6;
  let currentY = y;
  grades.slice(0, 10).forEach((grade, index) => {
    drawLeaderLine(page, leftX + 6, width - margin - 26, currentY + 3, lineColor);
    const examKind = grade.term ?? grade.period ?? details.examTypeLabel;
    const examDate = grade.date ? formatDate(grade.date) : '';
    drawText(`${getGradeSubjectLabel(grade, index)}${grade.note ? ` (${grade.note})` : ''}`, leftX + 6, currentY, { size: 9.6, font: regular });
    drawText(toCroatianGradeLabel(grade.value ?? grade.grade ?? '-'), width - margin - 170, currentY, { size: 9.6, font: regular });
    drawText(`${examKind}${examDate ? `............. ${examDate}.` : ''}`, width - margin - 112, currentY, { size: 9.2, font: regular });
    currentY -= 20;
  });
  page.drawLine({ start: { x: leftX + 6, y: currentY - 8 }, end: { x: width - margin - 12, y: currentY - 8 }, thickness: 1, color: rgb(0.9, 0.9, 0.92) });
  return currentY - 26;
}

function drawLeaderLine(page, x1, x2, y, color) {
  for (let x = x1; x < x2; x += 5) {
    page.drawLine({
      start: { x, y },
      end: { x: Math.min(x + 2, x2), y },
      thickness: 0.8,
      color,
    });
  }
}

function drawCenteredText(page, text, centerX, y, font, size, color) {
  const safeText = String(text ?? '');
  const available=page.getWidth()-100;
  while(size>6.5&&font.widthOfTextAtSize(safeText,size)>available)size-=.25;
  const textWidth = font.widthOfTextAtSize(safeText, size);
  if(textWidth>available)throw new Error('Tekst je predug za ispis dokumenta.');
  page.drawText(safeText, { x: centerX - textWidth / 2, y, size, font, color });
}

function drawSoftGridWatermark(page, centerX, centerY, width, height, color, rgb) {
  page.drawRectangle({ x: centerX - width / 2, y: centerY - height / 2, width, height, color, opacity: 0.1 });
  for (let i = 0; i < 4; i += 1) {
    page.drawLine({
      start: { x: centerX - width / 2 + i * (width / 4), y: centerY - height / 2 },
      end: { x: centerX - width / 2 + i * (width / 4), y: centerY + height / 2 },
      thickness: 1,
      color: rgb(0.78, 0.93, 0.93),
      opacity: 0.15,
    });
  }
}

function drawShieldWatermark(page, centerX, centerY, size, color, rgb) {
  page.drawEllipse({ x: centerX, y: centerY, xScale: size * 0.9, yScale: size, color, opacity: 0.08 });
  page.drawRectangle({ x: centerX - 54, y: centerY - 74, width: 108, height: 138, color: rgb(0.96, 0.9, 0.72), opacity: 0.12 });
}

function drawSimpleCoatOfArms(page, x, y, size, rgb) {
  page.drawRectangle({ x, y, width: size, height: size * 1.25, borderColor: rgb(0.65, 0.15, 0.18), borderWidth: 1 });
  const cell = size / 4;
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      page.drawRectangle({
        x: x + col * cell,
        y: y + 8 + row * cell,
        width: cell,
        height: cell,
        color: (row + col) % 2 === 0 ? rgb(0.8, 0.14, 0.18) : rgb(1, 1, 1),
      });
    }
  }
}

function drawCircularStamp(page, centerX, centerY, color, regular, bold, rgb) {
  page.drawEllipse({ x: centerX, y: centerY, xScale: 42, yScale: 42, borderColor: color, borderWidth: 1.6, opacity: 0.7 });
  page.drawEllipse({ x: centerX, y: centerY, xScale: 31, yScale: 31, borderColor: color, borderWidth: 1, opacity: 0.5 });
  drawCenteredText(page, 'M. P.', centerX, centerY - 4, bold, 12, rgb(0.18, 0.37, 0.73));
}

function getCertificateFooterLines(kind) {
  if (kind === 'FINAL_WORK') {
    return [
      '*Spol: muški (M), ženski (Ž).',
      '*Ocjena iz nastavnog predmeta: odličan (5), vrlo dobar (4), dobar (3), dovoljan (2).',
      '*Ocjena općeg uspjeha: odličan, vrlo dobar, dobar, dovoljan, nedovoljan.',
    ];
  }
  if (kind === 'EXAM_CONFIRMATION') {
    return [
      '*Dio sadržaja nastavnog predmeta pohađan je, osim na hrvatskom jeziku, na jednom od svjetskih jezika.',
      '*Ocjena iz nastavnog predmeta: odličan (5), vrlo dobar (4), dobar (3), dovoljan (2).',
    ];
  }
  return [
    '*Spol: muški (M), ženski (Ž).',
    '*Ocjena iz nastavnog predmeta: odličan (5), vrlo dobar (4), dobar (3), dovoljan (2), nedovoljan (1).',
    '*Ocjena općeg uspjeha: odličan, vrlo dobar, dobar, dovoljan, nedovoljan.',
    '*Ocjena iz vladanja: uzorno, dobro, loše.',
  ];
}

function toCroatianGradeLabel(value) {
  const normalized = String(value ?? '').trim();
  if (normalized === '5' || /odli/i.test(normalized)) return 'odličan (5)';
  if (normalized === '4' || /vrlo/i.test(normalized)) return 'vrlo dobar (4)';
  if (normalized === '3' || /dobar/i.test(normalized)) return 'dobar (3)';
  if (normalized === '2' || /dovolj/i.test(normalized)) return 'dovoljan (2)';
  if (normalized === '1' || /nedovolj/i.test(normalized)) return 'nedovoljan (1)';
  return normalized || '-';
}

function getClassLevelText(value) {
  const match = String(value ?? '').match(/\d+/);
  const level = match ? Number(match[0]) : null;
  const labels = {
    1: 'prvi razred',
    2: 'drugi razred',
    3: 'treći razred',
    4: 'četvrti razred',
    5: 'peti razred',
    6: 'šesti razred',
    7: 'sedmi razred',
    8: 'osmi razred',
  };

  return labels[level] ?? 'razred';
}

async function downloadBinaryFile(filename, bytes, mimeType, mode = 'download', targetWindow = null) {
  const dataUrl = await bytesToDataUrl(bytes, mimeType);

  if (mode === 'open') {
    if (!targetWindow || targetWindow.closed) {
      throw new Error('Prozor za ispis nije otvoren. Dopusti otvaranje skočnog prozora i pokušaj ponovno.');
    }

    targetWindow.document.open();
    targetWindow.document.write(`<!doctype html>
<html lang="hr">
  <head>
    <meta charset="utf-8" />
    <title>${filename}</title>
    <style>
      html, body { margin: 0; height: 100%; background: #6b7280; }
      iframe { border: 0; width: 100%; height: 100%; background: white; }
    </style>
  </head>
  <body>
    <iframe id="pdfFrame" src="${dataUrl}"></iframe>
    <script>
      const frame = document.getElementById('pdfFrame');
      frame.addEventListener('load', () => {
        setTimeout(() => {
          try {
            frame.contentWindow.focus();
            frame.contentWindow.print();
          } catch {}
        }, 400);
      });
    </script>
  </body>
</html>`);
    targetWindow.document.close();
    return;
  }

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function downloadTextFile(filename, text, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function bytesToDataUrl(bytes, mimeType) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Pretvorba PDF-a nije uspjela.'));
    reader.readAsDataURL(new Blob([bytes], { type: mimeType }));
  });
}

function formatSignerName(value) {
  const text = String(value ?? '').trim();
  if (!text || /^_+$/.test(text)) return '&nbsp;';
  return escapeHtml(text);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildCertificateHtmlDocument(summary) {
  const details = normalizeCertificateDetails(summary);
  const grades = extractGrades(summary);
  const kind = detectCertificateKind(summary);
  const title = escapeHtml(`${details.documentTitle}${details.documentSubtitle ? ` - ${details.documentSubtitle}` : ''}`);
  const narrative = buildCertificateNarrative(details, kind)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
  const rows = grades.length
    ? grades.map((grade, index) => `
        <tr>
          <td>${escapeHtml(getGradeSubjectLabel(grade, index))}</td>
          <td>${escapeHtml(toCroatianGradeLabel(grade.value ?? grade.grade ?? '-'))}</td>
          <td>${escapeHtml(grade.term ?? grade.period ?? '-')}</td>
          <td>${escapeHtml(grade.note ?? '-')}</td>
        </tr>
      `).join('')
    : '<tr><td colspan="4">Zaključne ocjene nisu upisane u dostupnim podacima.</td></tr>';

  return `<!doctype html>
<html lang="hr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <style>
      body { margin: 0; background: #e5e7eb; font-family: Arial, Helvetica, sans-serif; color: #15171a; }
      .page { width: 210mm; min-height: 297mm; margin: 0 auto; background: white; padding: 18mm 16mm; box-sizing: border-box; }
      .header, .school, .title, .subtitle, .name, .oib, .footer { text-align: center; }
      .header { font-size: 12pt; letter-spacing: .04em; margin-bottom: 8mm; }
      .rule { border-top: 1px solid #666; margin-bottom: 5mm; }
      .school { font-size: 14pt; font-weight: 700; margin-bottom: 5mm; }
      .meta { display: flex; justify-content: space-between; gap: 16px; margin-bottom: 3mm; font-size: 10pt; }
      .title { font-size: 24pt; font-weight: 700; letter-spacing: .18em; margin-top: 9mm; }
      .subtitle { font-size: 16pt; font-weight: 700; margin-top: 3mm; }
      .name { font-size: 22pt; margin-top: 12mm; }
      .oib { font-size: 12pt; margin-top: 4mm; }
      .paragraphs { margin-top: 8mm; }
      .paragraphs p { margin: 0 0 3mm; line-height: 1.45; }
      table { width: 100%; border-collapse: collapse; margin-top: 7mm; font-size: 10pt; }
      th, td { border: 1px solid #c9ced6; padding: 2.5mm 2mm; text-align: left; vertical-align: top; }
      th { background: #f3f5f8; font-weight: 700; }
      .footer { margin-top: 12mm; font-size: 12pt; }
      .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 20mm; margin-top: 16mm; }
      .signatures div { display: grid; gap: 9mm; text-align: center; }
      .signatures strong { border-top: 1px solid #444; padding-top: 2mm; font-weight: 500; min-height: 7mm; }
      @page { size: A4; margin: 0; }
      @media print {
        body { background: white; }
        .page { margin: 0; }
      }
    </style>
  </head>
  <body>
    <section class="page">
      <div class="header">REPUBLIKA HRVATSKA</div>
      <div class="rule"></div>
      <div class="school">${escapeHtml(details.schoolName)}</div>
      <div class="meta">
        <span>OIB škole: ${escapeHtml(details.schoolOib)}</span>
        <span>${escapeHtml(details.classaLine)}</span>
      </div>
      <div class="meta">
        <span>${escapeHtml(details.leftReferenceLine)}</span>
        <span>${escapeHtml(details.urbrojLine)}</span>
      </div>
      <div class="title">${escapeHtml(details.documentTitle)}</div>
      ${details.documentSubtitle ? `<div class="subtitle">${escapeHtml(details.documentSubtitle)}</div>` : ''}
      <div class="name">${escapeHtml(details.studentName)}</div>
      <div class="oib">OIB: ${escapeHtml(details.studentOib)}</div>
      <div class="paragraphs">${narrative}</div>
      <table>
        <thead>
          <tr>
            <th>Predmet</th>
            <th>Ocjena</th>
            <th>Razdoblje</th>
            <th>Napomena</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="footer">${escapeHtml(`${details.cityText}, ${details.issueDateText}.`)}</div>
      <div class="signatures">
        <div>
          <span>${escapeHtml(details.leftSignerRole)}</span>
          <strong>${formatSignerName(details.leftSignerName)}</strong>
        </div>
        <div>
          <span>Ravnatelj</span>
          <strong>${formatSignerName(details.rightSignerName)}</strong>
        </div>
      </div>
    </section>
  </body>
</html>`;
}

function CertificatePrintSurface({ summary }) {
  const details = normalizeCertificateDetails(summary);
  const grades = extractGrades(summary);
  const kind = detectCertificateKind(summary);
  const mandatoryGrades = grades.slice(0, 12);
  const electiveGrades = grades.slice(12);

  return (
    <section className="print-certificate">
      <div className="print-certificate__header">REPUBLIKA HRVATSKA</div>
      <div className="print-certificate__rule" />
      <div className="print-certificate__school">{details.schoolName}</div>
      <div className="print-certificate__meta">
        <span>OIB škole: {details.schoolOib}</span>
        <span>{details.classaLine}</span>
      </div>
      <div className="print-certificate__meta">
        <span>{details.leftReferenceLine}</span>
        <span>{details.urbrojLine}</span>
      </div>
      <div className="print-certificate__title">{details.documentTitle}</div>
      {details.documentSubtitle && <div className="print-certificate__subtitle">{details.documentSubtitle}</div>}
      <div className="print-certificate__name">{details.studentName}</div>
      <div className="print-certificate__oib">OIB: {details.studentOib}</div>
      <div className="print-certificate__paragraphs">
        {buildCertificateNarrative(details, kind).map((line) => <p key={line}>{line}</p>)}
      </div>

      {kind === 'YEAR_END' && (
        <>
          <div className="print-certificate__grade-box">
            <div className="print-certificate__grade-columns">
              <div className="print-certificate__grade-column">
                <div className="print-certificate__grade-heading">Obvezni predmeti</div>
                {(mandatoryGrades.length ? mandatoryGrades : grades).map((grade, index) => (
                  <div key={`${getGradeSubjectLabel(grade, index)}-${index}`} className="print-certificate__grade-row">
                    <span>{getGradeSubjectLabel(grade, index)}</span>
                    <span className="print-certificate__grade-dots" />
                    <span>{toCroatianGradeLabel(grade.value ?? grade.grade ?? '-')}</span>
                  </div>
                ))}

                {!!electiveGrades.length && (
                  <>
                    <div className="print-certificate__grade-heading print-certificate__grade-heading--elective">Izborni predmeti</div>
                    {electiveGrades.map((grade, index) => (
                      <div key={`${getGradeSubjectLabel(grade, index + mandatoryGrades.length)}-elective-${index}`} className="print-certificate__grade-row">
                        <span>{getGradeSubjectLabel(grade, index + mandatoryGrades.length)}</span>
                        <span className="print-certificate__grade-dots" />
                        <span>{toCroatianGradeLabel(grade.value ?? grade.grade ?? '-')}</span>
                      </div>
                    ))}
                  </>
                )}

                {!grades.length && (
                  <div className="print-certificate__grade-empty">Zaključne ocjene nisu upisane u dostupnim podacima.</div>
                )}
              </div>
              <div className="print-certificate__grade-column print-certificate__grade-column--blank" />
            </div>
          </div>

          <div className="print-certificate__summary">
            <div>{details.absencesLine}</div>
            <div>{details.behaviorLine}</div>
          </div>
          <div className="print-certificate__success">
            {details.gender.words.student} je s <strong>{String(details.finalSuccessText).toLowerCase()} ({details.finalAverage})</strong> uspjehom {details.gender.words.finished} {details.classLevelText}.
          </div>
        </>
      )}

      {kind === 'FINAL_WORK' && (
        <div className="print-certificate__final-work">
          <div className="print-certificate__final-work-row">
            <span>Izrada zavr?nog rada</span>
            <span className="print-certificate__grade-dots" />
            <strong>{details.finalWorkMadeGrade}</strong>
          </div>
          <div className="print-certificate__final-work-row">
            <span>Obrana zavr?nog rada</span>
            <span className="print-certificate__grade-dots" />
            <strong>{details.finalWorkDefenseGrade}</strong>
          </div>
          <div className="print-certificate__final-work-success">OP?I USPJEH</div>
          <div className="print-certificate__final-work-score">{String(details.finalSuccessText).toLowerCase()}</div>
          <div className="print-certificate__final-work-caption">{details.gender.words.student} je {details.gender.words.acquired} zanimanje/kvalifikaciju</div>
          <div className="print-certificate__final-work-qualification">{details.qualificationName || details.programName}</div>
        </div>
      )}

      {kind === 'EXAM_CONFIRMATION' && (
        <div className="print-certificate__exam-list">
          {grades.length ? grades.map((grade, index) => (
            <div key={`${getGradeSubjectLabel(grade, index)}-exam-${index}`} className="print-certificate__exam-row">
              <span>{getGradeSubjectLabel(grade, index)}</span>
              <span className="print-certificate__grade-dots" />
              <span>{toCroatianGradeLabel(grade.value ?? grade.grade ?? '-')}</span>
              <span>{grade.note ?? grade.exam_type ?? '-'}</span>
              <span>{grade.term ?? grade.period ?? '-'}</span>
            </div>
          )) : (
            <div className="print-certificate__grade-empty">Podaci o ispitima nisu upisani u dostupnim podacima.</div>
          )}
        </div>
      )}

      <div className="print-certificate__footer">{details.cityText}, {details.issueDateText}.</div>
      <div className="print-certificate__signatures">
        <div>
          <span>{details.leftSignerRole}</span>
          <strong>{details.leftSignerName}</strong>
        </div>
        <div>
          <span>Ravnatelj</span>
          <strong>{details.rightSignerName}</strong>
        </div>
      </div>
    </section>
  );
}

function downloadCsv(filename, rows) {
  if (!rows?.length) return;
  const columns = Object.keys(rows[0]);
  const csv = [
    columns.join(','),
    ...rows.map((row) => columns.map((column) => csvEscape(row[column])).join(',')),
  ].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const text = String(value).replaceAll('"', '""');
  return /[",\n\r]/.test(text) ? `"${text}"` : text;
}

function getProfileDisplayName(profile) {
  const rawName = String(profile.name ?? '').trim();
  const first = profile.first_name ?? profile.given_name ?? (profile.surname && rawName.includes(' ') ? '' : rawName);
  const last = profile.last_name ?? profile.family_name ?? profile.surname ?? '';
  const full = profile.full_name ?? ([first, last].filter(Boolean).join(' ') || rawName);
  if (full) return full;
  const localPart = String(profile.email ?? profile.id ?? '').split('@')[0];
  const parts = localPart.split(/[._\-\s]+/).filter(Boolean);
  if (parts.length >= 2) return `${capitalize(parts.at(-1))}, ${parts.slice(0, -1).map(capitalize).join(' ')}`;
  return profile.email ?? profile.id ?? '-';
}

function compareProfilesByLastName(a, b) {
  return profileSortKey(a).localeCompare(profileSortKey(b), 'hr');
}

function profileSortKey(profile) {
  const last = profile.last_name ?? profile.family_name;
  const first = profile.first_name ?? profile.given_name;
  if (last || first) return `${last ?? ''} ${first ?? ''}`.trim().toLowerCase();
  const localPart = String(profile.email ?? profile.id ?? '').split('@')[0];
  const parts = localPart.split(/[._\-\s]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts.at(-1)} ${parts.slice(0, -1).join(' ')}`.toLowerCase();
  return localPart.toLowerCase();
}

function capitalize(value) {
  const text = String(value ?? '');
  return text ? `${text[0].toUpperCase()}${text.slice(1)}` : '';
}

function formatSchoolLevel(value) {
  if (value === 'ELEMENTARY') return 'Osnovna škola';
  if (value === 'SECONDARY') return 'Srednja škola';
  if (value === 'HIGHER') return 'Fakultet/visoko učilište';
  if (value === 'OTHER') return 'Ostalo';
  return 'Nije postavljeno';
}

function getInitials(value) {
  return String(value ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?';
}

export default App;
