import express from "express";
import { randomUUID } from "node:crypto";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import MailComposer from "nodemailer/lib/mail-composer/index.js";
import addressParser from "nodemailer/lib/addressparser/index.js";
import { simpleParser } from "mailparser";

const required = ["APP_ORIGIN","FIREBASE_SERVICE_ACCOUNT_JSON","MAIL_HOST","MAIL_USER","MAIL_PASSWORD","SMTP_HOST"];
for (const key of required) if (!process.env[key]) throw new Error("Missing environment variable: " + key);
if (!getApps().length) initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) });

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
app.use((err,req,res,_next)=>{
 const denied=err?.message==="Origin not allowed";
 const details={timestamp:new Date().toISOString(),requestId:req.requestId||null,method:req.method,path:req.path,stage:req.mailStage||"request_pipeline",status:denied?403:502,name:err?.name||"Error",message:err?.message||"Request failed",code:err?.code||null,errno:err?.errno||null,syscall:err?.syscall||null,command:err?.command||null,response:err?.response||null,responseText:err?.responseText||null,serverResponseCode:err?.responseCode||null};
 console.error("[dmc-mail-api:error] "+JSON.stringify(details));
 res.status(denied?403:502).json({error:denied?"Origin not allowed":"تعذر تنفيذ عملية البريد. راجع سجل الخادم باستخدام رقم التشخيص.",code:err?.code||"MAIL_OPERATION_FAILED",referenceId:req.requestId||null,stage:req.mailStage||"request_pipeline"});
});
const port=Number(process.env.PORT||3000);app.listen(port,"0.0.0.0",()=>console.log("DMC mail API listening on "+port));
