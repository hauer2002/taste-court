const feedOrigin='https://www.douban.com';
export function normalizeId(value){
 let raw=String(value??'').trim();
 if(raw.length>350)return null;
 if(/^https?:\/\//i.test(raw)){
  try{const u=new URL(raw); if(!['www.douban.com','douban.com','m.douban.com'].includes(u.hostname)||u.username||u.password||u.port)return null;
    const m=u.pathname.match(/^\/people\/([^/]+)\/?$/);if(!m)return null;raw=decodeURIComponent(m[1]);}catch{return null;}
 }
 return /^[A-Za-z0-9][A-Za-z0-9_-]{0,49}$/.test(raw)?raw:null;
}
function entities(s){return String(s??'').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{
 const map={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}; if(k[0]!=='#')return map[k.toLowerCase()]??m;
 const n=/^#x/i.test(k)?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):m;
 });}
function field(chunk,key){const p=new RegExp('<'+key+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+key+'\\s*>','i');let s=chunk.match(p)?.[1]?.trim()??'';
 const cd=s.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/); return cd?cd[1]:entities(s);}
function plain(s){return entities(s.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'')).trim();}
function safeWork(raw){try{const url=new URL(raw);
 const hosts=['book.douban.com','movie.douban.com','music.douban.com','www.douban.com','douban.com'];
 const pat=url.hostname==='www.douban.com'||url.hostname==='douban.com'?/^\/game\/\d+\/?$/:/^\/subject\/\d+\/?$/;
 return url.protocol==='https:'&&hosts.includes(url.hostname)&&!url.username&&!url.password&&!url.port&&pat.test(url.pathname)?url.origin+url.pathname:null;
 }catch{return null;}}
const medias={'读过':'读书','看过':'影视','听过':'音乐','玩过':'游戏'};
const starMap={'很差':1,'较差':2,'还行':3,'推荐':4,'力荐':5};
export function parseFeed(xml){
 if(/<!\s*(DOCTYPE|ENTITY)/i.test(xml)||!/^\s*(?:<\?xml[^>]*>\s*)?<rss\b/i.test(xml)||!/<\/rss>\s*$/i.test(xml))throw Error('invalid_feed');
 let hits=0,skipped=0;const seen=new Set(),rows=[];
 for(const [,chunk] of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item\s*>/gi)){
  hits++;
  const m=plain(field(chunk,'title')).match(/^(读过|看过|听过|玩过)\s*[:：]?\s*(.+)$/s);
  const url=safeWork(field(chunk,'link'));
  if(!m||!url||seen.has(url)){skipped++;continue;}
  seen.add(url);
  const description=field(chunk,'description');
  const p=Array.from(description.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p\s*>/gi),x=>plain(x[1]));
  const rating=p.find(x=>/^(?:推荐|评分)\s*[:：]/.test(x))?.replace(/^(?:推荐|评分)\s*[:：]\s*/,'').trim();
  const note=p.find(x=>/^(?:备注|短评)\s*[:：]/.test(x))?.replace(/^(?:备注|短评)\s*[:：]\s*/,'').trim();
  const d=new Date(field(chunk,'pubDate'));
  rows.push({kind:medias[m[1]],title:m[2].trim().slice(0,150),url,stars:starMap[rating]??null,review:note?.slice(0,500)??'',date:Number.isFinite(d.valueOf())?d.toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'}):null});
 }
 return {records:rows,skipped,feedItems:hits};
}
export const works={
 '37191746':{detail:'会议戏不只靠台词。龚德全在《中国电影报》里提到，前段多用晃动的手持镜头，后段固定机位增多。前后两场沙盘戏，画面本身就在组织分歧与共识。',source:'https://chinafilmnews.cn/Html/2026-07-08/21312.html',name:'中国电影报影评'},
 '36808876':{detail:'荷马原诗只在几处回顾木马，没有把计谋从头演一遍。诺兰把木马搬到画面正中，一个原本由人物回忆的故事变成了可见的奇观。',source:'https://www.theguardian.com/film/2026/jul/20/the-odyssey-what-christopher-nolan-changed-invented-left-out',name:'《卫报》原作对照'},
 '37450627':{detail:'恐怖并非愿望落空。Bear 想让 Nikki 比任何人都爱他，愿望恰好兑现到底：她失去了不爱他的自由。',source:'https://www.bfi.org.uk/sight-and-sound/reviews/obsession-curry-barker-plays-twisted-ideas-manosphere-violent-make-wish-horror',name:'BFI 影评'},
 '26317250':{detail:'倒带可以让麦克斯重做对白和决定。读档不只是解决难关，也让玩家亲眼看见另一种选择会伤害谁。',source:'https://www.square-enix-games.com/en_US/games/life-is-strange',name:'Square Enix 游戏介绍'},
 '10739872':{detail:'两位医生逆行进入约翰尼的记忆。目的地早在片名里，悬念不是能否到月球，而是这个愿望究竟怎么来的。',source:'https://freebirdgames.com/games/to-the-moon/',name:'Freebird Games 游戏介绍'}
};
export function verdict(result){
 const r=result.records, rated=r.filter(x=>x.stars!==null), kinds=[...new Set(r.map(x=>x.kind))], titles=x=>'《'+x.title+'》';
 const top=rated.find(x=>x.stars===5), low=rated.find(x=>x.stars<=2);
 const match=top&&low&&top.kind===low.kind;
 const detailed=r.filter(x=>x.review), sourced=r.filter(x=>works[x.url.match(/\/(\d+)\/?$/)?.[1]]);
 let headline,body;
 if(r.length<2){headline='证物太少，不能定性';body='等有两条以上已读、已看、已听或已玩的记录再评。没读到不代表你没标记。';}
 else if(match){headline='同一个展柜，五星和两星坐同一桌';body=titles(top)+'拿了 '+top.stars+' 星，'+titles(low)+'拿了 '+low.stars+' 星。它们都是'+top.kind+'标记。这能证明显著分差，不能证明你爱或讨厌同一个题材。';}
 else if(top&&low){headline='这次出庭，评分没走平均主义';body=titles(top)+'是 '+top.stars+' 星，'+titles(low)+'是 '+low.stars+' 星。它们不一定同类，先把反差留在卷宗里，不抢着给它找原因。';}
 else if(top){headline='有五星出庭，陪审团先别起立';body='这一批里，'+titles(top)+'拿了五星。样本只够举出喜欢的例子，不够断言你一贯偏爱什么。';}
 else {headline='书记员有记录，陪审团没定论';body='这份订阅里暂没有可用的五星参照；不拿缺失评分冒充低分。';}
 const score=kinds.length+(top&&low?2:top||low?1:0)+Math.min(2,detailed.length)+Math.min(2,sourced.length);
 return {headline,body,evidenceScore:r.length>=2?score:null,counts:{media:kinds.length,rated:rated.length,comments:detailed.length,workNotes:sourced.length}};
}
export async function getPublicFeed(id,lookup=fetch){
 const u=new URL('/feed/people/'+encodeURIComponent(id)+'/interests',feedOrigin);
 const response=await lookup(u,{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{Accept:'application/rss+xml,application/xml,text/xml','User-Agent':'TasteCourt/0.4 (user-requested public RSS reader)'}});
 if(response.status===404)throw Error('not_found');
 if([401,403,429].includes(response.status))throw Error('restricted');
 if(response.status>=300&&response.status<400)throw Error('redirect');
 if(!response.ok)throw Error('upstream');
 if(!/(xml|rss)/i.test(response.headers.get('content-type')??''))throw Error('invalid_feed');
 const rd=response.body.getReader(), dec=new TextDecoder();let xml='',length=0;
 for(;;){const {done,value}=await rd.read();if(done)break;length+=value.length;if(length>1024*1024){await rd.cancel();throw Error('large_feed');}xml+=dec.decode(value,{stream:true});}
 return parseFeed(xml+dec.decode());
}
