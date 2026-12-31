import type { Role } from '../api/client';
import { useAuth } from './auth-context';

/** The API decides. The dashboard only leaves out what it would refuse. */
const ORDER: Role[] = ['staff', 'manager', 'owner'];

export const ROLE_NAMES = {
  staff: 'Support',
  manager: 'Manager',
  owner: 'Owner',
} as const satisfies Record<Role, string>;

export const ROLE_RIGHTS = {
  staff: 'Answers customers, and sees tickets and orders.',
  manager: 'Also changes products, documents, answers and the chat, and reads the reports.',
} as const;

/** Tells whether the person who is logged in has this role or a higher one. */
export function useMay(): (needed: Role) => boolean {
  const { state } = useAuth();
  const role = state.phase === 'loggedIn' ? state.account.user.role : 'staff';
  return (needed) => ORDER.indexOf(role) >= ORDER.indexOf(needed);
}
