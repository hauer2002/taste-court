import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createTasteServer } from './server.mjs';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const sample={feedItems:5,skipped:0,records:[
 {kind:'影视',title:'示例甲',stars:5,url:'https://movie.douban.com/subject/101/',review:'虚构短评不进入试算',date:'2026-01-01'},
 {kind:'影视',title:'示例甲重复',stars:2,url:'https://movie.douban.com/subject/101'},
 {kind:'影视',title:'示例乙',stars:4,url:'https://movie.douban.com/subject/102/'},
 {kind:'影视',title:'没有个人星级',stars:null,url:'https://movie.douban.com/subject/103/'},
 {kind:'读书',title:'示例书',stars:5,url:'https://book.douban.com/subject/104/'}
]};
let lookedUp=0;
const server=createTasteServer({lookupFeed:async id=>{lookedUp++; assert.equal(id,'LOCAL_TEST'); return sample;}});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port;
const post=data=>fetch(url+'/api/case',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
try{
 const html=await (await fetch(url+'/rebellion/')).text();
 assert.match(html,/导入个人星级/);
 assert.match(await (await fetch(url)).text(),/href="\/rebellion\//);
 assert.equal((await post({id:'LOCAL_TEST',consent:false,mode:'ratings'})).status,400);
 assert.equal(lookedUp,0);
 const res=await post({id:'https://www.douban.com/people/LOCAL_TEST/',consent:true,mode:'ratings'});
 assert.equal(res.status,200);
 assert.match(res.headers.get('cache-control'),/no-store/);
 const d=await res.json();
 assert.deepEqual(d.records.map(x=>[x.subjectId,x.stars]),[['101',5],['102',4]]);
 assert.ok(!JSON.stringify(d).includes('虚构短评')&&!JSON.stringify(d).includes('LOCAL_TEST'));
 const script=html.split('<script>')[1].split('const els=')[0];
 const box={module:{exports:{}}};vm.runInNewContext(script,box);
 const {summary}=box.module.exports;
 const prepared=d.records.map(r=>({t:r.title,s:r.stars,a:NaN,n:NaN}));
 assert.equal(summary(prepared).n,0);
 const a=[...prepared.map((x,i)=>({...x,a:[7,8.4][i],n:800})),{t:'示例丙',s:2,a:8.2,n:600}];
 assert.equal(summary(a).mean.toFixed(2),'2.53');
 assert.equal(summary(a).bias.toFixed(2),'-0.53');
 assert.equal(summary(a).lo.t,'示例丙');
 assert.ok(!(await readFile('rebellion/index.html','utf8')).includes('181441800'));
 console.log('PASS: local routes, consent, data minimization, deduplication, manual score math.');
}finally{
 server.close();await once(server,'close');
}
