// Portable browser verification for the character suite. Start the static preview separately.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');
const root=process.env.SITE_URL||'http://127.0.0.1:8768';
const out=process.env.EVIDENCE_DIR;
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});const checks=[],errors=[];const record=(name,pass)=>checks.push({name,pass});
for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:740}]){
 const p=await b.newPage({viewport,reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(root+'/#studio');
 await p.locator('#studio-image').waitFor({state:'visible'});
 record(viewport.width+' opens in detailed 2D',await p.locator('[data-format=detail]').getAttribute('aria-pressed')==='true' &&
   await p.locator('#studio-image').getAttribute('src')==='assets/rocky-character-v3.png' &&
   await p.locator('#studio-renderer canvas').count()===0);
 await p.locator('[data-format="3d"]').click();
 await p.waitForFunction(()=>document.querySelector('#studio-renderer canvas')||document.querySelector('#studio-status')?.textContent.includes('could not'),{},{timeout:20000});
 record(viewport.width+' real 3D canvas',await p.locator('#studio-renderer canvas').count()===1);
 record(viewport.width+' no overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(out)await p.screenshot({path:out+'/'+viewport.width+'-studio-3d.png',fullPage:true,animations:'disabled'});
 for(const action of ['idle','wave','fist-bump','listen','think','celebrate']){await p.locator(`[data-action="${action}"]`).click();record(viewport.width+' action '+action,await p.locator(`[data-action="${action}"]`).getAttribute('aria-pressed')==='true');}
 for(const preset of ['front','side','back','three-quarter'])await p.locator('#studio-view').selectOption(preset);
 await p.locator('#studio-reset').click();record(viewport.width+' reset',await p.locator('#studio-view').inputValue()==='three-quarter'&&await p.locator('[data-action=idle]').getAttribute('aria-pressed')==='true');
 record(viewport.width+' reduced motion respected',await p.locator('#studio-pause').isDisabled());await p.emulateMedia({reducedMotion:'no-preference'});await p.locator('#motion-toggle').click();await p.waitForFunction(()=>!document.querySelector('#studio-pause').disabled);record(viewport.width+' resume motion',await p.locator('#studio-pause').getAttribute('aria-pressed')==='false');
 if(viewport.width===1440){await p.locator('[data-action=wave]').click();await p.waitForTimeout(250);const a=await p.locator('#studio-renderer').screenshot();await p.waitForTimeout(600);const c=await p.locator('#studio-renderer').screenshot();record('Animation changes rendered pose',!a.equals(c));}
 await p.locator('#studio-pause').click();
 for(const format of ['detail','pixel']){await p.locator(`[data-format="${format}"]`).click();await p.waitForFunction(()=>{const x=document.querySelector('#studio-image');return x&&!x.hidden&&x.complete&&x.naturalWidth>0;});record(viewport.width+' '+format+' asset',await p.locator('#studio-image').isVisible()&&await p.locator('#studio-renderer canvas').count()===0);if(out&&viewport.width===390)await p.screenshot({path:out+'/390-studio-'+format+'.png',fullPage:true,animations:'disabled'});}
 await p.locator('#companion-launcher').click();
 for(const format of ['pixel','3d','detail']){await p.locator(`[data-widget-form="${format}"]`).click();if(format==='3d')await p.locator('#widget-3d canvas').waitFor();else await p.waitForFunction(()=>{const x=document.querySelector('#widget-body');return !x.hidden&&x.complete&&x.naturalWidth>0;});record(viewport.width+' widget '+format,await p.locator(`[data-widget-form="${format}"]`).getAttribute('aria-pressed')==='true');if(format==='3d'){await p.locator('[data-reaction=bump]').click();if(out&&viewport.width===390)await p.screenshot({path:out+'/390-widget-3d.png',animations:'disabled'});}}
 await p.keyboard.press('Escape');await p.goto(root+'/#vision');record(viewport.width+' navigation cleanup',await p.locator('#main canvas').count()===0);await p.close();
}
const response=await fetch(root+'/assets/rocky-rig.glb');const buf=Buffer.from(await response.arrayBuffer());record('GLB downloadable',response.ok&&buf.toString('utf8',0,4)==='glTF');const len=buf.readUInt32LE(12);const data=JSON.parse(buf.toString('utf8',20,20+len));record('GLB contains mesh geometry',data.meshes?.length>5);record('GLB has all six animation clips',['idle','wave','fist-bump','listen','think','celebrate'].every(n=>data.animations.some(a=>a.name===n)));
record('No JavaScript errors',errors.length===0);const result={root,passed:checks.filter(x=>x.pass).length,total:checks.length,failures:checks.filter(x=>!x.pass),errors};if(out)fs.writeFileSync(out+'/studio-verification.json',JSON.stringify({result,checks},null,2));console.log(JSON.stringify(result,null,2));await b.close();if(result.failures.length)process.exitCode=1;})().catch(e=>{console.error(e);process.exit(1)});
