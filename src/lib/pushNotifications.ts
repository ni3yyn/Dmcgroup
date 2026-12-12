const WEB_PUSH_PUBLIC_KEY = String(import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY || "").trim();

export function supportsBrowserPush() {
  return typeof window !== "undefined"
    && "serviceWorker" in navigator
    && "PushManager" in window
    && "Notification" in window;
}

export async function hasActiveBrowserPushSubscription() {
  if (!supportsBrowserPush() || Notification.permission !== "granted") return false;
  const registration = await navigator.serviceWorker.getRegistration("/");
  if (!registration) return false;
  return Boolean(await registration.pushManager.getSubscription());
}

export async function restoreBrowserPushSubscription(getAuthToken: () => Promise<string>) {
  if (!supportsBrowserPush() || Notification.permission !== "granted" || !WEB_PUSH_PUBLIC_KEY) return false;
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return false;
  const token = await getAuthToken();
  await pushApiRequest(token, "POST", { subscription: subscription.toJSON() });
  return true;
}

function decodeApplicationServerKey(value: string): Uint8Array {
  const padded = value + "=".repeat((4 - value.length % 4) % 4);
  const binary = window.atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function pushApiRequest(token: string, method: "POST" | "DELETE", body: Record<string, unknown>) {
  const response = await fetch("https://mail-api.dmcgroupe.com/api/push/subscriptions", {
    method,
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof result.error === "string" ? result.error : "تعذر تحديث إعدادات الإشعارات.");
  }
  return result;
}

export async function enableBrowserPushNotifications(getAuthToken: () => Promise<string>) {
  if (!supportsBrowserPush()) {
    throw new Error("هذا المتصفح لا يدعم إشعارات الويب في الخلفية.");
  }
  if (!WEB_PUSH_PUBLIC_KEY) {
    throw new Error("لم يُضف المفتاح العام للإشعارات إلى إعدادات الموقع بعد.");
  }

  const permission = Notification.permission === "granted"
    ? "granted"
    : await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("لم يتم السماح بالإشعارات. اسمح بها من إعدادات الموقع في المتصفح ثم حاول مجدداً.");
  }

  const registration = await navigator.serviceWorker.register("/dmc-push-sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeApplicationServerKey(WEB_PUSH_PUBLIC_KEY) as unknown as BufferSource,
    });
  }

  const token = await getAuthToken();
  try {
    await pushApiRequest(token, "POST", { subscription: subscription.toJSON() });
  } catch (error) {
    // Keep the local browser subscription so the user can retry server registration.
    throw error;
  }
  return true;
}

export async function disableBrowserPushNotifications(token: string) {
  if (!supportsBrowserPush()) return false;
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return false;

  await pushApiRequest(token, "DELETE", { endpoint: subscription.endpoint });
  await subscription.unsubscribe();
  return true;
}
