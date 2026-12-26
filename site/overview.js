'use strict';

const RockyOverview = (() => {
  const routes = {
    desk: {
      name: 'PC', icon: 'desktop', request: '“What’s changed since I left my desk?”',
      source: 'PC + Codex', via: 'Selected checkout', team: ['Git snapshot', 'GitHub checks', 'Vercel revision'],
      result: 'The local checker compares your checkout with the published branch and the deployed revision. Sending that answer to the Mac mini is the next step.',
      state: 'Local prototype', link: 'connections'
    },
    deck: {
      name: 'Stream Deck +', icon: 'grid', request: '“Give me the build status at a glance.”',
      source: 'Key or dial', via: 'One press', team: ['PC changes', 'Published work', 'Build checks'],
      result: 'Press to refresh, then turn the dial to inspect seven readings. The Windows plugin passed a simulated connection. A physical test is still due.',
      state: 'Plugin packaged', link: 'devices'
    },
    phone: {
      name: 'iPhone', icon: 'phone', request: '“Fix the filter and show me it works.”',
      source: 'iPhone', via: 'Telegram', team: ['Reproduce bug', 'Fix in isolation', 'Retest the flow'],
      result: 'Rocky already uses Telegram. The next test is a job with one owner, a clean workspace and an independent check before asking you to merge.',
      state: 'Delegation planned', link: 'intelligence'
    },
    voice: {
      name: 'Ray-Bans', icon: 'glasses', request: '“Save that thought for the next episode.”',
      source: 'Ray-Ban Meta', via: 'iPhone audio', team: ['Identify episode', 'Save the idea', 'Read it back'],
      result: 'Start with a deliberate voice request through the iPhone. Verify the glasses microphone, playback and locked-phone behaviour separately. The camera stays off.',
      state: 'Hardware test due', link: 'glasses'
    }
  };

  // Scripted examples only. No job, memory or microphone is attached to these controls.
  const conversations = {
    win: { label: 'A win', question: 'Did the test board survive the restart?',
      reply: 'Five jobs before. Same five after. Even the little notes survived. Amaze, amaze, amaze!' },
    doubt: { label: 'Pushback', question: 'Shall we just switch off OpenClaw?',
      reply: 'No. You have one working Rocky. Why make zero? Test Hermes beside me first.' },
    care: { label: 'Late night', question: 'One more fix before bed?',
      reply: 'You said one more fix three fixes ago. Sleep, friend. Tomorrow we start with the red test.' },
    curiosity: { label: 'A question', question: 'Can I have a big red button on the Stream Deck?',
      reply: 'For starting everything or stopping everything, question? Very different button.' }
  };

  const appDevices={phone:['iPhone','phone'],pc:['PC','desktop'],mini:['Mac mini','server']};
  const providers={claude:'Claude',grok:'Grok',openai:'OpenAI',team:'Team'};
  const demoSteps=[
    ['Read the change','GitHub has revision 024.'],
    ['Check the live site','The site still serves revision 023.'],
    ['Review the evidence','Wait for 024 before announcing the release.']
  ];

  function markup(icon) {
    const project = 'https://github.com/jordymaui/rocky-2';
    const grid = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M6 8h2m3 0h2m3 0h2M6 12h2m3 0h2m3 0h2M6 16h12"/></svg>';
    return `<div id="overview" class="ov">
    <header class="ov-nav">
      <div class="ov-wrap">
        <a class="ov-logo" href="#overview" aria-label="Jordy Maui home"><img src="assets/palm-maui-blue.svg" width="32" height="36" alt="">JORDYMAUI</a>
        <nav aria-label="Rocky overview">
          <a href="#overview">Overview</a><a href="#system">System map</a><a href="#app">App</a><a href="#trial">Hermes trial</a><a href="#character">Rocky</a>
        </nav>
        <a class="ov-guide" href="#vision" aria-label="Field guide"><span class="ov-wide">Field guide</span><span class="ov-short">Guide</span>${icon('external')}</a>
      </div>
    </header>

    <section class="ov-intro ov-wrap" aria-labelledby="ov-title">
      <div class="ov-copy">
        <span class="ov-kicker"><b aria-hidden="true"></b> Personal AI companion</span>
        <h1 id="ov-title">ROCKY <em>2.0</em></h1>
        <p class="ov-lede">I’m building <a href="#app">one app</a> for Claude, Grok and OpenAI. Start a job on my PC, pick it up on my iPhone and hear the result through my Ray‑Bans.</p>
        <div class="ov-links"><a class="ov-primary" href="#system">See how it works ${icon('arrow')}</a><a class="ov-text" href="#trial">Compare systems ${icon('arrow')}</a></div>
      </div>
      <figure class="ov-figure">
        <div class="ov-art">
          <svg class="ov-orbit" viewBox="0 0 620 490" aria-hidden="true">
            <g transform="rotate(-17 310 242)" fill="none" stroke="currentColor"><ellipse cx="310" cy="242" rx="294" ry="143"/><ellipse cx="310" cy="242" rx="275" ry="130" stroke-dasharray="2 7"/><circle cx="16" cy="242" r="5" fill="currentColor"/><circle cx="604" cy="242" r="4" fill="var(--paper)"/></g>
            <path fill="currentColor" d="M115 85q1 16 16 17-15 1-16 17-1-16-16-17 15-1 16-17m394 288q1 20 20 21-19 1-20 21-1-20-20-21 19-1 20-21M95 138q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9"/>
          </svg>
          <a id="ov-portrait" href="portrait.html#ink" target="_blank" rel="noopener" aria-label="Open the full-size Rocky illustration in a new tab">
            <i class="rock-plate" data-art="ink"><img src="assets/rocky-ink.png" width="1254" height="1254" fetchpriority="high" alt="Ink portrait of Rocky with five jointed limbs and a cracked Maui palm in the deep blue stone"></i>
          </a>
        </div>
      </figure>
    </section>

    <section aria-label="Build evidence" id="build" class="ov-build ov-wrap">
      <div class="ov-build-heading">${icon('code')}<div><h2>Build status</h2><span id="ov-build-time">Reading revision…</span></div></div>
      <div class="ov-signals" id="ov-signals" aria-live="polite"></div>
      <button type="button" id="ov-refresh">${icon('refresh')}<span>Check now</span></button>
    </section>

    <section id="system" class="ov-map" tabindex="-1">
      <div class="ov-wrap">
        <div class="ov-heading">
          <div><div class="ov-number">01 &nbsp; / &nbsp; SYSTEM MAP</div><h2>HOW IT <em>WORKS.</em></h2></div>
          <p>Rocky runs on a Mac mini. Choose a device to follow a request from the first question to the final check.</p>
        </div>
        <div class="ov-switch" aria-label="Choose a device"><button data-origin="all" aria-pressed="true">${icon('network')}Whole system</button>${Object.entries(routes).map(([id,r])=>`<button data-origin="${id}" aria-pressed="false">${r.icon==='grid'?grid:icon(r.icon)}${r.name}</button>`).join('')}</div>
        <div class="ov-architecture">
          <div class="ov-network">
            <div class="ov-devices">
              <span class="ov-number">Where you ask</span>
              ${Object.entries(routes).map(([id,r])=>`<button data-view="${id}">${r.icon==='grid'?grid:icon(r.icon)}<span>${r.name}</span><small>${({desk:'Local',deck:'Prototype',phone:'Telegram',voice:'Planned'})[id]}</small></button>`).join('')}
            </div>
            <div class="ov-bridge">${icon('arrow')}<small>Selected<br>context</small></div>
            <div class="ov-machine">
              <div class="ov-number">${icon('server')} Private Mac mini</div>
              <div class="ov-running"><small>In use</small><h3>Rocky 1.0</h3><span>OpenClaw</span><p>Telegram, memory and scheduled work</p></div>
              <div class="ov-candidate"><small>Proposed · Isolated</small><h3>Hermes</h3><p>Offline test with sample tasks only</p></div>
            </div>
            <div class="ov-bridge">${icon('arrow')}<small>Scoped jobs</small></div>
            <div class="ov-specialists">
              <span class="ov-number">Proposed agent team</span>
              <div>${icon('search')}<span>Research</span><small>Find evidence</small></div>
              <div>${icon('code')}<span>Engineering</span><small>Make the change</small></div>
              <div>${icon('shield')}<span>Review</span><small>Check the result</small></div>
              <strong>One answer back to you</strong>
            </div>
          </div>
          <div class="ov-answer"><p>Rocky’s app would share one job history across devices. OpenClaw coordinates the work for now. Hermes gets a separate trial.</p><a class="ov-text" href="#app">Try the app preview ${icon('arrow')}</a></div>
        </div>
        <div class="ov-example" aria-live="polite" hidden>
          <div class="ov-example-top"><span>Example request</span><strong id="ov-stage"></strong></div>
          <h3 id="ov-request"></h3>
          <div class="ov-diagram">
            <div class="ov-terminal"><div id="ov-source-icon"></div><strong id="ov-source"></strong><small id="ov-via"></small></div>
            <div class="ov-wire" aria-hidden="true"></div>
            <div class="ov-terminal ov-hub">${icon('chip')}<strong id="ov-hub"></strong><small id="ov-host"></small></div>
            <svg class="ov-fork" viewBox="0 0 140 160" preserveAspectRatio="none" aria-hidden="true"><path d="M0 80H140M0 80H47Q64 80 64 63V28Q64 11 81 11H140M0 80H47Q64 80 64 97V132Q64 149 81 149H140"/></svg>
            <ol id="ov-team"></ol>
          </div>
          <div class="ov-answer"><p id="ov-outcome"></p><a id="ov-detail" class="ov-text">Explore the design ${icon('arrow')}</a></div>
        </div>
      </div>
    </section>

    <section id="app" class="ov-app ov-wrap" tabindex="-1" aria-labelledby="app-title">
      <div class="ov-app-intro">
        <div class="ov-number">02 &nbsp; / &nbsp; APP PREVIEW</div>
        <h2 id="app-title">ONE JOB.<br><em>ANY SCREEN.</em></h2>
        <p>Pick one AI or a team. Switch screens to stop or resume the same job.</p>
        <div class="app-devices" role="group" aria-label="Simulated device">
          ${Object.entries(appDevices).map(([id,[name,glyph]])=>`<button data-device="${id}" aria-pressed="${id==='phone'}">${icon(glyph)}${name}</button>`).join('')}
        </div>
        <small>Simulated in this tab. No live AI or device connections.</small>
      </div>
      <div class="app-window">
        <div class="app-bar"><span id="app-screen"></span><span id="app-job-id">Demo 01</span></div>
        <div class="app-body">
          <h3>Is the new site live?</h3>
          <div class="app-providers" role="group" aria-label="Who runs the next demo">
            ${Object.entries(providers).map(([id,name])=>`<button data-provider="${id}" aria-pressed="${id==='team'}">${name}</button>`).join('')}
          </div>
          <div class="app-progress"><strong id="app-status" role="status">Idle</strong><span id="app-owner"></span></div>
          <ol id="app-history"></ol>
          <div class="app-controls">
            <button id="app-run" class="ov-primary">Run demo</button>
            <button id="app-stop" disabled>${icon('stop')}Stop</button>
          </div>
        </div>
      </div>
      <details class="ov-graph app-plan">
        <summary>How would the real app connect? ${icon('plus')}</summary>
        <p>Each approved device signs in to the same private workspace. Rocky keeps the job ID, permissions, decisions and checked results. One coordinator sends out the work. Changing phones or AI providers keeps that record intact.</p>
        <p>Start with OpenClaw on the Mac mini. Check account access and cost separately for each provider. A connection lets Rocky send selected context to that service. Existing chats in other apps stay separate unless you explicitly share them.</p>
        <a class="ov-text" href="${project}/blob/main/docs/14-rocky-app.md" target="_blank" rel="noopener">Read the cross-device app plan ${icon('external')}</a>
      </details>
    </section>

    <section id="trial" class="ov-trial ov-wrap" tabindex="-1">
      <div class="ov-heading">
        <div><div class="ov-number">03 &nbsp; / &nbsp; THE TRIAL</div><h2>WHO RUNS <em>ROCKY?</em></h2></div>
        <p>Keep Rocky 1.0 running. Give both systems the same small job and check what survives a failure, a retry and a restart.</p>
      </div>
      <div class="ov-compare">
        <div><span>Current coordinator</span><h3>OpenClaw</h3><p>Rocky’s existing home for Telegram, memory and scheduled work. Check which versions and tools are running before touching anything.</p><a href="https://docs.openclaw.ai/plugins/workboard" target="_blank" rel="noopener">Workboard docs ${icon('external')}</a></div>
        <div><span>Isolated candidate</span><h3>Hermes Agent</h3><p>Start with a disposable task board, two fictional workers and a reviewer. Leave the live bot, credentials and memory out of the test.</p><a href="https://hermesagent.com/docs/user-guide/features/kanban" target="_blank" rel="noopener">Kanban docs ${icon('external')}</a></div>
      </div>
      <details class="ov-graph">
        <summary>How the offline test works ${icon('plus')}</summary>
        <p>Ask Hermes to plan the same fictional build investigation twice. The second request should return the same five task IDs. No workers should start.</p>
        <div class="ov-flow" aria-label="Expected five-card plan">
          <div><small>01 · Done</small><b>Split the job</b></div>
          ${icon('arrow')}
          <div class="ov-pair"><div><small>02 · Ready</small><b>Check revision</b></div><div><small>03 · Ready</small><b>Check failed test</b></div></div>
          ${icon('arrow')}
          <div><small>04 · Waiting</small><b>Verify both</b></div>
          ${icon('arrow')}
          <div><small>05 · Waiting</small><b>Report back</b></div>
        </div>
        <p>Review waits for both checks. The final report waits for review. This diagram shows the expected result. The Mac mini has yet to run the test.</p>
      </details>
      <div class="ov-brief">
        <div><h3>First check on the Mac mini</h3><p>Send the read-only brief to Rocky in your existing private chat.</p></div>
        <button class="ov-primary" id="ov-copy">${icon('copy')} Copy brief</button>
        <details><summary>Read the brief</summary><p id="ov-prompt"></p></details>
        <span id="ov-copy-result" role="status"></span>
      </div>
      <div class="ov-next"><a href="#roadmap">Explore the full build plan ${icon('arrow')}</a><a href="#studio">Character studio ${icon('arrow')}</a></div>
    </section>
    <section id="character" class="ov-character" aria-labelledby="ov-character-title" tabindex="-1">
      <div class="ov-wrap">
        <div class="ov-profile">
          <div class="ov-heading">
            <div class="ov-number">04 &nbsp; / &nbsp; CHARACTER</div>
            <h2 id="ov-character-title">MEET <em>ROCKY.</em></h2>
            <p>Five limbs, no eyes and strong opinions about my engineering.</p>
          </div>
          <figure class="ov-model">
            <a id="ov-character-art" href="portrait.html#ink" target="_blank" rel="noopener" aria-label="Open the full-size Rocky portrait in a new tab">
              <svg viewBox="0 0 440 440" aria-hidden="true">
                <circle cx="220" cy="220" r="186" fill="var(--paper)"/>
                <circle cx="220" cy="220" r="199" fill="none" stroke="currentColor" stroke-opacity=".48" stroke-dasharray="2 6"/>
                <path fill="currentColor" d="M67 49q1 22 22 23-21 1-22 23-1-22-22-23 21-1 22-23M38 100q0 10 10 11-10 0-10 11-1-11-11-11 10-1 11-11M379 323q1 18 18 19-17 0-18 19-1-19-18-19 17-1 18-19"/>
              </svg>
              <i class="rock-plate" data-art="ink"><img src="assets/rocky-ink.png" width="1254" height="1254" alt="A cobalt ink portrait of Rocky with the cracked Maui palm on his front plate"><b class="glazing" aria-hidden="true"></b></i>
              <span aria-hidden="true">${icon('external')}</span>
            </a>
            <figcaption><div class="ov-colours" role="group" aria-label="Rocky artwork">
              <button data-colour="ink" aria-pressed="true">Ink</button>
              <button data-colour="shell" aria-pressed="false">Ball</button>
              <button data-colour="cobalt" aria-pressed="false">Cobalt</button>
              <button data-colour="stone" aria-pressed="false">Stone</button>
            </div></figcaption>
          </figure>
          <div class="ov-dialogue">
            <div class="ov-scenes" role="group" aria-label="Sample conversations">
              ${Object.entries(conversations).map(([id,scene])=>`<button data-scene="${id}" aria-pressed="${id==='win'}">${scene.label}</button>`).join('')}
            </div>
            <div class="ov-exchange" aria-live="polite" aria-atomic="true">
              <span class="ov-number">Jordy</span><p id="ov-question"></p>
              <span class="ov-number">Rocky</span><p id="ov-reply"></p>
            </div>
          </div>
        </div>
        <details id="ov-sources">
          <summary>See the film stills ${icon('plus')}</summary>
          <p>Rocky has five limbs and no face. In <i>Project Hail Mary</i>, a shift in his weight shows curiosity. His protective ball tips over its edges like a heavy die. These stills come from Framestore, the film’s visual effects team.</p>
          <div>
            <a href="https://www.framestore.com/sites/default/files/styles/image_gallery_mob_688x_387_/public/2026-11/PHM_CaseStudy_CG_Rocky_Image%203_Spa105_2500_v037_comp_1079_0.jpg?h=d1cb525d&amp;itok=91_hVG49" target="_blank" rel="noopener">Front view ${icon('external')}</a>
            <a href="https://www.framestore.com/sites/default/files/styles/full_width_688_x_variable_height/public/2026-11/PHM_CaseStudy_CG_Rocky_Image%204_Fox074_1050_v012_comp_1070_0.jpg?itok=AuFv9SLG" target="_blank" rel="noopener">Hands at work ${icon('external')}</a>
            <a href="https://www.framestore.com/sites/default/files/styles/image_gallery_mob_688x_387_/public/2026-11/PHM_CaseStudy_Ryland&amp;Rocky_Image6_Final_Doc093_1445_v002_scan_1076_0.jpg?h=d1cb525d&amp;itok=O6aRaIUV" target="_blank" rel="noopener">Protective ball ${icon('external')}</a>
            <a href="https://www.framestore.com/sites/default/files/styles/image_gallery_mob_688x_387_/public/2026-11/PHM_CaseStudy_Image%2011_Final_Paw142_1570_v016_comp_1126.jpg?h=3b2e7b44&amp;itok=7QglUa5f" target="_blank" rel="noopener">Reaching for Grace ${icon('external')}</a>
            <a href="https://www.framestore.com/work/project-hail-mary" target="_blank" rel="noopener">Framestore gallery ${icon('external')}</a>
          </div>
        </details>
        <div class="ov-kit-links">
          <a class="ov-text ov-notes" href="animation-kit.html">Animation kit · Test rig ${icon('arrow')}</a>
          <a class="ov-text ov-notes" href="${project}/blob/main/docs/13-character-and-voice.md" target="_blank" rel="noopener">Character and voice notes ${icon('external')}</a>
        </div>
      </div>
    </section>
    <footer class="ov-end"><div class="ov-wrap"><a href="#overview">ROCKY <em>2.0</em></a><a href="${project}" target="_blank" rel="noopener">GitHub ${icon('external')}</a><a href="#overview">Back to top ${icon('arrow')}</a></div></footer>
    </div>`;
  }

  function mapDevice(id) {
    const data=routes[id], node=key=>document.querySelector('#ov-'+key);
    document.querySelectorAll('[data-origin]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.origin===id)));
    document.querySelector('.ov-architecture').hidden=id!=='all';
    document.querySelector('.ov-example').hidden=id==='all';
    if(id==='all')return;
    node('source-icon').replaceChildren(document.querySelector('[data-origin="'+id+'"] svg').cloneNode(true));
    const local=id==='desk'||id==='deck';
    const text={stage:data.state,request:data.request,source:data.source,via:data.via,
      hub:local?'Status check':'Rocky',host:local?'On the PC':'Mac mini',outcome:data.result};
    for(const [key,value] of Object.entries(text))node(key).textContent=value;
    node('team').innerHTML=data.team.map((v,i)=>'<li><span>0'+(i+1)+'</span>'+v+'</li>').join('');
    node('detail').href='#'+data.link;
  }

  function scroll(fragment, first=false) {
    const portrait=['ink','shell'].includes(fragment);
    const id=portrait?'character':['system','app','trial','build','character'].includes(fragment)?fragment:'overview';
    const target=document.getElementById(id);
    if(!target)return;
    if(portrait)target.querySelector('[data-colour='+fragment+']').click();
    const behavior=first||document.body.classList.contains('motion-paused')?'instant':'smooth';
    if(id==='overview') window.scrollTo({top:0,behavior});
    else target.scrollIntoView({behavior});
    if(!first || id!=='overview') (id==='overview'?document.getElementById('main'):target).focus({preventScroll:true});
  }

  function mount(main,icon) {
    main.innerHTML=markup(icon);
    const scope=main.querySelector('.ov'), find=s=>scope.querySelector(s);
    const stop=new AbortController(), signal=stop.signal;
    scope.querySelectorAll('[data-origin]').forEach(b=>b.onclick=()=>mapDevice(b.dataset.origin));
    scope.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
      const control=find('[data-origin="'+b.dataset.view+'"]');
      control.click();control.focus({preventScroll:true});control.scrollIntoView({block:'center'});
    });
    mapDevice('all');
    const artwork=find('#ov-character-art'), portrait=artwork.querySelector('img');
    const colours=scope.querySelectorAll('[data-colour]');
    const portraits={
      cobalt:['rocky-character-v3.png','Rocky, a five-limbed stone engineer in cobalt, raising one limb in greeting'],
      stone:['rocky-character-v2.png','Rocky in natural stone, raising one limb in greeting'],
      ink:['rocky-ink.png','A cobalt ink portrait of Rocky with the cracked Maui palm on his front plate'],
      shell:['rocky-shell.png','Rocky standing inside his faceted protective ball, one arm raised in greeting']
    };
    colours.forEach(button=>button.onclick=()=>{
      const [file,description]=portraits[button.dataset.colour];
      const art=button.dataset.colour;
      portrait.src='assets/'+file;
      portrait.parentElement.dataset.art=art;
      artwork.href=art==='stone'?'assets/'+file:'portrait.html#'+art;
      portrait.alt=description;
      colours.forEach(option=>option.setAttribute('aria-pressed',String(option===button)));
    });
    const scenes=scope.querySelectorAll('[data-scene]');
    function selectScene(id) {
      const sample=conversations[id];
      scenes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene===id)));
      find('#ov-question').textContent='“'+sample.question+'”';
      find('#ov-reply').textContent='“'+sample.reply+'”';
    }
    scenes.forEach(b=>b.onclick=()=>selectScene(b.dataset.scene));
    selectScene('win');
    wireApp(find('#app'),signal,icon);
    wireBuild(scope,signal);
    const prompt=find('#ov-prompt');
    prompt.textContent='I want to compare Hermes with Rocky 1.0 on this Mac mini. Start with a read-only preflight only. Report the running OpenClaw Gateway and CLI versions separately, current health, enabled Workboard and delegation features, active jobs by count, available disk and memory, last verified backup and restore test, and whether an existing disposable environment is available. Mark anything you cannot verify as unknown. Do not install, update, restart, pair, import, change settings, contact external services, start jobs or use paid APIs. Leave Telegram, credentials, memory and schedules untouched. Return a short redacted readiness report and the safest isolated trial plan. Stop there.';
    find('#ov-copy').onclick=async()=>{
      const result=find('#ov-copy-result');
      try{await navigator.clipboard.writeText(prompt.textContent);result.textContent='Brief copied. Nothing sent.';}
      catch{find('.ov-brief details').open=true;window.getSelection().selectAllChildren(prompt);result.textContent='Text selected. Copy it to continue.';}
    };
    const links=scope.querySelectorAll('.ov-nav nav a');
    function mark(){
      const current=['character','trial','app','system'].find(id=>find('#'+id).getBoundingClientRect().top<innerHeight*.38)||'overview';
      links.forEach(a=>{if(a.hash==='#'+current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    }
    window.addEventListener('scroll',mark,{passive:true,signal});mark();
    return ()=>stop.abort();
  }

  // One in-memory sample job. Changing screens never dispatches work or starts a second timer.
  function wireApp(root,signal,icon) {
    const find=id=>root.querySelector('#app-'+id);
    const devices=root.querySelectorAll('[data-device]'), models=root.querySelectorAll('[data-provider]');
    const run=find('run'),stop=find('stop');
    let device='phone',selection='team',step=0,count=0,job,timer,state='Idle';
    function showDevice(id) {
      device=id;
      devices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.device===id)));
      const [name,glyph]=appDevices[id];
      find('screen').innerHTML=icon(glyph)+'Rocky on '+name;
    }
    function paint() {
      const running=state==='Running',stopped=state==='Stopped',finished=state==='Ready for review';
      find('status').textContent=state;
      find('owner').textContent=job?'Started on '+job.origin:'Sample task';
      const route=job?.route||selection;
      find('history').innerHTML=demoSteps.map(([task,result],i)=>{
        const done=i<step,active=i===step&&running;
        const worker=route==='team'?['Claude','Grok','OpenAI'][i]:providers[route];
        return `<li class="${done?'done':active?'working':''}"><span aria-hidden="true">${done?icon('check'):i+1}</span><div><strong>${worker}</strong><p>${done?result:task}</p></div></li>`;
      }).join('');
      run.disabled=running;
      run.textContent=running?'Running…':stopped?'Resume':finished?'New demo':'Run demo';
      stop.disabled=!running;
      models.forEach(b=>{
        b.disabled=running||stopped;
        b.setAttribute('aria-pressed',String(b.dataset.provider===selection));
      });
    }
    function advance() {
      if(state!=='Running'||signal.aborted)return;
      step++;
      if(step===demoSteps.length)state='Ready for review';
      else timer=setTimeout(advance,2300);
      paint();
    }
    devices.forEach(b=>b.onclick=()=>showDevice(b.dataset.device));
    models.forEach(b=>b.onclick=()=>{selection=b.dataset.provider;paint();});
    run.onclick=()=>{
      if(state==='Running')return;
      if(state!=='Stopped'){
        step=0;job={origin:appDevices[device][0],route:selection};
        find('job-id').textContent='Demo '+String(++count).padStart(2,'0');
      }
      state='Running';paint();timer=setTimeout(advance,2300);
    };
    stop.onclick=()=>{if(state==='Running'){clearTimeout(timer);state='Stopped';paint();}};
    signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
    showDevice(device);paint();
  }

  function wireBuild(scope,signal) {
    const local=location.hostname==='127.0.0.1' || location.hostname==='localhost';
    const out=scope.querySelector('#ov-signals'), time=scope.querySelector('#ov-build-time'), button=scope.querySelector('#ov-refresh');
    const rev=v=>/^[a-f0-9]{40}$/.test(v)?v.slice(0,7):'Unknown';
    const render=rows=>out.replaceChildren(...rows.map(([title,value])=>{
      const line=document.createElement('div'), head=document.createElement('span'), body=document.createElement('strong');
      head.textContent=title;body.textContent=value;line.append(head,body);return line;
    }));
    async function read(full) {
      button.disabled=true;
      const label=button.querySelector('span');
      label.textContent='Reading…';
      try{
        const live=full && local;
        const res=await fetch(live?'/__rocky/status':'build-meta.json',{
          cache:'no-store',signal,...(live?{method:'POST',headers:{'X-Rocky-Preview':'1'}}:{})
        });
        if(!res.ok)throw Error();
        const value=await res.json();
        if(live){
          const {pc,github,vercel,checkedAt}=value;
          const checks=github?.checks;
          const verdict=!checks?.length?'Unknown':checks.every(s=>s==='success')?'Passed':'Review';
          render([['PC · '+pc.edits+(pc.edits===1?' edit':' edits'),rev(pc.commit)],['GitHub',rev(github?.commit)],['Vercel',rev(vercel?.commit)],['Checks',verdict]]);
          time.textContent='Checked '+new Date(checkedAt).toLocaleTimeString('en-GB')+' local';
        }else{
          render([[local?'Local build':'Build revision',rev(value.revision)],['Runtime','OpenClaw'],['Hermes','Trial planned']]);
          time.textContent=local?'Local preview':full?'Revision checked':'Public preview';
        }
      }catch{
        render([['Status','Unavailable']]);time.textContent='Could not read this source';
      }finally{button.disabled=false;label.textContent=local?'Check now':'Refresh build';}
    }
    button.onclick=()=>read(true);
    read(false);
  }
  return {mount,scroll};
})();
