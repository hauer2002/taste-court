import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { normalizeId, getPublicFeed, verdict, works } from './engine.mjs';
const rawPage=await readFile(new URL('./index.html',import.meta.url),'utf8');
const page=rawPage.replace('</header>','</header><p><a href="/rebellion/">叛逆度试算：导入个人星级再填大众均分</a></p>');
const calculator=await readFile(new URL('./rebellion/index.html',import.meta.url));
const staticHeaders={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const msgs={not_found:'豆瓣订阅没有找到这个 ID。请检查拼写或主页链接。',restricted:'豆瓣限制了这次访问。未尝试绕过，请稍后再试。',redirect:'豆瓣订阅要求跳转（可能需要登录）。这个版本只读取直接公开的订阅。',invalid_feed:'豆瓣没有返回可识别的公开订阅。未改用其他路径抓取。',large_feed:'这份订阅超出原型的读取上限。',upstream:'豆瓣暂时没返回数据。请稍后再试。'};
function json(res,status,body){res.writeHead(status,{...staticHeaders,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));}
async function limitedBody(req){let size=0,parts=[];for await(const b of req){size+=b.length;if(size>2048)throw Error('large_request');parts.push(b);}return JSON.parse(Buffer.concat(parts).toString('utf8'));}
export function createTasteServer({lookupFeed=getPublicFeed}={}) {
let minute=0,n=0,active=0;
return createServer(async(req,res)=>{
 const path=req.url?.split('?')[0];
 if(req.method==='GET'&&['/','/rebellion','/rebellion/'].includes(path)){res.writeHead(200,{...staticHeaders,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"});res.end(path==='/'?page:calculator);return;}
 if(req.method!=='POST'||path!=='/api/case')return json(res,404,{error:'页面不存在。'});
 let data;try{data=await limitedBody(req);}catch{return json(res,400,{error:'请求格式不对。'});}
 if(!data||data.consent!==true)return json(res,400,{error:'请先确认你在查询自己的账号。'});
 const id=normalizeId(data.id);
 if(!id)return json(res,400,{error:'请输入豆瓣 ID 或以 /people/ 开头的豆瓣个人主页链接。'});
 const now=Math.floor(Date.now()/60000);if(now!==minute){minute=now;n=0;}if(n>=12||active>=2)return json(res,429,{error:'庭上案件太多，请稍后再开庭。'});
 n++;active++;
 try{const feed=await lookupFeed(id);
  if(data.mode==='ratings'){
   const seen=new Set(), records=[];
   for(const r of feed.records){
    const m=String(r.url??'').match(/^https:\/\/movie\.douban\.com\/subject\/(\d+)\/?$/);
    if(r.kind!=='影视'||!m||!Number.isInteger(r.stars)||r.stars<1||r.stars>5||seen.has(m[1]))continue;
    seen.add(m[1]);records.push({subjectId:m[1],title:r.title,stars:r.stars,url:'https://movie.douban.com/subject/'+m[1]+'/'});
   }
   return json(res,200,{records,feedItems:feed.feedItems});
  }
  const ruling=verdict(feed);
  return json(res,200,{...feed,ruling,records:feed.records.map(r=>({...r,work:works[r.url.match(/\/(\d+)\/?$/)?.[1]]??null}))});
 }catch(e){return json(res,502,{error:msgs[e.message]??'暂时连不上豆瓣的订阅服务。请稍后再试。'});}
 finally{active--;}
});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const port=Number(process.env.PORT??8787);
 createTasteServer().listen(port,process.env.HOST??'127.0.0.1',()=>console.log('打开 http://127.0.0.1:'+port+' 开庭。按 Ctrl+C 停止。'));
}
