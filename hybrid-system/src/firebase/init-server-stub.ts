"use server";

import { initializeApp, getApp, getApps, App as AdminApp, cert } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth, Auth } from 'firebase-admin/auth';
import path from 'path';

// Cached instances to avoid re-initialization on every server action call in the same execution.
let cachedDb: { auth: Auth; firestore: Firestore; } | null = null;

export async function getDb(): Promise<{ auth: Auth; firestore: Firestore; }> {
  // If we've already initialized, return the cached instances.
  if (cachedDb) {
    return cachedDb;
  }

  // Force load .env.local variables. This is a robust way to ensure they are available.
  require('dotenv').config({ path: path.resolve(process.cwd(), '.env.local') });

  const serviceAccount = {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  };

  // Validate that the service account credentials are all present.
  if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
      const errorMessage = "Firebase Admin initialization failed. Crucial environment variables (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are missing or could not be loaded from .env.local.";
      console.error(errorMessage);
      throw new Error(errorMessage);
  }
  
  const adminAppName = 'firebase-admin-app-for-server-actions';
  let app: AdminApp;
  
  // Use getApps() to check if the app is already initialized.
  const existingApp = getApps().find(app => app?.name === adminAppName);

  if (existingApp) {
    app = existingApp;
  } else {
    // Initialize the app if it doesn't exist.
    app = initializeApp({
        credential: cert(serviceAccount)
    }, adminAppName);
  }

  const auth = getAuth(app);
  const firestore = getFirestore(app);

  // Cache the instances for subsequent calls.
  cachedDb = { auth, firestore };
  
  return cachedDb;
}
