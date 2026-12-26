// Original workshop test prop. Build once with bake-kit.cjs, ship 2D frames to the player.
import * as T from './three.js';

export function createRig(size) {
  const renderer = new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(size*1.5,size*1.5,false);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.89,1.89,1.89,-1.89,.01,60);
  camera.position.set(0,3.85,12);camera.lookAt(0,1.57,0);
  scene.add(new T.HemisphereLight(0xfff9ef,0xa1b1ec,1.88));
  function sun(x,y,z,color,intensity) {
    const light=new T.DirectionalLight(color,intensity);
    light.position.set(x,y,z);scene.add(light);
  }
  sun(-4,6,3,0xffefd3,2.35);sun(1,3,-4,0xfff9f0,3.8);sun(5,1,2,0xafdbff,.75);
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  const mat=(color,specular=0x444444,shininess=55)=>new T.MeshPhongMaterial({color,specular,shininess});
  const orange=mat(0xf56816), amber=mat(0xffae1c),white=mat(0xf6efd9), ink=mat(0x16213b,0x343a50), black=mat(0x080d1c),iron=mat(0x475778),steel=mat(0xa3b4ce),blue=mat(0x284ad9);
  const light=color=>new T.MeshBasicMaterial({color});
  const aqua=light(0x6efbff),snow=light(0xffffff);
  const ballGeo=new T.SphereGeometry(1,40,26), cylinderGeo=new T.CylinderGeometry(1,1,1,36);
  const add=(parent,geo,material,x=0,y=0,z=0)=>{
    const mesh=new T.Mesh(geo,material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  };
  function sphere(parent,material,x,y,z,rx,ry=rx,rz=rx) {
    const m=add(parent,ballGeo,material,x,y,z);m.scale.set(rx,ry,rz);return m;
  }
  function cylinder(parent,material,x,y,z,r,h,axis='y') {
    const mesh=add(parent,cylinderGeo,material,x,y,z);mesh.scale.set(r,h,r);
    if(axis==='z')mesh.rotation.x=Math.PI/2;
    if(axis==='x')mesh.rotation.z=Math.PI/2;
    return mesh;
  }
  function ring(parent,material,x,y,z,r,w) {
    return add(parent,new T.TorusGeometry(r,w,10,80),material,x,y,z);
  }
  function rounded(parent,material,x,y,z,w,h,d,r) {
    const geo=new T.BoxGeometry(w,h,d,10,10,10),p=geo.attributes.position;
    const inner=new T.Vector3(w/2-r,h/2-r,d/2-r),neg=inner.clone().negate();
    const v=new T.Vector3(),q=v.clone();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);q.copy(v).clamp(neg,inner);
      v.sub(q).normalize().multiplyScalar(r).add(q);p.setXYZ(i,v.x,v.y,v.z);
    }
    geo.computeVertexNormals();
    return add(parent,geo,material,x,y,z);
  }
  const base=group(scene),body=group(base),head=group(body,0,.59,.04);
  // Fuel pack, webbing and a pressure gauge.
  rounded(body,ink,0,.27,-.39,.94,1,.47,.17);
  rounded(body,amber,0,.38,-.59,.85,.66,.24,.1);
  rounded(body,ink,0,-.02,0,.88,.75,.61,.25);
  rounded(body,white,0,.06,.035,.99,.55,.68,.19);
  rounded(body,orange,0,.1,.07,1.055,.37,.7,.17);
  rounded(body,ink,0,.1,.43,.57,.19,.08,.035);
  for(let i=0;i<4;i++)rounded(body,i===3?iron:aqua,-.186+i*.125,.099,.475,.084,.105,.015,.006);
  cylinder(body,black,0,.39,0,.355,.36);
  // One oversized cinema lens, brass focus ring and offset aerial.
  rounded(head,orange,0,.165,0,1.32,.94,1.02,.32);
  rounded(head,amber,0,.327,-.05,1.34,.18,1.016,.083);
  rounded(head,ink,0,.154,.39,1.18,.78,.38,.185);
  cylinder(head,white,0,.16,.581,.442,.17,'z');
  ring(head,white,0,.16,.67,.408,.039);
  cylinder(head,black,0,.16,.673,.38,.093,'z');
  ring(head,iron,0,.16,.724,.32,.034);
  const lens=group(head,0,.16,.728);
  sphere(lens,mat(0x0a2550,0x80beee,80),0,0,0,.283,.283,.107);
  ring(lens,aqua,0,0,.102,.153,.026);
  sphere(lens,black,0,0,.106,.13,.13,.026);
  sphere(lens,snow,-.078,.116,.13,.048,.042,.008);
  sphere(lens,aqua,.118,-.13,.123,.023,.023,.009);
  const antenna=group(head,-.42,.54,-.13);
  cylinder(antenna,ink,0,.061,0,.076,.16);
  cylinder(antenna,steel,0,.24,0,.025,.30);
  sphere(antenna,blue,0,.393,0,.093);
  for(const s of [-1,1]){
    cylinder(head,ink,s*.652,.13,-.04,.24,.095,'x');
    cylinder(head,white,s*.715,.13,-.04,.21,.085,'x');
    cylinder(head,iron,s*.765,.13,-.04,.118,.026,'x');
    cylinder(head,steel,s*.78,.13,-.04,.077,.025,'x');
    for(let j=0;j<3;j++)rounded(head,ink,s*.657,.09+j*.09,-.315,.014,.042,.079,.005);
  }
  const arms=[],legs=[];
  for(const s of [-1,1]){
    const arm=group(body,s*.55,.145,0);
    sphere(arm,ink,0,0,0,.181);
    cylinder(arm,iron,0,-.256,0,.105,.475);
    cylinder(arm,amber,0,-.227,0,.14,.194);
    const elbow=group(arm,0,-.463,0);
    sphere(elbow,black,0,0,0,.146);
    cylinder(elbow,steel,0,0,0,.08,.301,'x');
    cylinder(elbow,orange,0,-.24,0,.164,.31);
    cylinder(elbow,white,0,-.39,0,.17,.086);
    cylinder(elbow,ink,0,-.47,0,.124,.11);
    const hand=group(elbow,0,-.544,0);
    rounded(hand,iron,0,-.047,0,.34,.214,.25,.085);
    for(let i=-1;i<=1;i++) {
      const finger=rounded(hand,ink,i*.123,-.195,.017,.106,.22,.151,.05);
      finger.rotation.z=i*.13;
    }
    sphere(hand,ink,-s*.19,-.093,.081,.074,.13,.079).rotation.z=-s*.59;
    arms.push({s,arm,elbow,hand});
    const hip=group(base);
    sphere(hip,black,0,0,0,.161);
    cylinder(hip,iron,0,-.22,0,.126,.37);
    cylinder(hip,white,0,-.218,0,.139,.16);
    const knee=group(hip,0,-.433,0);
    sphere(knee,ink,0,0,0,.153);
    cylinder(knee,steel,0,0,0,.088,.327,'x');
    cylinder(knee,orange,0,-.216,0,.155,.26);
    cylinder(knee,ink,0,-.337,0,.143,.079);
    const foot=group(knee,0,-.433,0);
    rounded(foot,ink,0,-.095,.095,.461,.141,.67,.065);
    rounded(foot,orange,0,.01,.09,.448,.212,.639,.101);
    rounded(foot,amber,0,.019,.313,.443,.145,.209,.06);
    legs.push({s,hip,knee,foot});
  }

  // Transparent transport sphere with a rotating equatorial track. The payload stays upright.
  const bubble=group(scene,0,1.59,0);
  const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec3 normalView;
      void main(){normalView=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 normalView;
      void main(){
        vec3 n=normalize(normalView);
        float edge=pow(1.-abs(n.z),1.5);
        float shine=smoothstep(.982,.998,dot(n,normalize(vec3(-.6,.6,.55))));
        float glint=smoothstep(.96,.995,dot(n,normalize(vec3(.7,-.6,.35))));
        gl_FragColor=vec4(mix(vec3(.21,.69,.99),vec3(1.),shine+glint*.8),.055+.62*edge+.6*shine+.33*glint);
      }`});
  sphere(bubble,glass,0,0,0,1.543).renderOrder=4;
  // The level floor stays fixed under the passenger inside the turning shell.
  cylinder(bubble,ink,0,-1.143,0,.876,.081);
  cylinder(bubble,steel,0,-1.096,0,.854,.012);
  cylinder(bubble,aqua,0,-1.13,0,.879,.014);
  cylinder(bubble,iron,0,-1.222,0,.724,.077);
  const track=group(bubble);
  ring(track,ink,0,0,0,1.566,.024);
  for(const angle of [-.42,.42]){
    const rim=group(track);rim.rotation.y=angle;
    ring(rim,ink,0,0,0,1.54,.037);
    ring(rim,steel,0,0,0,1.568,.014);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const mark=rounded(rim,i===0?orange:i%2===0?blue:white,1.544*Math.cos(a),1.544*Math.sin(a),.006,.079,i===0?.34:.13,.098,.022);
      mark.rotation.z=a;
    }
  }
  const arc=new T.TorusGeometry(1.53,.021,8,55,.84);
  const reflection=add(bubble,arc,snow,0,0,.173);reflection.rotation.z=1.79;reflection.renderOrder=5;
  const pi=Math.PI, TAU=pi*2,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t));
  // Solve the knee in the sagittal plane from a heel target so the support foot stays planted.
  function pose(id,t){
    const wave=id==='wave',walking=id==='walk',rolling=id==='ball';
    const p=t*TAU,swing=Math.sin(p),spring=Math.sin(2*p),bounce=.5-.5*Math.cos(2*p);
    const lift=wave?smooth(t/.22)*smooth((1-t)/.22):0;
    const hello=lift*Math.sin((t-.22)*TAU*2.8),lean=walking?.068*swing:rolling?.045*Math.sin(p):-.068*lift;
    const hipHeight=walking?.962-.071*bounce:.916+.028*swing+.028*lift;
    bubble.visible=rolling;
    // One full revolution in 24 samples. Zero recovery pop at the loop point.
    track.rotation.z=-p;
    const k=rolling?.767:1;
    base.scale.setScalar(k);
    base.position.set(0,rolling?.50:0,0);
    // Step along screen X. Only the upper body turns toward the camera, so
    // a supporting sole has constant depth and orientation through contact.
    base.rotation.y=walking?pi/2:rolling?.49-.10*swing:-.28+.068*swing+.155*lift;
    body.position.set(0,hipHeight+.371,0);
    body.rotation.y=walking?-.41+.06*swing:0;
    body.rotation.z=lean;
    body.rotation.x=walking?.09+.028*spring:rolling?.055+.04*swing:.016*Math.cos(p);
    head.rotation.set(.025*Math.cos(p+.45)-.043*lift,.07*swing-.16*hello,-.045*swing+.14*lift);
    antenna.rotation.z=.165+.091*Math.sin(p-.38)+(walking?.09*spring:.048*hello);
    lens.scale.y=1-.91*Math.pow(Math.max(0,Math.cos(p-4.9)),42);
    for(const {s,hip,knee,foot} of legs) {
      hip.position.set(s*.26,hipHeight,0);
      const u=(t+(s===1?.5:0))%1;
      const airborne=walking&&u>.5;
      const b=(u-.5)*2;
      const z=walking?(airborne?-.256+.512*smooth(b):.256-1.024*u):s*.055;
      const y=.166+(airborne?.205*Math.sin(pi*b)**2:0);
      const dy=hipHeight-y,alpha=Math.atan2(z,dy);
      const flex=Math.acos(clamp(Math.hypot(dy,z)/.866));
      hip.rotation.x=-alpha-flex;knee.rotation.x=2*flex;
      foot.rotation.x=alpha-flex+(airborne?.20*Math.sin(TAU*b)*Math.sin(pi*b):0);
      foot.rotation.y=s*.095;
    }
    for(const {s,arm,elbow,hand} of arms) {
      const reach=s===1?lift:0;
      arm.rotation.order='ZXY';
      arm.rotation.z=s*(.19+(rolling?.06:.045)*swing)+reach*1.51;
      arm.rotation.x=walking?.62*s*Math.cos(p)+.18:rolling?-.32:.075-.13*reach;
      elbow.rotation.z=s*.065+reach*1.24+hello*.37;
      elbow.rotation.x=walking?-.60+.19*s*swing:rolling?-1.28:-.43+.09*swing+.32*reach;
      hand.rotation.z=hello*.29;
      hand.rotation.y=-s*.26;
      hand.rotation.x=.07*Math.cos(p+.52);
    }
  }
  return {render(id,t){pose(id,t);renderer.render(scene,camera);return renderer.domElement;}};
}
