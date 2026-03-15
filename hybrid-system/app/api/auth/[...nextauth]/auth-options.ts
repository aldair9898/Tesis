/**
 * STUB FILE - NextAuth configuration (not actively used)
 * 
 * This file exists for compatibility with user management API routes
 * that reference it, but the system primarily uses Firebase Authentication.
 * 
 * TODO: Migrate user management APIs to use Firebase Admin SDK for auth verification
 */

import { NextAuthOptions } from 'next-auth';

const authOptions: NextAuthOptions = {
  providers: [],
  secret: process.env.NEXTAUTH_SECRET || 'fallback-secret-for-compatibility',
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/signin',
  },
};

export default authOptions;
