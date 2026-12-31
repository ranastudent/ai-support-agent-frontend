import { createContext, useContext } from 'react';
import type {
  Account,
  DeleteBusinessInput,
  GoogleJoinInput,
  GoogleLoginInput,
  JoinInput,
  LoginInput,
  SignupInput,
} from '../api/client';

export type AuthState =
  | { phase: 'restoring' | 'unreachable' }
  /** `deleted` is true right after the owner deleted the business. */
  | { phase: 'guest'; deleted?: boolean }
  | { phase: 'loggedIn'; account: Account };

export type Auth = {
  state: AuthState;
  signUp: (input: SignupInput) => Promise<void>;
  logIn: (input: LoginInput) => Promise<void>;
  /** Creates an account when the input has a `businessName`. */
  logInWithGoogle: (input: GoogleLoginInput) => Promise<void>;
  /** Creates a login in the business that sent an invitation. */
  join: (input: JoinInput) => Promise<void>;
  joinWithGoogle: (input: GoogleJoinInput) => Promise<void>;
  /** Connects Google to the account that is logged in. */
  linkGoogle: (credential: string) => Promise<void>;
  logOut: () => Promise<void>;
  /** Deletes the account with everything that belongs to the business. */
  deleteBusiness: (input: DeleteBusinessInput) => Promise<void>;
  /** For a page whose call finds that the login has ended. */
  sessionEnded: () => void;
  /** Tries again to continue an earlier login. */
  restore: () => void;
};

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider around it');
  return auth;
}
