"use client";

import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { firebaseConfig } from "./config";

// This function is intended to be used by server actions that need a client auth instance
// to perform client-specific operations, like signing in with a password.
export function getClientAuth() {
    if (getApps().length === 0) {
        initializeApp(firebaseConfig);
    }
    return getAuth(getApp());
}
