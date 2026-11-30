import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import appletFirebaseConfig from '../firebase-applet-config.json';

/**
 * Configuration Firebase :
 * Utilise par défaut firebase-applet-config.json (fonctionne en local, sur AI Studio et sur Vercel)
 * avec possibilité de surcharger via des variables d'environnement VITE_FIREBASE_*.
 */
const firebaseConfig = {
  projectId:
    (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim() ||
    appletFirebaseConfig.projectId,
  appId:
    (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() ||
    appletFirebaseConfig.appId,
  apiKey:
    (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() ||
    appletFirebaseConfig.apiKey,
  authDomain:
    (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() ||
    appletFirebaseConfig.authDomain,
  firestoreDatabaseId:
    (
      import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID as
        | string
        | undefined
    )?.trim() || appletFirebaseConfig.firestoreDatabaseId,
  storageBucket:
    (
      import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined
    )?.trim() || appletFirebaseConfig.storageBucket,
  messagingSenderId:
    (
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined
    )?.trim() || appletFirebaseConfig.messagingSenderId,
};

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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error(
        'Impossible de joindre Firestore (client hors ligne). Vérifiez la configuration Firebase.'
      );
    }
  }
}

void testConnection();
