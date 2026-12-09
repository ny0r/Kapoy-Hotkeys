import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const source=fs.readFileSync('Kapoy-Hotkeys.user.js','utf8');
const manifest=JSON.parse(fs.readFileSync('release.json','utf8'));
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const route='https://mbo.minted.com/mbo-proof-item-detail';
 await page.route('**/*',r=>r.request().url()===route?r.fulfill({contentType:'text/html',body:'<!doctype html><title>Offline proof fixture</title><textarea id="note"></textarea><input id="normal"><input id="password" type="password"><div id="editable" contenteditable="true"></div><div id="annotation-container">Annotation</div>'}):r.abort());
 await page.goto(route);
 await page.evaluate(({version})=>{
   const notes=[{id:'sp',type:'text',trigger:'sp',activation:'Tab',note:'Spacing corrected.',enabled:true},{id:'enter',type:'text',trigger:'en',activation:'Enter',note:'Entered.',enabled:true},{id:'key',type:'keyboard',hotkey:{code:'F2'},note:'Keyboard note.',enabled:true},...Array.from({length:1000},(_,i)=>({id:'note'+i,type:'text',trigger:'key'+i,activation:'Tab',note:'Note '+i,category:'Fixture',enabled:true}))];
   const store={'kapoy_hotkeys_v30':notes};const clone=x=>structuredClone(x);
   window.GM_getValue=(k,d)=>clone(Object.hasOwn(store,k)?store[k]:d);
   window.GM_setValue=(k,v)=>{store[k]=clone(v)};
   window.GM_addValueChangeListener=()=>1;
   window.GM_registerMenuCommand=()=>{};
   window.GM_info={script:{version}};
   window.GM_xmlhttpRequest=o=>{setTimeout(()=>o.onerror?.(),0);return {abort(){}};};
   window.__opened=[];window.open=(...args)=>{window.__opened.push(args);return null;};
   window.__store=store;
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__copied=t;}}});
 },{version:manifest.version});
 await page.addScriptTag({content:source});
 const root=page.locator('#kapoy-hotkeys-root');
 const launcher=root.locator('.launcher');
 await launcher.waitFor();
 const note=page.locator('#note');
 await note.fill('sp');await note.press('Tab');assert.equal(await note.inputValue(),'Spacing corrected.');
 await note.press('Control+Shift+Z');assert.equal(await note.inputValue(),'sp');
 await note.press('Control+Shift+Y');assert.equal(await note.inputValue(),'Spacing corrected.');
 await note.fill('en');await page.waitForTimeout(150);await note.press('Enter');assert.equal(await note.inputValue(),'Entered.');
 await note.fill('key999');await note.press('Tab');assert.equal(await note.inputValue(),'Note 999');
 await note.fill('');await note.press('F2');assert.equal(await note.inputValue(),'Keyboard note.');
 const normal=page.locator('#normal');await normal.fill('sp');await normal.press('Tab');assert.equal(await normal.inputValue(),'Spacing corrected.');
 const password=page.locator('#password');await password.fill('sp');await password.press('Tab');assert.equal(await password.inputValue(),'sp');
 const editable=page.locator('#editable');await editable.fill('sp');await editable.press('End');await editable.press('Tab');assert.equal(await editable.textContent(),'Spacing corrected.');
 await launcher.click();await root.locator('.kp-shortcut-card').first().waitFor();
 assert.equal(await root.locator('.kp-shortcut-card').count(),1003);
 assert.equal(await root.locator('[aria-current=page]').getAttribute('aria-label'),'My Shortcuts');
 const copy=root.getByRole('button',{name:'Copy sp',exact:true});await copy.click();assert.equal(await page.evaluate(()=>window.__copied),'Spacing corrected.');
 const search=root.getByRole('textbox',{name:'Search shortcuts'});await search.fill('key999');await root.getByRole('button',{name:'Edit key999',exact:true}).waitFor();await page.waitForTimeout(120);assert.equal(await root.locator('.kp-shortcut-card').count(),1);
 const nav=root.locator('.kp-toolrail');
 for(const [name,heading] of [['New shortcut','New shortcut'],['Compose','Smart note composer'],['Annotations','Annotation assistant'],['Library','Professional note library'],['Recovery','Data protection & recovery'],['Stats','Productivity'],['Trash','Recently deleted'],['Settings','Workspace settings']]){
   await nav.getByRole('button',{name,exact:true}).click();
   await root.getByRole('heading',{name:heading,exact:true}).waitFor();
   assert.equal(await nav.locator('[aria-current=page]').getAttribute('aria-label'),name);
 }
 await root.getByRole('button',{name:'Theme collection · 33 gradients',exact:true}).click();
 assert.equal(await root.locator('.kp-theme-pick').count(),33);
 for(let i=0;i<33;i++){await root.locator('.kp-theme-pick').nth(i).click();assert.equal(await root.locator('.kp-theme-pick[aria-pressed=true]').count(),1);}
 await nav.getByRole('button',{name:'Photo Tray',exact:true}).click();
 assert.equal(await page.evaluate(()=>window.__opened.at(-1)[0]),'https://mbo.minted.com/mbo_customer_photo_tray');
 assert.equal(page.url(),route);
 await nav.getByRole('button',{name:'My Shortcuts',exact:true}).click();
 assert.equal(await nav.locator('[aria-current=page]').getAttribute('aria-label'),'My Shortcuts');
 assert.equal(await page.locator('#annotation-container').textContent(),'Annotation');
 assert.deepEqual(errors,[]);
 console.log('Offline Chromium: editable fields, undo/redo, 1000-note library, navigation, copy, 33 themes and Photo Tray passed.');
} finally {await browser.close();}
