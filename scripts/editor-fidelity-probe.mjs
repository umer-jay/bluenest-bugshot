// Diagnostic CSS experiments in the actual extension. Final acceptance uses the rebuilt source.
import { chromium } from '@playwright/test';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { PNG } from 'pngjs';
import { comparePng } from './pixel-diff.ts';
const [referencePath,candidatesPath,outputPath]=process.argv.slice(2);
if(!referencePath||!candidatesPath||!outputPath)throw Error('Expected reference PNG, candidate JSON and new output directory.');
const reference=await readFile(referencePath),decoded=PNG.sync.read(reference);
const candidates=JSON.parse(await readFile(candidatesPath,'utf8'));
if(!Array.isArray(candidates)||candidates.length>100||candidates.some(c=>!/^[a-z0-9-]{1,50}$/.test(c.name)||typeof c.css!=='string'))throw Error('Invalid candidates.');
await mkdir(outputPath);
const profile=await mkdtemp(join(tmpdir(),'chirp-fidelity-'));let context;const errors=[];
const regions={media:[135,174,869,679],close:[143,182,64,66],toolbar:[374,779,388,58],title:[1018,233,254,24],description:[1018,262,254,24],attachments:[1014,564,133,63],project:[1024,652,241,20],deadline:[1024,708,241,20]};
try{
  context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,viewport:{width:1440,height:1024},deviceScaleFactor:1,ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']});
  context.on('console',m=>{if(m.type()==='error')errors.push(m.text())});context.on('weberror',e=>errors.push(e.error().message));
  const setup=await context.newPage();await setup.goto('chrome://extensions/');await setup.evaluate('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})');await setup.close();
  const debug=await context.browser().newBrowserCDPSession();const {id}=await debug.send('Extensions.loadUnpacked',{path:resolve('apps/extension/.output/chrome-mv3')});
  const page=await context.newPage();await page.goto(`chrome-extension://${id}/editor.html`);await page.getByRole('dialog').waitFor();await page.evaluate(()=>document.fonts.ready);await page.locator('.attachment-image[data-preview-ready="true"]').waitFor();await page.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
  const audit=await page.locator('.editor-dialog,.property,.property select,.property input,.report-title,.report-description,.annotation-toolbar,.close-editor').evaluateAll(es=>es.map(e=>({tag:e.tagName,class:e.className,bounds:e.getBoundingClientRect().toJSON(),font:getComputedStyle(e).font,letterSpacing:getComputedStyle(e).letterSpacing})));
  await writeFile(join(outputPath,'baseline-layout.json'),JSON.stringify(audit,null,2));
  const results=[];
  for(const candidate of candidates){
    await page.reload();await page.getByRole('dialog').waitFor();await page.evaluate(()=>document.fonts.ready);await page.locator('.attachment-image[data-preview-ready="true"]').waitFor();await page.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
    await page.getByRole('dialog').evaluate((e,css)=>{const root=e.getRootNode();let style=root.querySelector('#fidelity-experiment');if(!style){style=document.createElement('style');style.id='fidelity-experiment';root.append(style)}style.textContent=css;},candidate.css);
    const actual=await page.screenshot({path:join(outputPath,candidate.name+'.png'),caret:'hide'}),png=PNG.sync.read(actual),result=comparePng(reference,actual).report;
    const counts={};for(const [name,[x,y,w,h]] of Object.entries(regions)){let changed=0,error=0;for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){const i=(yy*decoded.width+xx)*4;let diff=false;for(let c=0;c<4;c++){const d=Math.abs(decoded.data[i+c]-png.data[i+c]);diff ||=d!==0;error+=d;}if(diff)changed++;}counts[name]={changed,error};}
    results.push({name:candidate.name,css:candidate.css,...result,regions:counts});
    console.log(JSON.stringify({name:candidate.name,changedPixels:result.changedPixels,regions:Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,v.changed]))}));
  }
  await writeFile(join(outputPath,'results.json'),JSON.stringify({note:'Overlapping diagnostic regions; no pixels excluded from full-frame reports. CSS injected for experiments only.',errors,results},null,2));
}finally{await context?.close();await rm(profile,{recursive:true,force:true});}
