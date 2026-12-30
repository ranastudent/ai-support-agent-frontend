import { useCallback } from 'react';
import { useAuth } from './auth-context';
import { isLoggedOut } from './session';

/** Goes to the login page when a call finds that the login has ended. */
export function useGuard() {
  const { sessionEnded } = useAuth();
  return useCallback(
    async <T>(request: Promise<T>): Promise<T> => {
      try {
        return await request;
      } catch (error) {
        if (isLoggedOut(error)) sessionEnded();
        throw error;
      }
    },
    [sessionEnded],
  );
}
