import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=src.slice(src.indexOf('<script>')+8,src.lastIndexOf('</script>')).split("$('search').oninput=render;")[0];
const orgs=['Veyra-AI-Studio','Cerberus-Bots','LowTide-Studios'];
const repo=(id,name,owner)=>({id,name,owner:{login:owner},full_name:owner+'/'+name,private:false,fork:false,archived:false,pushed_at:'2026-12-25'});
function fixture(){
  const calls=[],status={};let fail=false;
  const context=vm.createContext({window:{},document:{getElementById:id=>status[id]??=( {})},AbortSignal,URL,console,fetch:async url=>{
    let path=new URL(url).pathname;calls.push(path);
    const respond=(value,ok=true)=>({ok,status:ok?200:503,json:async()=>value});
    if(path==='/users/lowtidecoder/orgs')return respond([]);
    if(path==='/users/lowtidecoder/repos')return respond([repo(1,'Project-Tracker','lowtidecoder')]);
    if(path.includes('/orgs/')){
      if(fail&&path.includes('Cerberus-Bots'))return respond([],false);
      const org=orgs.find(o=>path.includes(o));return respond([repo(2+orgs.indexOf(org),'project-'+org,org)]);
    }
    if(path.endsWith('/events/public'))return respond([]);
    return respond([]);
  }});
  vm.runInContext(script+';render=()=>{};',context);
  return {context,calls,status,fail:()=>{fail=true},run:source=>vm.runInContext(source,context)};
}
test('known public organizations remain visible even with hidden memberships',async()=>{
  const f=fixture();await f.run('refresh()');
  assert.equal(f.run('orgs.length'),3);
  assert.equal(f.run('repos.length'),4);
  assert.equal(f.calls.filter(x=>x.startsWith('/orgs/')).length,3);
  assert.match(f.status.sync.textContent,/Last synced/);
  f.fail();await f.run('refresh()');
  assert.equal(f.run('repos.length'),4);
  assert.match(f.status.sync.textContent,/Partial sync.*Cerberus-Bots unavailable/);
});
test('manual refresh clears cache; invalid repository paths fail before network',async()=>{
  const f=fixture();
  await f.run("githubActivity('Veyra-AI-Studio/Veyra-AI')");
  const count=f.calls.length;
  await f.run("githubActivity('Veyra-AI-Studio/Veyra-AI')");
  assert.equal(f.calls.length,count);
  await f.run('refresh({manual:true})');
  const refreshed=f.calls.length;
  await f.run("githubActivity('Veyra-AI-Studio/Veyra-AI')");
  assert.equal(f.calls.length,refreshed+4);
  await assert.rejects(f.run("githubActivity('owner/..')"),/Invalid repository/);
  assert.equal(f.calls.length,refreshed+4);
});
test('new brand assets are used and mobile layout is preserved',()=>{
  for(const name of ['veyra-ai.png','veyra-echo.png','cerberus-music.png','tidemc.svg'])assert.ok(src.includes(name));
  assert.match(src,/main\/brands\//);assert.match(src,/@media\(max-width:600px\)/);
});
