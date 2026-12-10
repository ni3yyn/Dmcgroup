import { useCallback, useEffect, useState, type FormEvent } from "react";
import { auth } from "../../lib/firebase";
import { AdminPageHeading } from "../components/AdminPageHeading";
import { AdminLoadingState } from "../components/AdminLoadingState";

type Message={uid:number;subject:string;from:string;to:string;date:string|null;seen:boolean;text?:string;cc?:string};
type Folder={path:string;name:string;specialUse:string|null};
const API="https://mail-api.dmcgroupe.com";
async function request<T>(path:string,init:RequestInit={}):Promise<T>{
 const user=auth?.currentUser;if(!user)throw new Error("انتهت جلسة الدخول. سجّل الدخول مجدداً.");
 const token=await user.getIdToken();
 const response=await fetch(API+path,{...init,headers:{"Content-Type":"application/json",Authorization:"Bearer "+token,...(init.headers||{})}});
 const data=await response.json().catch(()=>({}));
 if(!response.ok){const detail=[data.error||"تعذر الاتصال بخدمة البريد.",data.referenceId?"رقم التشخيص: "+data.referenceId:null,data.stage?"المرحلة: "+data.stage:null].filter(Boolean).join(" · ");throw new Error(detail);}
 return data as T;
}
function dateText(value:string|null){if(!value)return "";const d=new Date(value);return Number.isNaN(d.getTime())?"":new Intl.DateTimeFormat("ar-DZ",{dateStyle:"medium",timeStyle:"short"}).format(d);}
export default function EmailPage(){
 const [folders,setFolders]=useState<Folder[]>([]),[folder,setFolder]=useState("INBOX");
 const [messages,setMessages]=useState<Message[]>([]),[selected,setSelected]=useState<Message|null>(null);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [query,setQuery]=useState(""),[compose,setCompose]=useState(false);
 const [to,setTo]=useState(""),[subject,setSubject]=useState(""),[body,setBody]=useState("");
 const load=useCallback(async(target:string,q:string)=>{
  setLoading(true);setError("");
  try{const [f,m]=await Promise.all([request<{folders:Folder[]}>("/api/folders"),request<{messages:Message[]}>("/api/messages?folder="+encodeURIComponent(target)+"&q="+encodeURIComponent(q))]);setFolders(f.folders);setMessages(m.messages);setSelected(null);}
  catch(e){setError(e instanceof Error?e.message:"تعذر تحميل البريد.");}finally{setLoading(false);}
 },[]);
 useEffect(()=>{void load("INBOX","");},[load]);
 async function openMessage(m:Message){
  setSelected(m);
  try{const result=await request<{message:Message}>("/api/messages/"+m.uid+"?folder="+encodeURIComponent(folder));setSelected(result.message);
   if(!m.seen){await request("/api/messages/"+m.uid+"/read",{method:"PATCH",body:JSON.stringify({folder,seen:true})});setMessages(old=>old.map(x=>x.uid===m.uid?{...x,seen:true}:x));}
  }catch(e){setError(e instanceof Error?e.message:"تعذر فتح الرسالة.");}
 }
 async function removeMessage(){
  if(!selected||!window.confirm("هل تريد حذف هذه الرسالة؟"))return;setBusy(true);
  try{await request("/api/messages/"+selected.uid,{method:"DELETE",body:JSON.stringify({folder})});setSelected(null);await load(folder,query);}
  catch(e){setError(e instanceof Error?e.message:"تعذر حذف الرسالة.");}finally{setBusy(false);}
 }
 async function sendMessage(e:FormEvent){
  e.preventDefault();setBusy(true);setError("");
  try{
   const result=await request<{ok:boolean;savedToSent:boolean}>("/api/send",{method:"POST",body:JSON.stringify({to,subject,text:body})});
   setCompose(false);setTo("");setSubject("");setBody("");
   const sentFolder=folders.find(f=>f.specialUse==="\\Sent")?.path;
   if(sentFolder){setFolder(sentFolder);await load(sentFolder,"");}
   setError(result.savedToSent?"تم إرسال الرسالة وحفظ نسخة منها في المرسلة.":"تم إرسال الرسالة، لكن تعذر حفظ نسخة في مجلد المرسلة. تحقق من سجل خدمة البريد.");
  }
  catch(e){setError(e instanceof Error?e.message:"تعذر إرسال الرسالة.");}finally{setBusy(false);}
 }
 function reply(){
  if(!selected)return;const address=selected.from.match(/<([^>]+)>/)?.[1]||selected.from;
  setTo(address);setSubject(/^Re:/i.test(selected.subject)?selected.subject:"Re: "+selected.subject);
  setBody("\n\n— الرسالة الأصلية —\n"+(selected.text||""));setCompose(true);
 }
 const folderLabel=(f:Folder)=>f.path==="INBOX"?"الوارد":f.specialUse==="\\Sent"?"المرسلة":f.specialUse==="\\Drafts"?"المسودات":f.specialUse==="\\Trash"?"المحذوفات":f.name;
 return <section className="admin-page admin-mail-page">
  <AdminPageHeading title="البريد الإلكتروني" description="صندوق contact@dmcgroupe.com وإدارة المراسلات." aside={<button className="admin-primary-button" onClick={()=>setCompose(true)}>رسالة جديدة <span>＋</span></button>}/>
  {error&&<div className="admin-inline-alert" role="status">{error}</div>}
  <div className="admin-mail-layout">
   <aside className="admin-panel admin-mail-folders"><div className="admin-mail-account"><span>صندوق البريد</span><strong dir="ltr">contact@dmcgroupe.com</strong></div>
    {folders.map(f=><button key={f.path} className={folder===f.path?"is-active":""} onClick={()=>{setFolder(f.path);void load(f.path,"");}}>{folderLabel(f)}</button>)}
   </aside>
   <section className="admin-panel admin-mail-list">
    <div className="admin-mail-list-head"><strong>الرسائل</strong><button className="admin-outline-button" onClick={()=>void load(folder,query)}>تحديث</button></div>
    <form className="admin-mail-search" onSubmit={e=>{e.preventDefault();void load(folder,query);}}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث في البريد"/><button>بحث</button></form>
    {loading?<AdminLoadingState>جارٍ تحميل الرسائل...</AdminLoadingState>:messages.length===0?<div className="admin-empty-inline"><strong>لا توجد رسائل هنا</strong><p>ستظهر الرسائل الجديدة في هذا المكان.</p></div>:messages.map(m=><button key={m.uid} className={"admin-mail-row"+(selected?.uid===m.uid?" is-selected":"")+(m.seen?"":" is-unread")} onClick={()=>void openMessage(m)}><span><strong>{m.from||"مرسل غير معروف"}</strong><time>{dateText(m.date)}</time></span><b>{m.subject}</b><small>{m.to}</small></button>)}
   </section>
   <section className="admin-panel admin-mail-reader">
    {selected?<><header className="admin-mail-reader-head"><div><h2>{selected.subject}</h2><p>{selected.from}</p><small>{dateText(selected.date)}</small></div><div><button className="admin-outline-button" onClick={reply}>رد</button><button className="admin-outline-button" disabled={busy} onClick={()=>void removeMessage()}>حذف</button></div></header><div className="admin-mail-body" dir="auto">{selected.text||"لا يتوفر نص للعرض."}</div></>:<div className="admin-mail-placeholder"><span>✉</span><strong>اختر رسالة لقراءتها</strong><p>ستظهر تفاصيل الرسالة هنا.</p></div>}
   </section>
  </div>
  {compose&&<div className="admin-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCompose(false);}}><section className="admin-editor-modal admin-mail-compose" role="dialog" aria-modal="true" aria-labelledby="mail-compose-title"><header className="admin-modal-heading"><h2 id="mail-compose-title">رسالة جديدة</h2><button className="admin-close-button" onClick={()=>setCompose(false)} aria-label="إغلاق">×</button></header><form className="admin-editor-form" onSubmit={sendMessage}><label>إلى<input type="email" required value={to} onChange={e=>setTo(e.target.value)} dir="ltr" placeholder="recipient@example.com"/></label><label>الموضوع<input required value={subject} onChange={e=>setSubject(e.target.value)}/></label><label>نص الرسالة<textarea required rows={10} value={body} onChange={e=>setBody(e.target.value)}/></label><div className="admin-modal-actions"><button type="button" className="admin-outline-button" onClick={()=>setCompose(false)}>إلغاء</button><button type="submit" className="admin-primary-button" disabled={busy}>{busy?"جارٍ الإرسال...":"إرسال الرسالة"}</button></div></form></section></div>}
 </section>;
}
