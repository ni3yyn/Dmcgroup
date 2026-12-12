import { createHash } from "node:crypto";
import webpush from "web-push";

const COLLECTION = "adminPushSubscriptions";

function vapidConfiguration() {
  const publicKey = String(process.env.WEB_PUSH_PUBLIC_KEY || "").trim();
  const privateKey = String(process.env.WEB_PUSH_PRIVATE_KEY || "").trim();
  const subject = String(process.env.WEB_PUSH_SUBJECT || "mailto:contact@dmcgroupe.com").trim();
  if (!publicKey || !privateKey || !subject) return null;
  return { publicKey, privateKey, subject };
}

let configuredVapidFingerprint = "";

function ensureWebPushConfigured() {
  const config = vapidConfiguration();
  if (!config) return false;
  const fingerprint = createHash("sha256").update(config.publicKey + ":" + config.privateKey).digest("hex");
  if (fingerprint !== configuredVapidFingerprint) {
    webpush.setVapidDetails(config.subject, config.publicKey, config.privateKey);
    configuredVapidFingerprint = fingerprint;
  }
  return true;
}

export function isWebPushConfigured() {
  try { return ensureWebPushConfigured(); }
  catch { return false; }
}

function normalizeSubscription(input) {
  if (!input || typeof input !== "object") throw new Error("A push subscription is required.");
  const endpoint = typeof input.endpoint === "string" ? input.endpoint.trim() : "";
  let parsed;
  try { parsed = new URL(endpoint); } catch { throw new Error("Invalid push endpoint."); }
  if (parsed.protocol !== "https:" || endpoint.length > 4096) throw new Error("Invalid push endpoint.");
  const p256dh = typeof input.keys?.p256dh === "string" ? input.keys.p256dh : "";
  const auth = typeof input.keys?.auth === "string" ? input.keys.auth : "";
  if (!/^[A-Za-z0-9_-]{40,200}$/.test(p256dh) || !/^[A-Za-z0-9_-]{12,100}$/.test(auth)) {
    throw new Error("Invalid push subscription keys.");
  }
  return {
    endpoint: parsed.toString(),
    expirationTime: Number.isFinite(input.expirationTime) ? input.expirationTime : null,
    keys: { p256dh, auth }
  };
}

function subscriptionDocumentId(endpoint) {
  return createHash("sha256").update(endpoint).digest("hex");
}

export async function saveAdminPushSubscription(db, userId, input, userAgent = "") {
  const subscription = normalizeSubscription(input);
  const ref = db.collection(COLLECTION).doc(subscriptionDocumentId(subscription.endpoint));
  const current = await ref.get();
  await ref.set({
    userId,
    subscription,
    userAgent: String(userAgent || "").slice(0, 300),
    createdAt: current.exists && current.data()?.createdAt ? current.data().createdAt : new Date(),
    updatedAt: new Date()
  }, { merge: true });
  return { ok: true };
}

export async function removeAdminPushSubscription(db, userId, endpointValue) {
  const endpoint = typeof endpointValue === "string" ? endpointValue.trim() : "";
  let parsed;
  try { parsed = new URL(endpoint); } catch { throw new Error("Invalid push endpoint."); }
  if (parsed.protocol !== "https:" || endpoint.length > 4096) throw new Error("Invalid push endpoint.");
  const ref = db.collection(COLLECTION).doc(subscriptionDocumentId(parsed.toString()));
  const snapshot = await ref.get();
  if (!snapshot.exists) return { ok: true, removed: false };
  if (snapshot.data()?.userId !== userId) throw new Error("This push subscription belongs to another account.");
  await ref.delete();
  return { ok: true, removed: true };
}

export async function sendPushNotificationToAdmins(db, payload) {
  if (!ensureWebPushConfigured()) return { configured: false, total: 0, sent: 0, expired: 0, failed: 0 };
  const snapshot = await db.collection(COLLECTION).get();
  const results = await Promise.all(snapshot.docs.map(async document => {
    const subscription = document.data()?.subscription;
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      await document.ref.delete().catch(() => {});
      return "expired";
    }
    try {
      await webpush.sendNotification(subscription, JSON.stringify(payload), { TTL: 3600, urgency: "high" });
      return "sent";
    } catch (error) {
      const statusCode = Number(error?.statusCode || 0);
      if (statusCode === 404 || statusCode === 410) {
        await document.ref.delete().catch(() => {});
        return "expired";
      }
      console.error("[dmc-mail-api:web-push] " + JSON.stringify({
        subscriptionId: document.id,
        statusCode: statusCode || null,
        message: String(error?.message || "Push delivery failed").slice(0, 240)
      }));
      return "failed";
    }
  }));
  return {
    configured: true,
    total: results.length,
    sent: results.filter(result => result === "sent").length,
    expired: results.filter(result => result === "expired").length,
    failed: results.filter(result => result === "failed").length
  };
}
