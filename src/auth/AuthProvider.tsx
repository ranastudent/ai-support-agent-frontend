import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthContext, type Auth, type AuthState } from './auth-context';
import * as session from './session';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => ({
    phase: session.mayHaveSession() ? 'restoring' : 'guest',
  }));
  const restoring = state.phase === 'restoring';

  useEffect(() => {
    if (!restoring) return;
    let current = true;
    session.restoreSession().then(
      (account) => {
        if (current) setState(account ? { phase: 'loggedIn', account } : { phase: 'guest' });
      },
      () => {
        if (current) setState({ phase: 'unreachable' });
      },
    );
    return () => {
      current = false;
    };
  }, [restoring]);

  useEffect(() => session.onLogoutElsewhere(() => setState({ phase: 'guest' })), []);

  const auth = useMemo<Auth>(
    () => ({
      state,
      signUp: async (input) =>
        setState({ phase: 'loggedIn', account: await session.signUp(input) }),
      logIn: async (input) => setState({ phase: 'loggedIn', account: await session.logIn(input) }),
      logInWithGoogle: async (input) =>
        setState({ phase: 'loggedIn', account: await session.logInWithGoogle(input) }),
      join: async (input) => setState({ phase: 'loggedIn', account: await session.join(input) }),
      joinWithGoogle: async (input) =>
        setState({ phase: 'loggedIn', account: await session.joinWithGoogle(input) }),
      linkGoogle: async (credential) => {
        try {
          setState({ phase: 'loggedIn', account: await session.linkGoogle(credential) });
        } catch (error) {
          if (session.isLoggedOut(error)) setState({ phase: 'guest' });
          throw error;
        }
      },
      logOut: async () => {
        await session.logOut();
        setState({ phase: 'guest' });
      },
      deleteBusiness: async (input) => {
        await session.deleteBusiness(input);
        setState({ phase: 'guest', deleted: true });
      },
      sessionEnded: () => setState({ phase: 'guest' }),
      restore: () => setState({ phase: 'restoring' }),
    }),
    [state],
  );

  return <AuthContext value={auth}>{children}</AuthContext>;
}
