import assert from 'node:assert/strict';
import {normalizeId,parseFeed,verdict,getPublicFeed} from './engine.mjs';
assert.equal(normalizeId('https://www.douban.com/people/example_22/?from=friend'),'example_22');
for(const x of ['../../robots.txt','https://evil.example/people/123','https://www.douban.com@evil.example/people/123','https://www.douban.com/people/%2e%2e%2fetc','https://www.douban.com:444/people/42',' '])assert.equal(normalizeId(x),null);
const fixture=`<?xml version="1.0"?>
<rss version="2.0"><channel>
<item><title>看过甲片</title><link>https://movie.douban.com/subject/111/</link><description><![CDATA[<p>推荐: 力荐</p><p>备注: 好 &amp; 真</p>]]></description><pubDate>Sat, 07 Nov 2026 17:40:15 GMT</pubDate></item>
<item><title>看过乙片</title><link>https://movie.douban.com/subject/112/</link><description>&lt;p&gt;推荐：较差&lt;/p&gt;</description></item>
<item><title>想读某书</title><link>https://book.douban.com/subject/113/</link></item>
<item><title>听过无效地址</title><link>https://evil.example/subject/114/</link></item>
<item><title>玩过示例</title><link>https://www.douban.com/game/115/</link></item>
</channel></rss>`;
const f=parseFeed(fixture);
assert.equal(f.feedItems,5);assert.equal(f.skipped,2);assert.equal(f.records.length,3);
assert.equal(f.records[0].stars,5);assert.equal(f.records[0].review,'好 & 真');assert.equal(f.records[0].date,'2026-11-08');assert.equal(f.records[1].stars,2);assert.equal(f.records[2].stars,null);
assert.equal(verdict(f).evidenceScore,5);
assert.equal(verdict({records:[]}).evidenceScore,null);
assert.throws(()=>parseFeed('<!DOCTYPE rss [<!ENTITY x "x">]><rss></rss>'));
await assert.rejects(()=>getPublicFeed('dummy',async u=>{assert.equal(u.href,'https://www.douban.com/feed/people/dummy/interests');return new Response('',{status:403});}),/restricted/);
await assert.rejects(()=>getPublicFeed('dummy',async()=>new Response('',{status:302,headers:{Location:'https://evil.example'}})),/redirect/);
await assert.rejects(()=>getPublicFeed('dummy',async()=>new Response('<html></html>',{headers:{'Content-Type':'text/html'}})),/invalid_feed/);
console.log('PASS: input safety, RSS fields, score, wishlist and failures');
