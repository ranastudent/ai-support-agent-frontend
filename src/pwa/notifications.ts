import { callAwake } from '../auth/session';

/** An iPhone allows notifications only in the installed app. */
export const canNotify = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Without a worker, as in development, `ready` would never resolve. */
async function findSubscription() {
  if (!canNotify()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export const isNotified = async () => (await findSubscription()) !== null;

/** Returns false when the owner does not allow it. */
export async function turnOnNotifications(): Promise<boolean> {
  // Browsers allow the question only right after a click, so it comes first.
  if ((await Notification.requestPermission()) !== 'granted') return false;
  const { publicKey } = await callAwake<{ publicKey: string }>('/notifications');
  const { pushManager } = await navigator.serviceWorker.ready;
  // An old subscription can belong to an earlier key of the server.
  await (await pushManager.getSubscription())?.unsubscribe();
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  try {
    const { endpoint, keys } = subscription.toJSON();
    await callAwake('/notifications', { method: 'POST', body: { endpoint, keys } });
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
  return true;
}

export async function turnOffNotifications(): Promise<void> {
  const subscription = await findSubscription();
  if (!subscription) return;
  const { endpoint } = subscription;
  // First here, so that nothing arrives even when the server does not answer.
  await subscription.unsubscribe();
  await callAwake('/notifications', { method: 'DELETE', body: { endpoint } });
}
