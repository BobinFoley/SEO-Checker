import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { SeoData, SeoReport } from '../types/seo';
import { analyzeSeoScore, normalizeSeoData } from './seoScore';

export const ADMIN_EMAIL = 'bob@micromanagedmedia.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface UserLead {
  uid: string;
  email: string;
  displayName: string;
  auditCount: number;
  lastAuditedUrl: string;
  createdAt: number;
  lastAuditAt: number;
}

export function isAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === ADMIN_EMAIL
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — Firestore client appears offline.');
    }
  }
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  return signInWithPopup(auth, provider);
}

export async function signOutUser() {
  return signOut(auth);
}

function trimString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLen);
}

function sanitizeStringMap(
  record: Record<string, string> | undefined,
  maxEntries: number,
  maxKeyLen: number,
  maxValLen: number
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!record || typeof record !== 'object') return out;
  for (const [k, v] of Object.entries(record)) {
    if (Object.keys(out).length >= maxEntries) break;
    const cleanKey = k.trim().slice(0, maxKeyLen);
    if (!cleanKey) continue;
    out[cleanKey] = typeof v === 'string' ? v.slice(0, maxValLen) : String(v ?? '').slice(0, maxValLen);
  }
  return out;
}

export function buildFirestoreReportPayload(userId: string, data: SeoData) {
  const breakdown = analyzeSeoScore(data);

  return {
    userId: trimString(userId, 128),
    url: trimString(data.url, 2048, 'https://unknown'),
    finalUrl: trimString(data.finalUrl || data.url, 2048, 'https://unknown'),
    httpStatus: Math.max(0, Math.min(999, Math.round(data.httpStatus || 200))),
    responseTimeMs: Math.max(0, Math.min(600000, Math.round(data.responseTimeMs || 0))),
    htmlSizeBytes: Math.max(0, Math.min(50000000, Math.round(data.htmlSizeBytes || 0))),
    redirectCount: Math.max(0, Math.min(20, Math.round(data.redirectCount || 0))),
    isHttps: Boolean(data.isHttps),
    title: trimString(data.title, 1000, 'Missing'),
    description: trimString(data.description, 2000, 'Missing'),
    canonical: trimString(data.canonical, 2048, 'Missing'),
    robotsTag: trimString(data.robotsTag, 500, 'Missing'),
    xRobotsTag: trimString(data.xRobotsTag, 500, 'Missing'),
    isIndexable: Boolean(data.isIndexable),
    headings: (data.headings || []).slice(0, 100).map((h) => ({
      level: trimString(h.level, 10, 'h2'),
      text: trimString(h.text, 220),
    })),
    headingCounts: {
      h1: Math.max(0, Math.round(data.headingCounts?.h1 || 0)),
      h2: Math.max(0, Math.round(data.headingCounts?.h2 || 0)),
      h3: Math.max(0, Math.round(data.headingCounts?.h3 || 0)),
      h4: Math.max(0, Math.round(data.headingCounts?.h4 || 0)),
      h5: Math.max(0, Math.round(data.headingCounts?.h5 || 0)),
      h6: Math.max(0, Math.round(data.headingCounts?.h6 || 0)),
    },
    links: {
      total: Math.max(0, Math.round(data.links?.total || 0)),
      internal: Math.max(0, Math.round(data.links?.internal || 0)),
      external: Math.max(0, Math.round(data.links?.external || 0)),
      nofollow: Math.max(0, Math.round(data.links?.nofollow || 0)),
      emptyAnchor: Math.max(0, Math.round(data.links?.emptyAnchor || 0)),
      items: (data.links?.items || []).slice(0, 60).map((item) => ({
        href: trimString(item.href, 500),
        text: trimString(item.text, 140),
        type: item.type === 'external' ? 'external' : 'internal',
        nofollow: Boolean(item.nofollow),
        target: trimString(item.target, 20),
      })),
    },
    images: {
      total: Math.max(0, Math.round(data.images?.total || 0)),
      missingAlt: Math.max(0, Math.round(data.images?.missingAlt || 0)),
      emptyAlt: Math.max(0, Math.round(data.images?.emptyAlt || 0)),
      missingDimensions: Math.max(0, Math.round(data.images?.missingDimensions || 0)),
      lazyLoaded: Math.max(0, Math.round(data.images?.lazyLoaded || 0)),
      items: (data.images?.items || []).slice(0, 50).map((img) => ({
        src: trimString(img.src, 400),
        alt: trimString(img.alt, 180),
        hasAlt: Boolean(img.hasAlt),
        hasDimensions: Boolean(img.hasDimensions),
        loading: trimString(img.loading, 20, 'eager'),
      })),
    },
    content: {
      wordCount: Math.max(0, Math.round(data.content?.wordCount || 0)),
      readingTimeMin: Math.max(0, Math.round(data.content?.readingTimeMin || 0)),
      textHtmlRatio: Math.max(0, Math.min(100, Number(data.content?.textHtmlRatio || 0))),
      topKeywords: (data.content?.topKeywords || []).slice(0, 15).map((kw) => ({
        word: trimString(kw.word, 40),
        count: Math.max(0, Math.round(kw.count || 0)),
        density: Math.max(0, Math.min(100, Number(kw.density || 0))),
      })),
    },
    schema: (data.schemaSummaries || []).slice(0, 20).map((s) => ({
      type: trimString(s.type, 80),
      name: trimString(s.name, 140),
    })),
    schemaTypes: (data.schemaTypes || []).slice(0, 30).map((t) => trimString(t, 80)),
    schemaCount: Math.max(0, Math.min(500, Math.round(data.schemaCount || 0))),
    schemaErrors: Math.max(0, Math.min(500, Math.round(data.schemaErrors || 0))),
    social: {
      og: sanitizeStringMap(data.social?.og, 20, 60, 500),
      twitter: sanitizeStringMap(data.social?.twitter, 20, 60, 500),
    },
    advanced: {
      lang: trimString(data.advanced?.lang, 100, 'Missing'),
      charset: trimString(data.advanced?.charset, 120, 'Missing'),
      viewport: trimString(data.advanced?.viewport, 300, 'Missing'),
      favicon: trimString(data.advanced?.favicon, 500, 'Missing'),
      themeColor: trimString(data.advanced?.themeColor, 100, 'Missing'),
      hreflangCount: Math.max(0, Math.round(data.advanced?.hreflangCount || 0)),
      hasRobotsTxt: typeof data.advanced?.hasRobotsTxt === 'boolean' ? data.advanced.hasRobotsTxt : null,
      hasSitemapXml: typeof data.advanced?.hasSitemapXml === 'boolean' ? data.advanced.hasSitemapXml : null,
    },
    isSPA: Boolean(data.isSPA),
    score: Math.max(0, Math.min(100, Math.round(breakdown.total))),
    createdAt: serverTimestamp(),
  };
}

export async function recordUserLeadActivity(user: User, auditedUrl?: string): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = trimString(user.displayName || '', 160);
  const cleanUrl = trimString(auditedUrl || '', 2048);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        uid: trimString(user.uid, 128),
        email: trimString(user.email, 320),
        displayName,
        auditCount: cleanUrl ? 1 : 0,
        lastAuditedUrl: cleanUrl,
        createdAt: serverTimestamp(),
        lastAuditAt: serverTimestamp(),
      });
    } else if (cleanUrl) {
      await updateDoc(ref, {
        displayName,
        auditCount: increment(1),
        lastAuditedUrl: cleanUrl,
        lastAuditAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllUserLeads(): Promise<UserLead[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(200));
    const snapshot = await getDocs(q);
    const leads: UserLead[] = [];
    snapshot.forEach((docSnap) => {
      const raw = docSnap.data() as Record<string, unknown>;
      const toMs = (val: unknown) =>
        val instanceof Timestamp ? val.toMillis() : typeof val === 'number' ? val : Date.now();
      leads.push({
        uid: typeof raw.uid === 'string' ? raw.uid : docSnap.id,
        email: typeof raw.email === 'string' ? raw.email : '',
        displayName: typeof raw.displayName === 'string' ? raw.displayName : '',
        auditCount: typeof raw.auditCount === 'number' ? raw.auditCount : 0,
        lastAuditedUrl: typeof raw.lastAuditedUrl === 'string' ? raw.lastAuditedUrl : '',
        createdAt: toMs(raw.createdAt),
        lastAuditAt: toMs(raw.lastAuditAt),
      });
    });
    leads.sort((a, b) => b.lastAuditAt - a.lastAuditAt);
    return leads;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserReports(userId: string): Promise<SeoReport[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(50));
    const snapshot = await getDocs(q);
    const reports: SeoReport[] = [];

    snapshot.forEach((docSnap) => {
      const raw = docSnap.data() as Record<string, unknown>;
      const url = typeof raw.url === 'string' ? raw.url : '';
      if (!url) return;

      const normalized = normalizeSeoData(raw as Partial<SeoData> & { url: string });
      let createdAtMs = Date.now();
      if (raw.createdAt instanceof Timestamp) {
        createdAtMs = raw.createdAt.toMillis();
      } else if (typeof raw.createdAt === 'number') {
        createdAtMs = raw.createdAt;
      }

      const computedScore =
        typeof raw.score === 'number' ? raw.score : analyzeSeoScore(normalized).total;

      reports.push({
        ...normalized,
        id: docSnap.id,
        userId: typeof raw.userId === 'string' ? raw.userId : userId,
        score: computedScore,
        createdAt: createdAtMs,
      });
    });

    reports.sort((a, b) => b.createdAt - a.createdAt);
    return reports;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserReport(userId: string, data: SeoData): Promise<string> {
  const reportId = crypto.randomUUID();
  const path = `reports/${reportId}`;
  try {
    const payload = buildFirestoreReportPayload(userId, data);
    await setDoc(doc(db, 'reports', reportId), payload);
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserReport(reportId: string): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await deleteDoc(doc(db, 'reports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
