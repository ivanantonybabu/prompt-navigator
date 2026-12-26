(()=>{
if(document.getElementById('local-prompt-navigator'))return;
const host=document.createElement('div'); host.id='local-prompt-navigator'; document.documentElement.append(host); const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
:host{all:initial;position:fixed;right:0;top:0;height:100dvh;z-index:2147483646;width:320px;font:13px system-ui;color-scheme:light dark} *{box-sizing:border-box} .panel{height:100%;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);border-left:1px solid var(--line);box-shadow:-4px 0 18px #0002;padding:12px;gap:8px;position:relative} .panel{--bg:#fff;--fg:#222;--line:#ddd;--hover:#eee} @media(prefers-color-scheme:dark){.panel{--bg:#202020;--fg:#eee;--line:#444;--hover:#383838}} .panel[data-theme=dark]{--bg:#202020;--fg:#eee;--line:#444;--hover:#383838;color-scheme:dark}.panel[data-theme=light]{--bg:#fff;--fg:#222;--line:#ddd;--hover:#eee;color-scheme:light} header,.controls{display:flex;align-items:center;gap:6px} header strong{flex:1;font-size:15px} button,input,select{font:inherit;color:inherit;background:var(--bg);border:1px solid var(--line);border-radius:5px;padding:5px;min-width:0} button{cursor:pointer} button:hover{background:var(--hover)} input{width:100%} .list{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:1px} .entry{display:flex;align-items:center;text-align:left;flex:none;width:100%;border:0;gap:6px;white-space:nowrap;overflow:hidden;padding:0 5px;height:var(--rh,25px);font-size:var(--fs,12px)} .entry span:last-child{overflow:hidden;text-overflow:ellipsis}.entry.active{outline:1px solid #4285e9;outline-offset:-1px;background:var(--hover)} .num{opacity:.65;min-width:24px} .handle{position:absolute;left:0;top:0;bottom:0;width:7px;cursor:ew-resize;touch-action:none} .status{font-size:11px;opacity:.85}.scan-controls{display:flex;align-items:center;gap:8px}.scan-controls #full{flex:1;text-align:center;font-weight:600}.scan-controls label{display:flex;align-items:center;gap:4px;white-space:nowrap}.scan-controls input{width:auto;accent-color:#4285e9}.entry.cached .num{opacity:.45}.entry.cached span:last-child{opacity:.79}.help{font-size:12px;line-height:1.4;padding:8px;border:1px solid var(--line);border-radius:6px}.help button{width:100%;margin-top:6px}.help p{margin:0}.controls{flex-wrap:wrap} .launcher{position:fixed;right:8px;top:85px;background:#333;color:white;padding:9px} [hidden]{display:none!important}
</style><button class="launcher" hidden>Prompts</button><section class="panel"><div class="handle" title="Drag to resize"></div><header><strong>Prompt Navigator <small style="font-size:10px;opacity:.65">1.2</small></strong><button id="hide" title="Collapse">×</button></header><input id="search" placeholder="Search prompts…" aria-label="Search prompts"><div class="controls"><button id="fit" aria-pressed="true">Fit: on</button><select id="theme" aria-label="Theme"><option value="auto">Auto</option><option value="light">Light</option><option value="dark">Dark</option></select><button id="refresh" title="Reindex currently loaded messages">↻</button></div><div class="scan-controls"><button id="full">Scan full chat</button><label><input id="auto" type="checkbox" checked> Auto-scan</label></div><div class="status" id="count" aria-live="polite"></div><div class="status" id="progress" aria-live="polite">Waiting for conversation…</div><div class="help" hidden><p id="hint">No prompts detected. Click Detect and then click a visible user message bubble.</p><button id="pick">Detect from a prompt</button><button id="diagnostics">Copy detector diagnostics</button><textarea id="diag" aria-label="Detector diagnostics" readonly hidden style="width:100%;height:105px"></textarea></div><div class="list" role="list"></div><div class="status">Local processing · No external requests</div></section>`;
const $=s=>root.querySelector(s),panel=$('.panel'),list=$('.list'),search=$('#search'),fitBtn=$('#fit'),theme=$('#theme');
let entries=[],loaded=[],fit=true,collapsed=false,width=320,lastURL=route(),signature='',timer,active=null,learned='',picking=false,counts={},method='none';
let busy=null,autoScan=true,autoAttempted=false,autoTimer=null,previousTop=0,progress='Waiting for conversation…';
const key='local-prompt-navigator-settings'; try{const s=JSON.parse(localStorage.getItem(key)||'{}');width=Number(s.width)||320;fit=s.fit!==false;theme.value=['auto','light','dark'].includes(s.theme)?s.theme:'auto';collapsed=!!s.collapsed;autoScan=s.autoScan!==false}catch{}
$('#auto').checked=autoScan;
function save(){try{localStorage.setItem(key,JSON.stringify({width,fit,theme:theme.value,collapsed,autoScan}))}catch{}}
function layout(){width=Math.max(180,Math.min(width,Math.max(180,innerWidth-80)));host.style.width=collapsed?'0px':width+'px';panel.hidden=collapsed;$('.launcher').hidden=!collapsed;panel.dataset.theme=theme.value;fitBtn.textContent='Fit: '+(fit?'on':'off');fitBtn.setAttribute('aria-pressed',String(fit));size()}
function size(){const n=list.children.length;const h=fit&&n?Math.max(12,Math.min(25,Math.floor((list.clientHeight-(n-1))/n))):25;list.style.setProperty('--rh',h+'px');list.style.setProperty('--fs',Math.min(12,Math.max(9,h-3))+'px')}
const userSelectors=[
 '[data-message-author-role="user" i]','[data-message-role="user" i]','[data-message-role="human" i]',
 '[data-author-role="user" i]','[data-author="user" i]','[data-role="user" i]','[data-turn="user" i]',
 '[data-speaker="user" i]','[data-testid="user-message"]','[data-testid="user-message-content"]',
 '[data-testid="user-turn"]','[data-testid="conversation-turn-user"]','[data-testid^="user-message-"]',
 '.user-message','.user-message-bubble','.user-query','.human-message'
];
const assistantSelector='[data-message-author-role="assistant" i],[data-message-role="assistant" i],[data-turn="assistant" i],[data-role="assistant" i],[data-testid="assistant-message"]';
const exclusion='nav,aside,header,footer,form,[data-testid="composer"],[data-testid="sidebar"],button,input,textarea,[contenteditable="true"],[role="navigation"],[role="dialog"],[role="menu"],#local-prompt-navigator';
const turnSelector='[data-testid^="conversation-turn-"],[data-turn-id],article,[data-message-id]';
function area(){return document.querySelector('main,[role="main"]')||document.body}
function valid(n){return n instanceof Element && n.isConnected && !n.closest(exclusion) && !n.closest(assistantSelector) && n.getClientRects().length>0}
function textOf(n){
 const preferred=n.querySelector('[data-message-content],.user-message-bubble,.whitespace-pre-wrap,[data-testid="user-message-content"]');
 let source=preferred||n;
 const clone=source.cloneNode(true);
 clone.querySelectorAll('button,[role="button"],svg,style,script,[aria-hidden="true"],.sr-only,textarea').forEach(x=>x.remove());
 const raw=((source.querySelector('button,[role="button"],.sr-only,[aria-hidden="true"]')?clone.textContent:source.innerText)||clone.textContent||'').replace(/\s+/g,' ').trim();
 return raw||'[Attachment or empty prompt]';
}
function query(scope,selector){try{return [...scope.querySelectorAll(selector)].filter(valid)}catch{return []}}
function unique(nodes){const set=[...new Set(nodes)];return set.filter(n=>!set.some(o=>o!==n&&o.contains(n))).sort((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1)}
function visual(scope){
 const bounds=scope.getBoundingClientRect(), out=[];
 // Last-resort recognition: a right-aligned rounded, colored message bubble, not a button.
 const candidates=scope.querySelectorAll('div,p,section');
 for(const n of candidates){
  if(!valid(n)||!n.textContent.trim()||n.querySelector('textarea,[contenteditable="true"],input,button,[role="button"]'))continue;
  const r=n.getBoundingClientRect();
  if(r.width<45||r.height<20||r.width>bounds.width*.96||r.right<bounds.left+bounds.width*.68||r.left<bounds.left+bounds.width*.30)continue;
  const cs=getComputedStyle(n), color=cs.backgroundColor.match(/[\d.]+/g)?.map(Number)||[];
  if(parseFloat(cs.borderTopLeftRadius)<10||color.length<3||(color.length===4&&color[3]<.2))continue;
  const [red,green,blue]=color;
  const blueBubble=blue>red+12&&blue>green+5;
  const named=/user[-_ ]?(message|bubble|query)|message[-_ ]?user|human[-_ ]?message|bg-token-message-surface/.test(n.className?.toString().toLowerCase()||'');
  if(blueBubble||named)out.push(n);
 }
 return unique(out);
}
function inspect(){
 const scope=area(), explicit=unique(userSelectors.flatMap(x=>query(scope,x)));
 counts={scope:scope.tagName,explicit:explicit.length,turns:scope.querySelectorAll(turnSelector).length,learned:0,visual:0};
 let nodes=explicit; method='role markers';
 if(learned){const matches=unique(query(scope,learned));counts.learned=matches.length;if(matches.length){nodes=matches;method='calibrated selector'}}
 if(!nodes.length){
  const edits=[...scope.querySelectorAll('button[aria-label*="Edit message" i],button[title*="Edit message" i],button[aria-label*="Edit prompt" i],button[title*="Edit prompt" i],button[data-testid*="edit-message" i]')];
  nodes=unique(edits.map(b=>b.closest(turnSelector)).filter(n=>n&&valid(n)));method='edit-message controls';
 }
 if(!nodes.length){nodes=visual(scope);counts.visual=nodes.length;method='visual bubbles'}
 if(!nodes.length)method='not detected';
 return nodes;
}
function route(){return location.pathname+location.search}
const core=globalThis.PromptHistoryCore;
function messageID(node){
 const attributes=['data-message-id','data-turn-id'];
 for(const a of attributes){
  const holder=node.closest('['+a+']')||node.querySelector('['+a+']');
  if(holder?.getAttribute(a))return a+':'+holder.getAttribute(a);
 }
 // A test ID containing only a numeric turn index may change when old turns are inserted.
 return '';
}
function scrollBox(nodes=loaded){
 if(busy?.box?.isConnected)return busy.box;
 const candidate=nodes.find(x=>(x.node||x)?.isConnected);
 let n=candidate?.node||candidate||area();
 for(;n&&n!==document.body;n=n.parentElement){
  const cs=getComputedStyle(n);
  if(/auto|scroll|overlay/.test(cs.overflowY)&&n.clientHeight>100&&n.scrollHeight>n.clientHeight+8)return n;
 }
 return document.scrollingElement||document.documentElement;
}
function position(box){return box.scrollTop}
function maximum(box){return Math.max(0,box.scrollHeight-box.clientHeight)}
function viewportTop(box){return box===document.scrollingElement?0:box.getBoundingClientRect().top}
function go(box,y){box.scrollTo({top:Math.max(0,Math.min(maximum(box),y)),behavior:'instant'})}
function sleep(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
function setProgress(message){progress=message;$('#progress').textContent=message}
function mounted(){
 const nodes=inspect(),box=scrollBox(nodes),top=viewportTop(box);
 return core.assignKeys(nodes.map(node=>({
  id:messageID(node),node,text:textOf(node),offset:position(box)+node.getBoundingClientRect().top-top
 })));
}
function scan(direction){
 if(route()!==lastURL){resetRoute();return}
 const fresh=mounted(),box=scrollBox(fresh),now=position(box);
 const dir=direction||(now<previousTop?'up':'down');previousTop=now;
 loaded=fresh;
 // Retain the cache when virtualized messages unmount; refresh live references on every scan.
 entries=core.merge(entries,fresh,dir);
 const sig=JSON.stringify(entries.map(e=>[e.key,e.text,!!e.node]));
 if(fresh.length&&!busy&&progress==='Waiting for conversation…')setProgress('Ready · scan full chat to load older prompts.');
 if(sig!==signature){signature=sig;render()}else{updateCount();updateHelp()}
 if(!busy&&fresh.length&&autoScan&&!autoAttempted&&!collapsed&&!autoTimer){
  autoTimer=setTimeout(()=>{
   autoTimer=null;
   if(route()!==lastURL||!autoScan||autoAttempted||busy||collapsed||picking||document.hidden)return;
   const focused=document.activeElement;
   if(document.querySelector('button[data-testid="stop-button"],button[aria-label*="Stop generating" i]')){schedule();return}
   const editor=focused?.closest('textarea,input,[contenteditable="true"]');
   if(editor&&String(editor.value??editor.textContent??'').trim()){schedule();return}
   fullScan(true);
  },1800);
 }
}
function updateCount(){
 const q=search.value.toLowerCase().trim();
 const shown=entries.filter(x=>x.text.toLowerCase().includes(q)).length;
 $('#count').textContent=(q?shown+' matches · ':'')+entries.length+' indexed · '+loaded.length+' currently loaded';
 $('#progress').textContent=progress;
}
function resetRoute(){
 if(busy)busy.cancel=true;
 clearTimeout(autoTimer);autoTimer=null;autoAttempted=false;
 lastURL=route();entries=[];loaded=[];active=null;signature='';previousTop=0;
 search.value='';stopPick();setProgress('Waiting for conversation…');render();
}
function alive(job){return busy===job&&!job.cancel&&route()===job.route&&job.box.isConnected}
function beginJob(kind,box){
 const job={kind,box,route:route(),cancel:false,origin:position(box),originMax:maximum(box),style:box.style.scrollBehavior};
 busy=job;box.style.scrollBehavior='auto';$('#full').textContent='Stop';return job;
}
function finishJob(job){
 job.box.style.scrollBehavior=job.style;
 if(busy===job){busy=null;$('#full').textContent='Scan full chat'}
}
function anchorFor(box){
 const top=viewportTop(box);
 const visible=loaded.filter(e=>e.node?.isConnected&&e.node.getBoundingClientRect().bottom>=top&&e.node.getBoundingClientRect().top<=top+box.clientHeight);
 const anchor=visible[0];
 return anchor?{key:anchor.key,relative:anchor.node.getBoundingClientRect().top-top}:null;
}
function restore(job,anchor){
 if(route()!==job.route||!job.box.isConnected)return;
 const box=job.box;
 // Preserve the user's reading position even if ChatGPT prepended messages.
 const item=anchor&&mounted().find(e=>e.key===anchor.key);
 if(item){go(box,position(box)+item.node.getBoundingClientRect().top-viewportTop(box)-anchor.relative);return}
 go(box,job.originMax-job.origin<60?maximum(box):Math.max(0,maximum(box)-(job.originMax-job.origin)));
}
async function settle(job,ms=270){
 await sleep(ms);return alive(job);
}
async function walk(job,direction,targetKey=null){
 const box=job.box,up=direction==='up';
 let stable=0,lastEdge='',steps=0;
 const started=Date.now();
 while(alive(job)&&steps++<360&&Date.now()-started<135000){
  scan(direction);
  if(targetKey){const match=loaded.find(e=>e.key===targetKey);if(match?.node?.isConnected)return match}
  const pos=position(box),max=maximum(box),edge=up?pos<=3:max-pos<=3;
  if(edge){
   const stamp=max+':'+entries.length+':'+(up?loaded[0]?.key:loaded.at(-1)?.key);
   stable=stamp===lastEdge?stable+1:0;lastEdge=stamp;
   if(stable>=3)return targetKey?null:true;
   go(box,up?0:max);
   if(!await settle(job,650))break;
   continue;
  }
  stable=0;lastEdge='';
  // All DOM-mounted messages are indexed, including offscreen ones. Leap within the
  // already mounted span, otherwise advance by less than a screen to cover virtual lists.
  const h=Math.max(100,box.clientHeight),offsets=loaded.map(e=>e.offset).filter(Number.isFinite);
  let next=pos+(up?-1:1)*h*.80;
  if(offsets.length){
   const first=Math.min(...offsets),last=Math.max(...offsets);
   if(up&&first<next)next=Math.min(next,first+h*.22);
   if(!up&&last>next+h)next=Math.max(next,last-h*.78);
  }
  // A no-progress scroll container should not cause an endless loop.
  go(box,next);
  if(!await settle(job))break;
  if(Math.abs(position(box)-pos)<1&&Math.abs(maximum(box)-max)<1){await sleep(500);if(Math.abs(position(box)-pos)<1)return targetKey?null:false}
  if(!targetKey)setProgress('Scanning '+(up?'older':'newer')+' messages · '+entries.length+' indexed…');
 }
 return targetKey?null:false;
}
async function fullScan(automatic=false){
 if(busy||picking)return;
 scan();if(!loaded.length){setProgress('No loaded prompts to start scanning.');return}
 autoAttempted=true;clearTimeout(autoTimer);autoTimer=null;
 const box=scrollBox(),anchor=anchorFor(box),job=beginJob('full',box);
 setProgress((automatic?'Auto-scan':'Full scan')+' · loading older messages…');
 // Preserve already discovered prompts if a rescan is interrupted or content is unloaded.
 render();
 let top=false,bottom=false;
 try{
  top=await walk(job,'up');
  // Starting at the bottom means the upward traversal already covered the newer edge.
  if(alive(job))bottom=job.originMax-job.origin<3?true:await walk(job,'down');
  if(alive(job)){
   restore(job,anchor);await sleep(300);
   if(alive(job))scan();
   setProgress(top&&bottom?'Scan finished · reached available scroll limits.':'Scan stopped at safety limit · index may be partial.');
  }else if(route()===job.route)setProgress('Scan stopped · indexed prompts retained.');
 }catch(err){if(route()===job.route)setProgress('Scan interrupted · indexed prompts retained.')}
 finally{finishJob(job)}
}
async function jumpTo(key){
 if(busy){setProgress('Stop the current scan before jumping.');return}
 scan();
 let item=loaded.find(e=>e.key===key);
 if(item?.node?.isConnected){active=key;item.node.scrollIntoView({behavior:'smooth',block:'center'});render();return}
 const cached=entries.find(e=>e.key===key);if(!cached)return;
 const box=scrollBox(),job=beginJob('jump',box);
 setProgress('Loading selected prompt…');
 try{
  if(Number.isFinite(cached.offset))go(box,cached.offset-box.clientHeight/3);
  await settle(job,400);
  if(alive(job)){
   scan();item=loaded.find(e=>e.key===key);
   if(!item){
    // Search in the likely direction; if necessary, traverse the other edge.
    const mountedIndex=entries.findIndex(e=>e.node);
    const dir=cached.i-1<mountedIndex?'up':'down';
    item=await walk(job,dir,key);
    if(!item&&alive(job))item=await walk(job,dir==='up'?'down':'up',key);
   }
  }
  if(alive(job)&&item?.node?.isConnected){active=key;item.node.scrollIntoView({behavior:'smooth',block:'center'});setProgress('Jumped to prompt '+cached.i);render()}
  else if(route()===job.route)setProgress(job.cancel?'Jump stopped.':'Prompt not available in the loaded conversation. Try Scan full chat again.');
 }catch(err){if(route()===job.route)setProgress('Could not load this prompt.')}
 finally{finishJob(job)}
}
$('#full').onclick=()=>{if(busy){busy.cancel=true;setProgress('Stopping…')}else fullScan(false)};
$('#auto').onchange=()=>{autoScan=$('#auto').checked;save();if(!autoScan){clearTimeout(autoTimer);autoTimer=null}else{autoAttempted=false;scan()}};
function cancelOnIntent(e){if(busy&&!e.composedPath().includes(host)){busy.cancel=true}}
document.addEventListener('wheel',cancelOnIntent,{capture:true,passive:true});
document.addEventListener('touchstart',cancelOnIntent,{capture:true,passive:true});
document.addEventListener('pointerdown',cancelOnIntent,true);
document.addEventListener('keydown',e=>{if(busy&&!e.composedPath().includes(host))busy.cancel=true},true);
function updateHelp(){
 $('.help').hidden=entries.length>0&&!picking;
 if(!picking&&!entries.length)$('#hint').textContent='No prompts detected. Click Detect and then click a visible user message bubble.';
}
function candidateSelectors(n){
 const result=[];
 for(const a of n.attributes){
  if(['data-testid','data-message-role','data-author-role','data-role','data-turn','data-speaker','data-type'].includes(a.name)&&a.value&&a.value.length<100&&!/\d{4,}/.test(a.value))result.push('['+a.name+'='+CSS.escape(a.value)+']');
 }
 const classes=[...n.classList].filter(c=>c.length>1&&!/^(hover:|focus:|active:|group-hover:)/.test(c));
 const meaningful=classes.filter(c=>/user|bubble|message|prompt|query|human/i.test(c));
 for(const c of meaningful)result.push(n.tagName.toLowerCase()+'.'+CSS.escape(c));
 if(classes.length)result.push(n.tagName.toLowerCase()+classes.slice(0,8).map(c=>'.'+CSS.escape(c)).join(''));
 return result;
}
function stopPick(){picking=false;document.removeEventListener('click',choose,true);document.removeEventListener('keydown',cancelPick,true);$('#pick').textContent='Detect from a prompt';updateHelp()}
function cancelPick(e){if(e.key==='Escape')stopPick()}
function choose(e){
 const scope=area();if(e.composedPath().includes(host))return;
 const target=e.target;if(!(target instanceof Element)||!scope.contains(target)||!valid(target))return;
 e.preventDefault();e.stopImmediatePropagation();let best=null;
 for(let n=target,depth=0;n&&n!==scope&&depth<9;n=n.parentElement,depth++){
  if(!valid(n)||!n.textContent.trim())continue;
  for(const selector of candidateSelectors(n)){
   const matches=unique(query(scope,selector));
   if(!matches.includes(n)||matches.length>500)continue;
   const r=n.getBoundingClientRect();
   const score=(matches.length>1?15:0)+(/user|bubble|human|query|prompt/i.test(selector)?18:0)+(r.width<scope.getBoundingClientRect().width*.97?5:0)+Math.min(matches.length,15)-depth*1.5;
   if(!best||score>best.score)best={selector,score};
  }
 }
 stopPick();
 if(best){learned=best.selector;entries=[];loaded=[];signature='';autoAttempted=false;scan();render();$('#hint').textContent='Detector calibrated: '+entries.length+' prompts.'}
 else{$('#hint').textContent='Could not extract a reusable bubble pattern. Try clicking the words of a user prompt.'}
}
$('#pick').onclick=()=>{if(busy){busy.cancel=true;return}if(picking){stopPick();return}picking=true;$('.help').hidden=false;$('#hint').textContent='Click directly on the text inside a user message. Press Esc to cancel.';$('#pick').textContent='Cancel detection';document.addEventListener('click',choose,true);document.addEventListener('keydown',cancelPick,true)};
$('#diagnostics').onclick=()=>{
 const scope=area();
 const info=JSON.stringify({version:'1.2.0',method,counts,markers:userSelectors.map(sel=>[sel,scope.querySelectorAll(sel).length]),main:!!document.querySelector('main,[role="main"]')},null,2);
 const box=$('#diag');box.hidden=false;box.value=info;box.select();
 navigator.clipboard?.writeText(info).catch(()=>{});
};
function render(){
 const q=search.value.toLowerCase().trim(),shown=entries.filter(e=>e.text.toLowerCase().includes(q)),scroll=list.scrollTop;
 list.replaceChildren();
 for(const e of shown){
  const b=document.createElement('button');b.className='entry'+(active===e.key?' active':'')+(!e.node?' cached':'');
  b.title=e.text+(!e.node?' (cached; click to load)':'');b.setAttribute('aria-label',e.i+'. '+e.text);
  const num=document.createElement('span');num.className='num';num.textContent=e.i+'.';
  const txt=document.createElement('span');txt.textContent=e.text;b.append(num,txt);b.onclick=()=>jumpTo(e.key);list.append(b);
 }
 updateCount();size();list.scrollTop=scroll;updateHelp();
}
function schedule(){if(timer)return;timer=setTimeout(()=>{timer=null;scan()},350)}
search.oninput=render;fitBtn.onclick=()=>{fit=!fit;layout();save()};theme.onchange=()=>{layout();save()};$('#hide').onclick=()=>{if(busy)busy.cancel=true;collapsed=true;layout();save()};$('.launcher').onclick=()=>{collapsed=false;layout();scan();save()};$('#refresh').onclick=()=>{scan();render()};
const handle=$('.handle');handle.onpointerdown=e=>{handle.setPointerCapture(e.pointerId);e.preventDefault()};handle.onpointermove=e=>{if(handle.hasPointerCapture(e.pointerId)){width=innerWidth-e.clientX;layout()}};handle.onpointerup=e=>{if(handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId);save()};
new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true});
new ResizeObserver(size).observe(list);window.addEventListener('resize',layout);
document.addEventListener('scroll',e=>{if(!e.composedPath().includes(host))schedule()},{capture:true,passive:true});
setInterval(()=>{if(route()!==lastURL){resetRoute();schedule()}else if(!busy)scan()},2500);
layout();scan();render();
})();
