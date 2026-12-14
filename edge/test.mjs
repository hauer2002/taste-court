import assert from 'node:assert/strict';
import './build.mjs';
const {default:worker}=await import('../dist/server/index.js');
const root='https://taste-court.example';
const res=await worker.fetch(new Request(root));
assert.equal(res.status,200);
assert.match(await res.text(),/公开订阅 · 试行版/);
const p=(body, headers={})=>worker.fetch(new Request(root+'/api/case',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.3',...headers},body:JSON.stringify(body)}));
assert.equal((await p({id:'sample42',consent:false})).status,400);
assert.equal((await p({id:'sample42',consent:true},{'Sec-Fetch-Site':'cross-site'})).status,403);
const original=globalThis.fetch;
try{
 globalThis.fetch=async (url,opts)=>{
  assert.equal(url.href,'https://www.douban.com/feed/people/sample42/interests');
  assert.equal(opts.redirect,'manual');
  return new Response('<rss><channel><item><title>看过示例甲</title><link>https://movie.douban.com/subject/111/</link><description><![CDATA[<p>推荐: 力荐</p>]]></description></item><item><title>看过示例乙</title><link>https://movie.douban.com/subject/112/</link></item></channel></rss>',{headers:{'content-type':'text/xml'}});
 };
 for(let n=0;n<3;n++){
  const r=await p({id:'sample42',consent:true});
  assert.equal(r.status,200);
  assert.equal(r.headers.get('cache-control'),'no-store');
  const d=await r.json();
  assert.equal(d.records.length,2);
  assert.equal(d.records[0].stars,5);
  assert.ok(!JSON.stringify(d).includes('sample42'));
 }
 assert.equal((await p({id:'sample42',consent:true})).status,429);
}finally{globalThis.fetch=original;}
console.log('PASS: anonymous page, consent check, RSS route, no-store, visitor rate limit');
