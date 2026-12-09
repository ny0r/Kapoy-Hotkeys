// ==UserScript==
// @name         Kapoy Annotations & Hotkeys
// @namespace    http://tampermonkey.net/
// @version      6.8
// Release note: Safer undo and redo, opt-in suggestion keys and debounced matching
// Release note: Quick Copy, usage counts, recent sorting and bulk category tools
// Release note: Theme contrast, resilient update links and browser regression coverage
// @updateURL    https://raw.githubusercontent.com/ny0r/Kapoy-Hotkeys/main/Kapoy-Hotkeys.user.js
// @downloadURL  https://raw.githubusercontent.com/ny0r/Kapoy-Hotkeys/main/Kapoy-Hotkeys.user.js
// @homepageURL  https://github.com/ny0r/Kapoy-Hotkeys
// @supportURL   https://github.com/ny0r/Kapoy-Hotkeys/issues
// @description  Annotation formatting and a searchable text expander manager
// @match        https://mbo.minted.com/mbo-proof-item-detail*
// @grant        GM_addValueChangeListener
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// @connect      raw.githubusercontent.com
// @run-at       document-idle
// ==/UserScript==
(() => {
  'use strict';
  if (location.pathname !== '/mbo-proof-item-detail' || window.top !== window.self) return;
  const STORAGE = 'kapoy_hotkeys_v30';
  let items = GM_getValue(STORAGE, (Array.isArray(GM_getValue('kapoy_hotkeys_v21', []))?GM_getValue('kapoy_hotkeys_v21', []):[]).map(x => ({...x,type:'keyboard',trigger:'',activation:'Space'})));
  let enabled = GM_getValue('kapoy_enabled', true), busy = false, recording = false, panel = null, draft = null, selected = -1, dirty = false, query = '', filter = 'all';
  const existingAppearance=GM_getValue('kp4_prefs',null);
  let prefs=GM_getValue('kp4_prefs',{theme:'dark',palette:{code:'KeyJ',ctrl:true,alt:true},compact:false,mini:false,sidebarCollapsed:false}), stats=GM_getValue('kp4_stats',{}), trash=GM_getValue('kp4_trash',[]), palette=null, target=null, undo=null;
  if(prefs.sidebarCollapsed==null)prefs.sidebarCollapsed=false;
  if(!prefs.compact41){delete prefs.rect;prefs.compact41=true;GM_setValue('kp4_prefs',prefs);}
  Object.assign(prefs,{accentTheme:prefs.accentTheme||'lavender',fontSize:prefs.fontSize||13,sideWidth:prefs.sideWidth||31,sort:prefs.sort||'manual',suggestions:prefs.suggestions??true,strictFields:prefs.strictFields??false,fieldSelector:prefs.fieldSelector||'',confirmExpansion:prefs.confirmExpansion??false});
  Object.assign(prefs,{fontFamily:prefs.fontFamily||'system',fontWeight:prefs.fontWeight||400,activationKey:prefs.activationKey||'F8'});
  // Safety state is separate from the user's notes and theme preferences.
  let safety=GM_getValue('kp66_safety',{safe:false,format:true,selector:'',legacy:false});
  if(!['all','approved','likely'].includes(safety.fieldMode)){safety.fieldMode='all';GM_setValue('kp66_safety',safety);}
  const metrics66={events:0,errors:0,lookups:0,lookupMs:0,network:0,blocked:0};
  const onProof=()=>location.pathname==='/mbo-proof-item-detail'&&window.top===window.self;
  const activeSafety=()=>onProof()&&!safety.safe;
  const guard66=fn=>function(...args){try{return fn.apply(this,args);}catch{metrics66.errors++;return undefined;}};
  const listen66=(type,fn,options)=>document.addEventListener(type,guard66(function(e){if(!activeSafety())return;metrics66.events++;return fn(e);}),options);
  function saveSafety(){GM_setValue('kp66_safety',safety);}
  const savePrefs=()=>GM_setValue('kp4_prefs',prefs);
  const id=()=>crypto.randomUUID?.()||Math.random().toString(36).slice(2);
  const normalize=x=>({...x,id:x.id||id(),category:x.category||'',aliases:x.aliases||'',prefix:x.prefix||''});
  if(!Array.isArray(items)){GM_setValue('kp67_corrupt_library',items);items=GM_getValue('kp4_backup',[]);if(!Array.isArray(items))items=[];}
  const invalid67=items.filter(x=>!validNote(x));if(invalid67.length)GM_setValue('kp67_invalid_notes',invalid67);items=items.filter(validNote).map(normalize);
  if(!Array.isArray(GM_getValue(STORAGE,null))||JSON.stringify(GM_getValue(STORAGE,null))!==JSON.stringify(items))GM_setValue(STORAGE,items);
  let libraryBase67=JSON.parse(JSON.stringify(items));
  let recent67=GM_getValue('kp67_recent',{})||{};
  function mergeLibrary67(base,local,remote){
    const b=new Map(base.map(x=>[x.id,x])),l=new Map(local.map(x=>[x.id,x])),r=new Map(remote.map(x=>[x.id,x]));
    const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
    const conflicts=[];
    for(const [id,old] of b){
      const next=l.get(id),other=r.get(id);
      if(same(old,next))continue;
      if(!same(old,other)&&!same(next,other)){conflicts.push(id);continue;}
      if(next)r.set(id,next);else r.delete(id);
    }
    for(const [id,x] of l)if(!b.has(id)){if(r.has(id)&&!same(r.get(id),x))conflicts.push(id);else r.set(id,x);}
    const order=local.map(x=>x.id),baseOrder=base.map(x=>x.id);
    const reordered=JSON.stringify(order.filter(id=>b.has(id)))!==JSON.stringify(baseOrder.filter(id=>l.has(id)));
    const ids=reordered?[...new Set([...order,...r.keys()])]:[...r.keys()];
    return {items:ids.filter(id=>r.has(id)).map(id=>r.get(id)),conflicts};
  }
  function readLibrary67(){const raw=GM_getValue(STORAGE,null);return Array.isArray(raw)?raw.filter(validNote).map(normalize):libraryBase67;}
  function syncLibrary67(){if(dirty||panel&&panel.dataset.view!=='shortcuts')return;const latest=readLibrary67();if(JSON.stringify(latest)===JSON.stringify(libraryBase67))return;items=latest;libraryBase67=JSON.parse(JSON.stringify(latest));index66=null;if(panel){renderList();toast('Shortcuts synchronized from another tab');}}
  function usedAt67(x){return Math.max(Number(x.lastUsed)||0,Number(recent67?.[x.id])||0);}
  
  const $ = (s, root=document) => root.querySelector(s);
  const make = (tag, text, cls) => { const e=document.createElement(tag); if(text!=null)e.textContent=text; if(cls)e.className=cls; return e; };
  const paths={photos:'M4 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM2 16l5-5 4 4 3-3 6 6M15 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',compose:'M12 20h9M16 4l4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15z',annotations:'M4 4h16v12H9l-5 4zM8 8h8M8 12h5',library:'M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 3 15-4 1z',recovery:'M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5M12 7v5l3 2',plus:'M12 5v14M5 12h14',search:'m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',stats:'M3 3v18h18M8 16v-4m5 4V7m5 9v-7',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',upload:'M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',copy:'M8 8h13v13H8zM16 8V3H3v13h5',check:'m5 12 4 4L19 6',close:'m6 6 12 12M18 6 6 18',star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z',command:'M9 7V5a2 2 0 1 0-2 2h10a2 2 0 1 0-2-2v14a2 2 0 1 0 2-2H7a2 2 0 1 0 2 2z',flask:'M9 3h6m-5 0v7L5 19a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2l-5-9V3M8 15h8',sidebar:'M4 5h4v14H4zM11 7h9M11 12h9M11 17h9'};
  function ico(name){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'15',height:'15',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);path.setAttribute('d',paths[name]);svg.append(path);return svg;}
  const btn = (text, fn, cls='') => {const e=make('button',text,cls);e.type='button';e.addEventListener('click',fn);const icons={'Photo Tray':'photos','Compose':'compose','Annotations':'annotations','Library':'library','Recovery':'recovery','+ New shortcut':'plus','Settings':'settings','Stats':'stats','Backup':'download','Import':'upload','Trash':'trash','Delete':'trash','Duplicate':'copy','Save shortcut':'check','×':'close'};if(icons[text]){e.replaceChildren(ico(icons[text]),make('span',text==='+ New shortcut'?'New shortcut':text));e.classList.add('icon-btn');if(text==='×'||text==='Delete'){e.lastChild.className='sr-only';e.title=text==='×'?'Close':text;}}return e;};
  const style=make('style');
  // CSS only: no mutation of Minted annotation text nodes, no observer.
  style.textContent='#annotation-container{white-space:pre-wrap!important;tab-size:4;overflow-wrap:anywhere} #annotation-container .annotation{white-space:pre-wrap!important;margin-bottom:6px}';
  function annotationStyle66(){style.remove();if(activeSafety()&&safety.format)document.head.append(style);}
  annotationStyle66();
  const host=make('div');host.id='kapoy-hotkeys-root';document.body.append(host);const root=host.attachShadow({mode:'open'});
  const css=make('style');css.textContent=`
  :host{all:initial;font:13px/1.5 system-ui,sans-serif;color:#f4f4f5;--bg:#18181b;--surface:#222226;--line:#38383e;--muted:#a1a1aa;--accent:#a5b4fc} *{box-sizing:border-box} button,input,select,textarea{font:inherit} button{cursor:pointer;border:1px solid var(--line);background:var(--surface);color:#f4f4f5;border-radius:8px;padding:8px 12px} button:hover{border-color:#777780} button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px} button.primary{background:var(--accent);color:#18181b;border-color:transparent;font-weight:650} button.ghost{background:transparent;border-color:transparent} button.danger{color:#fda4af} button:disabled{opacity:.4;cursor:default} input,select,textarea{width:100%;min-width:0;color:#f4f4f5;background:#121215;border:1px solid var(--line);border-radius:8px;padding:10px;outline:none} textarea{resize:vertical;min-height:130px} input[type=checkbox]{width:auto;accent-color:var(--accent)} label{display:block;font-weight:550;margin:0 0 6px} .muted{color:var(--muted);font-size:12px} .launcher{position:fixed;bottom:20px;right:20px;z-index:2147483000;box-shadow:0 4px 20px #0005;background:var(--bg);font-weight:650} .dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--accent);margin-right:8px} .off .dot{background:#71717a} .panel{position:fixed;right:20px;bottom:70px;width:min(820px,calc(100vw - 40px));height:min(600px,calc(100vh - 100px));z-index:2147483001;background:var(--bg);border:1px solid var(--line);border-radius:16px;box-shadow:0 20px 70px #0008;display:flex;flex-direction:column;overflow:hidden} .header,.footer{display:flex;align-items:center;gap:10px;padding:16px 20px;border-bottom:1px solid var(--line)} .footer{border-bottom:0;border-top:1px solid var(--line);padding:12px 20px;flex-wrap:wrap} .grow{flex:1;min-width:0} h2{font-size:17px;margin:0;font-weight:700} h3{font-size:15px;margin:0 0 12px} .layout{display:grid;grid-template-columns: minmax(220px, 36%) minmax(0,1fr);flex:1;min-height:0} .sidebar{border-right:1px solid var(--line);display:flex;flex-direction:column;min-height:0;padding:14px;gap:10px} .list{overflow:auto;flex:1;min-height:0} .entry{width:100%;text-align:left;display:block;margin:0 0 5px;background:transparent;border-color:transparent;padding:10px} .entry.active{background:#2b2b38;border-color:#555573} .entry-top{display:flex;justify-content:space-between;gap:8px;align-items:center} .trigger{font:600 13px ui-monospace,monospace;color:var(--accent);overflow-wrap:anywhere} .preview{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);margin-top:4px;font-size:12px} .editor{padding:20px;overflow:auto;min-height:0} .field{margin-bottom:16px} .pair{display:grid;grid-template-columns:1fr 1fr;gap:12px} .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap} .empty{padding:30px 10px;color:var(--muted);text-align:center} .test{border-top:1px solid var(--line);padding-top:14px;margin-top:18px} .test textarea{min-height:65px} .toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:2147483002;background:var(--surface);border:1px solid var(--line);padding:10px 16px;border-radius:9px;box-shadow:0 4px 20px #0006} .recording{border-color:var(--accent);color:var(--accent)} @media(max-width:650px){.panel{right:8px;bottom:62px;width:calc(100vw - 16px);height:calc(100vh - 80px)} .layout{grid-template-columns:1fr;grid-template-rows:minmax(110px,35%) minmax(0,1fr)} .sidebar{border-right:0;border-bottom:1px solid var(--line)} .editor{padding:14px}.header,.footer{padding:10px 14px}.launcher{right:8px;bottom:10px}}
  /* Refined workspace */
  :host{--bg:#15171d;--surface:#20232c;--line:#30343f;--muted:#a4aaba;--accent:#b9b6ff;font:14px/1.5 system-ui,sans-serif;color-scheme:dark}
  .launcher{top:18px;bottom:auto;right:22px;border-radius:13px;padding:11px 17px;background:#21232e;border-color:#44465b;display:flex;align-items:center;gap:8px;box-shadow:0 8px 24px #0005}.launcher .dot{margin:0;box-shadow:0 0 0 4px #b9b6ff18}.launcher:hover{background:#303247}
  .panel{top:72px;bottom:auto;right:22px;width:min(900px,calc(100vw - 44px));height:min(730px,calc(100vh - 92px));border-radius:20px;box-shadow:0 24px 90px #0009,0 0 0 1px #ffffff08;animation:kp-in .16s ease-out}
  @keyframes kp-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}
  .header{padding:20px 24px;background:linear-gradient(115deg,#27283a,#1a1c24 70%);gap:13px}.brand{display:grid;place-items:center;width:44px;height:44px;border-radius:13px;background:#b9b6ff;color:#171825;font-size:23px;font-weight:800;box-shadow:0 4px 18px #b9b6ff24}.header h2{font-size:21px;letter-spacing:-.6px}.header .muted{font-size:10px;letter-spacing:1.5px;font-weight:700}.header .ghost{font-size:22px;padding:4px 10px}.header label{margin:0;font-size:12px}
  .layout{grid-template-columns:minmax(230px,34%) minmax(0,1fr)}.sidebar{background:#191b23;padding:18px;gap:12px}.sidebar>.primary{padding:12px;text-align:left}.sidebar input,.sidebar select{font-size:12px}.section-label{font-size:10px;letter-spacing:1.4px;color:var(--muted);font-weight:750;margin:5px 2px 0}.entry{padding:12px;border-radius:11px;position:relative}.entry:hover{background:#252836;border-color:transparent}.entry.active{background:#292b40;border-color:#55567e}.entry.active:before{content:'';position:absolute;left:0;top:10px;bottom:10px;width:3px;border-radius:3px;background:var(--accent)}.trigger{background:#b9b6ff15;border:1px solid #b9b6ff25;padding:3px 8px;border-radius:6px;font-size:14px}.entry-top .muted{font-size:10px;background:#ffffff08;padding:3px 7px;border-radius:5px}.preview{margin-top:8px}.editor{padding:24px 28px;background:radial-gradient(ellipse at top right,#24263855,transparent 55%)}.editor>h3{font-size:22px;letter-spacing:-.5px;margin-bottom:20px}.field{margin-bottom:17px}.field label{font-size:12px;color:#cdd1df}.field label>input,.field label>select,.field label>textarea,.field label>button{display:block;margin-top:7px}.field textarea{min-height:138px;line-height:1.65}.field input,.field select,.field textarea{background:#101219;border-color:#343847;padding:12px}.field input:hover,.field textarea:hover,.field select:hover{border-color:#626681}.editor>.row{margin-top:12px}.primary{box-shadow:0 3px 12px #0002}.primary:hover{filter:brightness(1.09)}button{transition:background .12s,border-color .12s}.test{border:1px solid #35394a;border-radius:13px;padding:16px;background:#1c1f2a;margin-top:24px}.test h3{font-size:14px;margin-bottom:4px}.test textarea{margin-top:12px;background:#11131b;min-height:75px}.test button{padding:5px 10px;font-size:12px}.footer{background:#191b23;padding:13px 24px}.status:before{content:'●';color:var(--accent);margin-right:8px;font-size:10px}.count{background:#292c39;padding:4px 9px;border-radius:7px}.empty{border:1px dashed #3b3e50;border-radius:10px;margin-top:8px}.toast{background:#282b3b;border-color:#555778;border-radius:12px}.list,.editor{scrollbar-width:thin;scrollbar-color:#44485c transparent}
  @media(max-width:650px){.launcher{top:10px;right:10px;bottom:auto}.panel{top:58px;bottom:auto;right:8px;width:calc(100vw - 16px);height:calc(100vh - 70px)}.layout{grid-template-columns:1fr;grid-template-rows:minmax(155px,34%) minmax(0,1fr)}.sidebar{padding:10px;gap:6px}.editor{padding:16px}.header,.footer{padding:12px}.brand{width:34px;height:34px}.header h2{font-size:17px}}
  @media(prefers-reduced-motion:reduce){.panel{animation:none}button{transition:none}}
  `;root.append(css);
  css.textContent+=` :host([data-light]){color-scheme:light;--bg:#f6f7fb;--bg2:#eef1fb;--surface:#ffffff;--surface-2:#f6f7fd;--line:#d4d9ea;--muted:#5e657d;--accent:#7b68ee;--accent2:#e897c4;--accent3:#7dc7a7;--text:#1b2133} :host([data-light]) .panel,:host([data-light]) .header,:host([data-light]) .sidebar,:host([data-light]) .editor,:host([data-light]) .footer,:host([data-light]) .test,:host([data-light]) .launcher,:host([data-light]) .toast{color:var(--text)} :host([data-light]) button,:host([data-light]) input,:host([data-light]) textarea,:host([data-light]) select{background:#fff;color:var(--text);border-color:var(--line)} :host([data-light]) .primary,:host([data-light]) .brand{background:linear-gradient(135deg,var(--accent),#b69cff);color:white} :host([data-light]) .panel{background:linear-gradient(160deg,#ffffff,#f6f7fd 45%,#eef0fb)} :host([data-light]) .sidebar{background:linear-gradient(180deg,#f9faff,#f4f6fd)} :host([data-light]) .editor{background:linear-gradient(160deg,#ffffff,#fbfbff)} :host([data-light]) .header{background:linear-gradient(135deg,#f7f5ff,#ffeef7 52%,#f6fff8)} :host([data-light]) .entry{background:#ffffff;border-color:#e1e4f0} :host([data-light]) .entry.active{background:linear-gradient(135deg,#ede8ff,#fff2f8)} :host([data-light]) .field label,:host([data-light]) .section-label{color:#454d64} :host([data-light]) .trigger{background:#f1edff;color:#5e4cc4;border-color:#e2dcff} :host([data-light]) .test,:host([data-light]) .palette{background:linear-gradient(160deg,#ffffff,#f7f8fd)} :host([data-light]) .status:before{color:var(--accent)} .panel{resize:both;min-width:min(340px,95vw);min-height:300px;max-width:98vw;max-height:95vh}.header{cursor:move;touch-action:none}.compact .entry{padding:6px}.compact .editor{padding:12px}.palette{position:fixed;top:14vh;left:50%;transform:translateX(-50%);width:min(560px,94vw);max-height:70vh;overflow:auto;background:linear-gradient(160deg,var(--bg),var(--bg2));border:1px solid var(--line);border-radius:18px;padding:18px;z-index:2147483003;box-shadow:0 24px 80px #0009}.palette .entry:focus{outline:2px solid var(--accent)}.tools{display:flex;gap:6px;flex-wrap:wrap}.tools button{font-size:12px}.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.metrics div{background:var(--surface);padding:12px;border-radius:10px;border:1px solid var(--line)}.metrics strong{display:block;font-size:22px}.entry[draggable=true]{cursor:grab}`;
  css.textContent+=`
  :host{font:13px/1.45 Inter,"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;color-scheme:dark;--bg:#0d1017;--bg2:#151824;--surface:#171b26;--surface-2:#1c2130;--line:#2e3446;--muted:#a9b0c4;--accent:#c8bcff;--accent2:#f1b5d9;--accent3:#bcead7;--text:#f6f4ff}
  .panel{width:min(760px,calc(100vw - 32px));height:min(620px,calc(100vh - 92px));top:66px;right:16px;border-radius:20px;min-height:300px;max-height:calc(100vh - 16px);background:linear-gradient(165deg,#090b11 0%,#111522 34%,#181525 100%);border:1px solid #3a3f53;box-shadow:0 24px 90px #000a,0 0 0 1px #ffffff08}
  .header{padding:14px 16px;gap:10px;background:linear-gradient(135deg,#1d2231 0%,#251f36 36%,#1a1c29 70%,#161925 100%);border-bottom:1px solid #31364b}.brand{width:40px;height:40px;border-radius:13px;background:linear-gradient(135deg,var(--accent),#ead6ff);box-shadow:0 8px 22px #b8b2ff26;color:#12131b}.brand svg{width:22px;height:22px}.header h2{font-size:18px;letter-spacing:-.35px;color:var(--text)}.header .muted{font-size:10px;letter-spacing:1.3px;font-weight:700;color:#d7dbed}.header .ghost{padding:6px 8px;font-size:14px;border-radius:10px}.header .ghost:hover{background:#ffffff0d}
  .layout{grid-template-columns:minmax(205px,31%) minmax(0,1fr);background:transparent;flex:1;min-height:0}.panel.sidebar-collapsed .layout{grid-template-columns:minmax(0,1fr)}.panel.sidebar-collapsed .sidebar{display:none}
  .sidebar{padding:14px 14px 12px;gap:10px;background:linear-gradient(180deg,#0f131d 0%,#141826 100%);border-right:1px solid #303549}.sidebar>.primary{padding:10px 12px;justify-content:center;font-size:13px;font-weight:700;border-radius:12px;background:linear-gradient(135deg,var(--accent),#d8c9ff);color:#11131a;border:0;box-shadow:0 8px 18px #baadff22}.sidebar>.primary:hover{filter:brightness(1.04)}
  .editor{padding:14px 18px;background:linear-gradient(160deg,#121622 0%,#151928 100%);overflow-y:auto;overflow-x:hidden;min-height:0}.editor>h3{font-size:18px;letter-spacing:-.25px;margin:0 0 12px;color:var(--text)}
  .field{margin-bottom:10px}.field label{font-size:11px;margin:0;font-weight:700;letter-spacing:.25px;color:#d9def0;text-transform:none}.field label>input,.field label>select,.field label>textarea,.field label>button{display:block;margin-top:5px}
  input,select,textarea,.field input,.field select,.field textarea{padding:9px 11px;border-radius:11px;font-size:12.5px;background:#0d111a;border:1px solid #343a4d;color:var(--text);box-shadow:inset 0 1px 0 #ffffff05}.field input:hover,.field select:hover,.field textarea:hover,input:hover,select:hover,textarea:hover{border-color:#535a72}.field textarea{min-height:74px;line-height:1.5}
  .pair{gap:10px}.row{gap:8px;flex-wrap:wrap}.editor>.row{margin-top:10px}.switches{display:grid;grid-template-columns:1fr 1fr;gap:7px 14px;margin:8px 0}.switches label{font-weight:500;margin:0;gap:6px;font-size:12px;color:#e5e8f3;display:flex;align-items:center}.switches input{margin:0}.advanced{margin:8px 0;color:var(--muted);font-size:11px}.advanced summary{cursor:pointer;color:#cfc4ff}.advanced p{margin:6px 0}.advanced .field{margin-top:6px}
  .test{padding:12px 13px;margin-top:14px;border-radius:14px;background:linear-gradient(180deg,#1a1f2d,#181c29);border:1px solid #343a4e}.test h3{font-size:13px;margin:0 0 4px;color:var(--text)}.test .muted{font-size:11px}.test textarea{margin-top:8px;background:#0f1320;min-height:50px;height:54px;padding:9px 11px}.test button{font-size:11px;padding:4px 6px}
  .footer{padding:9px 12px;gap:8px;background:linear-gradient(180deg,#131722,#10131c);border-top:1px solid #303549}.tools{gap:4px}.tools button{font-size:11.5px;background:transparent;border-color:transparent;padding:6px 7px;border-radius:10px;color:#d9deee}.tools button:hover{background:#ffffff0a;border-color:#ffffff10}.footer .status{font-size:11px;color:var(--muted)}.status:before{content:'●';color:var(--accent3);margin-right:8px;font-size:10px}.count{font-size:11px;padding:4px 8px;border-radius:999px;background:#ffffff0b;border:1px solid #ffffff12;color:#e9ebf5}
  .entry{padding:10px 11px;margin-bottom:7px;border:1px solid #303649;border-radius:12px;background:linear-gradient(180deg,#181c27,#141823);box-shadow:inset 0 1px 0 #ffffff04}.entry:hover{background:linear-gradient(180deg,#1d2130,#171b29)}.entry.active{background:linear-gradient(135deg,#25273c 0%,#231f33 52%,#1d2430 100%);border-color:#565a7c;box-shadow:0 0 0 1px #ffffff06,inset 0 1px 0 #ffffff06}.entry.active:before{content:'';position:absolute;left:0;top:10px;bottom:10px;width:3px;border-radius:4px;background:linear-gradient(180deg,var(--accent),var(--accent2))}.trigger{background:#c8bcff14;border:1px solid #c8bcff2a;padding:4px 8px;border-radius:8px;font-size:12px;color:#d8d1ff;font-weight:700}.preview{margin-top:6px;color:#eef1fb;font-size:12.5px;line-height:1.35}.category{display:block;color:var(--muted);font-size:10.5px;margin-top:3px}.entry-top .muted{font-size:10px;padding:2px 6px;border-radius:999px;background:#ffffff0a;color:#d2d6e7}.entry-top svg{width:12px;height:12px;color:var(--accent2)}.section-label{font-size:10px;letter-spacing:1.5px;color:#c3c8dc;font-weight:800;margin:4px 2px 0}.empty{padding:18px 10px;border:1px dashed #3a4054;border-radius:12px;color:var(--muted);background:#ffffff03;margin-top:4px}
  .launcher{top:14px;right:16px;bottom:auto;padding:9px 13px;border-radius:14px;font-size:12.5px;background:linear-gradient(180deg,#212530,#191c26);border:1px solid #3d4256;box-shadow:0 10px 30px #0006;color:var(--text)}.launcher .dot{margin:0;box-shadow:0 0 0 4px #c8bcff18;background:linear-gradient(180deg,var(--accent),#e6d8ff)}.launcher:hover{background:linear-gradient(180deg,#272b38,#1f2330)}.off .dot{background:#787d90;box-shadow:none}
  .icon-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 10px}.icon-btn svg{flex:none}.icon-btn span{white-space:nowrap}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .search-wrap{position:relative}.search-wrap svg{position:absolute;top:10px;left:10px;color:var(--muted);pointer-events:none}.search-wrap input{padding-left:32px}
  .master-switch{display:flex;align-items:center;position:relative;cursor:pointer;margin:0}.master-switch input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}.track{width:34px;height:19px;border:1px solid #50556a;background:#212634;border-radius:20px;display:block;pointer-events:none;box-shadow:inset 0 1px 0 #ffffff0b}.track:after{content:'';display:block;width:13px;height:13px;border-radius:50%;background:#b8bfd2;margin:2px;transition:transform .12s}.master-switch input:checked+.track{background:linear-gradient(135deg,var(--accent),#ddc8ff);border-color:transparent}.master-switch input:checked+.track:after{transform:translateX(15px);background:#11131a}.master-switch input:focus-visible+.track{outline:2px solid var(--accent)}
  .sidebar-toggle{width:34px;height:34px;padding:0;display:grid;place-items:center;border-radius:10px}.sidebar-toggle svg{width:16px;height:16px}.sidebar-toggle.is-collapsed{background:#ffffff10;border-color:#4b5168}
  .palette{width:min(520px,94vw);padding:14px}.compact .editor{padding:12px}.compact .entry{padding:6px}.compact .field{margin-bottom:6px}
  .list{overflow:auto;padding-right:2px}.list,.palette{scrollbar-width:thin;scrollbar-color:#464c61 transparent}.editor{scrollbar-width:thin;scrollbar-color:#464c61 transparent;overscroll-behavior:contain}
  @media(max-width:700px){.launcher{top:10px;right:10px}.panel{top:58px;right:8px;width:calc(100vw - 16px);height:calc(100vh - 70px)}.layout{grid-template-columns:1fr;grid-template-rows:minmax(145px,34%) minmax(0,1fr)}.panel.sidebar-collapsed .layout{grid-template-rows:minmax(0,1fr)}.panel.sidebar-collapsed .sidebar{display:none}.sidebar{padding:10px}.editor{padding:12px}.footer .status{display:none}}
`;
  css.textContent+=`
  :host{font-size:var(--kp-font,13px)} .panel .field input,.panel .field select,.panel .field textarea{font-size:var(--kp-font,13px)}
   .layout{transition:grid-template-columns .18s ease} .editor{overflow:auto;scrollbar-width:thin;scrollbar-color:#464c61 transparent} .savebar{position:sticky;bottom:0;z-index:2;background:var(--bg);padding:7px 0;border-top:1px solid var(--line)}
  .suggest{position:fixed;z-index:2147483004;width:min(390px,96vw);max-height:240px;overflow:auto;background:linear-gradient(145deg,var(--bg),var(--bg2));border:1px solid var(--line);border-radius:12px;padding:7px;box-shadow:0 12px 35px #0008}.suggest .entry{margin:3px 0}.suggest .chosen{border-color:var(--accent)} .heat{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:10px 0}.heat span{padding:5px;border-radius:4px;text-align:center;font-size:11px;color:var(--text)}
  .sidebar>.primary,.brand,.master-switch input:checked+.track{background:linear-gradient(135deg,var(--accent),var(--accent2))} .entry.active{border-color:var(--accent)} .trigger{color:var(--accent)} .panel{border-color:var(--line)} .editor>h3{font-size:calc(var(--kp-font,13px) + 4px)}
  
  `;
  css.textContent+=` .editor{overflow-y:auto;min-height:0} .v6-actions{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.v6-card{padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);margin:7px 0}.v6-card p{margin:4px 0;white-space:pre-wrap;overflow-wrap:anywhere}.v6-card label{font-weight:400}.v6-preview{min-height:100px;white-space:pre-wrap}.panel.focus-mode .sidebar{display:none}.panel.focus-mode .layout{grid-template-columns:minmax(0,1fr)}.savebar{position:sticky;bottom:0;background:var(--bg);padding:7px 0;z-index:2}.tools{flex-wrap:wrap}.v6-card small{color:var(--muted)} `;
  css.textContent+=`
  .panel{display:flex;flex-direction:column;overflow:hidden;max-height:calc(100dvh - 12px)}
  .header,.footer{flex:none;min-width:0}
  .layout{flex:1 1 0;min-height:0;overflow:hidden}
  .editor{min-width:0;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:12px 14px;scroll-behavior:auto}
  .sidebar{min-width:0;overflow:hidden}.list{overflow-x:hidden;overscroll-behavior:contain}
  .footer{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 8px;padding:7px 10px;align-items:center}
  .footer .tools{grid-column:1/-1;display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:3px;min-width:0}
  .footer .tools button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;padding:5px 1px;font-size:10px;line-height:1.2;border-radius:7px}
  .footer .tools button svg{width:15px;height:15px;color:var(--accent)}
  .footer .tools button span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .footer .status{display:block;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:10px}
  .footer .count{justify-self:end;white-space:nowrap;font-size:10px}
  .savebar{position:static;padding:6px 0;background:transparent;border-top:1px solid var(--line)}
  .panel.focus-mode .layout,.panel.sidebar-collapsed .layout{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
  @media(max-width:600px){.footer .tools{grid-template-columns:repeat(5,minmax(0,1fr))}.footer .tools button{font-size:10px;flex-direction:row;gap:4px}.footer .tools button svg{width:12px;height:12px}}
  @media(max-width:380px){.footer .tools button{flex-direction:column;gap:2px}}
  `;
  
  css.textContent+=`
  .editor .row{gap:8px;row-gap:8px}
  .editor > button,.editor .v6-card > button,.editor .kp-release-details > button{margin:4px 8px 4px 0}
  .editor > input:not([type=checkbox]),.editor > select,.editor > textarea{margin-bottom:8px}
  .editor .kp-library-actions{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px;align-items:center}
  .editor .kp-library-actions button{margin:0;padding:8px 11px;max-width:100%}
  .editor .savebar{gap:8px}.editor .v6-card .row{gap:8px}
  .footer .tools{gap:5px}.palette .row,.kp-update-notice .row{gap:8px}
  `;
    const THEME_GROUPS=[["Signature",[["Midnight Lavender","#0C0C14","#20182E","#C4B5FD","#F0B9DB"],["Obsidian Rose","#100D12","#2B1825","#F5B8D0","#D8B4FE"],["Aurora Mint","#091310","#142B28","#A7F3D0","#BAE6FD"],["Midnight Ocean","#090F1D","#172740","#93C5FD","#C4B5FD"],["Black Peach","#120E0D","#2B201C","#FFD0B5","#F5B8D0"],["Carbon Silver","#090909","#242429","#E4E4E7","#A1A1AA"],["Cosmic Purple","#0C0818","#25183F","#C084FC","#818CF8"],["Dark Sakura","#130D17","#301D32","#F9A8D4","#DDD6FE"],["Nordic Frost","#10151C","#202F3C","#BAE6FD","#D1FAE5"]]],["Soft Pastel",[["Lavender Dream","#0e0c16","#2b2040","#c4b5fd","#f5bde6"],["Strawberry Milk","#150d12","#35202b","#f9a8d4","#fecdd3"],["Matcha Cream","#0d1410","#20382b","#bbf7d0","#d9f99d"],["Blueberry Mist","#0c101c","#242b48","#a5b4fc","#bae6fd"],["Peach Blossom","#160e0c","#39251d","#fed7aa","#fbcfe8"],["Buttercream","#15130b","#38301c","#fef08a","#fed7aa"]]],["Premium Dark",[["AMOLED Black","#000000","#151515","#e4e4e7","#a1a1aa"],["Black Diamond","#08090c","#20232b","#cbd5e1","#94a3b8"],["Royal Amethyst","#0e0817","#30194a","#d8b4fe","#a78bfa"],["Champagne Gold","#100e09","#302719","#f5dfa4","#d6b980"],["Emerald Noir","#07110d","#143527","#6ee7b7","#a7f3d0"],["Ruby Noir","#14090d","#3c1520","#fda4af","#fb7185"]]],["Neon & Futuristic",[["Cyber Purple","#0c0718","#25134a","#c084fc","#818cf8"],["Electric Blue","#050c19","#102c48","#60a5fa","#22d3ee"],["Neon Tokyo","#10091a","#32163d","#f472b6","#a78bfa"],["Matrix Green","#050d07","#12321d","#4ade80","#bef264"],["Solar Flare","#190b08","#482116","#fb923c","#facc15"],["Arctic Cyan","#07141a","#153542","#67e8f9","#99f6e4"]]],["Nature & Aesthetic",[["Forest Twilight","#0c130e","#243526","#a3b18a","#d4e7b7"],["Ocean Abyss","#060f19","#173447","#7dd3fc","#5eead4"],["Desert Sunset","#170f10","#442927","#fdba74","#fda4af"],["Cherry Blossom","#180e18","#38243b","#fbcfe8","#e9d5ff"],["Mocha Espresso","#130f0c","#352820","#d6b69b","#e7d5bf"],["Northern Lights","#091418","#20313d","#86efac","#c4b5fd"]]]];

  const legacyThemes={lavender:['#090b11','#181525','#c8bcff','#f1b5d9'],pink:['#090b11','#181525','#f5b8cf','#e1c1fa'],mint:['#090b11','#181525','#bcead7','#c7dcfa'],blue:['#090b11','#181525','#b6d4fa','#c8bcff'],peach:['#090b11','#181525','#ffd0b5','#f1b5d9'],mono:['#090b11','#181525','#dedee5','#a8a8b4']};
  const themeId=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  const themeCatalog=THEME_GROUPS.flatMap(([group,rows])=>rows.map(([name,bg,end,a,b])=>({id:themeId(name),group,name,bg,end,a,b,angle:155,intensity:100})));
  const hexOk=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
  function validCustomTheme(t){return !!t&&['bg','end','a','b'].every(k=>hexOk(t[k]))&&Number.isFinite(t.angle)&&t.angle>=0&&t.angle<=360&&Number.isFinite(t.intensity)&&t.intensity>=0&&t.intensity<=100;}
  function themeConfig(p){
    const base=themeCatalog.find(t=>t.id===p.gradientTheme);
    if(p.gradientTheme==='custom'&&validCustomTheme(p.customGradient))return p.customGradient;
    if(base)return base;
    const [bg,end,a,b]=legacyThemes[p.accentTheme]||legacyThemes.lavender;
    return {bg,end,a,b,angle:165,intensity:100};
  }
  function mixHex(a,b,n){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return '#'+[16,8,0].map(k=>Math.round(((x>>k)&255)*(1-n)+((y>>k)&255)*n).toString(16).padStart(2,'0')).join('');}
  function luminance(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);}
  function contrastText(c){return luminance(c)>.179?'#08090c':'#ffffff';}
  function contrastRatio68(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
  function readableGradient68(a,b){const ink=[ '#000000','#ffffff' ].sort((x,y)=>Math.min(contrastRatio68(y,a),contrastRatio68(y,b))-Math.min(contrastRatio68(x,a),contrastRatio68(x,b)))[0];if(Math.min(contrastRatio68(ink,a),contrastRatio68(ink,b))>=4.5)return {a,b,ink};const fallback=contrastRatio68('#000000',a)>=4.5?'#000000':'#ffffff';let end=b;for(let i=1;i<=20&&contrastRatio68(fallback,end)<4.5;i++)end=mixHex(b,a,i/20);return {a,b:end,ink:fallback};}
  function themeTokens(t){const bg=readableGradient68(t.bg,mixHex(t.bg,t.end,t.intensity/100)),accent=readableGradient68(t.a,t.b),end=bg.b;return {'--kp-base':bg.a,'--kp-end':end,'--kp-surface':mixHex(t.bg,end,.55),'--kp-input':mixHex(t.bg,'#ffffff',.045),'--kp-border':mixHex(t.bg,'#ffffff',.18),'--kp-ink':accent.ink,'--kp-accent-end':accent.b,'--kp-angle':t.angle+'deg','--kp-text':bg.ink};}
  function initialTheme(p,existing){if(!p.gradientTheme)p.gradientTheme=existing?'legacy':'amoled-black';if(!Array.isArray(p.favoriteThemes))p.favoriteThemes=[];}
  initialTheme(prefs,existingAppearance);
  function applyGradientTheme(){
    const t=themeConfig(prefs),light=host.hasAttribute('data-light');
    for(const [k,v] of Object.entries(themeTokens(t)))host.style.setProperty(k,v);
    host.toggleAttribute('data-gradient-dark',!light);
    if(!light){host.style.setProperty('--accent',t.a);host.style.setProperty('--accent2',readableGradient68(t.a,t.b).b);}
  }
  function themeWorkshop(){
    if(!allowLeave())return;
    dirty=false;const e=$('.editor',root);if(!e)return;
    panel.dataset.view='editor';activeNav667('Settings');e.replaceChildren(btn('← My Shortcuts',showShortcuts664,'ghost kp-back'),make('h3','Ultimate Theme Collection'),make('p','33 dark gradients · local preferences','muted'));
    let category='All',queryText='';
    const preview=make('div',null,'kp-theme-preview');
    const gallery=make('div',null,'kp-theme-gallery');
    const toolbar=make('div',null,'kp-theme-toolbar');
    const search=input('','Search themes…',v=>{queryText=v.toLowerCase();render();});
    const categories=select(['All','Favorites',...THEME_GROUPS.map(g=>g[0])].map(x=>[x,x]),category,v=>{category=v;render();});
    toolbar.append(search,categories);e.append(toolbar,preview,gallery);
    function saveAppearance(){savePrefs();theme();drawPreview();}
    function drawPreview(){
      const t=themeConfig(prefs);
      preview.replaceChildren(make('strong',themeCatalog.find(x=>x.id===prefs.gradientTheme)?.name|| (prefs.gradientTheme==='custom'?'Custom gradient':'Original palette')),make('p','Live appearance preview'));
      preview.style.background='linear-gradient('+t.angle+'deg,'+t.bg+','+themeTokens(t)['--kp-end']+')';
      preview.style.color=themeTokens(t)['--kp-text'];
      const sample=make('div','Save shortcut','kp-theme-sample');sample.style.background='linear-gradient(135deg,'+t.a+','+readableGradient68(t.a,t.b).b+')';sample.style.color=themeTokens(t)['--kp-ink'];preview.append(sample);
    }
    function render(){
      gallery.replaceChildren();
      for(const t of themeCatalog.filter(t=>(category==='All'||category==='Favorites'&&prefs.favoriteThemes.includes(t.id)||category===t.group)&&t.name.toLowerCase().includes(queryText))){
        const card=make('div',null,'kp-theme-card'),pick=btn(t.name,()=>{prefs.gradientTheme=t.id;prefs.theme='dark';saveAppearance();render();},'kp-theme-pick');
        const swatch=make('span',null,'kp-theme-swatch');swatch.style.background='linear-gradient(135deg,'+t.bg+','+t.end+')';
        const accent=make('span');accent.style.background='linear-gradient(135deg,'+t.a+','+t.b+')';swatch.append(accent);pick.prepend(swatch);
        pick.setAttribute('aria-pressed',String(prefs.gradientTheme===t.id));
        const fav=btn(prefs.favoriteThemes.includes(t.id)?'★':'☆',()=>{prefs.favoriteThemes=prefs.favoriteThemes.includes(t.id)?prefs.favoriteThemes.filter(x=>x!==t.id):[...prefs.favoriteThemes,t.id];savePrefs();render();},'ghost kp-theme-favorite');fav.title='Toggle favorite '+t.name;fav.setAttribute('aria-label',fav.title);
        card.append(pick,fav);gallery.append(card);
      }
      if(!gallery.children.length)gallery.append(make('p','No matching themes','muted'));
    }
    const builder=make('details',null,'v6-card');builder.append(make('summary','Custom gradient builder'));
    let custom={...(validCustomTheme(prefs.customGradient)?prefs.customGradient:themeConfig(prefs))};
    function updateCustom(){prefs.customGradient={...custom};prefs.gradientTheme='custom';prefs.theme='dark';saveAppearance();render();}
    function buildControls(){
      const area=make('div',null,'kp-theme-builder');
      for(const [k,label] of [['bg','Background start'],['end','Background end'],['a','Primary accent'],['b','Secondary accent']]){
        const c=make('input');c.type='color';c.value=custom[k];c.addEventListener('input',()=>{custom[k]=c.value;updateCustom();});area.append(control(label,c));
      }
      for(const [k,label,max] of [['angle','Gradient angle',360],['intensity','Gradient intensity',100]]){
        const slider=make('input');slider.type='range';slider.min=0;slider.max=max;slider.value=custom[k];const value=make('span',String(custom[k]),'muted');slider.addEventListener('input',()=>{custom[k]=Number(slider.value);value.textContent=slider.value;updateCustom();});const wrap=control(label,slider);wrap.append(value);area.append(wrap);
      }
      return area;
    }
    let controls=buildControls();builder.append(controls,btn('Use current theme colors',()=>{custom={...themeConfig(prefs)};const next=buildControls();controls.replaceWith(next);controls=next;updateCustom();}),btn('Apply custom theme',updateCustom,'primary'));e.append(builder);
    const actions=make('div',null,'row');
    actions.append(btn('Export theme',()=>download5({format:'kapoy-theme',version:1,theme:{...themeConfig(prefs)}},'kapoy-theme.json')),btn('Import theme',()=>{const f=make('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{const file=f.files[0];if(!file||file.size>16384)throw Error();const data=JSON.parse(await file.text());if(data.format!=='kapoy-theme'||!validCustomTheme(data.theme))throw Error();const {bg,end,a,b,angle,intensity}=data.theme;custom={bg,end,a,b,angle,intensity};const next=buildControls();controls.replaceWith(next);controls=next;updateCustom();toast('Theme imported');}catch{toast('Invalid theme file');}};f.click();}),btn('Original palette',()=>{prefs.gradientTheme='legacy';saveAppearance();render();}),btn('Reset to AMOLED',()=>{prefs.gradientTheme='amoled-black';prefs.theme='dark';saveAppearance();render();}));
    e.append(actions);drawPreview();render();e.scrollTop=0;
  }

  css.textContent+=`
  :host([data-gradient-dark]){--bg:var(--kp-base);--bg2:var(--kp-end);--surface:var(--kp-surface);--surface-2:var(--kp-surface);--line:var(--kp-border);--text:var(--kp-text);color:var(--kp-text)}
  :host([data-gradient-dark]) .panel,:host([data-gradient-dark]) .palette,:host([data-gradient-dark]) .suggest{background:linear-gradient(var(--kp-angle),var(--kp-base),var(--kp-end));border-color:var(--line);color:var(--text)}
  :host([data-gradient-dark]) .header,:host([data-gradient-dark]) .sidebar,:host([data-gradient-dark]) .footer,:host([data-gradient-dark]) .editor{background:transparent;color:var(--text);border-color:var(--line)}
  :host([data-gradient-dark]) button,:host([data-gradient-dark]) input,:host([data-gradient-dark]) select,:host([data-gradient-dark]) textarea{background:var(--kp-input);border-color:var(--line);color:var(--text)}
  :host([data-gradient-dark]) .primary,:host([data-gradient-dark]) .brand,:host([data-gradient-dark]) .master-switch input:checked+.track{background:linear-gradient(135deg,var(--accent),var(--accent2));color:var(--kp-ink);border-color:transparent;box-shadow:none}
  :host([data-gradient-dark]) .ghost,:host([data-gradient-dark]) .footer .tools button{background:transparent;border-color:transparent}
  :host([data-gradient-dark]) .entry,:host([data-gradient-dark]) .test,:host([data-gradient-dark]) .v6-card,:host([data-gradient-dark]) .launcher,:host([data-gradient-dark]) .toast,:host([data-gradient-dark]) .kp-release-history,:host([data-gradient-dark]) .kp-update-notice{background:var(--surface)!important;color:var(--text)!important;border-color:var(--line)}
  :host([data-gradient-dark]) .entry.active{background:color-mix(in srgb,var(--accent) 14%,var(--surface))!important;border-color:var(--accent)}
  :host([data-gradient-dark]) .trigger,:host([data-gradient-dark]) .footer svg,:host([data-gradient-dark]) .kp-update-notice svg{color:var(--accent)}
  :host([data-gradient-dark]) .field label,:host([data-gradient-dark]) .switches label,:host([data-gradient-dark]) .header h2,:host([data-gradient-dark]) .editor h3,:host([data-gradient-dark]) .preview{color:var(--text)}
  :host([data-gradient-dark]) .muted,:host([data-gradient-dark]) .section-label,:host([data-gradient-dark]) .category{color:color-mix(in srgb,var(--text) 72%,var(--bg))}
  :host([data-gradient-dark]) .editor,:host([data-gradient-dark]) .list,:host([data-gradient-dark]) .palette,:host([data-gradient-dark]) .kp-update-notice{scrollbar-color:color-mix(in srgb,var(--accent) 45%,var(--bg)) transparent;scrollbar-width:thin}
  .kp-theme-toolbar,.kp-theme-builder{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}
  .kp-theme-preview{border:1px solid var(--line);border-radius:12px;padding:14px;margin:8px 0 12px;min-height:96px}.kp-theme-preview p{margin:4px 0 10px}.kp-theme-sample{display:inline-block;padding:6px 12px;border-radius:7px;font-weight:600}
  .kp-theme-gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:8px;margin:10px 0}
  .kp-theme-card{position:relative;min-width:0}.kp-theme-pick{display:flex;flex-direction:column;align-items:stretch;gap:6px;width:100%;text-align:left;font-size:11px;padding:6px!important;min-height:76px}.kp-theme-pick[aria-pressed=true]{outline:2px solid var(--accent);outline-offset:-2px}
  .kp-theme-swatch{display:flex;align-items:end;justify-content:start;border-radius:6px;height:34px;padding:6px;border:1px solid #ffffff22}.kp-theme-swatch span{width:40%;height:9px;border-radius:4px}.kp-theme-favorite{position:absolute;right:7px;top:7px;padding:3px 5px!important;background:#0009!important;color:#fff!important;line-height:1}
  .kp-theme-builder input[type=color]{height:34px;padding:3px;cursor:pointer}.kp-theme-builder input[type=range]{padding:0;accent-color:var(--accent)}.kp-theme-builder .field{margin:0}
  .header h2,.editor h3{letter-spacing:-.025em;font-weight:650}.editor label{line-height:1.4}.icon-btn svg,.footer svg{stroke-width:1.6}.editor button{transition:background .16s ease,border-color .16s ease}
  @media(prefers-reduced-motion:reduce){.editor button,.layout{transition:none!important}}
  `;

  css.textContent+=`
  .panel{--kp-rail-width:110px}
  .panel .layout{display:grid;grid-template-columns:var(--kp-rail-width) minmax(160px,var(--kp-side,31%)) minmax(0,1fr);grid-template-rows:minmax(0,1fr);grid-auto-columns:0;min-width:0;transition:none}
  .panel.sidebar-collapsed .layout,.panel.focus-mode .layout{grid-template-columns:var(--kp-rail-width) minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
  .kp-toolrail{grid-column:1;grid-row:1/-1;width:var(--kp-rail-width);max-width:var(--kp-rail-width);min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--line) transparent;padding:7px 5px;border-right:1px solid var(--line);background:color-mix(in srgb,var(--surface) 55%,transparent)}
  .kp-toolrail .tools{display:flex;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:5px}
  .kp-toolrail .tools button{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;flex:none;min-width:0;min-height:42px;width:100%;padding:6px 2px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--muted);font-size:9px;line-height:1.2}
  .kp-toolrail .tools button svg{width:17px;height:17px;flex:none;color:var(--accent);stroke-width:1.6}
  .kp-toolrail .tools button span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .kp-toolrail .tools button:hover,.kp-toolrail .tools button:focus-visible{color:var(--text);background:var(--surface);border-color:var(--line)}
  .kp-toolrail .tools button:focus-visible{outline-offset:-2px}
  .panel .sidebar{grid-column:2;grid-row:1;width:auto;min-width:0;max-width:100%}
  .panel .editor{grid-column:3;grid-row:1;min-width:0;max-width:100%}
  .panel .footer{padding:6px 10px;grid-template-columns:minmax(0,1fr) auto;gap:6px}
  @media(max-width:700px){.panel{--kp-rail-width:110px}.panel .layout{grid-template-columns:var(--kp-rail-width) minmax(0,1fr);grid-template-rows:minmax(110px,30%) minmax(0,1fr)}.panel .sidebar{grid-column:2;grid-row:1}.panel .editor{grid-column:2;grid-row:2}.panel.sidebar-collapsed .layout,.panel.focus-mode .layout{grid-template-rows:minmax(0,1fr)}.panel.sidebar-collapsed .editor,.panel.focus-mode .editor{grid-row:1}.kp-toolrail{padding:5px 3px}.kp-toolrail .tools button{min-height:36px}.kp-toolrail .tools button span{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}.kp-toolrail .tools button svg{width:18px;height:18px}}
  `;

  css.textContent+=`
  .panel[data-view] .layout{display:grid;grid-template-columns:var(--kp-rail-width) minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
  .panel[data-view] .kp-toolrail{grid-column:1;grid-row:1}
  .panel[data-view=shortcuts] .sidebar{display:flex;grid-column:2;grid-row:1;border-right:0;padding:16px;min-width:0;min-height:0}
  .panel[data-view=shortcuts] .editor{display:none}
  .panel[data-view=editor] .sidebar{display:none}
  .panel[data-view=editor] .editor{display:block;grid-column:2;grid-row:1;padding:16px;min-width:0}
  .kp-list-filters{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr);gap:8px}
  .kp-list-filters .search-wrap{min-width:0}
  .panel[data-view=shortcuts] .list{display:flex;flex-direction:column;gap:7px;padding:2px;overflow-y:auto}
  .panel[data-view=shortcuts] .list .entry{flex:none;margin:0;border:1px solid var(--line);padding:12px}
  .panel[data-view=shortcuts] .list .preview{white-space:normal;overflow-wrap:anywhere;line-height:1.5}
  .panel[data-view=shortcuts] .sidebar h3{margin:0 0 4px}
  
  
  
  .kp-back{margin:0 0 10px!important;padding:5px 0!important;color:var(--accent)!important}
  @media(max-width:520px){.kp-list-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.kp-list-filters .search-wrap{grid-column:1/-1}.panel[data-view=shortcuts] .sidebar,.panel[data-view=editor] .editor{padding:10px}}
  `;

  css.textContent+=`
  .panel[data-view] .kp-toolrail{padding:5px 4px;overflow-x:hidden;overflow-y:auto;scrollbar-width:thin}
  .panel[data-view] .kp-toolrail .tools{gap:3px}
  .panel[data-view] .kp-toolrail .tools button{position:relative;min-height:36px;padding:4px 2px;gap:3px;font-size:10px;line-height:1.2}
  .panel[data-view] .kp-toolrail .tools button span{position:static;width:auto;height:auto;max-width:none;clip-path:none;overflow:visible;text-overflow:clip;white-space:nowrap;font-size:10px;letter-spacing:normal;flex:none}
  .panel[data-view] .kp-toolrail .tools button svg{width:16px;height:16px}
  @media(max-width:420px){.panel[data-view] .kp-toolrail .tools button span{font-size:9px}.panel[data-view]{--kp-rail-width:100px}}
  `;

  css.textContent+=`
  .panel[data-view] .kp-toolrail .tools button.kp-nav-active{background:linear-gradient(135deg,var(--accent),var(--accent2));color:var(--kp-ink,#111);border-color:transparent;font-weight:650;box-shadow:none}
  :host([data-light]) .panel[data-view] .kp-toolrail .tools button.kp-nav-active{color:#fff}
  .panel[data-view] .kp-toolrail .tools button.kp-nav-active svg{color:inherit}
  .panel[data-view] .kp-toolrail .tools button:not(.kp-nav-active):hover{background:var(--surface);border-color:var(--line)}
  .panel[data-view] .kp-toolrail .tools button:active{filter:brightness(.94)}
  `;

  css.textContent+=`
  .panel[data-view] .editor .kp-settings-section{font-size:12px;margin:18px 0 8px;padding-top:10px;border-top:1px solid var(--line);color:var(--text)}
  .panel[data-view].compact .editor,.panel[data-view].compact .sidebar{padding:10px}
  .panel[data-view].compact .list .entry{padding:7px}
  .panel[data-view] .editor,.panel[data-view] .sidebar{font-size:var(--kp-font,13px)}
  .panel[data-view] .kp-toolrail .tools button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
  `;

  css.textContent+=`
  .panel[data-view=shortcuts] .kp-shortcut-card{display:flex;align-items:stretch;gap:6px;flex:none;min-width:0}
  .panel[data-view=shortcuts] .kp-shortcut-card .entry{flex:1;width:auto;min-width:0}
  .panel[data-view=shortcuts] .kp-copy{flex:none;width:34px;padding:5px;display:grid;place-items:center;border:1px solid var(--line);color:var(--accent);align-self:stretch}
  .panel[data-view=shortcuts] .kp-copy:hover{background:var(--surface)}
  .panel[data-view] .kp-toolrail{overscroll-behavior:contain}
  .panel[data-view] .kp-toolrail .tools button{flex-shrink:0}
  .panel[data-view] .editor .row{flex-wrap:wrap}
  .panel[data-view] .editor .row button{max-width:100%}
  .panel[data-view] .entry-top{flex-wrap:wrap}
  .kp-release-history li{overflow-wrap:anywhere;line-height:1.5}
  .kp-update-banner{flex-wrap:wrap}
  @media(prefers-reduced-motion:reduce){.panel *{scroll-behavior:auto!important;transition:none!important}}
  `;
const media=matchMedia('(prefers-color-scheme: light)');function theme(){host.style.fontFamily=({system:'Segoe UI, system-ui, sans-serif',rounded:'Trebuchet MS, system-ui, sans-serif',mono:'Consolas, monospace'})[prefs.fontFamily]||'system-ui';host.style.fontWeight=String(prefs.fontWeight);host.toggleAttribute('data-light',prefs.theme==='light'||prefs.theme==='system'&&media.matches);const colors={lavender:['#c8bcff','#f1b5d9'],pink:['#f5b8cf','#e1c1fa'],mint:['#bcead7','#c7dcfa'],blue:['#b6d4fa','#c8bcff'],peach:['#ffd0b5','#f1b5d9'],mono:['#dedee5','#a8a8b4']};const c=colors[prefs.accentTheme]||colors.lavender;const light=host.hasAttribute('data-light');host.style.setProperty('--accent',light?'#55469c':c[0]);host.style.setProperty('--accent2',light?'#7968ba':c[1]);applyGradientTheme();host.style.setProperty('--kp-font',prefs.fontSize+'px');panel?.classList.toggle('compact',!!prefs.compact);}media.addEventListener('change',theme);theme();

  let toastTimer;function toast(text){$('.toast',root)?.remove();const e=make('div',text,'toast');e.setAttribute('role','status');root.append(e);clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.remove(),2200);}
  function capture(e){if(['Control','Shift','Alt','Meta','AltGraph'].includes(e.key)||!e.code||e.code==='Unidentified')return null;return {code:e.code,key:e.key,ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey,meta:e.metaKey};}
  function sig(k){return k?[+!!k.ctrl,+!!k.alt,+!!k.shift,+!!k.meta,k.code].join(':'):'';}
  function keyLabel(k){if(!k)return 'Record shortcut';return [k.ctrl&&'Ctrl',k.alt&&'Alt',k.shift&&'Shift',k.meta&&'Win',k.code.replace(/^Key/,'').replace(/^Digit/,'').replace(/^Numpad/,'Numpad ')].filter(Boolean).join(' + ');}
  function candidate66(e){
    if(!(e instanceof HTMLElement)||!e.isConnected||e===host||e.getRootNode()!==document)return null;
    const f=e.closest('textarea,input,[contenteditable=true],[contenteditable=plaintext-only]');
    if(!f||f.disabled||f.readOnly||f.closest('#annotation-container,[inert],[aria-disabled=true]'))return null;
    if(f instanceof HTMLInputElement&&!['text','search','email','tel','url'].includes(f.type))return null;
    if(/password|token|secret|credential|login|one-time-code|credit.card|cc-number|cc-csc/i.test([f.name,f.id,f.getAttribute('autocomplete'),f.getAttribute('aria-label'),f.getAttribute('placeholder')].join(' ')))return null;
    if(f instanceof HTMLInputElement&&!['text','search','tel','url'].includes(f.type))return null;
    return f;
  }
  function field(e){
    if(!activeSafety())return null;
    const f=candidate66(e);if(!f)return null;
    if(safety.fieldMode==='all')return f;
    if(safety.fieldMode==='approved'){try{return safety.selector&&f.matches(safety.selector)?f:null;}catch{return null;}}
    if(prefs.fieldSelector){try{return f.matches(prefs.fieldSelector)?f:null;}catch{return null;}}
    const label=[f.name,f.id,f.placeholder,f.getAttribute('aria-label'),...Array.from(f.labels||[]).map(l=>l.textContent)].join(' ');
    return /note|comment|feedback/i.test(label)?f:null;
  }
  function selectorFor66(f){
    if(f.id){const q='#'+CSS.escape(f.id);if(document.querySelectorAll(q).length===1)return q;}
    const n=f.getAttribute('name');
    if(n){const q=f.tagName.toLowerCase()+'[name="'+CSS.escape(n)+'"]';if(document.querySelectorAll(q).length===1)return q;}
    return '';
  }
  let pendingField66=null, capture66=false;
  function beginFieldSetup66(){
    if(panel){close();if(panel)return;}
    capture66=true;toast('Click the customer-note field to verify it.');
  }
  document.addEventListener('click',guard66(e=>{
    if(!capture66||!onProof())return;
    const f=candidate66(e.target);if(!f)return;
    capture66=false;const q=selectorFor66(f);
    if(!q){toast('Field has no unique ID/name. Enter an exact selector in Safety settings.');return;}
    if(!confirm('Allow Kapoy to expand notes only in this field?\n'+q))return;
    safety.selector=q;safety.legacy=false;safety.fieldMode='approved';saveSafety();target=f;toast('Customer-note field verified');
  }),true);
  const plain=f=>f instanceof HTMLInputElement||f instanceof HTMLTextAreaElement;
  function before(f){if(plain(f))return Number.isInteger(f.selectionStart)&&f.selectionStart===f.selectionEnd?f.value.slice(0,f.selectionStart):null;const s=getSelection();if(!s?.rangeCount||!s.isCollapsed)return null;const r=s.getRangeAt(0);if(!f.contains(r.startContainer))return null;const prefix=r.cloneRange();prefix.selectNodeContents(f);prefix.setEnd(r.startContainer,r.startOffset);return prefix.toString();}
  function triggers(x){return [x.trigger,...String(x.aliases||'').split(',').map(t=>t.trim())].filter(Boolean).map(t=>(x.prefix||'')+t);}
  let indexedSource66=null,index66=null;
  function buildIndex66(source){
    const exact=new Map(),prefix=new Map(),keyboard=new Map();let maxLength=0;
    for(const x of source){
      if(x.enabled===false||!x.note?.trim())continue;
      if(x.type==='keyboard'&&x.hotkey){const key=sig(x.hotkey);if(!keyboard.has(key))keyboard.set(key,x);continue;}
      if(x.type!=='text')continue;
      for(const trigger of triggers(x)){
        const t=x.insensitive?trigger.toLowerCase():trigger;
        maxLength=Math.max(maxLength,trigger.length);const entry={...x,trigger};
        const key=x.activation+'|'+Number(!!x.insensitive)+'|'+t;
        if(!exact.has(key))exact.set(key,entry);
        // Prefix buckets cap indexing cost for unusually long triggers.
        const pkey=t.slice(0,2).toLowerCase();
        if(!prefix.has(pkey))prefix.set(pkey,[]);
        prefix.get(pkey).push(entry);
      }
    }
    return {exact,prefix,keyboard,maxLength};
  }
  function getIndex66(){if(!index66||indexedSource66!==items){indexedSource66=items;index66=buildIndex66(items);}return index66;}
  function match(text,activation,source=items){
    if(text==null)return null;
    const start=performance.now();metrics66.lookups++;
    try{
      const index=source===items?getIndex66():buildIndex66(source);
      // Match longest suffix first. Existing word-boundary semantics are retained.
      const offset=Math.max(0,text.length-index.maxLength-2);text=text.slice(offset);const lower=text.toLowerCase();
      for(let i=Math.max(0,text.length-index.maxLength);i<text.length;i++){
        if(i>0&&/[\p{L}\p{N}_]/u.test(text[i-1]))continue;
        const tail=text.slice(i),a=index.exact.get(activation+'|0|'+tail),b=index.exact.get(activation+'|1|'+lower.slice(i));
        if(a||b)return a||b;
      }
      return null;
    }finally{metrics66.lookupMs+=performance.now()-start;}
  }
  function template(x){let text=x.note;const values=Object.create(null);for(const m of text.matchAll(/\{\{([^{}]+)\}\}/g)){const key=m[1];if(key==='cursor')continue;if(key==='clipboard'){const v=prompt('Paste clipboard text here (Ctrl+V):','');if(v===null)return null;values[key]=v;continue;}if(key in values)continue;const [label,...options]=key.split('|');const v=prompt(options.length?label+' — choose: '+options.join(' / '):label,options[0]||'');if(v===null)return null;if(options.length&&!options.includes(v)){toast('Choose one of the listed values');return null;}values[key]=v;}text=text.replace(/\{\{([^{}]+)\}\}/g,(m,k)=>k==='cursor'?m:values[k]??m);if(x.capitalize)text=text.replace(/^([a-z])/i,c=>c.toUpperCase());if(x.trailing)text+=' ';const cursor=text.indexOf('{{cursor}}');return {text:text.replaceAll('{{cursor}}',''),cursor};}
  function logUse(x,n,removed){const day=new Date().toLocaleDateString('en-CA');stats=GM_getValue('kp4_stats',stats);const d=stats[day]||{count:0,chars:0,uses:{}};d.count++;d.chars+=Math.max(0,n-removed);d.uses[x.id]=(d.uses[x.id]||0)+1;stats[day]=d;GM_setValue('kp4_stats',stats);x.lastUsed=Date.now();const recent=GM_getValue('kp67_recent',{})||{};recent[x.id]=x.lastUsed;GM_setValue('kp67_recent',recent);recent67=recent;}
  let redo=null;
  function restoreExpansion68(f,record,reverse){if(!record||record.f!==f||!plain(f)||!f.isConnected||field(f)!==f||document.activeElement!==f||f.value!==(reverse?record.after:record.old.value))return false;const value=reverse?record.old.value:record.after;const start=reverse?record.old.start:record.end,end=reverse?record.old.end:record.end;if(f.maxLength>=0&&value.length>f.maxLength)return false;const selection=[f.selectionStart,f.selectionEnd];f.select();if(!insert(f,value)){f.setSelectionRange(...selection);return false;}if(f.value!==value)return false;f.setSelectionRange(start,end);return true;}
  function apply(f,x,remove=0){if(!enabled||field(f)!==f||document.activeElement!==f)return false;if(prefs.confirmExpansion&&!confirm("Expand this shortcut?"))return false;const result=template(x);if(!result)return false;const old=plain(f)?{value:f.value,start:f.selectionStart,end:f.selectionEnd}:null;const ok=insert(f,result.text,remove);if(!ok)return false;redo=null;undo=null;if(old){const end=f.selectionStart;if(result.cursor>=0){const p=Math.max(0,end-result.text.length+result.cursor);f.setSelectionRange(p,p);}undo={f,old,after:f.value,end:f.selectionStart};}logUse(x,result.text.length,remove);return true;}
  function insert(f,text,remove=0){if(!enabled||field(f)!==f||document.activeElement!==f){metrics66.blocked++;return false;}if(plain(f)&&(!Number.isInteger(f.selectionStart)||!Number.isInteger(f.selectionEnd)))return false;busy=true;try{if(plain(f)){const start=f.selectionStart-remove,end=f.selectionEnd;if(start<0)return false;const value=f.value.slice(0,start)+text+f.value.slice(end);if(f.maxLength>=0&&value.length>f.maxLength){toast('Text exceeds field length limit');return false;}const proto=f instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(f,value);const pos=Math.min(start+text.length,f.value.length);f.setSelectionRange(pos,pos);f.dispatchEvent(new Event('input',{bubbles:true}));return true;}const s=getSelection();if(!s?.rangeCount)return false;const original=s.getRangeAt(0).cloneRange(),r=original.cloneRange();if(!f.contains(r.commonAncestorContainer))return false;if(remove){if(!r.collapsed)return false;const pre=r.cloneRange();pre.selectNodeContents(f);pre.setEnd(r.startContainer,r.startOffset);let offset=pre.toString().length-remove;if(offset<0)return false;const walker=document.createTreeWalker(f,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode()){if(offset<=n.length){r.setStart(n,offset);break;}offset-=n.length;}if(!n||r.toString().length!==remove)return false;s.removeAllRanges();s.addRange(r);}const ok=document.execCommand('insertText',false,text);if(!ok){s.removeAllRanges();s.addRange(original);}return ok;}finally{busy=false;}}
  function expand(f,activation){const x=match(before(f),activation);if(!x)return false;const ok=apply(f,x,x.trigger.length);if(ok)toast('Expanded: '+x.trigger);return ok;}
  listen66('input',e=>{if(!enabled||panel||busy||e.isComposing||e.inputType!=='insertText')return;const f=field(e.target);if(f)expand(f,'Instant');});
  let suggestion=null, choices=[], choiceIndex=0, suggestField=null, suggestWord='',suggestTimer68=null,suggestArmed68=false;
  function hideSuggestions(){clearTimeout(suggestTimer68);suggestTimer68=null;suggestion?.remove();suggestion=null;choices=[];suggestField=null;suggestWord='';suggestArmed68=false;}
  function showSuggestions(f){hideSuggestions();if(!activeSafety()||!enabled||!prefs.suggestions||panel||palette||busy||!f||field(f)!==f||document.activeElement!==f)return;const b=before(f),w=b?.slice(-Math.max(2,getIndex66().maxLength+1)).match(/[^\s]+$/u)?.[0];if(!w||w.length<2)return;choices=[...new Map((getIndex66().prefix.get(w.slice(0,2).toLowerCase())||[]).filter(x=>x.insensitive?x.trigger.toLowerCase().startsWith(w.toLowerCase()):x.trigger.startsWith(w)).map(x=>[x.id,x])).values()].slice(0,6);if(!choices.length)return;suggestField=f;suggestWord=w;choiceIndex=0;suggestion=make('div',null,'suggest');const r=f.getBoundingClientRect();suggestion.style.left=Math.max(4,Math.min(r.left,innerWidth-400))+'px';suggestion.style.top=Math.max(4,Math.min(r.bottom+4,innerHeight-250))+'px';suggestion.append(make('div','Matching notes · click or Alt+↓, then Enter','muted'));choices.forEach((x,i)=>{const b=btn(x.trigger+' — '+x.note,()=>acceptSuggestion(i),'entry'+(!i?' chosen':''));b.addEventListener('pointerdown',e=>e.preventDefault());suggestion.append(b);});root.append(suggestion);}
  function acceptSuggestion(i){const f=suggestField,x=choices[i],w=suggestWord;hideSuggestions();return !!(f&&x&&document.activeElement===f&&field(f)===f&&before(f)?.endsWith(w)&&apply(f,x,w.length));}
  listen66('input',e=>{if(busy)return;if(undo&&e.target===undo.f&&undo.f.value!==undo.after)undo=null;if(redo&&e.target===redo.f&&redo.f.value!==redo.old.value)redo=null;hideSuggestions();if(!enabled||!prefs.suggestions||panel||palette||e.isComposing)return;const f=field(e.target);if(f)suggestTimer68=setTimeout(guard66(()=>showSuggestions(f)),100);});listen66('focusin',e=>{if(e.target!==suggestField)hideSuggestions();});listen66('focusout',()=>hideSuggestions());
  listen66('keydown',e=>{if(!enabled||!suggestion||e.isComposing||document.activeElement!==suggestField||field(suggestField)!==suggestField||e.defaultPrevented)return;if(e.key==='Escape'){hideSuggestions();return;}if(e.altKey&&!e.ctrlKey&&!e.metaKey&&e.key==='ArrowDown'&&!getIndex66().keyboard.has(sig(capture(e)))&&sig(capture(e))!==sig(prefs.palette)){suggestArmed68=true;e.preventDefault();e.stopImmediatePropagation();return;}if(suggestArmed68&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();e.stopImmediatePropagation();choiceIndex=(choiceIndex+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length;[...suggestion.querySelectorAll('button')].forEach((b,i)=>b.classList.toggle('chosen',i===choiceIndex));}else if(suggestArmed68&&e.key==='Enter'&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.metaKey){if(acceptSuggestion(choiceIndex)){e.preventDefault();e.stopImmediatePropagation();}}else if(['Tab','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))hideSuggestions();},true);
  listen66('keydown',e=>{if(e.defaultPrevented||e.isComposing||e.getModifierState('AltGraph')||e.keyCode===229)return;if(recording&&panel){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const k=capture(e);if(k){draft.hotkey=k;recording=false;mark();renderEditor();}return;}if(panel||palette||!enabled||busy)return;const f=field(document.activeElement);if(!f)return;const k=capture(e);if(sig(k)===sig(prefs.palette)){e.preventDefault();e.stopImmediatePropagation();openPalette();return;}if(e.ctrlKey&&e.shiftKey&&e.code==='KeyZ'&&undo?.f===f){const record=undo;if(restoreExpansion68(f,record,true)){undo=null;redo=record;e.preventDefault();e.stopImmediatePropagation();toast('Expansion undone');}return;}if(e.ctrlKey&&e.shiftKey&&e.code==='KeyY'&&redo?.f===f){const record=redo;if(restoreExpansion68(f,record,false)){redo=null;undo=record;e.preventDefault();e.stopImmediatePropagation();toast('Expansion redone');}return;}const x=getIndex66().keyboard.get(sig(k));if(x){hideSuggestions();if(e.repeat||apply(f,x)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toast('Note inserted');}return;}if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;const a=e.key===prefs.activationKey?'Custom':{' ':'Space',Tab:'Tab',Enter:'Enter'}[e.key];if(a&&expand(f,a)){hideSuggestions();e.preventDefault();e.stopImmediatePropagation();}},true);
  const launcher=btn('',toggle,'launcher');launcher.append(make('span',null,'dot'),make('span','Kapoy Hotkeys'));root.append(launcher);function updateLauncher(){launcher.classList.toggle('off',!enabled||safety.safe);launcher.lastChild.textContent=prefs.mini?'⌘':safety.safe?'Kapoy · Safe Mode':enabled?'Kapoy Hotkeys':'Kapoy Hotkeys · Off';}updateLauncher();
  const fresh=()=>normalize({type:'text',trigger:'',activation:'Tab',hotkey:null,note:'',enabled:true});
  function persist(){index66=null;const old=readLibrary67();const result=mergeLibrary67(libraryBase67,items,old);if(result.conflicts.length){GM_setValue('kp67_conflict_draft',{date:Date.now(),items:JSON.parse(JSON.stringify(items))});toast('Concurrent edits detected. Other-tab changes kept; your draft is in Recovery.');}if(JSON.stringify(old)!==JSON.stringify(result.items)){const versions=GM_getValue('kp5_versions',[]);versions.unshift({date:Date.now(),items:old,prefs:{...prefs}});GM_setValue('kp5_versions',versions.slice(0,15));GM_setValue('kp4_backup',old);GM_setValue(STORAGE,result.items);}items=result.items;libraryBase67=JSON.parse(JSON.stringify(items));GM_setValue('kapoy_enabled',enabled);updateLauncher();return result.conflicts.length===0;}
  function mark(){dirty=true;const status=$('.status',root);if(status)status.textContent='Unsaved changes';}
  function allowLeave(){return !dirty||confirm('Discard unsaved changes?');}
  function activeNav667(label){if(!panel)return;for(const button of panel.querySelectorAll('.kp-toolrail .tools button')){const active=button.getAttribute('aria-label')===label;button.classList.toggle('kp-nav-active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');}}
  function showShortcuts664(){if(!panel||!allowLeave())return;recording=false;dirty=false;selected=-1;draft=null;panel.dataset.view='shortcuts';const latest=readLibrary67();if(JSON.stringify(latest)!==JSON.stringify(libraryBase67)){items=latest;libraryBase67=JSON.parse(JSON.stringify(latest));index66=null;}activeNav667('My Shortcuts');$('.editor',root).replaceChildren();renderList();$('.status',root).textContent='Changes saved locally';}
  function choose(i){if(!allowLeave()||i>=0&&!items[i])return;panel.dataset.view='editor';recording=false;selected=i;draft=i<0?fresh():{...items[i]};dirty=false;renderList();renderEditor();}
  function usage(k){return Object.values(stats).reduce((n,d)=>n+(Number(d?.uses?.[k])||0),0);}
  function usageTotals68(source){const totals=new Map();for(const day of Object.values(source||{}))for(const [key,value] of Object.entries(day?.uses||{}))totals.set(key,(totals.get(key)||0)+(Number(value)||0));return totals;}
  function renderList(){const list=$('.list',root);if(!list)return;const scroll=list.scrollTop,totals=usageTotals68(stats),q=query.toLowerCase();const filterBox=$('.kp-list-filters select',root);if(filterBox){const cats=[...new Set(items.map(x=>x.category).filter(Boolean))].sort();const existing=[...filterBox.options].filter(o=>o.value.startsWith('category:')).map(o=>o.value.slice(9));if(JSON.stringify(cats)!==JSON.stringify(existing)){for(const o of [...filterBox.options])if(o.value.startsWith('category:'))o.remove();for(const cat of cats){const o=make('option',cat);o.value='category:'+cat;filterBox.append(o);}if(filter.startsWith('category:')&&!cats.includes(filter.slice(9)))filter='all';filterBox.value=filter;}}list.replaceChildren();items.map((x,i)=>({x,i})).sort((a,b)=>Number(!!b.x.favorite)-Number(!!a.x.favorite)||(prefs.sort==='alpha'?(a.x.trigger||keyLabel(a.x.hotkey)).localeCompare(b.x.trigger||keyLabel(b.x.hotkey)):prefs.sort==='recent'?usedAt67(b.x)-usedAt67(a.x):prefs.sort==='frequency'?(totals.get(b.x.id)||0)-(totals.get(a.x.id)||0):0)).forEach(({x,i})=>{const title=x.type==='keyboard'?keyLabel(x.hotkey):x.trigger;const hay=(title+' '+x.note+' '+x.category+' '+x.aliases+' '+(x.tags||'')).toLowerCase();if(!hay.includes(q)||(filter!=='all'&&filter!==x.type&&!(filter==='favorites'&&x.favorite)&&!(filter==='recent'&&usedAt67(x))&&!(filter==='unused'&&!totals.get(x.id))&&filter!=='category:'+x.category))return;const b=btn('',()=>choose(i),'entry'+(selected===i?' active':''));const top=make('div',null,'entry-top');top.append(make('span',title,'trigger'),make('span',x.enabled===false?'Off':x.type==='text'?x.activation:'Keys','muted'));if(x.favorite)top.append(ico('star'));b.append(top,make('span',x.note,'preview'));if(x.category)b.append(make('span',x.category,'category'));top.append(make('span',(totals.get(x.id)||0)+' uses','muted'));b.setAttribute('aria-label','Edit '+title);b.draggable=true;b.addEventListener('dragstart',ev=>ev.dataTransfer.setData('text/plain',String(i)));b.addEventListener('dragover',ev=>ev.preventDefault());b.addEventListener('drop',ev=>{ev.preventDefault();const raw=ev.dataTransfer.getData('text/plain'),from=Number(raw);if(!raw||!Number.isInteger(from)||!items[from]||from===i||!allowLeave())return;const [m]=items.splice(from,1);items.splice(i,0,m);persist();dirty=false;showShortcuts664();});const card=make('div',null,'kp-shortcut-card');const copy=btn('Copy',()=>copyReviewed(x.note),'ghost kp-copy');copy.replaceChildren(ico('copy'));copy.title='Copy note';copy.setAttribute('aria-label','Copy '+title);card.append(b,copy);list.append(card);});if(!list.children.length)list.append(make('div',items.length?'No matching shortcuts.':'No shortcuts yet. Use New Shortcut on the left to add your first note.','empty'));$('.count',root).textContent=items.length+' saved';list.scrollTop=scroll;}
  function control(label,element){const wrap=make('div',null,'field'),l=make('label',label);l.append(element);wrap.append(l);return wrap;}
  function input(value,placeholder,fn){const e=make('input');e.type='text';e.value=value||'';e.placeholder=placeholder;e.autocomplete='off';e.spellcheck=false;e.addEventListener('input',()=>fn(e.value));return e;}
  function select(values,value,fn){const e=make('select');for(const [v,l] of values){const o=make('option',l);o.value=v;e.append(o);}e.value=value;e.addEventListener('change',()=>fn(e.value));return e;}
  function save(){if(!draft)return;if(!draft.note.trim()){toast('Enter a customer note.');return;}if(draft.type==='text'){draft.trigger=draft.trigger.trim();if(!draft.trigger||/\s/.test(draft.trigger)){toast('Enter a trigger without spaces.');return;}}else if(!draft.hotkey){toast('Record a keyboard shortcut.');return;}else if(sig(draft.hotkey)===sig(prefs.palette)||[ 'KeyZ','KeyY' ].some(code=>sig(draft.hotkey)===sig({code,ctrl:true,shift:true}))){toast('Reserved workspace shortcut');return;}if(items.some((x,i)=>i!==selected&&x.type===draft.type&&(x.type==='text'?x.activation===draft.activation&&triggers(x).some(a=>triggers(draft).some(b=>x.insensitive||draft.insensitive?a.toLowerCase()===b.toLowerCase():a===b)):sig(x.hotkey)===sig(draft.hotkey)))){toast('That shortcut already exists.');return;}if(selected<0){items.push({...draft});selected=items.length-1;}else items[selected]={...draft};const saved=persist();dirty=false;recording=false;showShortcuts664();if(saved)toast('Shortcut saved');}
  function renderEditor(){const e=$('.editor',root);if(!e||!draft)return;panel.dataset.view='editor';activeNav667(selected<0?'New shortcut':'My Shortcuts');const scroll=e.dataset.noteId===draft.id?e.scrollTop:0;e.dataset.noteId=draft.id;e.replaceChildren();e.append(btn('← My Shortcuts',showShortcuts664,'ghost kp-back'),make('h3',selected<0?'New shortcut':'Edit shortcut'));const type=select([['text','Text trigger'],['keyboard','Keyboard shortcut']],draft.type,v=>{draft.type=v;recording=false;mark();renderEditor();});e.append(control('Shortcut type',type));if(draft.type==='text'){const pair=make('div',null,'pair');pair.append(control('Trigger',input(draft.trigger,'e.g. sp',v=>{draft.trigger=v;mark();})),control('Expand with',select(['Tab','Space','Enter','Instant','Custom'].map(v=>[v,v]),draft.activation,v=>{draft.activation=v;mark();})));e.append(pair);}else{const record=btn(recording?'Press any key…':keyLabel(draft.hotkey),()=>{recording=!recording;renderEditor();},recording?'recording':'');e.append(control('Keyboard shortcut',record));}const extra=make('div',null,'pair');extra.append(control('Category',input(draft.category,'e.g. Photos',v=>{draft.category=v;mark();})));if(draft.type==='text'){extra.append(control('Aliases (comma separated)',input(draft.aliases,'e.g. spacing, spacefix',v=>{draft.aliases=v;mark();})));}e.append(extra,control('Tags',input(draft.tags,'e.g. holiday, photo',v=>{draft.tags=v;mark();})));const switches=make('div',null,'switches');for(const [k,label] of [['favorite','Pin / favorite'],['insensitive','Ignore case'],['capitalize','Capitalize note'],['trailing','Trailing space']]){const c=make('input');c.type='checkbox';c.checked=!!draft[k];c.onchange=()=>{draft[k]=c.checked;mark();};const l=make('label',label,'row');l.prepend(c);switches.append(l);}const note=make('textarea');note.value=draft.note;note.placeholder="I've updated…";note.addEventListener('input',()=>{draft.note=note.value;mark();});e.append(control('Customer note',note),switches);const advanced=make('details',null,'advanced');advanced.append(make('summary','Advanced options & templates'));if(draft.type==='text')advanced.append(control('Optional prefix',input(draft.prefix,'e.g. ;',v=>{draft.prefix=v;mark();})));advanced.append(make('p','Templates: {{Name}}, {{Color|red|blue}}, {{clipboard}}, {{cursor}}. Clipboard uses a manual paste prompt.','muted'));e.append(advanced);const check=make('input');check.type='checkbox';check.checked=draft.enabled!==false;check.addEventListener('change',()=>{draft.enabled=check.checked;mark();});const l=make('label','Enabled ','row');l.prepend(check);e.append(l);const actions=make('div',null,'row savebar');actions.append(btn('Save shortcut',save,'primary'));if(selected>=0){actions.append(btn('Duplicate',()=>{if(!allowLeave())return;draft={...items[selected],id:id(),trigger:items[selected].trigger+'2',hotkey:null,aliases:''};selected=-1;mark();renderList();renderEditor();}));actions.append(btn('Delete',()=>{if(!confirm('Delete this shortcut?'))return;trash.unshift({item:items[selected],date:Date.now()});trash=trash.slice(0,50);GM_setValue('kp4_trash',trash);items.splice(selected,1);persist();dirty=false;showShortcuts664();toast('Shortcut deleted');},'danger ghost'));}e.append(actions);const test=make('div',null,'test');test.append(make('h3','Test expansion'),make('div','Test safely without editing the page.','muted'));const area=make('textarea');area.placeholder='Type your trigger here…';area.addEventListener('keydown',ev=>{if(ev.isComposing||recording)return;const a=ev.key===prefs.activationKey?'Custom':{' ':'Space',Tab:'Tab',Enter:'Enter'}[ev.key];if(draft.type==='keyboard'&&draft.hotkey&&sig(capture(ev))===sig(draft.hotkey)){ev.preventDefault();area.setRangeText(draft.note,area.selectionStart,area.selectionEnd,'end');}else if(draft.type==='text'&&a&&area.selectionStart===area.selectionEnd){const x=match(area.value.slice(0,area.selectionStart),a,[draft]);if(x){ev.preventDefault();area.setRangeText(x.note,area.selectionStart-x.trigger.length,area.selectionEnd,'end');}}});area.addEventListener('input',()=>{if(draft.type==='text'&&area.selectionStart===area.selectionEnd){const x=match(area.value.slice(0,area.selectionStart),'Instant',[draft]);if(x)area.setRangeText(x.note,area.selectionStart-x.trigger.length,area.selectionEnd,'end');}});test.append(area,btn('Clear test',()=>area.value='','ghost'));e.append(test);e.scrollTop=scroll;$('.status',root).textContent=dirty?'Unsaved changes':'Changes saved locally';}
  function close(){if(!allowLeave())return;recording=false;dirty=false;panel?.remove();panel=null;launcher.focus();}
  function toggle(){hideSuggestions();if(panel){close();return;}query='';filter='all';panel=make('section',null,'panel');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Kapoy Hotkeys settings');const header=make('header',null,'header');const title=make('div',null,'grow');title.append(make('h2','Kapoy Hotkeys'),make('div','PROFESSIONAL / V6.8','muted'));const master=make('input');master.type='checkbox';master.checked=enabled;master.addEventListener('change',()=>{enabled=master.checked;persist();});const masterLabel=make('label',null,'master-switch');masterLabel.title='Enable all shortcuts';master.setAttribute('aria-label','Enable all shortcuts');masterLabel.append(master,make('span',null,'track'));const brand=make('div',null,'brand');brand.append(ico('command'));brand.setAttribute('aria-hidden','true');const closeButton=btn('×',close,'ghost');closeButton.setAttribute('aria-label','Close settings');const updateButton=btn('Updates',()=>showUpdateSettings(),'ghost kp-update-button');updateButton.replaceChildren(ico('download'));updateButton.setAttribute('aria-label','Software updates');updateButton.title='Software updates';header.append(brand,title,updateButton,masterLabel,closeButton);const layout=make('div',null,'layout'),side=make('aside',null,'sidebar');let searchTimer68;const search=input('','Search shortcuts…',v=>{query=v;clearTimeout(searchTimer68);searchTimer68=setTimeout(()=>{if(panel?.contains(search))renderList();},80);});search.setAttribute('aria-label','Search shortcuts');const filters=select([['all','All shortcuts'],['text','Text triggers'],['keyboard','Keyboard shortcuts'],['favorites','Favorites'],['recent','Recently used'],['unused','Unused'],...[...new Set(items.map(x=>x.category).filter(Boolean))].map(c=>['category:'+c,c])],filter,v=>{filter=v;renderList();});const searchWrap=make('div',null,'search-wrap');searchWrap.append(ico('search'),search);const filtersBar=make('div',null,'kp-list-filters');filtersBar.append(searchWrap,filters,select([['manual','Manual order'],['alpha','Alphabetical'],['recent','Recently used'],['frequency','Most used']],prefs.sort,v=>{prefs.sort=v;savePrefs();renderList();}));const shortcutList=make('div',null,'list');shortcutList.addEventListener('keydown',ev=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(ev.key))return;const entries=[...shortcutList.querySelectorAll('.entry')],i=entries.indexOf(root.activeElement);if(i<0)return;ev.preventDefault();entries[ev.key==='Home'?0:ev.key==='End'?entries.length-1:Math.max(0,Math.min(entries.length-1,i+(ev.key==='ArrowDown'?1:-1)))]?.focus();});side.append(make('h3','My Shortcuts'),filtersBar,shortcutList);const rail=make('nav',null,'kp-toolrail');rail.setAttribute('aria-label','Workspace tools');layout.append(rail,side,make('main',null,'editor'));const footer=make('footer',null,'footer');footer.append(make('span',null,'status muted grow'),make('span',null,'count muted'));const updateSlot=make('div',null,'kp-update-slot');updateSlot.hidden=true;panel.append(header,updateSlot,layout,footer);root.append(panel);theme();refreshReleaseIndicator();setupPanel(header,footer);showShortcuts664();const editor=$('.editor',root);editor.scrollTop=0;search.focus({preventScroll:true});editor.scrollTop=0;requestAnimationFrame(()=>{if(panel?.contains(editor))editor.scrollTop=0;});if(updateNotice&&!noticeInstalled)dismissUpdate();refreshWorkspaceUpdate();}
  listen66('focusin',ev=>{const f=field(ev.target);if(f)target=f;});
  function openPalette(){if(!activeSafety()||!enabled||panel||palette)return;const f=field(document.activeElement)||field(target);if(!f?.isConnected){toast('Select a note field first');return;}const sel=plain(f)?[f.selectionStart,f.selectionEnd]:getSelection()?.rangeCount?getSelection().getRangeAt(0).cloneRange():null;palette=make('section',null,'palette');palette.setAttribute('role','dialog');palette.setAttribute('aria-label','Quick notes');const search=input('','Search notes or triggers…',render);const list=make('div');function closeP(){palette.remove();palette=null;f.focus();if(Array.isArray(sel))f.setSelectionRange(...sel);else if(sel){getSelection().removeAllRanges();getSelection().addRange(sel);}}function render(){list.replaceChildren();const q=search.value.toLowerCase();items.filter(x=>x.enabled!==false&&(x.trigger+' '+x.note+' '+x.category+' '+x.aliases+' '+(x.tags||'')+' '+keyLabel(x.hotkey)).toLowerCase().includes(q)).sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite)||usedAt67(b)-usedAt67(a)).forEach(x=>list.append(btn((x.type==='text'?x.trigger:keyLabel(x.hotkey))+' — '+x.note,()=>{closeP();if(enabled&&apply(f,x))toast('Note inserted');},'entry')));if(!list.children.length)list.append(make('p','No matching notes','muted'));}palette.append(make('h2','Quick Notes'),search,list,btn('Close',closeP));palette.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();closeP();return;}const buttons=[...list.querySelectorAll('button')],idx=buttons.indexOf(root.activeElement);if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();buttons[Math.max(0,Math.min(buttons.length-1,idx+(ev.key==='ArrowDown'?1:-1)))]?.focus();}else if(ev.key==='Enter'&&root.activeElement===search){ev.preventDefault();buttons[0]?.click();}});root.append(palette);render();search.focus();}
  function download5(data,name){const a=make('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}

  function pageView(title){if(!allowLeave())return null;dirty=false;recording=false;panel.dataset.view='editor';activeNav667(({'Smart note composer':'Compose','Annotation assistant':'Annotations','Professional note library':'Library','Data protection & recovery':'Recovery','Safety & performance':'Settings'})[title]||'Settings');const e=$('.editor',root);e.replaceChildren(btn('← My Shortcuts',showShortcuts664,'ghost kp-back'),make('h3',title));e.scrollTop=0;return e;}
  function composeText(notes,format){const clean=[...new Set(notes.map(n=>n.trim()).filter(Boolean))];return clean.map((n,i)=>format==='numbered'?(i+1)+': '+n:n).join(format==='paragraph'?' ':'\n\n');}
  function insertReviewed(text){if(!activeSafety()||!text.trim()||!enabled){toast('Enable shortcuts and enter a note');return;}const f=target;if(!f?.isConnected||field(f)!==f){toast('Select a customer note field before opening settings');return;}if(!confirm('Insert this reviewed note at the current field selection?'))return;close();if(panel)return;f.focus();if(insert(f,text))toast('Note inserted');else toast('Select a valid insertion point');}
  function copyReviewed(text){if(!navigator.clipboard?.writeText){toast('Clipboard unavailable');return;}navigator.clipboard.writeText(text).then(()=>toast('Copied'),()=>toast('Clipboard unavailable; select the note text to copy'));}
  function openComposer(){const e=pageView('Smart note composer');if(!e)return;let picked=[];const search=input('','Search saved notes…',render),list=make('div'),chosen=make('div'),preview=make('textarea',null,'v6-preview');const mode=select([['numbered','Numbered'],['separate','Separate lines'],['paragraph','Paragraph']], 'numbered',refresh);function refresh(){preview.value=composeText(picked.map(x=>x.note),mode.value);chosen.replaceChildren();picked.forEach((x,i)=>{const card=make('div',null,'v6-card');card.append(make('p',x.note),btn('↑',()=>{if(i){[picked[i-1],picked[i]]=[picked[i],picked[i-1]];refresh();}}),btn('↓',()=>{if(i<picked.length-1){[picked[i+1],picked[i]]=[picked[i],picked[i+1]];refresh();}}),btn('Remove',()=>{picked.splice(i,1);refresh();render();}));chosen.append(card);});}function render(){list.replaceChildren();items.filter(x=>x.enabled!==false&&(x.note+' '+x.trigger+' '+x.category).toLowerCase().includes(search.value.toLowerCase())).slice(0,100).forEach(x=>list.append(btn((x.trigger||keyLabel(x.hotkey))+' — '+x.note,()=>{if(!picked.some(y=>y.id===x.id))picked.push(x);refresh();},'entry')));}e.append(search,list,make('h3','Selected notes'),chosen,control('Output format',mode),control('Review and edit output',preview),btn('Copy',()=>copyReviewed(preview.value)),btn('Insert reviewed note',()=>insertReviewed(preview.value),'primary'));render();refresh();}
  const keywords={spacing:/spac|gap|kerning/i,photo:/photo|image|crop|zoom|picture/i,color:/color|colour|tan|pink|black|white/i,font:/font|typeface|letter/i,alignment:/align|center|centre/i,address:/address|street|zip/i,spelling:/spell|typo|capital|punctuat/i,background:/background|backdrop/i};
  function annotationScore(a,x){const hay=x.note+' '+x.category+' '+x.trigger+' '+x.aliases;return Object.values(keywords).reduce((n,r)=>n+Number(r.test(a)&&r.test(hay)),0);}
  const proofChecks=new Set();
  function openAnnotations(){const e=pageView('Annotation assistant');if(!e)return;const boxes=[...document.querySelectorAll('#annotation-container')];const requests=[...new Set(boxes.flatMap(b=>{const children=[...b.querySelectorAll('.annotation')];return (children.length?children.map(n=>n.innerText):[b.innerText]).flatMap(t=>t.split(/\n(?=\s*\d+:)/)).map(t=>t.trim()).filter(Boolean);} ))];e.append(make('p','Local keyword suggestions only. Mark requests completed after reviewing the actual proof.','muted'));if(!requests.length)e.append(make('p','No annotations detected.'));requests.forEach((a,i)=>{const card=make('div',null,'v6-card'),check=make('input');check.type='checkbox';const key=location.search+'|'+i+'|'+a;check.checked=proofChecks.has(key);check.onchange=()=>check.checked?proofChecks.add(key):proofChecks.delete(key);const label=make('label','Completed','row');label.prepend(check);card.append(make('p',a),label);const suggestions=items.filter(x=>x.enabled!==false).map(x=>({x,score:annotationScore(a,x)})).filter(y=>y.score).sort((a,b)=>b.score-a.score).slice(0,3);suggestions.forEach(({x})=>card.append(make('p',x.note),btn('Copy suggestion',()=>copyReviewed(x.note))));e.append(card);});}
  function openBulk(){const e=pageView('Professional note library');if(!e)return;const ids=new Set(),search=input('','Search trigger, category or tags…',render),list=make('div'),cat=input('','Category / subcategory',()=>{});function render(){list.replaceChildren();const q=search.value.toLowerCase();items.filter(x=>(x.note+' '+x.trigger+' '+x.category+' '+(x.tags||'')).toLowerCase().includes(q)).forEach(x=>{const c=make('input');c.type='checkbox';c.checked=ids.has(x.id);c.onchange=()=>c.checked?ids.add(x.id):ids.delete(x.id);const l=make('label', (x.trigger||keyLabel(x.hotkey))+' — '+x.note,'row');l.prepend(c);list.append(l);});}function update(fn){if(!ids.size)return;items=items.map(x=>ids.has(x.id)?fn(x):x);persist();renderList();render();}const actions=make('div',null,'row kp-library-actions');actions.append(btn('Select visible',()=>{for(const row of list.querySelectorAll('input[type=checkbox]')){if(!row.checked){row.checked=true;row.dispatchEvent(new Event('change'));}}}),btn('Clear selection',()=>{ids.clear();render();}),btn('Set category',()=>update(x=>({...x,category:cat.value.trim()}))),btn('Enable selected',()=>update(x=>({...x,enabled:true}))),btn('Disable selected',()=>update(x=>({...x,enabled:false}))),btn('Pin selected',()=>update(x=>({...x,favorite:true}))),btn('Unpin selected',()=>update(x=>({...x,favorite:false}))),btn('Delete selected',()=>{if(!ids.size||!confirm('Move selected notes to Trash?'))return;trash=[...items.filter(x=>ids.has(x.id)).map(item=>({item,date:Date.now()})),...trash].slice(0,50);GM_setValue('kp4_trash',trash);items=items.filter(x=>!ids.has(x.id));ids.clear();persist();selected=-1;renderList();render();}),btn('Export selected',()=>download5({version:6,items:items.filter(x=>ids.has(x.id))},'kapoy-selected.json')));e.append(search,cat,actions,list);render();}
  function validNote(x){return x&&typeof x==='object'&&typeof x.note==='string'&&x.note.trim()&&['aliases','prefix','category','tags'].every(k=>x[k]==null||typeof x[k]==='string')&&['text','keyboard'].includes(x.type)&&(x.type==='text'?typeof x.trigger==='string'&&!!x.trigger.trim()&&!/\s/.test(x.trigger)&&['Tab','Space','Enter','Instant','Custom'].includes(x.activation):typeof x.hotkey?.code==='string');}
  function validPreference67(k,v){
    if(['compact','mini','suggestions','confirmExpansion'].includes(k))return typeof v==='boolean';
    if(k==='theme')return ['dark','light','system'].includes(v);
    if(k==='fontFamily')return ['system','rounded','mono'].includes(v);
    if(k==='fontWeight')return [400,500,600].includes(v);
    if(k==='fontSize')return Number.isFinite(v)&&v>=11&&v<=17;
    if(k==='sort')return ['manual','alpha','recent','frequency'].includes(v);
    if(k==='activationKey')return ['F2','F4','F6','F7','F8','F9','F10','Insert'].includes(v);
    if(k==='gradientTheme')return v==='legacy'||v==='custom'||themeCatalog.some(t=>t.id===v);
    if(k==='favoriteThemes')return Array.isArray(v)&&v.every(id=>themeCatalog.some(t=>t.id===id));
    if(k==='customGradient')return validCustomTheme(v);
    if(k==='accentTheme')return Object.hasOwn(legacyThemes,v);
    if(k==='fieldSelector')return typeof v==='string'&&v.length<500;
    if(k==='palette')return !!v&&typeof v.code==='string'&&['ctrl','alt','meta','shift'].every(key=>v[key]==null||typeof v[key]==='boolean')&&!!(v.ctrl||v.alt||v.meta);
    return false;
  }
  function openRecovery(){const e=pageView('Data protection & recovery');if(!e)return;const invalid=GM_getValue('kp67_invalid_notes',null);if(invalid?.length)e.append(btn('Export quarantined notes',()=>download5(invalid,'kapoy-quarantined-notes.json')));const conflict=GM_getValue('kp67_conflict_draft',null);if(conflict?.items)e.append(btn('Export concurrent-edit recovery draft',()=>download5(conflict,'kapoy-conflict-recovery.json')));e.append(make('p','Local storage: '+Math.round(new Blob([JSON.stringify({items,prefs,stats,trash})]).size/1024)+' KB','muted'),btn('Export workspace',()=>download5({version:7,items,prefs,enabled,safety},'kapoy-workspace-v7.json')),btn('Import workspace',()=>{const f=make('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{const d=JSON.parse(await f.files[0].text());if(!Array.isArray(d.items)||!d.items.every(validNote)||!d.prefs||typeof d.prefs!=='object')throw Error();if(!confirm('Replace current '+items.length+' notes with '+d.items.length+' imported notes and supported preferences? Current library will be backed up.'))return;const keys=['palette','theme','accentTheme','fontSize','sideWidth','fontFamily','fontWeight','compact','mini','sidebarCollapsed','sort','suggestions','strictFields','fieldSelector','confirmExpansion','activationKey','focusMode','gradientTheme','favoriteThemes','customGradient'];items=d.items.map(x=>normalize({...x,id:typeof x.id==='string'&&x.id?x.id:id()}));if(new Set(items.map(x=>x.id)).size!==items.length)items=items.map(x=>({...x,id:id()}));for(const k of keys)if(validPreference67(k,d.prefs[k]))prefs[k]=d.prefs[k];if(d.safety&&['all','approved','likely'].includes(d.safety.fieldMode)){safety={...safety,fieldMode:d.safety.fieldMode,safe:!!d.safety.safe,format:d.safety.format!==false,selector:typeof d.safety.selector==='string'?d.safety.selector:''};saveSafety();annotationStyle66();}enabled=typeof d.enabled==='boolean'?d.enabled:enabled;persist();savePrefs();theme();choose(items.length?0:-1);toast('Workspace restored');}catch{toast('Invalid workspace file');}};f.click();}),btn('Reset analytics',()=>{if(confirm('Clear local usage statistics?')){stats={};GM_setValue('kp4_stats',stats);toast('Analytics reset');}}));const versions=GM_getValue('kp5_versions',[]);versions.forEach(v=>{if(!Array.isArray(v.items))return;const card=make('div',null,'v6-card');card.append(make('p',new Date(v.date).toLocaleString()+' · '+v.items.length+' notes'));card.append(btn('Restore library version',()=>{if(!confirm('Restore this library version? Current notes will be backed up.'))return;items=v.items.map(normalize);persist();dirty=false;showShortcuts664();toast('Library restored');}));const sel=select(v.items.map((x,i)=>[String(i),x.trigger||keyLabel(x.hotkey)]),'0',()=>{});card.append(sel,btn('Review individual note',()=>{const x=v.items[Number(sel.value)];if(!validNote(x))return;draft=normalize({...x,id:id()});selected=-1;mark();renderEditor();}));e.append(card);});}
  function setupPanel(header,footer){const p=panel;const tools=make('div',null,'tools');p.querySelector('.kp-toolrail').append(tools);const add=btn('+ New shortcut',()=>choose(-1),'kp-new-rail');const home=btn('My Shortcuts',showShortcuts664,'kp-home-rail');home.replaceChildren(ico('library'),make('span','My Shortcuts'));tools.append(add,home,btn('Compose',openComposer),btn('Annotations',openAnnotations),btn('Photo Tray',()=>window.open('https://mbo.minted.com/mbo_customer_photo_tray','_blank','noopener,noreferrer')),btn('Library',openBulk),btn('Recovery',openRecovery));const redraw=()=>{savePrefs();theme();updateLauncher();};tools.append(btn('Settings',()=>{if(!allowLeave())return;dirty=false;const e=$('.editor',root);panel.dataset.view='editor';activeNav667('Settings');e.replaceChildren(btn('← My Shortcuts',showShortcuts664,'ghost kp-back'),make('h3','Workspace settings'),control('Theme',select(['dark','light','system'].map(x=>[x,x]),prefs.theme,v=>{prefs.theme=v;redraw();})));e.append(make('h3','Appearance','kp-settings-section'));for(const [k,l] of [['compact','Compact layout'],['mini','Compact launcher']]){const c=make('input');c.type='checkbox';c.checked=!!prefs[k];c.onchange=()=>{prefs[k]=c.checked;redraw();};const label=make('label',l,'row');label.prepend(c);e.append(label);}e.append(btn('Theme collection · 33 gradients',themeWorkshop,'primary'));for(const [k,l,min,max] of [['fontSize','Font size',11,17]]){const r=make('input');r.type='range';r.min=min;r.max=max;r.value=prefs[k];r.oninput=()=>{prefs[k]=Number(r.value);redraw();};e.append(control(l,r));}e.append(make('h3','Shortcut behavior','kp-settings-section'));for(const [k,l] of [['suggestions','Live trigger suggestions'],['confirmExpansion','Confirm before expanding']]){const c=make('input');c.type='checkbox';c.checked=!!prefs[k];c.onchange=()=>{prefs[k]=c.checked;redraw();};const label=make('label',l,'row');label.prepend(c);e.append(label);}e.append(control('Font family',select([['system','System'],['rounded','Rounded'],['mono','Monospace']],prefs.fontFamily,v=>{prefs.fontFamily=v;redraw();})),control('Font weight',select([['400','Regular'],['500','Medium'],['600','Semibold']],String(prefs.fontWeight),v=>{prefs.fontWeight=Number(v);redraw();})),control('Custom activation key',select(['F2','F4','F6','F7','F8','F9','F10','Insert'].map(v=>[v,v]),prefs.activationKey,v=>{prefs.activationKey=v;redraw();})));e.append(make('h3','System','kp-settings-section'),btn('Safety & performance',safetyPanel66,'primary'),btn('Software updates',showUpdateSettings));const rec=btn('Palette: ' +keyLabel(prefs.palette),()=>{rec.textContent='Press a combination…';rec.focus();});rec.addEventListener('keydown',ev=>{const k=capture(ev);if(!k)return;ev.preventDefault();ev.stopPropagation();if(!(k.ctrl||k.alt||k.meta)||items.some(x=>x.type==='keyboard'&&sig(x.hotkey)===sig(k))||['KeyZ','KeyY'].some(code=>sig(k)===sig({code,ctrl:true,shift:true}))){toast('Choose an unused modifier combination');return;}prefs.palette=k;redraw();rec.textContent='Palette: '+keyLabel(k);});e.append(rec,btn('Reset panel position',()=>{delete prefs.rect;savePrefs();p.style.cssText='';}));}),btn('Stats',()=>{if(!allowLeave())return;dirty=false;const e=$('.editor',root);panel.dataset.view='editor';activeNav667('Stats');e.replaceChildren(btn('← My Shortcuts',showShortcuts664,'ghost kp-back'),make('h3','Productivity'));for(const [label,days] of [['Today',1],['Last 7 days',7],['Last 30 days',30]]){const keys=new Set(Array.from({length:days},(_,i)=>{const d=new Date();d.setDate(d.getDate()-i);return d.toLocaleDateString('en-CA');}));let count=0,chars=0;for(const [day,d] of Object.entries(stats))if(keys.has(day)){count+=d.count;chars+=d.chars;}const row=make('div',null,'metrics');for(const [v,l] of [[count,'Expansions'],[chars,'Characters saved'],[Math.round(chars/200),'Minutes saved (est.)']]){const box=make('div');box.append(make('strong',String(v)),make('span',l,'muted'));row.append(box);}e.append(make('h3',label),row);}const totals={};Object.values(stats).forEach(d=>Object.entries(d.uses).forEach(([k,v])=>totals[k]=(totals[k]||0)+v));e.append(make('h3','Last 28 days'));const heat=make('div',null,'heat');for(let i=27;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const n=stats[d.toLocaleDateString('en-CA')]?.count||0;const cell=make('span',String(n));cell.title=d.toLocaleDateString()+': '+n+' expansions';cell.style.background=n?'color-mix(in srgb,var(--accent) '+Math.min(65,15+n*4)+'%,var(--bg))':'var(--surface)';heat.append(cell);}e.append(heat,make('p',items.filter(x=>!usage(x.id)).length+' unused shortcuts','muted'));e.append(make('h3','Most used'));Object.entries(totals).sort((a,b)=>b[1]-a[1]).slice(0,10).forEach(([k,v])=>e.append(make('p',(items.find(x=>x.id===k)?.trigger||'Shortcut')+' · '+v)));}),btn('Backup',()=>{const blob=new Blob([JSON.stringify({version:4,items},null,2)],{type:'application/json'});const a=make('a');a.href=URL.createObjectURL(blob);a.download='kapoy-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}),btn('Import',()=>{if(!allowLeave())return;const file=make('input');file.type='file';file.accept='.json,.txt,.csv';file.onchange=async()=>{try{if(!file.files[0])return;if(file.files[0].size>10*1024*1024)throw Error();const raw=await file.files[0].text();let data;try{data=JSON.parse(raw);}catch{const csv=file.files[0].name.toLowerCase().endsWith('.csv');const rows=raw.trim().split(/\r?\n/).filter(Boolean);data=rows.map(line=>{const a=csv?line.match(/^(?:"((?:[^"]|"")*)"|([^,]*)),(?:"((?:[^"]|"")*)"|(.*))$/):line.match(/^([^\t]+)\t(.*)$/);if(!a)throw Error();return {type:'text',trigger:csv?(a[1]??a[2]).replaceAll('""','"'):a[1],note:csv?(a[3]??a[4]).replaceAll('""','"'):a[2],activation:'Tab',enabled:true};}).filter(x=>!(x.trigger.toLowerCase()==='trigger'&&x.note.toLowerCase()==='note'));}const arr=Array.isArray(data)?data:data.items;if(!Array.isArray(arr)||!arr.every(x=>x&&typeof x.note==='string'&&['text','keyboard'].includes(x.type)&&(x.type==='text'?typeof x.trigger==='string'&&x.trigger.trim()&&['Tab','Space','Enter','Instant','Custom'].includes(x.activation):typeof x.hotkey?.code==='string')))throw Error();if(!arr.every(validNote)||arr.length>10000)throw Error();const imported=arr.map(x=>normalize({...x,id:id()}));if(!confirm('Import '+imported.length+' shortcuts? Existing duplicates will be skipped.'))return;let added=0;for(const x of imported){if(items.some(y=>y.type===x.type&&(x.type==='keyboard'?sig(y.hotkey)===sig(x.hotkey):y.activation===x.activation&&triggers(y).some(a=>triggers(x).some(b=>a.toLowerCase()===b.toLowerCase())))))continue;items.push(x);added++;}persist();dirty=false;choose(items.length-1);toast(added+' imported; duplicates skipped');}catch{toast('Invalid backup file');}};file.click();}),btn('Trash',()=>{if(!allowLeave())return;dirty=false;const e=$('.editor',root);panel.dataset.view='editor';activeNav667('Trash');e.replaceChildren(btn('← My Shortcuts',showShortcuts664,'ghost kp-back'),make('h3','Recently deleted'));trash.forEach((t,i)=>e.append(btn('Restore: '+(t.item.trigger||keyLabel(t.item.hotkey)),()=>{draft={...t.item};selected=-1;mark();renderEditor();toast('Review and save to restore');})));if(!trash.length)e.append(make('p','Nothing deleted','muted'));e.append(btn('Load last backup as drafts',()=>{const old=GM_getValue('kp4_backup',[]);if(!confirm('Replace current library with previous backup?'))return;items=old.map(normalize);persist();dirty=false;choose(items.length?0:-1);}));}));
  for(const tool of tools.querySelectorAll('button')){const label=tool.textContent.trim();tool.title=label;tool.setAttribute('aria-label',label);}
  if(prefs.rect){const r=prefs.rect;p.style.left=Math.max(0,Math.min(r.x,Math.max(0,innerWidth-Math.min(r.w,innerWidth-8))))+'px';p.style.top=Math.max(0,Math.min(r.y,Math.max(0,innerHeight-Math.min(r.h,innerHeight-8))))+'px';p.style.right='auto';p.style.width=Math.min(r.w,innerWidth-8)+'px';p.style.height=Math.min(r.h,innerHeight-8)+'px';}let drag=null;header.addEventListener('pointerdown',ev=>{if(ev.target.closest('button,input,label'))return;const r=p.getBoundingClientRect();drag={dx:ev.clientX-r.x,dy:ev.clientY-r.y};header.setPointerCapture(ev.pointerId);});header.addEventListener('pointermove',ev=>{if(!drag)return;p.style.left=Math.max(0,Math.min(innerWidth-p.offsetWidth,ev.clientX-drag.dx))+'px';p.style.top=Math.max(0,Math.min(Math.max(0,innerHeight-p.offsetHeight),ev.clientY-drag.dy))+'px';p.style.right='auto';});const remember=()=>{if(!p.isConnected)return;const r=p.getBoundingClientRect();prefs.rect={x:r.x,y:r.y,w:r.width,h:r.height};savePrefs();};header.addEventListener('pointerup',()=>{drag=null;remember();});p.addEventListener('pointerup',remember);}
  GM_registerMenuCommand('Quick Notes',openPalette);GM_registerMenuCommand('Kapoy diagnostics',()=>toast('V6.8 · '+items.length+' notes · '+(enabled?'enabled':'disabled')+' · '+(safety.safe?'safe mode':safety.fieldMode+' fields')));
  root.addEventListener('keydown',e=>{if(e.key==='Escape' && panel && !recording){e.preventDefault();close();}});
  GM_registerMenuCommand('Manage Kapoy Hotkeys',toggle);GM_registerMenuCommand('Enable / Disable Hotkeys',()=>{enabled=!enabled;persist();if(panel)$('header input',root).checked=enabled;toast(enabled?'Hotkeys enabled':'Hotkeys disabled');});

  // Update service: only public release metadata is requested; no customer data leaves the browser.
  function compareRelease(a,b){
    if(!/^\d+(?:\.\d+){0,3}$/.test(a)||!/^\d+(?:\.\d+){0,3}$/.test(b))throw Error('Invalid version');
    const x=a.split('.').map(Number),y=b.split('.').map(Number);
    for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return Math.sign(d);}
    return 0;
  }
  function parseRelease(source){
    const header=source.match(/\/\/ ==UserScript==\r?\n([\s\S]*?)\/\/ ==\/UserScript==/);
    if(!header)throw Error('Invalid release metadata');
    const version=header[1].match(/^\/\/\s*@version\s+(\d+(?:\.\d+){0,3})\s*$/m)?.[1];
    if(!version||!header[1].includes('@name         Kapoy Annotations & Hotkeys'))throw Error('Unexpected script');
    return {version,changes:[...header[1].matchAll(/^\/\/\s*Release note:\s*(.+)$/gm)].map(m=>m[1].trim()).slice(0,8)};
  }

  const RELEASE_URL='https://raw.githubusercontent.com/ny0r/Kapoy-Hotkeys/main/Kapoy-Hotkeys.user.js';
  const RELEASE_VERSION=GM_info.script.version;
  const UPDATE_KEY='kp62_update_state';
  const CHECK_INTERVAL=15*60*1000;
  const MANIFEST_URL='https://raw.githubusercontent.com/ny0r/Kapoy-Hotkeys/main/release.json';
  const LEASE_MS=45000, MAX_BACKOFF=6*60*60*1000, CACHE_POLL=15000;
  const tabId=id();
  function parseManifest(raw){
    const m=JSON.parse(raw);
    if(!m||m.name!=='Kapoy Annotations & Hotkeys'||typeof m.version!=='string'||!Array.isArray(m.changes)||m.changes.length>8||m.changes.some(c=>typeof c!=='string'||c.length>500))throw Error('Invalid manifest');
    compareRelease(m.version,m.version);
    return {version:m.version,changes:m.changes,...(/^[a-f0-9]{40}$/.test(m.scriptCommit||'')?{scriptCommit:m.scriptCommit}:{})};
  }
  function retryDelay(failures){return Math.min(MAX_BACKOFF,CHECK_INTERVAL*2**Math.min(5,Math.max(0,failures-1)));}
  function dueForCheck(state,now,manual=false){return manual||now>=Math.max(Number(state.lastAttempt||0)+CHECK_INTERVAL,Number(state.nextRetry||0));}
  function leaseAvailable(state,now){return !state.lease||Number(state.lease.until||0)<=now;}
  function maxRelease(a,b){try{return a&&compareRelease(a.version,b.version)>0?a:b;}catch{return b;}}
  const SNOOZE_INTERVAL=24*60*60*1000;
  let request66=null,updatePending=false, updateNotice=null, noticeVersion='', noticeInstalled=false;
  const updateState=()=>GM_getValue(UPDATE_KEY,{})||{};
  const saveUpdate=(patch)=>GM_setValue(UPDATE_KEY,{...updateState(),...patch});
  const updateDate=t=>t?new Date(t).toLocaleString():'Not checked yet';
  const updateCss=make('style');
  updateCss.textContent='.kp-update-notice{position:fixed;top:58px;right:16px;width:min(330px,calc(100vw - 32px));z-index:2147483005;padding:16px;border:1px solid var(--line);border-radius:16px;background:linear-gradient(145deg,#11131c,#242033);color:#f7f4ff;box-shadow:0 12px 42px #0008;font-size:13px}.kp-update-notice h3{margin:0 0 8px;font-size:16px}.kp-update-notice p{margin:6px 0}.kp-update-notice ul{padding-left:18px;margin:8px 0}.kp-update-notice .row{margin-top:12px}.kp-update-notice .muted{color:#bcb8ca}.kp-update-notice button.ghost{color:inherit}.kp-update-heading{display:flex;align-items:center;gap:8px;margin-bottom:8px}:host([data-light]) .kp-update-notice{background:linear-gradient(145deg,#fff,#f0ebff);color:#24213a}:host([data-light]) .kp-update-notice .muted{color:#57526b}';
  updateCss.textContent+=' .launcher.kp-new-release{border-color:var(--accent)} .launcher .kp-release-mark{position:absolute;top:-5px;right:-5px;width:11px;height:11px;border-radius:50%;background:var(--accent2);border:2px solid var(--bg);pointer-events:none}.kp-update-notice{max-height:calc(100vh - 75px);overflow:auto}.kp-release-history{padding:10px 12px;border:1px solid var(--line);border-radius:10px;margin:8px 0;background:var(--surface)}';
  updateCss.textContent+=' .kp-update-button{position:relative;flex:none;display:grid;place-items:center;width:30px;height:30px;padding:4px!important}.kp-update-button.has-update{color:var(--accent);background:var(--surface)}.kp-update-button.has-update::after{content:"";position:absolute;right:2px;top:2px;width:7px;height:7px;background:var(--accent2);border-radius:50%}.kp-update-slot{flex:none;min-width:0}.kp-update-slot[hidden]{display:none}.kp-update-banner{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--line);background:linear-gradient(120deg,var(--surface),var(--bg));color:var(--text);font-size:12px}.kp-update-banner .grow{overflow-wrap:anywhere}.kp-update-banner button{flex:none;font-size:11px;padding:6px 9px}.kp-update-banner svg{flex:none;color:var(--accent)}.kp-update-center-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.kp-update-center-actions button{margin:0}.kp-update-banner .muted{display:block;font-size:10px}';
  root.append(updateCss);
  function installUpdateNow(){const latest=updateState().latest;const url=new URL(newerRelease(latest)&&/^[a-f0-9]{40}$/.test(latest.scriptCommit||'')?RELEASE_URL.replace('/main/','/'+latest.scriptCommit+'/'):RELEASE_URL);url.searchParams.set('version',newerRelease(latest)?latest.version:RELEASE_VERSION);url.searchParams.set('install',String(Date.now()));window.open(url.href,'_blank','noopener,noreferrer');}
  function refreshWorkspaceUpdate(){
    if(!panel)return;
    const slot=panel.querySelector('.kp-update-slot'),button=panel.querySelector('.kp-update-button');
    const state=updateState(),latest=state.latest,available=newerRelease(latest);
    if(button){button.classList.toggle('has-update',available);button.title=available?'V'+latest.version+' available':'Software updates';}
    if(!slot)return;
    const installed=state.workspaceInstalledNotice===RELEASE_VERSION;
    const signature=available?'available:'+latest.version:installed?'installed:'+RELEASE_VERSION:'none';
    if(slot.dataset.signature===signature)return;
    slot.dataset.signature=signature;slot.replaceChildren();slot.hidden=!available&&!installed;
    if(slot.hidden)return;
    const row=make('div',null,'kp-update-banner'),copy=make('div',null,'grow');
    copy.append(make('strong',available?'Update available · V'+latest.version:'Update installed successfully · V'+RELEASE_VERSION),make('span',available?'Automatic installation managed by Tampermonkey':'Your saved notes are preserved.','muted'));
    row.append(ico(available?'download':'check'),copy,btn(available?'View update':'What’s new',()=>showUpdateSettings(),'primary'));
    if(available)row.append(btn('Install now',installUpdateNow,'primary'));
    if(!available)row.append(btn('×',()=>{saveUpdate({workspaceInstalledNotice:null});refreshWorkspaceUpdate();},'ghost'));
    slot.append(row);
  }

  function newerRelease(release){
    try{return !!release&&compareRelease(release.version,RELEASE_VERSION)>0;}catch{return false;}
  }
  function refreshReleaseIndicator(){
    const available=newerRelease(updateState().latest);
    launcher.classList.toggle('kp-new-release',available);
    launcher.title=available?'New Kapoy version '+updateState().latest.version+' available':'Kapoy Hotkeys V'+RELEASE_VERSION;
    refreshWorkspaceUpdate();
    // Use a pseudo-element so existing launcher.lastChild remains the label.
  }
  updateCss.textContent+=' .launcher.kp-new-release::after{content:"";position:absolute;top:-4px;right:-4px;width:11px;height:11px;border-radius:50%;background:var(--accent2);border:2px solid var(--bg)}';
  function recordRelease(release,installedAt){
    if(!release?.version)return;
    const history=Array.isArray(updateState().history)?updateState().history:[];
    const old=history.find(x=>x.version===release.version);
    const row={version:release.version,changes:release.changes?.length?release.changes:(old?.changes||[]),detectedAt:old?.detectedAt||Date.now(),installedAt:installedAt||old?.installedAt||null};
    saveUpdate({history:[row,...history.filter(x=>x.version!==row.version)].slice(0,40)});
  }
  function installedMetadata(){
    try{const meta=GM_info.scriptMetaStr;if(typeof meta==='string'){const p=parseRelease(meta.includes('// ==UserScript==')?meta:'// ==UserScript==\n'+meta+'\n// ==/UserScript==');if(p.version===RELEASE_VERSION&&p.changes.length)return p;}}catch{}
    return {version:RELEASE_VERSION,changes:RELEASE_VERSION==='6.8'?["Safer undo and redo, opt-in suggestion keys and debounced matching","Quick Copy, usage counts, recent sorting and bulk category tools","Theme contrast, resilient update links and browser regression coverage"]:RELEASE_VERSION==='6.7.1'?["Add Photo Tray shortcut to the left navigation","Open the Minted customer photo tray in a new tab only when clicked"]:RELEASE_VERSION==='6.7'?["Safer cross-tab library merging and separate usage metadata","Bounded trigger matching, safer insertion and import validation","Refined workspace controls, cache-busting installer and persistent regression checks"]:RELEASE_VERSION==='6.6.8'?["Make New shortcut use the same inactive navigation style as every other tool","Keep gradient highlighting exclusive to the currently selected section"]:RELEASE_VERSION==='6.6.7'?["Highlight the active left navigation item using the current theme","Keep selection synchronized with shortcuts, editor, settings and recovery views","Preserve the current view highlight when backup or import is cancelled"]:RELEASE_VERSION==='6.6.6'?["Simplified settings with obsolete sidebar and focus controls removed","Consolidated field protection, theme selection and recovery controls","Kept full-width shortcut navigation, saved preferences and safety features"]:RELEASE_VERSION==='6.6.5'?["Show full navigation labels on one line without ellipses","Widen the vertical rail and retain readable labels on narrow screens"]:RELEASE_VERSION==='6.6.4'?["Full-width My Shortcuts workspace with dedicated New Shortcut rail action","Open add/edit forms only when needed, with a return-to-shortcuts action","Keep existing tools, themes, storage and update safeguards"]:RELEASE_VERSION==='6.6.3'?["Fix navigation rail width and restore the shortcut list layout","Resolve legacy grid CSS conflicts across desktop and narrow layouts"]:RELEASE_VERSION==='6.6.2'?["Move all nine footer tools into a vertical left navigation rail","Keep navigation accessible when the shortcut sidebar is collapsed","Retain a slim status footer and responsive editor layout"]:RELEASE_VERSION==='6.6.1'?["Restore automatic trigger expansion across editable Minted text boxes","Keep optional approved-field restrictions and emergency Safe Mode","Support comment boxes, text inputs and editable regions without manual setup"]:RELEASE_VERSION==='6.6'?["Verified note-field allowlist and emergency safe mode","CSS-only annotation formatting and indexed trigger matching","Local diagnostics, guarded event handlers and restricted update networking"]:RELEASE_VERSION==='6.5'?["33 dark gradient themes with AMOLED Black for new users","Live theme previews, favorites and custom gradient controls","Local theme import/export and coordinated typography, icons and scrollbars"]:RELEASE_VERSION==='6.4.2'?["Install now button in update notifications and the workspace banner","One-click access to the official Tampermonkey installer","Automatic updates and saved settings remain unchanged"]:RELEASE_VERSION==='6.4.1'?["Updates are now visible inside the Kapoy workspace","Dedicated update center with release notes and installation status","Native Tampermonkey installation and optional installer fallback"]:RELEASE_VERSION==='6.4'?["15-minute smart release checks on visible Minted proof pages","Lightweight release metadata, shared cross-tab cache and retry backoff","Manual checks and automatic notifications remain available"]:RELEASE_VERSION==='6.3.1'?['Consistent spacing between action buttons throughout the workspace','Professional note library buttons wrap neatly without touching']:RELEASE_VERSION==='6.3'?['Five-minute release detection while Minted is open','Native automatic updates, launcher indicator and local release history','Installed-version changelog and non-intrusive reminders']:[]};
  }
  function dismissUpdate(){updateNotice?.remove();updateNotice=null;noticeVersion='';noticeInstalled=false;}
  function showUpdate(release,installed=false){
    if(installed)saveUpdate({workspaceInstalledNotice:RELEASE_VERSION});
    if(panel){refreshWorkspaceUpdate();return;}
    if(updateNotice&&noticeVersion===release.version&&noticeInstalled===installed)return;
    if(updateNotice&&noticeInstalled&&!installed)return;
    dismissUpdate();
    noticeVersion=release.version;noticeInstalled=installed;
    const box=make('section',null,'kp-update-notice');
    box.setAttribute('role','region');box.setAttribute('aria-label','Kapoy software update');
    const heading=make('div',null,'kp-update-heading');
    heading.append(ico('download'),make('strong',installed?'Update installed successfully':'New update available','grow'),btn('×',()=>{if(!installed)saveUpdate({snoozeVersion:release.version,snoozeUntil:Date.now()+SNOOZE_INTERVAL});dismissUpdate();},'ghost'));
    box.append(heading,make('h3','Kapoy Hotkeys V'+release.version),make('p',installed?'Your updated version is ready. Saved notes and settings remain local.':'Installed version: '+RELEASE_VERSION+' · Tampermonkey will install the update when automatic updates are enabled.','muted'));
    if(release.changes?.length){const list=make('ul');release.changes.forEach(x=>list.append(make('li',x)));box.append(list);}
    const actions=make('div',null,'row');
    if(installed){actions.append(btn('Got it',dismissUpdate,'primary'));}
    else{actions.append(btn('Install now',installUpdateNow,'primary'),btn('Remind me later',()=>{saveUpdate({snoozeVersion:release.version,snoozeUntil:Date.now()+SNOOZE_INTERVAL});dismissUpdate();}));}
    box.append(actions);root.append(box);updateNotice=box;
  }
  function maybeNotify(release,manual=false){
    refreshReleaseIndicator();
    if(!newerRelease(release))return false;
    const s=updateState();
    if(manual||s.snoozeVersion!==release.version||Date.now()>=Number(s.snoozeUntil||0))showUpdate(release);
    return true;
  }
  function syncUpdateCache(){
    if(!activeSafety()||document.visibilityState!=='visible')return;
    const state=updateState();
    if(updateNotice&&!noticeInstalled&&(!newerRelease(state.latest)||state.snoozeVersion===noticeVersion&&Date.now()<Number(state.snoozeUntil||0)))dismissUpdate();
    maybeNotify(state.latest);
    refreshUpdateDetails();
  }
  function checkRelease(manual=false){
    if(!activeSafety()){if(manual)toast('Disable Safe Mode to check for updates');return;}
    if(!manual&&document.visibilityState!=='visible')return;
    if(updatePending){if(manual)toast('Update check already running');return;}
    const state=updateState(),now=Date.now();
    if(!dueForCheck(state,now,manual)){syncUpdateCache();return;}
    if(!leaseAvailable(state,now)){syncUpdateCache();if(manual)toast('Another Minted tab is checking for updates');return;}
    updatePending=true;
    // Shared GM storage lease reduces duplicate requests. It is not an atomic lock.
    saveUpdate({lease:{owner:tabId,until:now+LEASE_MS}});
    setTimeout(()=>{
      if(updateState().lease?.owner!==tabId){updatePending=false;syncUpdateCache();return;}
      if(!activeSafety()||!manual&&document.visibilityState!=='visible'){saveUpdate({lease:null});updatePending=false;return;}
      saveUpdate({lastAttempt:Date.now()});
      if(manual)toast('Checking for updates…');
      let settled=false;
      const finish=(release,error)=>{
        if(settled)return;settled=true;updatePending=false;
        if(updateState().lease?.owner!==tabId){syncUpdateCache();return;}
        if(error){
          const failures=Math.min(20,Number(updateState().failures||0)+1);
          saveUpdate({lease:null,failures,nextRetry:Date.now()+retryDelay(failures),lastError:'Update check failed; automatic retry scheduled'});
          refreshUpdateDetails();
          if(manual)toast('Unable to check GitHub. Try again later.');
          return;
        }
        const latest=maxRelease(updateState().latest,release);
        saveUpdate({lease:null,latest,lastChecked:Date.now(),lastError:'',failures:0,nextRetry:0});
        recordRelease(latest,latest.version===RELEASE_VERSION?(updateState().installedAt||Date.now()):null);
        const available=maybeNotify(latest,manual);
        refreshUpdateDetails();
        if(manual&&!available)toast('You are up to date · V'+RELEASE_VERSION);
      };
      const failed=()=>finish(null,true);
      try{
        if(MANIFEST_URL!=='https://raw.githubusercontent.com/ny0r/Kapoy-Hotkeys/main/release.json')throw Error('Network blocked');metrics66.network++;request66=GM_xmlhttpRequest({method:'GET',url:MANIFEST_URL,anonymous:true,redirect:'error',timeout:15000,headers:{'Cache-Control':'no-cache'},onload:r=>{
          try{if(r.status!==200||r.finalUrl&&r.finalUrl!==MANIFEST_URL)throw Error('Unexpected update response');finish(parseManifest(r.responseText),false);}catch{failed();}
        },onerror:failed,ontimeout:failed,onabort:failed});
      }catch{failed();}
    },150+Math.floor(Math.random()*200));
  }
  function refreshUpdateDetails(){
    const box=root.querySelector('.kp-release-details');if(!box)return;
    const s=updateState(),signature=JSON.stringify([s.latest,s.lastChecked,s.lastError,s.nextRetry,s.history]);if(box.dataset.signature===signature)return;box.dataset.signature=signature;
    box.replaceChildren(make('p','Installed version: '+RELEASE_VERSION),make('p','Latest checked version: '+(s.latest?.version||'Unknown')),make('p','Last successful check: '+updateDate(s.lastChecked),'muted'));
    if(s.lastError)box.append(make('p',s.lastError,'muted'),make('p','Next automatic retry: '+updateDate(s.nextRetry),'muted'));
    const latest=s.latest,available=newerRelease(latest);
    const card=make('div',null,'kp-release-history');
    card.append(make('strong',available?'V'+latest.version+' is available':s.lastChecked?'Current version: V'+RELEASE_VERSION:'Awaiting first update check'));
    if(available){
      card.append(make('p','Tampermonkey installs updates automatically when enabled. After installation, refresh this proof page.','muted'));
      if(latest.changes?.length){const list=make('ul');latest.changes.forEach(c=>list.append(make('li',c)));card.append(list);}
      const actions=make('div',null,'kp-update-center-actions');
      actions.append(btn('Check again',()=>checkRelease(true),'primary'),btn('Install now',installUpdateNow,'primary'),btn('Remind me later',()=>{saveUpdate({snoozeVersion:latest.version,snoozeUntil:Date.now()+SNOOZE_INTERVAL});toast('Reminder postponed; update remains visible in this center');}));
      card.append(actions,make('p','Manual installation opens the official Tampermonkey installer only if requested.','muted'));
    }else if(s.lastChecked)card.append(make('p','No newer release detected.','muted'));
    box.append(card,make('h3','Version history'));
    const history=Array.isArray(s.history)?s.history:[];
    for(const v of history){
      const row=make('div',null,'kp-release-history');
      row.append(make('strong','V'+v.version),make('p',v.installedAt?'Installed '+updateDate(v.installedAt):'Detected '+updateDate(v.detectedAt),'muted'));
      if(v.changes?.length){const ul=make('ul');v.changes.forEach(c=>ul.append(make('li',c)));row.append(ul);}
      box.append(row);
    }
  }
  function toggleSafe66(){
    safety.safe=!safety.safe;saveSafety();capture66=false;hideSuggestions();palette?.remove();palette=null;target=null;undo=null;redo=null;annotationStyle66();updateLauncher();
    if(safety.safe){dismissUpdate();if(updateState().lease?.owner===tabId)saveUpdate({lease:null});try{request66?.abort();}catch{}}
    else checkRelease(false);
    toast(safety.safe?'Safe Mode enabled: Minted interaction paused':'Safe Mode disabled');
  }
  function safetyPanel66(){
    const e=pageView('Safety & performance');if(!e)return;
    e.append(make('p','All eligible editable text boxes are enabled by default. Choose Approved field only for stricter protection.','muted'),btn(safety.safe?'Disable Safe Mode':'Enable Safe Mode',()=>{toggleSafe66();safetyPanel66();},'primary'),btn('Select customer-note field',beginFieldSetup66));
    e.append(control('Text field access',select([['all','All editable text boxes'],['approved','Approved field only'],['likely','Likely note fields only']],safety.fieldMode,v=>{safety.fieldMode=v;saveSafety();target=null;hideSuggestions();safetyPanel66();})));
    const selector=input(safety.selector,'Exact verified CSS selector',()=>{});
    e.append(control('Approved field selector',selector),btn('Verify and save selector',()=>{
      try{const nodes=[...document.querySelectorAll(selector.value.trim())];if(nodes.length!==1||candidate66(nodes[0])!==nodes[0])throw Error();if(!confirm('Approve this unique customer-note field?'))return;safety.selector=selector.value.trim();safety.legacy=false;safety.fieldMode='approved';saveSafety();toast('Field approved');safetyPanel66();}catch{toast('Selector must match exactly one eligible field');}
    }),btn('Clear approved field',()=>{safety.selector='';safety.legacy=false;safety.fieldMode='all';saveSafety();target=null;safetyPanel66();}));
    for(const [key,label] of [['format','CSS-only annotation formatting']]){
      const c=make('input');c.type='checkbox';c.checked=!!safety[key];c.onchange=()=>{safety[key]=c.checked;saveSafety();annotationStyle66();};
      const l=make('label',label,'row');l.prepend(c);e.append(l);
    }
    e.append(make('h3','Local diagnostics'),make('p','This page session only. No customer text or diagnostics are transmitted.','muted'));
    for(const [label,value] of [['Safe Mode',safety.safe?'On':'Off'],['Field access',safety.fieldMode],['Field approval',safety.selector||'Not configured'],['Guarded events',metrics66.events],['Contained event errors',metrics66.errors],['Trigger lookups',metrics66.lookups],['Average lookup time (ms)',metrics66.lookups?(metrics66.lookupMs/metrics66.lookups).toFixed(3):'0'],['Blocked insertion attempts',metrics66.blocked],['GitHub checks',metrics66.network],['Annotation observers',0]])e.append(make('p',label+': '+value));
    e.append(btn('Refresh diagnostics',safetyPanel66),btn('Reset session counters',()=>{Object.keys(metrics66).forEach(k=>metrics66[k]=0);safetyPanel66();}));
  }
  GM_registerMenuCommand('Toggle emergency Safe Mode',toggleSafe66);
  function showUpdateSettings(){
    if(!allowLeave())return;
    dirty=false;
    const e=$('.editor',root);if(!e)return;
    panel.dataset.view='editor';activeNav667('Settings');e.replaceChildren(btn('← My Shortcuts',showShortcuts664,'ghost kp-back'),make('h3','Software updates'),make('p','Release detection runs every 15 minutes while the proof page is visible, with a shared cache and retry backoff. Tampermonkey handles installation independently; keep automatic updates enabled. Refresh the proof page after installation.','muted'),btn('Check for updates',()=>checkRelease(true),'primary'),btn('Release history on GitHub',()=>window.open('https://github.com/ny0r/Kapoy-Hotkeys/blob/main/CHANGELOG.md','_blank','noopener,noreferrer')),make('div',null,'kp-release-details'));
    e.scrollTop=0;refreshUpdateDetails();if(updateState().workspaceInstalledNotice===RELEASE_VERSION){saveUpdate({workspaceInstalledNotice:null});refreshWorkspaceUpdate();}
  }
  GM_registerMenuCommand('Check for Kapoy updates',()=>checkRelease(true));
  const previousRelease=updateState().installed;
  const installedAt=previousRelease===RELEASE_VERSION?(updateState().installedAt||Date.now()):Date.now();
  const localRelease=installedMetadata();
  const cachedRelease=updateState().latest;
  const installedRelease=cachedRelease?.version===RELEASE_VERSION&&cachedRelease.changes?.length?cachedRelease:localRelease;
  if(!previousRelease||compareRelease(RELEASE_VERSION,previousRelease)>=0)saveUpdate({installed:RELEASE_VERSION,installedAt});
  recordRelease(installedRelease,installedAt);
  refreshReleaseIndicator();
  try{
    if(activeSafety()&&previousRelease&&compareRelease(RELEASE_VERSION,previousRelease)>0){
      showUpdate(installedRelease,true);
      setTimeout(()=>checkRelease(false),12000);
    }else setTimeout(()=>checkRelease(false),2000);
  }catch{setTimeout(()=>checkRelease(false),2000);}
  setInterval(()=>{if(document.visibilityState==='visible'){syncUpdateCache();checkRelease(false);}},CACHE_POLL);
  document.addEventListener('visibilitychange',guard66(()=>{if(document.visibilityState==='visible'){syncLibrary67();checkRelease(false);}}));
  if(typeof GM_addValueChangeListener==='function')GM_addValueChangeListener(STORAGE,guard66((key,oldValue,newValue,remote)=>{if(remote)syncLibrary67();}));
  if(typeof GM_addValueChangeListener==='function'){GM_addValueChangeListener('kp67_recent',guard66((k,o,n)=>{recent67=n||{};}));GM_addValueChangeListener('kp4_stats',guard66((k,o,n)=>{stats=n||{};}));GM_addValueChangeListener('kapoy_enabled',guard66((k,o,n,remote)=>{if(remote){enabled=n!==false;updateLauncher();const checkbox=root.querySelector('.master-switch input');if(checkbox)checkbox.checked=enabled;if(!enabled)hideSuggestions();}}));}
})();