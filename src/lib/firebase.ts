import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  doc, 
  getDocFromServer, 
  setDoc, 
  updateDoc,
  getDoc, 
  collection, 
  getDocs, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot 
} from 'firebase/firestore';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signOut, 
  onAuthStateChanged,
  type User 
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { isComplimentaryProEmail } from './billing';

// Initialize Firebase App
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with configured databaseId
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Initialize Firebase Auth & Providers
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Strict Operation Types for Zero-Trust Auditing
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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Connection on Boot
if (typeof window !== 'undefined') {
  (async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.warn('Firebase connection check: Client offline or local network restricted.');
      }
    }
  })();
}

export interface FirestoreUserProfile {
  id: string;
  email: string;
  displayName: string;
  grade?: string;
  avatar?: string;
  preferredSubjects?: string[];
  planTier: string;
  createdAt: string;
  updatedAt?: string;
}

export function sanitizeAvatarValue(raw?: string | null): string {
  const val = (raw || '').trim();
  if (!val) return '🎓';
  if (/^https?:\/\//i.test(val)) {
    return val.length <= 500 && !val.startsWith('http://') ? val : (val.length <= 500 && val.startsWith('https://') ? val : '🎓');
  }
  return val.slice(0, 16);
}

function sanitizeSubjectsList(subjects?: string[]): string[] | undefined {
  if (!Array.isArray(subjects)) return undefined;
  const cleaned = Array.from(
    new Set(
      subjects
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.trim().slice(0, 60))
        .filter(Boolean)
    )
  ).slice(0, 20);
  return cleaned;
}

// Helper: Fetch User Profile from Firestore
export async function getUserProfileFromFirestore(uid: string): Promise<FirestoreUserProfile | null> {
  if (!uid) return null;
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    return snap.exists() ? (snap.data() as FirestoreUserProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }
}

// Helper: Sync User Profile to Firestore
export async function syncUserProfileToFirestore(
  user: User,
  additionalData?: {
    grade?: string;
    studentName?: string;
    avatar?: string;
    preferredSubjects?: string[];
    onlyIfMissing?: boolean;
  }
): Promise<FirestoreUserProfile | null> {
  if (!user || !user.uid) return null;
  const userRef = doc(db, 'users', user.uid);
  const now = new Date().toISOString();

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
  }

  if (!existingSnap.exists()) {
    const cleanName = (additionalData?.studentName || user.displayName || user.email?.split('@')[0] || 'Student').trim().slice(0, 100) || 'Student';
    const cleanGrade = (additionalData?.grade || 'Grade 8').trim().slice(0, 40) || 'Grade 8';
    const cleanAvatar = sanitizeAvatarValue(additionalData?.avatar || user.photoURL || '🎓');
    const cleanSubjects = sanitizeSubjectsList(additionalData?.preferredSubjects);
    // Always self-initialize Firestore user doc as 'starter' to satisfy firestore.rules.
    // Complimentary Pro access for dreamnaisarg@gmail.com is enforced authoritatively by app/server.
    const profile: FirestoreUserProfile = {
      id: user.uid,
      email: (user.email || '').slice(0, 254),
      displayName: cleanName,
      grade: cleanGrade,
      avatar: cleanAvatar,
      ...(cleanSubjects && cleanSubjects.length > 0 ? { preferredSubjects: cleanSubjects } : {}),
      planTier: 'starter',
      createdAt: now,
      updatedAt: now
    };
    try {
      await setDoc(userRef, profile);
      return profile;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
    }
  } else {
    const data = existingSnap.data() as FirestoreUserProfile;
    if (additionalData?.onlyIfMissing) {
      return data;
    }
    const patch: Record<string, unknown> = { updatedAt: now };
    let hasProfileChange = false;

    if (typeof additionalData?.studentName === 'string' && additionalData.studentName.trim()) {
      const nextName = additionalData.studentName.trim().slice(0, 100);
      if (nextName !== data.displayName) {
        patch.displayName = nextName;
        hasProfileChange = true;
      }
    }
    if (typeof additionalData?.grade === 'string' && additionalData.grade.trim()) {
      const nextGrade = additionalData.grade.trim().slice(0, 40);
      if (nextGrade !== data.grade) {
        patch.grade = nextGrade;
        hasProfileChange = true;
      }
    }
    if (typeof additionalData?.avatar === 'string' && additionalData.avatar.trim()) {
      const nextAvatar = sanitizeAvatarValue(additionalData.avatar);
      if (nextAvatar !== data.avatar) {
        patch.avatar = nextAvatar;
        hasProfileChange = true;
      }
    }
    const cleanSubjects = sanitizeSubjectsList(additionalData?.preferredSubjects);
    if (cleanSubjects) {
      const prevSubjects = Array.isArray(data.preferredSubjects) ? data.preferredSubjects : [];
      if (JSON.stringify(cleanSubjects) !== JSON.stringify(prevSubjects)) {
        patch.preferredSubjects = cleanSubjects;
        hasProfileChange = true;
      }
    }

    if (!hasProfileChange) {
      return data;
    }

    try {
      await updateDoc(userRef, patch);
      return { ...data, ...(patch as Partial<FirestoreUserProfile>) };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  }
}

// Helper: Save Bioscience Experiment Record
export interface BioscienceExperimentRecord {
  id: string;
  userId: string;
  title: string;
  category: string;
  structureId: string;
  observations: string;
  quizScore?: number;
  masteryLevel?: string;
  createdAt: string;
}

export async function saveBioscienceExperiment(experiment: Omit<BioscienceExperimentRecord, 'id' | 'userId' | 'createdAt'> & { id?: string }) {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    console.warn('Cannot persist bioscience experiment: user not signed in to Firebase');
    return null;
  }

  const expId = experiment.id || `exp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const docPath = `users/${currentUser.uid}/bioscience_experiments/${expId}`;
  const now = new Date().toISOString();

  const payload: BioscienceExperimentRecord = {
    id: expId,
    userId: currentUser.uid,
    title: experiment.title,
    category: experiment.category,
    structureId: experiment.structureId,
    observations: experiment.observations,
    quizScore: experiment.quizScore || 100,
    masteryLevel: experiment.masteryLevel || 'Proficient',
    createdAt: now
  };

  try {
    await setDoc(doc(db, 'users', currentUser.uid, 'bioscience_experiments', expId), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

// Helper: Fetch Bioscience Experiments
export async function getBioscienceExperiments(userId: string) {
  const path = `users/${userId}/bioscience_experiments`;
  try {
    const q = query(collection(db, 'users', userId, 'bioscience_experiments'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as BioscienceExperimentRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
