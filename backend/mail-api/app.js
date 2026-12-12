import express from "express";
import { randomUUID } from "node:crypto";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue, FieldPath } from "firebase-admin/firestore";
import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import MailComposer from "nodemailer/lib/mail-composer/index.js";
import addressParser from "nodemailer/lib/addressparser/index.js";
import { simpleParser } from "mailparser";
import { isWebPushConfigured, saveAdminPushSubscription, removeAdminPushSubscription, sendPushNotificationToAdmins } from "./push.js";

const required = ["APP_ORIGIN","FIREBASE_SERVICE_ACCOUNT_JSON","MAIL_HOST","MAIL_USER","MAIL_PASSWORD","SMTP_HOST"];
for (const key of required) if (!process.env[key]) throw new Error("Missing environment variable: " + key);
if (!getApps().length) initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) });
const adminDb = getFirestore();

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin(origin, cb) {
  if (!origin || origin === process.env.APP_ORIGIN || origin === "https://www.dmcgroupe.com") return cb(null, true);
  return cb(new Error("Origin not allowed"));
}, methods:["GET","POST","PATCH","DELETE","OPTIONS"], allowedHeaders:["Authorization","Content-Type"] }));
app.use(express.json({limit:"256kb"}));
app.use((req,res,next)=>{req.requestId=randomUUID();res.setHeader("X-Request-Id",req.requestId);next();});
app.use(rateLimit({windowMs:60000,limit:90,standardHeaders:"draft-8",legacyHeaders:false}));

function authenticate(req,res,next) {
  const token = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || "")?.[1];
  if (!token) return res.status(401).json({error:"Authentication required"});
  getAuth().verifyIdToken(token,true).then(user => {req.user=user;next();}).catch(()=>res.status(401).json({error:"Invalid or expired session"}));
}
app.get("/health",(_req,res)=>res.json({ok:true,service:"dmc-mail-api"}));
app.use("/api",authenticate);

app.post("/api/push/subscriptions",async(req,res,next)=>{
 try{
  if(!isWebPushConfigured())return res.status(503).json({error:"Web Push VAPID keys are not configured on the server."});
  const result=await saveAdminPushSubscription(adminDb,req.user.uid,req.body?.subscription,req.headers["user-agent"]);
  res.setHeader("Cache-Control","no-store");
  res.status(201).json(result);
 }catch(error){
  if(/push subscription|push endpoint|subscription keys/i.test(String(error?.message||"")))return res.status(400).json({error:error.message});
  next(error);
 }
});
app.delete("/api/push/subscriptions",async(req,res,next)=>{
 try{
  const result=await removeAdminPushSubscription(adminDb,req.user.uid,req.body?.endpoint);
  res.setHeader("Cache-Control","no-store");
  res.json(result);
 }catch(error){
  if(/push endpoint|belongs to another account/i.test(String(error?.message||"")))return res.status(400).json({error:error.message});
  next(error);
 }
});


const imapOptions = () => ({host:process.env.MAIL_HOST,port:Number(process.env.MAIL_PORT||993),secure:true,auth:{user:process.env.MAIL_USER,pass:process.env.MAIL_PASSWORD},logger:false,socketTimeout:20000});
async function mailbox(fn) {
  const client=new ImapFlow(imapOptions()); await client.connect();
  try{return await fn(client);}finally{await client.logout().catch(()=>{});}
}
const formatAddress = a => a?.value?.map(x=>x.name?x.name+" <"+x.address+">":x.address).join(", ")||"";
const summary = m => ({uid:m.uid,subject:m.envelope?.subject||"(بدون موضوع)",from:m.envelope?.from?.map(x=>x.name?x.name+" <"+x.address+">":x.address).join(", ")||"",to:m.envelope?.to?.map(x=>x.address).join(", ")||"",date:m.envelope?.date||m.internalDate||null,seen:m.flags?.has("\\Seen")||false});

app.get("/api/diagnostics",async(req,res,next)=>{
 req.mailStage="imap_connect_and_list";
 try{const folders=await mailbox(async c=>(await c.list()).map(f=>({path:f.path,specialUse:f.specialUse||null})));
 req.mailStage="smtp_verify";const smtpResult=await smtp.verify();
 res.json({ok:true,imap:{ok:true,folderCount:folders.length},smtp:{ok:Boolean(smtpResult)}});
 }catch(e){next(e);}
});
app.get("/api/folders",async(req,res,next)=>{try{req.mailStage="imap_connect_and_list";const folders=await mailbox(async c=>(await c.list()).map(f=>({path:f.path,name:f.name,specialUse:f.specialUse||null})));res.json({folders});}catch(e){next(e);}});
app.get("/api/messages",async(req,res,next)=>{try{req.mailStage="imap_list_messages";
 const folder=String(req.query.folder||"INBOX").slice(0,200),q=String(req.query.q||"").trim().slice(0,160);
 const messages=await mailbox(async c=>{const lock=await c.getMailboxLock(folder);try{
  if(c.mailbox.exists===0)return[];
  const uids=q
   ? await c.search({or:[{subject:q},{from:q},{to:q},{body:q}]},{uid:true})
   : await c.search({all:true},{uid:true});
  // ImapFlow returns false when the server rejects SEARCH. Never disguise that as an empty inbox.
  if(uids===false)throw Object.assign(new Error("IMAP server rejected message search"),{code:"IMAP_SEARCH_FAILED"});
  if(!Array.isArray(uids))throw Object.assign(new Error("IMAP search returned no usable result"),{code:"IMAP_SEARCH_EMPTY_RESULT"});
  const recentUids=uids.slice(-60);
  if(!recentUids.length)return[];
  const fetched=await c.fetchAll(recentUids,{envelope:true,flags:true,internalDate:true},{uid:true});
  return fetched.map(summary).sort((a,b)=>b.uid-a.uid);
 }finally{lock.release();}});
 res.json({messages});
}catch(e){next(e);}});
app.get("/api/messages/:uid",async(req,res,next)=>{try{req.mailStage="imap_fetch_message";
 const uid=Number(req.params.uid);if(!Number.isSafeInteger(uid)||uid<1)return res.status(400).json({error:"Invalid message id"});
 const folder=String(req.query.folder||"INBOX").slice(0,200);
 const message=await mailbox(async c=>{const lock=await c.getMailboxLock(folder);try{
  const m=await c.fetchOne(uid,{uid:true,envelope:true,flags:true,internalDate:true,source:true},{uid:true});if(!m)return null;
  const parsed=await simpleParser(m.source);
  return {...summary(m),from:formatAddress(parsed.from),to:formatAddress(parsed.to),cc:formatAddress(parsed.cc),text:(parsed.text||"").slice(0,100000)};
 }finally{lock.release();}});
 if(!message)return res.status(404).json({error:"Message not found"});res.json({message});
}catch(e){next(e);}});
app.patch("/api/messages/:uid/read",async(req,res,next)=>{try{req.mailStage="imap_update_read_state";
 const uid=Number(req.params.uid);if(!Number.isSafeInteger(uid)||uid<1)return res.status(400).json({error:"Invalid message id"});
 await mailbox(async c=>{const lock=await c.getMailboxLock(String(req.body.folder||"INBOX").slice(0,200));try{
  if(req.body.seen===false)await c.messageFlagsRemove(uid,["\\Seen"],{uid:true});else await c.messageFlagsAdd(uid,["\\Seen"],{uid:true});
 }finally{lock.release();}});res.json({ok:true});
}catch(e){next(e);}});
app.delete("/api/messages/:uid",async(req,res,next)=>{try{req.mailStage="imap_delete_message";
 const uid=Number(req.params.uid);if(!Number.isSafeInteger(uid)||uid<1)return res.status(400).json({error:"Invalid message id"});
 await mailbox(async c=>{const lock=await c.getMailboxLock(String(req.body?.folder||"INBOX").slice(0,200));try{await c.messageDelete(uid,{uid:true});}finally{lock.release();}});
 res.json({ok:true});
}catch(e){next(e);}});
const smtp=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||465),secure:true,auth:{user:process.env.MAIL_USER,pass:process.env.MAIL_PASSWORD},tls:{minVersion:"TLSv1.2"}});
app.post("/api/send",async(req,res,next)=>{try{req.mailStage="smtp_send_message";
 const {to,cc,subject,text}=req.body||{};
 if(typeof to!=="string"||!to.trim()||to.length>2000||typeof subject!=="string"||subject.length>998||typeof text!=="string"||!text.trim()||text.length>100000)return res.status(400).json({error:"تحقق من المستلم والموضوع ومحتوى الرسالة."});
 const mailOptions={from:{name:process.env.MAIL_FROM_NAME||"DMC GROUP",address:process.env.MAIL_USER},to,cc:typeof cc==="string"?cc.slice(0,2000):undefined,subject:subject.trim(),text};
 const raw=await new MailComposer(mailOptions).compile().build();
 const recipients=[...addressParser(to),...(typeof cc==="string"?addressParser(cc):[])].map(x=>x.address).filter(Boolean);
 const info=await smtp.sendMail({raw,envelope:{from:process.env.MAIL_USER,to:recipients}});
 let savedToSent=false;
 try{
  req.mailStage="imap_save_sent_message";
  await mailbox(async c=>{
   const folders=await c.list();
   const sent=folders.find(f=>f.specialUse==="\\Sent")||folders.find(f=>/^(sent|sent items|sent messages|inbox\.sent)$/i.test(f.path));
   if(!sent)throw new Error("Could not locate the IMAP Sent folder");
   await c.append(sent.path,raw,["\\Seen"]);
  });
  savedToSent=true;
 }catch(saveError){
  console.error("[dmc-mail-api:sent-copy] "+JSON.stringify({messageId:info.messageId,message:saveError?.message||"Sent copy could not be saved"}));
 }
 res.json({ok:true,messageId:info.messageId,savedToSent});
}catch(e){next(e);}});

function escapeHtml(value) {
 return String(value).replace(/[&<>"']/g, character => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 })[character]);
}
function enquiryConfirmationContent(name, locale) {
 const isArabic = locale === "ar";
 const safeName = escapeHtml(name);
 const direction = isArabic ? "rtl" : "ltr";
 const subject = isArabic
  ? "تم استلام طلبك | DMC GROUP"
  : "Nous avons bien reçu votre demande | DMC GROUP";
 const text = isArabic
  ? "السلام عليكم " + name + "،\n\nنؤكد لك استلام طلبك بنجاح. سيقوم فريق DMC GROUP بمراجعته والتواصل معك قريبًا لمناقشة التفاصيل والخطوات المناسبة.\n\nلا حاجة إلى إرسال الطلب مرة أخرى.\n\nمع خالص التحية،\nفريق DMC GROUP\ncontact@dmcgroupe.com"
  : "Assalamu alaykum " + name + ",\n\nNous vous confirmons la bonne réception de votre demande. L’équipe DMC GROUP va l’examiner et vous contactera prochainement afin d’échanger sur les détails et les prochaines étapes.\n\nVous n’avez pas besoin de soumettre une nouvelle demande.\n\nBien cordialement,\nL’équipe DMC GROUP\ncontact@dmcgroupe.com";
 const heading = isArabic ? "تم استلام طلبك بنجاح" : "Votre demande a bien été reçue";
 const greeting = isArabic ? "السلام عليكم " + safeName + "،" : "Assalamu alaykum " + safeName + ",";
 const paragraph = isArabic
  ? "وصل طلبك إلى فريق DMC GROUP. سنراجعه ونتواصل معك قريبًا لمناقشة التفاصيل والخطوات المناسبة."
  : "Votre demande a bien été transmise à l’équipe DMC GROUP. Nous l’examinerons et vous contacterons prochainement pour échanger sur les détails et les prochaines étapes.";
 const note = isArabic ? "لا حاجة إلى إرسال الطلب مرة أخرى." : "Vous n’avez pas besoin de soumettre une nouvelle demande.";
 const signoff = isArabic ? "مع خالص التحية،<br>فريق DMC GROUP" : "Bien cordialement,<br>L’équipe DMC GROUP";
 const align = isArabic ? "right" : "left";
 const logoUrl = "https://dmcgroupe.com/assets/dmc-logo-horizontal-navy.svg";
 const atmosphereMarkUrl = "https://dmcgroupe.com/assets/dmc-logo-mark-atmosphere-gold.svg";
 const preheader = isArabic
  ? "تم استلام طلبك بنجاح. سنتواصل معك قريبًا."
  : "Votre demande a bien été reçue. Nous vous contacterons prochainement.";
 const atmosphereMarks = Array.from({ length: 7 }, () =>
  '<td align="center" valign="middle" style="padding:0 9px;"><img src="' + atmosphereMarkUrl + '" width="25" height="23" alt="" style="display:block;width:25px;height:23px;border:0;opacity:.34;" /></td>'
 ).join("");
 const html =
  '<!doctype html>' +
  '<html lang="' + locale + '" dir="' + direction + '">' +
  '<head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>' + subject + '</title></head>' +
  '<body style="margin:0;padding:0;background:#f2f3f4;font-family:Arial,Tahoma,sans-serif;color:#263446;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">' +
  '<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">' + preheader + '</div>' +
  '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;background:#f2f3f4;">' +
  '<tr><td align="center" style="padding:34px 14px 38px;">' +
  '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;max-width:620px;border-collapse:collapse;background:#ffffff;">' +
  '<tr><td style="height:5px;background:#b68e61;font-size:0;line-height:0;">&nbsp;</td></tr>' +
  '<tr><td align="center" style="padding:27px 28px 25px;background:#ffffff;">' +
  '<img src="' + logoUrl + '" width="178" alt="DMC GROUP" style="display:block;width:178px;max-width:72%;height:auto;margin:0 auto;border:0;outline:none;text-decoration:none;" />' +
  '</td></tr>' +
  '<tr><td style="height:1px;background:#ece8e1;font-size:0;line-height:0;">&nbsp;</td></tr>' +
  '<tr><td align="' + align + '" dir="' + direction + '" style="padding:39px 42px 12px;text-align:' + align + ';direction:' + direction + ';">' +
  '<p style="margin:0 0 13px;color:#a47d49;font-size:11px;line-height:1.6;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;">' + (isArabic ? "تأكيد الاستلام" : "CONFIRMATION DE RÉCEPTION") + '</p>' +
  '<h1 style="margin:0 0 23px;color:#1b3047;font-size:27px;line-height:1.5;font-weight:700;">' + heading + '</h1>' +
  '<div style="width:48px;height:2px;margin:0 0 25px;background:#b68e61;font-size:0;line-height:0;">&nbsp;</div>' +
  '<p style="margin:0 0 15px;color:#263446;font-size:17px;line-height:1.9;font-weight:600;">' + greeting + '</p>' +
  '<p style="margin:0 0 22px;color:#4b5868;font-size:16px;line-height:2;">' + paragraph + '</p>' +
  '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;margin:0 0 27px;background:#f8f6f1;">' +
  '<tr><td style="padding:15px 18px;border-' + (isArabic ? "right" : "left") + ':3px solid #b68e61;color:#687281;font-size:14px;line-height:1.85;text-align:' + align + ';">' + note + '</td></tr>' +
  '</table>' +
  '<p style="margin:0 0 30px;color:#465365;font-size:15px;line-height:1.9;">' + signoff + '</p>' +
  '</td></tr>' +
  '<tr><td style="padding:0 24px 0;background:#fbfaf7;">' +
  '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;border-collapse:collapse;"><tr>' + atmosphereMarks + '</tr></table>' +
  '</td></tr>' +
  '<tr><td align="center" style="padding:15px 22px 22px;background:#fbfaf7;color:#7a8490;font-size:12px;line-height:1.8;text-align:center;">' +
  '<span style="color:#1b3047;font-weight:700;letter-spacing:1px;">DMC GROUP</span><br />' +
  '<a href="mailto:contact@dmcgroupe.com" style="color:#7a8490;text-decoration:none;">contact@dmcgroupe.com</a>' +
  '</td></tr>' +
  '<tr><td style="height:4px;background:#1b3047;font-size:0;line-height:0;">&nbsp;</td></tr>' +
  '</table>' +
  '</td></tr></table>' +
  '</body></html>';
 return { subject, text, html };
}

const enquiryConfirmationLimiter = rateLimit({
 windowMs: 15 * 60 * 1000,
 limit: 5,
 standardHeaders: "draft-8",
 legacyHeaders: false,
 message: { error: "تم تجاوز عدد المحاولات. يرجى المحاولة لاحقًا." }
});


async function syncEnquiryToGoogleSheet(enquiryRef, enquiryId) {
 const endpoint = String(process.env.GOOGLE_SHEETS_WEB_APP_URL || "").trim();
 const secret = String(process.env.GOOGLE_SHEETS_SYNC_SECRET || "");
 if (!endpoint && !secret) return { state: "disabled" };
 if (!endpoint || !secret) throw new Error("Google Sheets sync configuration is incomplete.");

 const parsedEndpoint = new URL(endpoint);
 if (parsedEndpoint.protocol !== "https:" || parsedEndpoint.hostname !== "script.google.com") {
  throw new Error("Google Sheets sync URL must be an HTTPS Google Apps Script web-app URL.");
 }

 const claim = await adminDb.runTransaction(async transaction => {
  const snapshot = await transaction.get(enquiryRef);
  if (!snapshot.exists) return { state: "missing" };
  const data = snapshot.data() || {};
  if (data.source !== "website") return { state: "invalid" };
  if (data.googleSheetsSyncStatus === "synced") return { state: "synced" };

  const lastAttempt = data.googleSheetsSyncAttemptedAt?.toMillis?.() || 0;
  if (data.googleSheetsSyncStatus === "syncing" && Date.now() - lastAttempt < 5 * 60 * 1000) {
   return { state: "syncing" };
  }

  transaction.update(enquiryRef, {
   googleSheetsSyncStatus: "syncing",
   googleSheetsSyncAttemptedAt: FieldValue.serverTimestamp(),
   googleSheetsSyncAttempts: FieldValue.increment(1)
  });

  const asText = (value, maxLength) => typeof value === "string" ? value.trim().slice(0, maxLength) : "";
  return {
   state: "claimed",
   row: {
    enquiryId,
    createdAt: data.createdAt?.toDate?.()?.toISOString?.() || "",
    name: asText(data.name, 100),
    company: asText(data.company, 120),
    phone: asText(data.phone, 24),
    email: asText(data.email, 160).toLowerCase(),
    service: asText(data.service, 60),
    location: asText(data.location, 180),
    details: asText(data.details, 2000),
    locale: data.locale === "ar" || data.locale === "fr" ? data.locale : "",
    status: asText(data.status, 40),
    attachments: Array.isArray(data.attachments)
     ? data.attachments.filter(value => typeof value === "string").slice(0, 3)
     : []
   }
  };
 });

 if (claim.state !== "claimed") return claim;

 try {
  const response = await fetch(endpoint, {
   method: "POST",
   headers: { "Content-Type": "application/json" },
   body: JSON.stringify({ secret, ...claim.row }),
   cache: "no-store",
   signal: AbortSignal.timeout(20000)
  });
  const responseText = await response.text();
  let result;
  try { result = JSON.parse(responseText); }
  catch { throw new Error("Google Sheets returned a non-JSON response (HTTP " + response.status + ")."); }
  if (!response.ok || result?.ok !== true) {
   throw new Error(String(result?.error || "Google Sheets rejected the enquiry sync.").slice(0, 300));
  }

  await enquiryRef.set({
   googleSheetsSyncStatus: "synced",
   googleSheetsSyncedAt: FieldValue.serverTimestamp(),
   googleSheetsSyncRow: Number.isSafeInteger(result.rowNumber) ? result.rowNumber : null,
   googleSheetsSyncFailureCode: FieldValue.delete()
  }, { merge: true });
  return { state: "synced", rowNumber: result.rowNumber || null };
 } catch (error) {
  await enquiryRef.set({
   googleSheetsSyncStatus: "failed",
   googleSheetsSyncFailedAt: FieldValue.serverTimestamp(),
   googleSheetsSyncFailureCode: String(error?.message || "GOOGLE_SHEETS_SYNC_FAILED").slice(0, 120)
  }, { merge: true }).catch(markError => {
   console.error("[dmc-mail-api:google-sheets-status] " + JSON.stringify({
    message: markError?.message || "Could not update Google Sheets sync status"
   }));
  });
  throw error;
 }
}


app.post("/api/google-sheets/sync-all", async (req,res,next) => {
 try {
  const endpoint = String(process.env.GOOGLE_SHEETS_WEB_APP_URL || "").trim();
  const secret = String(process.env.GOOGLE_SHEETS_SYNC_SECRET || "");
  if (!endpoint || !secret) return res.status(503).json({ error: "Google Sheets sync is not configured." });
  const parsedEndpoint = new URL(endpoint);
  if (parsedEndpoint.protocol !== "https:" || parsedEndpoint.hostname !== "script.google.com") {
   return res.status(503).json({ error: "Google Sheets sync URL is invalid." });
  }

  let cursor = null;
  let total = 0;
  let inserted = 0;
  let updated = 0;
  let unchanged = 0;
  let batch = [];
  const sendBatch = async () => {
   if (!batch.length) return;
   const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "syncBatch", secret, enquiries: batch }),
    cache: "no-store",
    signal: AbortSignal.timeout(45000)
   });
   const responseText = await response.text();
   let result;
   try { result = JSON.parse(responseText); }
   catch { throw new Error("Google Sheets returned a non-JSON response (HTTP " + response.status + ")."); }
   if (!response.ok || result?.ok !== true) {
    throw new Error(String(result?.error || "Google Sheets rejected the historical sync.").slice(0, 300));
   }
   inserted += Number(result.inserted || 0);
   updated += Number(result.updated || 0);
   unchanged += Number(result.unchanged || 0);
   batch = [];
  };

  do {
   let request = adminDb.collection("enquiries").orderBy(FieldPath.documentId()).limit(100);
   if (cursor) request = request.startAfter(cursor);
   const snapshot = await request.get();
   if (snapshot.empty) break;
   for (const document of snapshot.docs) {
    cursor = document;
    const data = document.data() || {};
    if (data.source !== "website") continue;
    const asText = (value, maxLength) => typeof value === "string" ? value.trim().slice(0, maxLength) : "";
    batch.push({
     enquiryId: document.id,
     createdAt: data.createdAt?.toDate?.()?.toISOString?.() || "",
     name: asText(data.name, 100),
     company: asText(data.company, 120),
     phone: asText(data.phone, 24),
     email: asText(data.email, 160).toLowerCase(),
     service: asText(data.service, 60),
     location: asText(data.location, 180),
     details: asText(data.details, 2000),
     locale: data.locale === "ar" || data.locale === "fr" ? data.locale : "",
     status: asText(data.status, 40),
     attachments: Array.isArray(data.attachments)
      ? data.attachments.filter(value => typeof value === "string").slice(0, 3)
      : []
    });
    total += 1;
    if (batch.length >= 40) await sendBatch();
   }
   if (snapshot.size < 100) break;
  } while (true);
  await sendBatch();

  console.log("[dmc-mail-api:google-sheets-backfill] " + JSON.stringify({ userId: req.user.uid, total, inserted, updated, unchanged }));
  res.json({ ok: true, total, inserted, updated, unchanged });
 } catch (error) {
  req.mailStage = "google_sheets_full_sync";
  next(error);
 }
});


async function notifyAdminsOfNewEnquiry(enquiryRef,enquiryId) {
 if(!isWebPushConfigured())return {state:"disabled"};
 const claim=await adminDb.runTransaction(async transaction=>{
  const snapshot=await transaction.get(enquiryRef);
  if(!snapshot.exists)return {state:"missing"};
  const data=snapshot.data()||{};
  if(data.source!=="website")return {state:"invalid"};
  if(data.adminPushNotificationStatus==="sent"||data.adminPushNotificationStatus==="no_subscribers"){
   return {state:data.adminPushNotificationStatus};
  }
  const lastAttempt=data.adminPushNotificationAttemptedAt?.toMillis?.()||0;
  if(data.adminPushNotificationStatus==="sending"&&Date.now()-lastAttempt<2*60*1000){
   return {state:"sending"};
  }
  transaction.update(enquiryRef,{
   adminPushNotificationStatus:"sending",
   adminPushNotificationAttemptedAt:FieldValue.serverTimestamp(),
   adminPushNotificationAttempts:FieldValue.increment(1)
  });
  return {state:"claimed"};
 });
 if(claim.state!=="claimed")return claim;

 try{
  const delivery=await sendPushNotificationToAdmins(adminDb,{
   title:"طلب جديد | DMC GROUP",
   body:"وصل طلب جديد عبر الموقع. اضغط لفتح لوحة الإدارة والاطلاع عليه.",
   url:"/admin/enquiries",
   tag:"dmc-enquiry-"+enquiryId
  });
  const state=delivery.sent>0?"sent":delivery.total===0?"no_subscribers":"failed";
  await enquiryRef.set({
   adminPushNotificationStatus:state,
   adminPushNotificationSentAt:delivery.sent>0?FieldValue.serverTimestamp():FieldValue.delete(),
   adminPushNotificationDelivery:delivery
  },{merge:true});
  return {state,...delivery};
 }catch(error){
  await enquiryRef.set({
   adminPushNotificationStatus:"failed",
   adminPushNotificationFailedAt:FieldValue.serverTimestamp(),
   adminPushNotificationFailureCode:String(error?.code||"WEB_PUSH_FAILED").slice(0,80)
  },{merge:true}).catch(()=>{});
  console.error("[dmc-mail-api:web-push] "+JSON.stringify({
   enquiryId,
   message:String(error?.message||"Notification delivery failed").slice(0,240)
  }));
  return {state:"failed"};
 }
}

app.post("/public/enquiry-confirmation", enquiryConfirmationLimiter, async (req,res,next) => {
 let enquiryRef = null;
 try {
  req.mailStage = "enquiry_confirmation_lookup";
  const enquiryId = req.body?.enquiryId;
  if (typeof enquiryId !== "string" || !/^[A-Za-z0-9]{20}$/.test(enquiryId)) {
   return res.status(400).json({ error: "Invalid enquiry reference." });
  }

  enquiryRef = adminDb.collection("enquiries").doc(enquiryId);
  try{
   const pushResult=await notifyAdminsOfNewEnquiry(enquiryRef,enquiryId);
   if(pushResult.state==="sent"){
    console.log("[dmc-mail-api:web-push] "+JSON.stringify({enquiryId,state:"sent",delivered:pushResult.sent,total:pushResult.total}));
   }
  }catch(pushError){
   // Push is a secondary channel; never block enquiry storage or customer confirmation email.
   console.error("[dmc-mail-api:web-push] "+JSON.stringify({
    enquiryId,
    state:"failed",
    message:pushError?.message||"Notification delivery failed"
   }));
  }

  try {
   const syncResult = await syncEnquiryToGoogleSheet(enquiryRef, enquiryId);
   if (syncResult.state === "synced") {
    console.log("[dmc-mail-api:google-sheets] " + JSON.stringify({ enquiryId, state: "synced", rowNumber: syncResult.rowNumber || null }));
   }
  } catch (syncError) {
   // Sheet sync is a secondary destination; never block the saved enquiry or its confirmation email.
   console.error("[dmc-mail-api:google-sheets] " + JSON.stringify({
    enquiryId,
    state: "failed",
    message: syncError?.message || "Google Sheets sync failed"
   }));
  }
  const claim = await adminDb.runTransaction(async transaction => {
   const snapshot = await transaction.get(enquiryRef);
   if (!snapshot.exists) return { state: "missing" };
   const data = snapshot.data() || {};
   if (data.source !== "website") return { state: "invalid" };
   if (data.confirmationEmailSentAt || data.confirmationEmailStatus === "sent") return { state: "sent" };

   const lastAttempt = data.confirmationEmailAttemptedAt?.toMillis?.() || 0;
   if (data.confirmationEmailStatus === "sending" && Date.now() - lastAttempt < 5 * 60 * 1000) {
    return { state: "sending" };
   }

   const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
   const name = typeof data.name === "string" ? data.name.trim().slice(0, 100) : "";
   const locale = data.locale === "ar" || data.locale === "fr" ? data.locale : null;
   if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160 || !name || !locale) {
    return { state: "invalid" };
   }

   transaction.update(enquiryRef, {
    confirmationEmailStatus: "sending",
    confirmationEmailAttemptedAt: FieldValue.serverTimestamp(),
    confirmationEmailAttempts: FieldValue.increment(1)
   });
   return { state: "claimed", email, name, locale };
  });

  if (claim.state === "missing") return res.status(404).json({ error: "Enquiry not found." });
  if (claim.state === "invalid") return res.status(422).json({ error: "Enquiry is not eligible for confirmation." });
  if (claim.state === "sent") return res.json({ ok: true, alreadySent: true });
  if (claim.state === "sending") return res.status(202).json({ ok: true, processing: true });

  try {
   req.mailStage = "smtp_send_enquiry_confirmation";
   const content = enquiryConfirmationContent(claim.name, claim.locale);
   const mailOptions = {
    from: { name: process.env.MAIL_FROM_NAME || "DMC GROUP", address: process.env.MAIL_USER },
    to: claim.email,
    replyTo: process.env.MAIL_USER,
    subject: content.subject,
    text: content.text,
    html: content.html
   };
   const raw = await new MailComposer(mailOptions).compile().build();
   const info = await smtp.sendMail({ raw, envelope: { from: process.env.MAIL_USER, to: [claim.email] } });
   if (!info.accepted?.some(address => String(address).toLowerCase() === claim.email)) {
    throw Object.assign(new Error("SMTP did not accept the confirmation recipient"), { code: "SMTP_RECIPIENT_NOT_ACCEPTED" });
   }

   try {
    req.mailStage = "imap_save_confirmation_copy";
    await mailbox(async client => {
     const folders = await client.list();
     const sent = folders.find(folder => folder.specialUse === "\\Sent")
      || folders.find(folder => /^(sent|sent items|sent messages|inbox\.sent)$/i.test(folder.path));
     if (!sent) throw new Error("Could not locate the IMAP Sent folder");
     await client.append(sent.path, raw, ["\\Seen"]);
    });
   } catch (saveError) {
    console.error("[dmc-mail-api:confirmation-sent-copy] " + JSON.stringify({
     messageId: info.messageId,
     message: saveError?.message || "Sent copy could not be saved"
    }));
   }

   req.mailStage = "firestore_mark_confirmation_sent";
   await enquiryRef.set({
    confirmationEmailStatus: "sent",
    confirmationEmailSentAt: FieldValue.serverTimestamp(),
    confirmationEmailMessageId: info.messageId || null
   }, { merge: true });

   return res.json({ ok: true, messageId: info.messageId || null });
  } catch (sendError) {
   await enquiryRef.set({
    confirmationEmailStatus: "failed",
    confirmationEmailFailedAt: FieldValue.serverTimestamp(),
    confirmationEmailFailureCode: String(sendError?.code || "MAIL_SEND_FAILED").slice(0, 80)
   }, { merge: true }).catch(markError => {
    console.error("[dmc-mail-api:confirmation-status] " + JSON.stringify({ message: markError?.message || "Could not update enquiry status" }));
   });
   throw sendError;
  }
 } catch (error) {
  next(error);
 }
});

app.use((err,req,res,_next)=>{
 const denied=err?.message==="Origin not allowed";
 const details={timestamp:new Date().toISOString(),requestId:req.requestId||null,method:req.method,path:req.path,stage:req.mailStage||"request_pipeline",status:denied?403:502,name:err?.name||"Error",message:err?.message||"Request failed",code:err?.code||null,errno:err?.errno||null,syscall:err?.syscall||null,command:err?.command||null,response:err?.response||null,responseText:err?.responseText||null,serverResponseCode:err?.responseCode||null};
 console.error("[dmc-mail-api:error] "+JSON.stringify(details));
 res.status(denied?403:502).json({error:denied?"Origin not allowed":"تعذر تنفيذ عملية البريد. راجع سجل الخادم باستخدام رقم التشخيص.",code:err?.code||"MAIL_OPERATION_FAILED",referenceId:req.requestId||null,stage:req.mailStage||"request_pipeline"});
});
const port=Number(process.env.PORT||3000);app.listen(port,"0.0.0.0",()=>console.log("DMC mail API listening on "+port));
