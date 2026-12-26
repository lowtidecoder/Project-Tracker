import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=src.slice(src.indexOf('<script>')+8,src.lastIndexOf('</script>')).split("$('search').oninput=render;")[0];
const orgs=['Veyra-AI-Studio','Cerberus-Bots','LowTide-Studios'];
const repo=(id,name,owner)=>({id,name,owner:{login:owner},full_name:owner+'/'+name,private:false,fork:false,archived:false,pushed_at:'2026-12-25'});
function fixture({feed=[]}={}){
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
    if(path.endsWith('/events/public'))return respond(feed.slice(0,Number(new URL(url).searchParams.get('per_page'))));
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

test('major feed accepts current merged and legacy closed-and-merged events and looks past 30 recent events',async()=>{
  const make=(id,action,pull_request,repoName='Veyra-AI-Studio/project-Veyra-AI-Studio')=>({id,type:'PullRequestEvent',repo:{name:repoName},payload:{action,pull_request}});
  const feed=[make('opened','opened',{merged:false,number:1}),make('closed','closed',{merged:false,number:2}),
    make('merged','merged',{number:3}),make('legacy','closed',{merged:true,number:4}),
    make('other','merged',{number:5},'external/untracked'),
    ...Array.from({length:30},(_,i)=>({id:'push'+i,type:'PushEvent',repo:{name:'lowtidecoder/Project-Tracker'},payload:{}})),
    {id:'release',type:'ReleaseEvent',repo:{name:'lowtidecoder/Project-Tracker'},payload:{action:'published',release:{tag_name:'v2.2'}}}];
  const f=fixture({feed});await f.run('refresh()');
  assert.equal(f.run('events.map(x=>x.id).join(",")'),'merged,legacy,release');
});

test('major feed points to the exact merged pull request and release, with safe fallback links',()=>{
  const f=fixture();
  const details=event=>JSON.parse(f.run('JSON.stringify(majorEventDetails('+JSON.stringify(event)+'))'));
  const event={type:'PullRequestEvent',repo:{name:'Veyra-AI-Studio/Veyra-AI'},payload:{action:'merged',number:67}};
  assert.deepEqual(details(event),{label:'Merged pull request #67',url:'https://github.com/Veyra-AI-Studio/Veyra-AI/pull/67'});
  event.payload={action:'closed',pull_request:{merged:true,number:60}};
  assert.equal(details(event).url,'https://github.com/Veyra-AI-Studio/Veyra-AI/pull/60');
  event.payload={action:'merged'};
  assert.match(details(event).url,/pulls\?q=/);
  event.type='ReleaseEvent';event.payload={action:'published',release:{tag_name:'release/v2 #beta'}};
  assert.deepEqual(details(event),{label:'Release published · release/v2 #beta',url:'https://github.com/Veyra-AI-Studio/Veyra-AI/releases/tag/release%2Fv2%20%23beta'});
  event.payload={action:'published'};
  assert.equal(details(event).url,'https://github.com/Veyra-AI-Studio/Veyra-AI/releases');
});
