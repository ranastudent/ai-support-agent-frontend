import { createContext, useContext } from 'react';
import type { Account, LoginInput, SignupInput } from '../api/client';

export type AuthState =
  { phase: 'restoring' | 'unreachable' | 'guest' } | { phase: 'loggedIn'; account: Account };

export type Auth = {
  state: AuthState;
  signUp: (input: SignupInput) => Promise<void>;
  logIn: (input: LoginInput) => Promise<void>;
  logOut: () => Promise<void>;
  /** Tries again to continue an earlier login. */
  restore: () => void;
};

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider around it');
  return auth;
}
