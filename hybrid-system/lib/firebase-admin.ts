/**
 * Firebase Admin SDK initialization for server-side operations
 * Robust singleton pattern with proper error handling
 */

import { initializeApp, getApps, cert, App as AdminApp } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth, Auth } from 'firebase-admin/auth';

// Singleton instances
let firebaseApp: AdminApp | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;
let initError: Error | null = null;

/**
 * Validates and constructs service account from environment variables
 */
function getServiceAccount() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  // Validate all required variables
  const missing = [];
  if (!projectId) missing.push('FIREBASE_PROJECT_ID');
  if (!clientEmail) missing.push('FIREBASE_CLIENT_EMAIL');
  if (!privateKey) missing.push('FIREBASE_PRIVATE_KEY');

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  return {
    type: 'service_account',
    project_id: projectId,
    private_key_id: 'key-id',
    private_key: privateKey!.replace(/\\n/g, '\n'), // Convert escaped newlines to actual newlines
    client_email: clientEmail,
    client_id: '0',
    auth_uri: 'https://accounts.google.com/o/oauth2/auth',
    token_uri: 'https://oauth2.googleapis.com/token',
    auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
    universe_domain: 'googleapis.com',
  };
}

/**
 * Initializes Firebase Admin SDK (singleton pattern)
 * Safe to call multiple times - only initializes once
 */
export function initializeFirebaseAdmin(): void {
  // Already initialized successfully
  if (firebaseApp && cachedDb && cachedAuth) {
    return;
  }

  // Previous initialization failed
  if (initError) {
    throw initError;
  }

  try {
    const serviceAccount = getServiceAccount();
    
    // Check if Firebase is already initialized
    const existingApps = getApps();
    
    if (existingApps.length === 0) {
      // Initialize new app
      firebaseApp = initializeApp({
        credential: cert(serviceAccount as any),
        projectId: serviceAccount.project_id,
      });
      console.log('[Firebase Admin] Initialized new app instance');
    } else {
      // Use existing app (from previous initialization or other sources)
      firebaseApp = existingApps[0];
      console.log('[Firebase Admin] Using existing app instance');
    }

    // Get service instances
    cachedDb = getFirestore(firebaseApp);
    cachedAuth = getAuth(firebaseApp);

    console.log('[Firebase Admin] Successfully initialized Firestore and Auth');
  } catch (error) {
    initError = error instanceof Error ? error : new Error(String(error));
    console.error('[Firebase Admin] Initialization failed:', initError.message);
    throw initError;
  }
}

/**
 * Get Firestore instance (initializes if needed)
 */
export function getDb(): Firestore {
  try {
    initializeFirebaseAdmin();
    if (!cachedDb) {
      throw new Error('Firestore instance not available');
    }
    return cachedDb;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to get Firestore: ${message}`);
  }
}

/**
 * Get Auth instance (initializes if needed)
 */
export function getAdminAuth(): Auth {
  try {
    initializeFirebaseAdmin();
    if (!cachedAuth) {
      throw new Error('Auth instance not available');
    }
    return cachedAuth;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to get Auth: ${message}`);
  }
}

/**
 * Lazy-loaded Firestore instance
 * Uses a Proxy to initialize Firebase only when accessed
 */
export const db: Firestore = new Proxy({} as any, {
  get(_, prop: string | symbol) {
    const instance = getDb();
    return (instance as any)[prop];
  },
  has(_, prop: string | symbol) {
    const instance = getDb();
    return prop in instance;
  },
}) as any;

/**
 * Lazy-loaded Auth instance
 * Uses a Proxy to initialize Firebase only when accessed
 */
export const adminAuth: Auth = new Proxy({} as any, {
  get(_, prop: string | symbol) {
    const instance = getAdminAuth();
    return (instance as any)[prop];
  },
  has(_, prop: string | symbol) {
    const instance = getAdminAuth();
    return prop in instance;
  },
}) as any;
