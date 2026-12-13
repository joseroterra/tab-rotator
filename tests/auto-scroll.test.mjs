import test from 'node:test';
import assert from 'node:assert/strict';
import { sitePattern, selectedSites, normalizeScrollSpeed, scrollAuthorization, refreshWindowScroll, installScroller } from '../auto-scroll.js';

test('requests exact HTTP(S) hostname patterns, not full URLs or wildcards', () => {
  assert.equal(sitePattern('https://grafana.example:8443/d/a?secret=1'), 'https://grafana.example/*');
  assert.equal(sitePattern('http://example.test/x'), 'http://example.test/*');
  for (const value of ['chrome://extensions', 'file:///tmp/file', 'about:blank', undefined, 'invalid']) assert.equal(sitePattern(value), null);
});
test('selected sites are deduplicated and do not include unselected tabs', () => {
  const tabs = [{id:1,url:'https://a.test/x'},{id:2,url:'https://a.test/y'},{id:3,url:'https://b.test/'}];
  assert.deepEqual(selectedSites(tabs,{allTabs:false,tabIds:[1,2]}),['https://a.test/*']);
  assert.deepEqual(selectedSites(tabs,{allTabs:true,tabIds:[]}),['https://a.test/*','https://b.test/*']);
});
test('invalid speed falls back to slow', () => {
  for (const value of ['slow','medium','fast']) assert.equal(normalizeScrollSpeed(value),value);
  for (const value of ['__proto__','constructor',null,undefined,'rapid']) assert.equal(normalizeScrollSpeed(value),'slow');
});
const tab = {id:4,windowId:8,active:true,url:'https://a.test/dash',incognito:false};
const sender = {id:'extension',frameId:0,tab,url:tab.url};
const config = {enabled:true,autoScroll:true,scrollSpeed:'medium',allTabs:false,tabIds:[4]};
function mock(current=tab, grant=true) {
  return {runtime:{id:'extension'},tabs:{get:async()=>current,query:async()=>[current]},
    permissions:{contains:async options=>grant && options.origins[0]==='https://a.test/*'},
    scripting:{executeScript:async()=>{}}};
}
test('authorization grants only the active eligible tab in the correct window', async () => {
  assert.equal(await scrollAuthorization(mock(),sender,8,async()=>config),60);
  assert.equal(await scrollAuthorization(mock(),sender,7,async()=>config),null);
  assert.equal(await scrollAuthorization(mock({...tab,active:false}),sender,8,async()=>config),null);
  assert.equal(await scrollAuthorization(mock(),{...sender,frameId:1},8,async()=>config),null);
  assert.equal(await scrollAuthorization(mock(),{...sender,id:'other'},8,async()=>config),null);
  assert.equal(await scrollAuthorization(mock(),sender,8,async()=>({...config,tabIds:[5]})),null);
});
test('pause, opt-out, navigation, incognito or revoked permissions stop renewal', async () => {
  for (const override of [{enabled:false},{autoScroll:false}]) {
    assert.equal(await scrollAuthorization(mock(),sender,8,async()=>({...config,...override})),null);
  }
  assert.equal(await scrollAuthorization(mock(tab,false),sender,8,async()=>config),null);
  assert.equal(await scrollAuthorization(mock({...tab,url:'https://b.test/'}),sender,8,async()=>config),null);
  assert.equal(await scrollAuthorization(mock({...tab,incognito:true}),sender,8,async()=>config),null);
  assert.equal(await scrollAuthorization(mock(),{...sender,documentLifecycle:'cached'},8,async()=>config),null);
});
test('injection is isolated and limited to the authorized active tab', async () => {
  const api=mock(); let call;
  api.scripting.executeScript=async options=>{call=options;};
  await refreshWindowScroll(api,8,async()=>config);
  assert.deepEqual(call.target,{tabId:4}); assert.equal(call.world,'ISOLATED'); assert.deepEqual(call.args,[8]);
  call=null;
  await refreshWindowScroll(api,8,async()=>({...config,autoScroll:false})); assert.equal(call,null);
  const denied=mock(tab,false); denied.scripting.executeScript=async()=>assert.fail('Unexpected injection');
  await refreshWindowScroll(denied,8,async()=>config);
});
test('scroller reverses at both ends and stops on visibility change', async t => {
  let callback, visibility, clock=0;
  const root={isConnected:true,clientHeight:100,scrollHeight:120,scrollTop:0,
    scrollTo({top}) { this.scrollTop=top; }};
  const doc={hidden:false,scrollingElement:root,
    addEventListener(_type,fn){visibility=fn;},removeEventListener(){}};
  const values={document:doc,window:{addEventListener(){},removeEventListener(){}},
    chrome:{runtime:{id:'extension',sendMessage:async()=>({speed:120}),onMessage:{addListener(){},removeListener(){}}}},
    requestAnimationFrame:fn=>{callback=fn;return 1;},cancelAnimationFrame:()=>{callback=null;},
    performance:{now:()=>clock},setTimeout:()=>1,clearTimeout:()=>{}};
  const descriptors=Object.fromEntries(Object.keys(values).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  t.after(()=>{globalThis.__tabRotatorScroller_v1?.stop();for(const [key,descriptor] of Object.entries(descriptors)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}});
  for(const [key,value] of Object.entries(values))Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
  installScroller(8);
  await Promise.resolve();
  const advance=()=>{clock+=100; callback(clock);};
  advance();advance();assert.equal(root.scrollTop,12);
  advance();assert.equal(root.scrollTop,20);
  advance();assert.equal(root.scrollTop,8);
  advance();assert.equal(root.scrollTop,0);
  advance();assert.equal(root.scrollTop,12);
  doc.hidden=true;visibility();
  assert.equal(callback,null);
  assert.equal(globalThis.__tabRotatorScroller_v1,undefined);
});
