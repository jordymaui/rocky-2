// Requires Playwright (or playwright-core plus BROWSER_EXECUTABLE) in the test environment.
// SITE_URL defaults to a separately started local static server. No devices or accounts are accessed.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const base = process.env.SITE_URL || 'http://127.0.0.1:8768';
const output = process.env.EVIDENCE_DIR;
const routes = ['vision','companion','studio','spatial','connections','devices','intelligence','memory','glasses','day','roadmap'];
(async()=>{
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
const checks=[],errors=[],failures=[];
const record=(name,pass,detail)=>{checks.push({name,pass,detail});if(!pass)failures.push({name,detail});};
for(const viewport of [{width:1440,height:1000},{width:768,height:1024},{width:390,height:844},{width:844,height:390},{width:320,height:740}]){
 const p=await browser.newPage({viewport,reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));
 for(const route of routes){
  await p.goto(`${base}/#${route}`);await p.evaluate(()=>document.fonts.ready);
  await p.locator('h1').waitFor();if(route==='roadmap')await p.locator('.feature-row').first().waitFor();
  const dimension=await p.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth}));
  record(`No overflow: ${viewport.width}×${viewport.height} ${route}`,dimension.page<=dimension.viewport+1,dimension);
  record(`Heading: ${viewport.width} ${route}`,await p.locator('h1').count()===1);
  if(output&&[1440,390].includes(viewport.width)&&['vision','companion','studio','spatial','connections','devices','glasses','day','roadmap'].includes(route))await p.screenshot({path:`${output}/${viewport.width}-${route}.png`,fullPage:true,animations:'disabled'});
 }
 if(viewport.width===390){
  await p.locator('#menu-toggle').click();record('Mobile menu opens',await p.locator('#menu-toggle').getAttribute('aria-expanded')==='true');
  await p.locator('#navigation a[href="#devices"]').click();record('Mobile menu closes after navigation',await p.locator('#menu-toggle').getAttribute('aria-expanded')==='false');
  await p.locator('#menu-toggle').click();await p.keyboard.press('Escape');record('Escape closes menu and returns focus',await p.evaluate(()=>document.activeElement.id==='menu-toggle'&&document.querySelector('#sidebar').inert));
 }
 record(`Maui font loaded ${viewport.width}`,await p.evaluate(()=>document.fonts.check('900 60px Maui')));
 await p.close();
}
const p=await browser.newPage({viewport:{width:1440,height:1000}});p.on('pageerror',e=>errors.push(e.message));
await p.goto(`${base}/#vision`);
await p.locator('#hero-rocky').click();record('Hero fist bump responds',await p.locator('#hero-greeting').textContent().then(t=>t.includes('Amaze')));
await p.locator('#companion-launcher').click();record('Widget opens',await p.locator('#companion-panel').isVisible());
for(const reaction of ['bump','think','done']){await p.locator(`[data-reaction="${reaction}"]`).click();record(`Companion reaction ${reaction}`,await p.locator(`[data-reaction="${reaction}"]`).getAttribute('aria-pressed')==='true');}
await p.keyboard.press('Escape');record('Widget Escape returns focus',await p.evaluate(()=>document.activeElement.id==='companion-launcher'&&document.querySelector('#companion-panel').hidden));
await p.locator('#companion-launcher').click();await p.locator('#companion-dismiss').click();record('Widget can be dismissed',await p.locator('#bring-rocky').isVisible()&&!await p.locator('#companion-widget').isVisible());
await p.locator('#bring-rocky').click();record('Widget can be restored',await p.locator('#companion-panel').isVisible());await p.keyboard.press('Escape');
await p.goto(`${base}/#companion`);for(const id of ['desktop','phone','glasses']){await p.locator(`[data-presence="${id}"]`).click();record(`Presence ${id}`,await p.locator(`[data-presence="${id}"]`).getAttribute('aria-pressed')==='true');}
await p.locator('#meet-widget').click();record('Meet Rocky opens widget',await p.locator('#companion-panel').isVisible());await p.keyboard.press('Escape');
await p.goto(`${base}/#spatial`);for(const id of ['projects','devices','memory','life']){await p.locator(`.spatial-choice [data-space="${id}"]`).click();record(`Spatial focus ${id}`,await p.locator(`.spatial-card[data-space="${id}"]`).getAttribute('aria-pressed')==='true');}
await p.locator('#space-turn').fill('25');await p.locator('#space-tilt').fill('30');record('Spatial rotation changes',await p.locator('#spatial-world').evaluate(el=>el.style.getPropertyValue('--turn')==='25deg'&&el.style.getPropertyValue('--tilt')==='30deg'));
await p.locator('#space-reset').click();record('Spatial reset',await p.locator('#space-turn').inputValue()==='-15');
await p.goto(`${base}/#connections`);
for(const id of ['phone','pc','macbook','glasses','core','agents','memory','github','services']){await p.locator(`[data-node="${id}"]`).click();record(`Connection detail ${id}`,await p.locator(`[data-node="${id}"]`).getAttribute('aria-pressed')==='true'&&!!(await p.locator('#node-detail h3').textContent()));}
await p.goto(`${base}/#devices`);
for(const id of ['phone','pc','macbook','mini']){await p.locator(`[data-device="${id}"]`).click();record(`Device detail ${id}`,await p.locator(`[data-device="${id}"]`).getAttribute('aria-pressed')==='true');}
await p.locator('#device-demo').click();await p.waitForFunction(()=>document.querySelector('#remote-result').textContent.includes('No real command'));record('Device simulation completes',true);
await p.goto(`${base}/#intelligence`);
for(const id of ['coordinator','engineering','research','creative','operations','review']){await p.locator(`[data-role="${id}"]`).click();record(`Specialist ${id}`,await p.locator(`[data-role="${id}"]`).getAttribute('aria-pressed')==='true');}
await p.goto(`${base}/#memory`);
for(const id of ['personal','project','task']){await p.locator(`[data-memory="${id}"]`).click();record(`Memory layer ${id}`,await p.locator(`[data-memory="${id}"]`).getAttribute('aria-pressed')==='true');}
for(let i=0;i<4;i++){await p.locator(`[data-level="${i}"]`).click();record(`Authority level ${i}`,await p.locator('#autonomy-result').textContent().then(x=>x.length>50));}
await p.goto(`${base}/#glasses`);await p.locator('#voice-demo').click();await p.waitForFunction(()=>document.querySelector('#voice-response').textContent.startsWith('Walkthrough complete'));record('Voice text walkthrough completes without audio',true);
await p.goto(`${base}/#day`);
for(let i=0;i<5;i++){await p.locator(`[data-scenario="${i}"]`).click();for(let j=0;j<4;j++)await p.locator('#scenario-next').click();record(`Manual scenario ${i} completes`,await p.locator('#scenario-result').textContent().then(x=>x.startsWith('Demo complete')));}
await p.locator('#scenario-play').click();await p.locator('#scenario-play').click();record('Scenario playback pauses',await p.locator('#scenario-play').textContent().then(x=>x.includes('Resume')));
await p.goto(`${base}/#roadmap`);await p.waitForFunction(()=>document.querySelectorAll('.feature-row').length===44);record('44 features present',true);
await p.locator('#release-filter').selectOption('R3');record('Release filter narrows features',await p.locator('.feature-row').count()<44&&await p.locator('.feature-row').count()>0);
await p.locator('#release-filter').selectOption('all');await p.locator('#catalogue-search').fill('zz-no-such-feature');record('Empty search state',await p.locator('.no-results').count()===1);
await p.locator('#catalogue-search').fill('');await p.locator('[data-catalogue="uses"]').click();record('14 use cases present',await p.locator('.feature-row').count()===14);
await p.locator('.feature-row summary').first().click();record('Use-case detail expands',await p.locator('.feature-row[open] .feature-body').isVisible());
for(let i=0;i<6;i++){await p.locator(`[data-release="${i}"]`).click();record(`Release detail R${i}`,await p.locator(`[data-release="${i}"]`).getAttribute('aria-pressed')==='true');}
await p.reload();record('Hash route survives reload',await p.locator('#page-name').textContent()==='The build plan');
await p.locator('#motion-toggle').click();record('Motion pause control',await p.evaluate(()=>document.body.classList.contains('motion-paused')));
record('No JavaScript errors',errors.length===0,errors);
const result={base,checks:checks.length,passed:checks.filter(x=>x.pass).length,failures,errors};if(output)fs.writeFileSync(`${output}/verification.json`,JSON.stringify({result,checks},null,2));console.log(JSON.stringify(result,null,2));await browser.close();if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1);});
