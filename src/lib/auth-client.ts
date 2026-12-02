'use client';
import { createAuthClient } from 'better-auth/react';

/** Browser-side sign-in helpers. Same origin as the site, so no base URL is needed. */
export const authClient = createAuthClient();
export const { useSession, signIn, signOut } = authClient;
