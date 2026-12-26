'use strict';

// Offline asset build. Only the test rig and the vendored renderer are served to the browser.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const files={
  '/rig.js':'scripts/kit-rig.mjs',
  '/three.js':'site/vendor/three/three.module.js'
};

(async()=>{
  const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader'],
    ...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  try {
    const page=await browser.newPage();
    page.on('pageerror',e=>console.error(e.message));
    page.on('console',m=>{if(m.type()==='error')console.error(m.text());});
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!=='http://kit.localhost')return route.abort();
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Render</title>'});
      const source=files[url.pathname];
      if(!source)return route.abort();
      return route.fulfill({contentType:'text/javascript',path:path.join(root,source)});
    });
    await page.goto('http://kit.localhost/');
    const size=384;
    await page.evaluate(async n=>{window.rig=(await import('/rig.js')).createRig(n);},size);
    for(const id of ['idle','wave','walk','ball']){
      if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue;
      const result=await page.evaluate(async ({id,size})=>{
        const atlas=document.createElement('canvas');atlas.width=size*6;atlas.height=size*4;
        const ctx=atlas.getContext('2d');
        ctx.imageSmoothingQuality='high';
        for(let i=0;i<24;i++){
          ctx.drawImage(window.rig.render(id,i/24),i%6*size,Math.floor(i/6)*size,size,size);
        }
        const {data}=ctx.getImageData(0,0,atlas.width,atlas.height);
        let margin=size;
        for(let j=3;j<data.length;j+=4){
          if(data[j]<24)continue;
          const x=(j>>2)%size,y=Math.floor((j>>2)/atlas.width)%size;
          margin=Math.min(margin,x,y,size-x-1,size-y-1);
        }
        return {uri:atlas.toDataURL('image/webp',.95),margin};
      },{id,size});
      if(result.margin<2||result.margin>=size||!result.uri.startsWith('data:image/webp'))throw Error(id+' invalid sheet margin '+result.margin);
      const bytes=Buffer.from(result.uri.split(',')[1],'base64');
      fs.writeFileSync(path.join(root,'site/assets/kit-'+id+'.webp'),bytes);
      console.log(id,bytes.length+' bytes',result.margin+' px minimum clearance');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
