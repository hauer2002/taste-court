import {normalizeId,getPublicFeed,verdict,works} from './engine.mjs';
import {html} from './page.mjs';
const staticHeaders={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const errors={not_found:'没找到公开订阅。请核对 ID 或主页链接。',restricted:'豆瓣限制了这次访问，本庭不尝试绕过。',redirect:'订阅要求跳转，暂时不能直接读取。',invalid_feed:'没有收到有效的 RSS，这次先不开庭。'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...staticHeaders,'Content-Type':'application/json; charset=utf-8'}});
let minute=0,total=0,active=0,clients=new Map();
let salt;
async function body(req){
 const rd=req.body?.getReader();if(!rd)throw Error('body');
 const dec=new TextDecoder();let raw='',length=0;for(;;){const {done,value}=await rd.read();if(done)break;length+=value.length;if(length>2048){await rd.cancel();throw Error('too_large');}raw+=dec.decode(value,{stream:true});}
 return JSON.parse(raw+dec.decode());
}
async function clientKey(req){
 salt ??= crypto.randomUUID();
 const a=req.headers.get('CF-Connecting-IP');if(!a)return 'shared';
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+a));
 return Array.from(new Uint8Array(buf).slice(0,12),n=>n.toString(16).padStart(2,'0')).join('');
}
export default {async fetch(req){
 const u=new URL(req.url);
 if(req.method==='GET'&&u.pathname==='/')return new Response(html,{headers:{...staticHeaders,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
 if(req.method!=='POST'||u.pathname!=='/api/case')return json({error:'页面不存在。'},404);
 if((req.headers.get('sec-fetch-site')??'same-origin')==='cross-site')return json({error:'请在审判庭页面内提交。'},403);
 if(!(req.headers.get('content-type')??'').toLowerCase().startsWith('application/json'))return json({error:'请在表单中提交。'},415);
 let d;
 try{d=await body(req);}catch{return json({error:'请求格式不对。'},400);}
 if(!d||d.consent!==true)return json({error:'请先确认只读取自己的公开订阅。'},400);
 const id=normalizeId(d.id);if(!id)return json({error:'请输入有效豆瓣 ID 或个人主页链接。'},400);
 const k=await clientKey(req);const t=Math.floor(Date.now()/60000);
 if(t!==minute){minute=t;total=0;clients=new Map();}
 if(total>=12||active>=2||(clients.get(k)??0)>=3)return json({error:'庭上太忙，请稍后再开庭。'},429);
 total++;active++;clients.set(k,(clients.get(k)??0)+1);
 try{const feed=await getPublicFeed(id);
   return json({...feed,ruling:verdict(feed),records:feed.records.map(r=>({...r,work:works[r.url.match(/\/(\d+)\/?$/)?.[1]]??null}))});
 }catch(e){return json({error:errors[e.message]??'暂时连不上公开订阅，请稍后再试。'},502);}
 finally{active--;}
}};
