import * as T from './three.module.js';
import {GLTFLoader} from './assets/GLTFLoader.js';
const $=id=>document.getElementById(id); let c=$('world'), renderer, software=false;
try{renderer=new T.WebGLRenderer({canvas:c,antialias:true,powerPreference:'high-performance'});}catch(e){software=true;const replacement=document.createElement('canvas');replacement.id='world';replacement.setAttribute('aria-label','3D racing game');c.replaceWith(replacement);c=replacement;renderer=softwareRenderer(c);}
renderer.setPixelRatio(Math.min(devicePixelRatio,software?1.0:1.75));renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene();scene.background=new T.Color(0x92bfd0);scene.fog=new T.FogExp2(0xa5c0ce,.00105);
const camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.2,1900);
const hemi=new T.HemisphereLight(0xffecd9,0x64745f,1.65);scene.add(hemi);
const sun=new T.DirectionalLight(0xffd6a5,3.35);sun.position.set(-80,120,-55);scene.add(sun,sun.target);if(!software){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:290});sun.shadow.bias=-.00018;sun.shadow.normalBias=.035;sun.shadow.camera.updateProjectionMatrix();}
const rim=new T.DirectionalLight(0x8ec9f4,.8);rim.position.set(200,70,200);scene.add(rim);
const v=(x,y,z)=>new T.Vector3(x,y,z);
const mat=(color,roughness=.82,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const grass=mat(0x9d9e65), sand=mat(0xd9b77a), asphalt=mat(0x343c42,.95), gravel=mat(0x514f42), white=mat(0xece9de,.55), gold=mat(0xffc348), dark=mat(0x18252a), steel=mat(0x9eaeac,.5,.3);
let seed=742;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
function mesh(g,m,p,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;}
const box=(p,m,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z);
const seaMat=new T.MeshStandardMaterial({color:0x8cdce0,roughness:.32,metalness:.15});
const sky=new T.Mesh(new T.SphereGeometry(1450,36,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(0x4b8cb6)},horizon:{value:new T.Color(0xc9d8d3)},sun:{value:new T.Color(0xffc282)}},vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 dir;uniform vec3 top;uniform vec3 horizon;uniform vec3 sun;void main(){vec3 d=normalize(dir);float h=max(d.y,0.0);vec3 col=mix(horizon,top,pow(h,.65));float gl=pow(max(dot(d,normalize(vec3(-.65,.19,-.65))),0.0),7.0);col=mix(col,sun,gl*.75);float disk=smoothstep(.998,.9995,dot(d,normalize(vec3(-.65,.19,-.65))));col=mix(col,vec3(1.,.95,.83),disk);gl_FragColor=vec4(col,1.);}' }));
scene.add(sky);
const texLoader=new T.TextureLoader();
function tiled(file,repeat=1){const tex=texLoader.load('./assets/'+file);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeat,repeat);tex.anisotropy=8;return tex}
grass.map=tiled('grass.jpg',1);grass.color.set(0xffffff);
sand.map=tiled('sand.jpg',1);sand.color.set(0xffffff);
asphalt.map=tiled('asphalt.jpg',1);asphalt.color.set(0xffffff);asphalt.bumpMap=asphalt.map;asphalt.bumpScale=.025;
seaMat.map=tiled('ocean.jpg',1);seaMat.color.set(0x8cdce0);seaMat.roughness=.32;
let skyTex=texLoader.load('./assets/sky.jpg',tex=>{tex.mapping=T.EquirectangularReflectionMapping;scene.environment=tex;scene.environmentIntensity=1.05;sky.material=new T.MeshBasicMaterial({map:tex,side:T.BackSide,depthWrite:false});});
const spriteCache=new Map(); const variants=['orange','blue','lime','white'];
for(const color of variants)for(const angle of [0,30,-30,60,-60,180]){const im=new Image();im.src='./assets/sprite-'+color+'-'+angle+'.webp';spriteCache.set(color+':'+angle,im)}
const skyImage=new Image();skyImage.src='./assets/sky.jpg';
const roadImage=new Image();roadImage.src='./assets/asphalt.jpg';
const grassImage=new Image();grassImage.src='./assets/grass.jpg';
const oceanImage=new Image();oceanImage.src='./assets/ocean.jpg';
const vegetation={};for(let type of ['palm','pine']){const im=new Image();im.src='./assets/'+type+'-detail.webp';vegetation[type]={im,model:null,mat:null,height:type==='palm'?7.3:9.4};if(!software){const tex=texLoader.load('./assets/'+type+'-detail.webp');tex.colorSpace=T.SRGBColorSpace;vegetation[type].mat=new T.SpriteMaterial({map:tex,transparent:true,alphaTest:.035});}}
function installTree(group){const data=vegetation[group.userData.treeType];if(!data?.model||group.userData.detailed)return;for(const o of group.children)o.visible=false;let lod=new T.LOD();const model=data.model.clone(true);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.sharedAsset=true;}});lod.addLevel(model,0);const sprite=new T.Sprite(data.mat);const aspect=data.im.naturalWidth&&data.im.naturalHeight?data.im.naturalWidth/data.im.naturalHeight:(group.userData.treeType==='palm'?.86:.62);sprite.scale.set(data.height*aspect,data.height,1);sprite.position.y=data.height*.5;lod.addLevel(sprite,135);group.add(lod);group.userData.detailed=true;}
function installTreeAssets(){if(software)return;for(let type of ['palm','pine'])new GLTFLoader().load('./assets/'+type+'-detail.glb',gltf=>{vegetation[type].model=gltf.scene;for(const ch of chunks.values())ch.group.traverse(o=>{if(o.userData.treeType===type)installTree(o)});},undefined,e=>console.warn(type+' model unavailable',e));}

// The road is generated in seamless rolling sections, not a closed curve.
const CHUNK=360, STEP=4, chunks=new Map(), length=1000;
const mod=(a,b)=>((a%b)+b)%b;
const routeX=d=>50*Math.sin(d/175)+88*Math.sin(d/390)+34*Math.sin(d/91)+22*Math.sin(d/57);
const routeDX=d=>50/175*Math.cos(d/175)+88/390*Math.cos(d/390)+34/91*Math.cos(d/91)+22/57*Math.cos(d/57);
function sample(d,off=0){const f=v(routeDX(d),0,1).normalize(),r=v(f.z,0,-f.x),p=v(routeX(d),.04,d);p.addScaledVector(r,off);return {p,f,r,yaw:Math.atan2(f.x,f.z)}}
const dummy=new T.Object3D();
const treeMat=mat(0x4e744e),leafMat=mat(0x547c3b),trunkMat=mat(0x7c5c3d),stone=mat(0xa88e71);
const pineAccent=mat(0x54774b);const palmLeaf=mat(0x426e38,.9),palmTips=mat(0x648b45,.9),bark=mat(0x7c694e);
function palms(x,z,s=1,parent=scene){let g=new T.Group();parent.add(g);g.position.set(x,0,z);g.scale.setScalar(s);g.userData.treeType='palm';
 mesh(new T.CylinderGeometry(.105,.25,5.9,10),bark,g,0,2.85,0);let all=[];
 const tri=(a,b,c)=>all.push(...a,...b,...c);
 for(let j=0;j<8;j++){const len=2.6+rnd()*.55;let a=j*Math.PI/4+rnd()*.25;
 const point=(t,side)=>{let rad=t*len;let spread=Math.sin(t*Math.PI)*.37*side;return [Math.sin(a)*rad+Math.cos(a)*spread,5.7+.9*Math.sin(t*Math.PI)-.70*t*t,Math.cos(a)*rad-Math.sin(a)*spread]};
 for(let k=0;k<8;k++){let t=k/8,u=(k+1)/8;tri(point(t,-1),point(t,1),point(u,-1));tri(point(u,-1),point(t,1),point(u,1))}
 for(let k=1;k<8;k++){let t=k/8,l=.28+Math.sin(t*Math.PI)*.58;const c=point(t,0),d=point(Math.min(1,t+.12),0);for(const sign of [-1,1]){let tip=[d[0]+Math.cos(a)*l*sign,d[1]-.12,d[2]-Math.sin(a)*l*sign];let base=[c[0]+Math.sin(a)*.12,c[1]+.025,c[2]+Math.cos(a)*.12];tri(c,tip,base);}}
 }
 const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(all,3));gg.computeVertexNormals();mesh(gg,palmTips,g).material.side=T.DoubleSide;installTree(g);return g}
function pine(x,z,s=1,parent=scene){let g=new T.Group();parent.add(g);g.position.set(x,0,z);g.scale.setScalar(s);g.userData.treeType='pine';mesh(new T.CylinderGeometry(.12,.25,3,8),bark,g,0,1.5,0);for(let k=0;k<5;k++){let rad=2.05-k*.32;let o=mesh(new T.ConeGeometry(rad,2.6,10),k%2?treeMat:pineAccent,g,0,2.2+k*.8,0);o.rotation.y=k*.62;for(let j=0;j<3;j++){let angle=j*2.09+k*.9;let leaf=mesh(new T.IcosahedronGeometry(Math.max(.35,rad*.67),1),treeMat,g,Math.cos(angle)*rad*.62,2.1+k*.8,Math.sin(angle)*rad*.62);leaf.scale.set(1,.55,1)}}installTree(g);return g;}
const bushDark=mat(0x496e43),bushLight=mat(0x6a8b4f),rockMat=mat(0x9f9880);
const orange=mat(0xff6a2c,.42,.12),bar=mat(0x253d44,.6);
const roadShoulder=mat(0x8b7962),cliffMat=mat(0x857e66),waterEdge=mat(0xc5d1b4),asphaltPatches=mat(0x5c6061);
const railGeo=new T.BoxGeometry(.15,.28,3.9),poleGeo=new T.BoxGeometry(.15,.97,.15),lineGeo=new T.BoxGeometry(.14,.018,3.3);
const postWhite=mat(0xf3f0d7),postBlack=mat(0x28353c),houseMats=[0xd6ba9b,0xf4e8d2,0xd0d5bf].map(c=>mat(c)),roofMat=mat(0x655d4e),windowMat=mat(0x446c7c,.25,.2),grassBlade=new T.MeshStandardMaterial({color:0x8da464,roughness:1,side:T.DoubleSide});
const sharedRock=new T.IcosahedronGeometry(1,1),sharedBush=new T.IcosahedronGeometry(1,1);
function banner(text,bg,fg,w=512,h=128){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.font='900 45px Arial';ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})}
const logoImage=new Image();logoImage.src='./assets/ubf-logo.png';
const ubfCanvas=document.createElement('canvas');ubfCanvas.width=768;ubfCanvas.height=256;const ubfCtx=ubfCanvas.getContext('2d');
const ubfTexture=new T.CanvasTexture(ubfCanvas);ubfTexture.colorSpace=T.SRGBColorSpace;
const tokenCanvas=document.createElement('canvas');tokenCanvas.width=tokenCanvas.height=256;const tokenCtx=tokenCanvas.getContext('2d');const tokenTexture=new T.CanvasTexture(tokenCanvas);tokenTexture.colorSpace=T.SRGBColorSpace;
function artUBF(){
 ubfCtx.fillStyle='#06131e';ubfCtx.fillRect(0,0,768,256);const gradient=ubfCtx.createLinearGradient(0,0,768,256);gradient.addColorStop(0,'#123f63');gradient.addColorStop(.65,'#071523');gradient.addColorStop(1,'#062d47');ubfCtx.fillStyle=gradient;ubfCtx.fillRect(0,0,768,256);
 ubfCtx.strokeStyle='#41ccff';ubfCtx.lineWidth=6;ubfCtx.strokeRect(10,10,748,236);
 if(logoImage.complete&&logoImage.naturalWidth){ubfCtx.save();ubfCtx.beginPath();ubfCtx.arc(127,128,95,0,Math.PI*2);ubfCtx.clip();ubfCtx.drawImage(logoImage,32,33,190,190);ubfCtx.restore()}
 ubfCtx.fillStyle='#f5fbff';ubfCtx.font='900 73px Arial';ubfCtx.fillText('UBF INDIA',243,117);ubfCtx.fillStyle='#57d5ff';ubfCtx.font='700 31px Arial';ubfCtx.fillText('GAMING • YOUTUBE',247,168);ubfCtx.fillStyle='#b2d6e6';ubfCtx.font='600 19px Arial';ubfCtx.fillText('@ultrabossff2.0',247,206);ubfTexture.needsUpdate=true;
 tokenCtx.clearRect(0,0,256,256);let glow=tokenCtx.createRadialGradient(128,128,68,128,128,126);glow.addColorStop(0,'rgba(20,184,255,.1)');glow.addColorStop(.6,'rgba(20,184,255,.55)');glow.addColorStop(1,'rgba(20,184,255,0)');tokenCtx.fillStyle=glow;tokenCtx.fillRect(0,0,256,256);tokenCtx.save();tokenCtx.beginPath();tokenCtx.arc(128,128,94,0,Math.PI*2);tokenCtx.clip();tokenCtx.fillStyle='#062c48';tokenCtx.fillRect(0,0,256,256);
 if(logoImage.complete&&logoImage.naturalWidth)tokenCtx.drawImage(logoImage,34,34,188,188);else{tokenCtx.fillStyle='#fff';tokenCtx.font='900 52px Arial';tokenCtx.textAlign='center';tokenCtx.fillText('UBF',128,146)}tokenCtx.restore();tokenCtx.strokeStyle='#4be9ff';tokenCtx.lineWidth=11;tokenCtx.beginPath();tokenCtx.arc(128,128,92,0,Math.PI*2);tokenCtx.stroke();tokenCtx.strokeStyle='#d8fbff';tokenCtx.lineWidth=3;tokenCtx.beginPath();tokenCtx.arc(128,128,100,0,Math.PI*2);tokenCtx.stroke();tokenTexture.needsUpdate=true;
}
logoImage.onload=artUBF;artUBF();
const ubfBillboardMat=new T.MeshBasicMaterial({map:ubfTexture,side:T.DoubleSide});
const tokenMat=new T.SpriteMaterial({map:tokenTexture,transparent:true,alphaTest:.02,depthWrite:false});
const signs=['PACIFIC COAST','OCEAN VIEW','NITRO HIGHWAY','SUNSET RIDGE','COASTAL ROUTE','CYPRESS BAY','GOLDEN SHORE'];
const signMats=signs.map(x=>banner(x,'#16474b','#fff'));
function terrainPoint(d,offset){let a=sample(d,Math.max(-10,Math.min(10,offset))).p;let extra=offset-Math.max(-10,Math.min(10,offset));a.x+=extra;return a;}
function ribbonChunk(group,start,lo,hi,y,m,uvScale=3,color1=null,color2=null){
 const p=[],ix=[],uv=[],colors=[];let n=CHUNK/STEP;
 for(let i=0;i<=n;i++){let d=start+i*STEP;for(let k=0;k<2;k++){
  let l=k?hi:lo;let offset=typeof l==='function'?l(d):l;let a=terrainPoint(d,offset);
  let h=typeof y==='function'?y(d,k):y;p.push(a.x,h,a.z);uv.push(a.x/uvScale,a.z/uvScale);
  if(color1){let col=k?color2:color1;colors.push(col.r,col.g,col.b)}
 }if(i<n){let j=i*2;ix.push(j,j+1,j+2,j+1,j+3,j+2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(color1)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();
 let o=new T.Mesh(g,m);o.material.side=T.DoubleSide;group.add(o);o.receiveShadow=true;o.userData.roadSurface=true;return o;
}
const coast=d=>46+14*Math.sin(d/215)+11*Math.cos(d/88);
const cliff=d=>-42-21*Math.sin(d/260);
function makeHill(group,d,off,w,h,depth,matColor){
 const geo=new T.PlaneGeometry(w,depth,software?16:36,software?12:28);geo.rotateX(-Math.PI/2);let pos=geo.attributes.position,colors=[];
 for(let i=0;i<pos.count;i++){let x=pos.getX(i)/w,z=pos.getZ(i)/depth;const worldX=routeX(d)+off+pos.getX(i),worldZ=d+pos.getZ(i);const margin=Math.abs(worldX-routeX(worldZ));const taper=Math.max(0,Math.min(1,(margin-22)/45));const edge=Math.max(0,1-Math.pow(Math.abs(x)*2,1.65))*Math.max(0,1-Math.pow(Math.abs(z)*2,1.65));let n=.67+.16*Math.sin(x*31+z*11+d*.012)+.14*Math.cos(z*33-x*21)+.12*Math.sin((x+z)*51);let elev=h*edge*Math.max(.12,n)*taper-1.5;pos.setY(i,elev);const t=Math.max(0,Math.min(1,(elev/h-.25)*2.2));const c=new T.Color(matColor).lerp(new T.Color(0xa49d82),t*.65);let sh=.88+Math.sin(x*24+z*37)*.11;colors.push(c.r*sh,c.g*sh,c.b*sh);}
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));let uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/10,uv.getY(i)*depth/10);geo.computeVertexNormals();let m=mat(0xffffff,.98);m.vertexColors=true;m.map=grass.map;let o=mesh(geo,m,group,routeX(d)+off,-.15,d);o.userData.ridge=true;o.receiveShadow=true;
}
function instanced(group,geo,material,positions){let m=new T.InstancedMesh(geo,material,positions.length);let i=0;for(let [d,o,y] of positions){const a=sample(d,o);dummy.position.set(a.p.x,y,a.p.z);dummy.rotation.set(0,a.yaw,0);dummy.updateMatrix();m.setMatrixAt(i++,dummy.matrix)}m.receiveShadow=true;m.castShadow=true;group.add(m);}
function buildChunk(index){const start=index*CHUNK, group=new T.Group(),tokens=[],boards=[];group.userData.streamChunk=true;scene.add(group);seed=((index+18387)*273173+742)>>>0;
 // Seamlessly joined textured road, shoulder and winding coastline.
 ribbonChunk(group,start,-980,-8.2,-.12,grass,9);
 ribbonChunk(group,start,8.2,coast,-.11,grass,9);
 ribbonChunk(group,start,coast,d=>coast(d)+12,-.09,sand,7);
 ribbonChunk(group,start,d=>coast(d)+12,1100,-.18,seaMat,18);
 ribbonChunk(group,start,d=>coast(d)+11.6,d=>coast(d)+12.5,-.075,waterEdge,3);
 ribbonChunk(group,start,-8.4,8.4,.007,roadShoulder,3);
 ribbonChunk(group,start,-6.7,6.7,.038,asphalt,3);
 ribbonChunk(group,start,-6.3,-6.10,.052,white,3);
 ribbonChunk(group,start,6.10,6.30,.052,white,3);
 let center=[],rail=[],posts=[],leftPosts=[];
 for(let d=start;d<start+CHUNK;d+=8){center.push([d+2,0,.059]);posts.push([d+3,7.6,.46]);if(Math.sin(d/180)>.1)leftPosts.push([d+3,-7.6,.46]);}
 for(let d=start;d<start+CHUNK;d+=4){rail.push([d+2,7.6,.73]);if(Math.sin(d/180)>.1)rail.push([d+2,-7.6,.73]);}
 instanced(group,lineGeo,gold,center);instanced(group,railGeo,steel,rail);instanced(group,poleGeo,steel,posts.concat(leftPosts));
 // UBF INDIA branded road signs and cyan collectible logo badges.
 if(mod(index,2)===0){let d=start+155,a=sample(d,-10.2),g=new T.Group();g.position.copy(a.p);g.rotation.y=a.yaw;group.add(g);
  for(let side of [-1,1])box(g,steel,2.1*side,2.7,0,.17,5.4,.17);
  const board=mesh(new T.PlaneGeometry(7.8,2.6),ubfBillboardMat,g,0,5.05,-.12);board.rotation.y=Math.PI;board.userData.ubfBoard=true;boards.push({d,off:-10.2});}
 for(let j=0;j<4;j++){let d=start+45+j*83,lane=[0,-2.7,2.7,0][mod(index+j,4)],a=sample(d,lane);let token=new T.Sprite(tokenMat);token.position.set(a.p.x,1.45,a.p.z);token.scale.set(2.35,2.35,1);token.userData.pickup=true;group.add(token);tokens.push({d,l:lane,sprite:token,got:false});}
 // Distinct sections and panoramic layered mountains.
 for(let j=0;j<3;j++){let d=start+60+j*140;makeHill(group,d,-145-rnd()*36,135+rnd()*55,30+rnd()*58,240,[0x5a7156,0x718463,0x627d60][j]);}
 for(let j=0;j<2;j++){let d=start+75+j*235;makeHill(group,d,-310-rnd()*70,360,125+rnd()*80,370,0x879a8a);makeHill(group,d,310+rnd()*65,170,45+rnd()*50,320,0x749b9e);}
 for(let j=0;j<(software?30:42);j++){let d=start+rnd()*CHUNK, side=rnd()<.68?-1:1,o=side*(12+rnd()*(side<0?53:Math.max(10,coast(d)-24)));let a=sample(d,o).p;
  if((mod(index,4)===1&&side<0)||rnd()<.3)pine(a.x,a.z,.65+rnd()*.65,group);else palms(a.x,a.z,.7+rnd()*.65,group);
 }
 for(let j=0;j<(software?12:28);j++){let d=start+rnd()*CHUNK,o=(rnd()<.5?1:-1)*(10+rnd()*17),a=sample(d,o).p;let m=mesh(j%4===0?sharedRock:sharedBush,j%4===0?rockMat:j%2?bushDark:bushLight,group,a.x,.35,a.z);m.scale.set(1.1+rnd()*1.4,.4+rnd()*.6,.8+rnd()*.8);m.rotation.y=rnd()*6.28;}
 if(!software){const geo=new T.PlaneGeometry(.48,.65);const gm=grassBlade;const inst=new T.InstancedMesh(geo,gm,540);for(let j=0;j<540;j++){let d=start+rnd()*CHUNK,o=(rnd()<.5?-1:1)*(8.8+rnd()*9),a=sample(d,o);dummy.position.set(a.p.x,.25,a.p.z);dummy.rotation.set(0,rnd()*6.28,.1*(rnd()-.5));dummy.scale.set(.6+rnd(),.45+rnd()*.9,1);dummy.updateMatrix();inst.setMatrixAt(j,dummy.matrix)}dummy.scale.set(1,1,1);group.add(inst);}
 for(let d=start+25;d<start+CHUNK;d+=45){let a=sample(d,-9.0).p, g=new T.Group();g.position.copy(a);g.rotation.y=sample(d).yaw;group.add(g);box(g,postWhite,0,.65,0,.20,1.3,.20);box(g,postBlack,0,1.05,.11,.18,.20,.03);}
 if(mod(index,3)===0){let d=start+115,a=sample(d,9.7);let g=new T.Group();group.add(g);g.position.copy(a.p);g.rotation.y=a.yaw;box(g,steel,-1.35,1.6,0,.12,3.2,.12);box(g,steel,1.35,1.6,0,.12,3.2,.12);let panel=mesh(new T.PlaneGeometry(3.5,.88),signMats[mod(index,signMats.length)],g,0,3.0,-.05);panel.rotation.y=Math.PI;}
 if(mod(index,4)===2){for(let j=0;j<5;j++){let d=start+80+j*19,a=sample(d,-23-rnd()*7),g=new T.Group();group.add(g);g.position.copy(a.p);g.rotation.y=a.yaw;
   const height=4+rnd()*3;box(g,houseMats[j%3],0,height/2,0,8,height,9);box(g,roofMat,0,height+.15,0,8.5,.45,9.5);
   for(let k=-1;k<=1;k++){box(g,windowMat,4.02,height*.66,k*2.6,.08,1.4,1.4);box(g,windowMat,k*2.5,height*.65,-4.52,1.35,1.4,.08);}
 }}
 group.traverse(o=>{if(o.isMesh&&!o.userData.roadSurface){o.castShadow=!o.userData.ridge;o.receiveShadow=true}});
 // Independent software fallback uses the same 3D coordinates and streaming route.
 let roads=[];const edge=(a,x,h)=>{const cap=Math.max(-10,Math.min(10,x));return [a.p.x+a.r.x*cap+x-cap,h,a.p.z+a.r.z*cap]};
 for(let d=start;d<start+CHUNK;d+=STEP){let a=sample(d),b=sample(d+STEP);
 const quad=(x1,x2,h,col)=>roads.push({vs:[edge(a,typeof x1==='function'?x1(d):x1,h),edge(a,typeof x2==='function'?x2(d):x2,h),edge(b,typeof x2==='function'?x2(d+STEP):x2,h),edge(b,typeof x1==='function'?x1(d+STEP):x1,h)],col,center:a.p});
 quad(d=>coast(d)+12,1100,-.18,'#67abb8');quad(coast,d=>coast(d)+12,-.09,'#d9bc88');quad(-8.4,8.4,.01,'#8b7958');quad(-6.7,6.7,.045,Math.floor(d/STEP)%2?'#41484c':'#464d50');quad(-6.3,-6.1,.06,'#e1e3d6');quad(6.1,6.3,.06,'#e1e3d6');if(mod(d,8)<4)quad(-.08,.08,.07,'#f7d26b');
 }
 return {group,roads,tokens,boards};
}
let streamVersion=0,streamCenter=-999;
function stream(d){const k=Math.floor(d/CHUNK);if(k===streamCenter)return;streamCenter=k;for(let i=k-1;i<=k+3;i++)if(!chunks.has(i))chunks.set(i,buildChunk(i));for(let [i,ch] of chunks)if(i<k-1||i>k+3){scene.remove(ch.group);ch.group.traverse(o=>{if(o.isMesh&&!o.userData.sharedAsset&&![sharedRock,sharedBush,railGeo,poleGeo,lineGeo].includes(o.geometry))o.geometry.dispose();if(o.userData.ridge)o.material.dispose();});chunks.delete(i);}streamVersion++;}
stream(0);installTreeAssets();
const tire=mat(0x15171a,.8),rimMat=mat(0x929b9e,.25,.65),glass=mat(0x183d50,.15,.45),black=mat(0x142127,.55),red= new T.MeshStandardMaterial({color:0xff342d,emissive:0xff2414,emissiveIntensity:1.25}),head=new T.MeshStandardMaterial({color:0xe2fbff,emissive:0xa6eaff,emissiveIntensity:1.8});
function wedge(p,m,width,zfront,zback,ybot,yfront,yback){let x=width/2;const data=[-x,ybot,zback,x,ybot,zback,x,ybot,zfront,-x,ybot,zfront,-x,yback,zback,x,yback,zback,x,yfront,zfront,-x,yfront,zfront];let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.setIndex([0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,3,7,6,3,6,2,0,4,7,0,7,3,1,2,6,1,6,5]);g.computeVertexNormals();return mesh(g,m,p)}
function car(color){let g=new T.Group(),paint=mat(color,.26,.52);scene.add(g);
box(g,black,0,.41,0,2.04,.28,4.1);wedge(g,paint,2.04,2.15,-2.12,.48,.82,1.01);box(g,paint,0,.81,-.85,1.98,.35,2.25);wedge(g,glass,1.54,1.0,-1.03,1.0,1.25,1.58);box(g,paint,0,1.58,-.44,1.55,.08,1.26);box(g,black,0,.57,2.16,1.55,.20,.12);box(g,black,0,.51,-2.16,1.96,.18,.14);
for(const s of [-1,1]){box(g,head,s*.67,.79,2.165,.48,.13,.07);box(g,red,s*.7,.9,-2.14,.49,.13,.08);box(g,paint,s*1.03,.77,0,.13,.20,2.0);box(g,paint,s*.88,1.18,.65,.28,.12,.4);box(g,steel,s*.61,.45,-2.26,.28,.13,.12);box(g,black,s*.59,1.07,-1.68,.13,.29,.18);}
box(g,black,0,1.32,-1.70,2.02,.13,.35);box(g,white,0,.78,-2.19,.55,.22,.07);
const wheels=[];for(let x of [-1.02,1.02])for(let z of [-1.37,1.40]){const w=new T.Group();g.add(w);w.position.set(x,.46,z);let o=mesh(new T.CylinderGeometry(.48,.48,.34,16),tire,w);o.rotation.z=Math.PI/2;for(let s of [-1,1]){let r=mesh(new T.CylinderGeometry(.31,.31,.015,12),rimMat,w,s*.176,0,0);r.rotation.z=Math.PI/2;for(let k=0;k<5;k++){let spoke=box(w,black,s*.187,Math.cos(k*6.28/5)*.17,Math.sin(k*6.28/5)*.17,.02,.29,.055);spoke.rotation.x=k*6.28/5}}wheels.push(w);}
const shadow=mesh(new T.PlaneGeometry(3.0,5.0),new T.MeshBasicMaterial({color:0x101717,transparent:true,opacity:.20,depthWrite:false}),g,0,.042,0);shadow.rotation.x=-Math.PI/2;shadow.userData.keepShadow=true;
const cv=document.createElement('canvas');cv.width=cv.height=128;const cx=cv.getContext('2d');const grad=cx.createRadialGradient(64,64,14,64,64,64);grad.addColorStop(0,'rgba(0,0,0,.62)');grad.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=grad;cx.fillRect(0,0,128,128);shadow.material.map=new T.CanvasTexture(cv);shadow.material.color.set(0xffffff);shadow.material.opacity=.8;shadow.scale.set(1.25,1.25,1);
let boost=mesh(new T.ConeGeometry(.22,1.45,7),new T.MeshBasicMaterial({color:0x52ddff,transparent:true,opacity:.8}),g,0,.45,-2.65);boost.rotation.x=-Math.PI/2;boost.visible=false;
return {g,paint,wheels,boost,color:'#'+paint.color.getHexString(),model:null}}
let player=car(0xfa5e29), rivals=[car(0x177dec),car(0xf5e9d4),car(0x61a52d)];
player.variant='orange';rivals[0].variant='blue';rivals[1].variant='white';rivals[2].variant='lime';
const paintTextures={};
if(!software){
 for(const color of variants){const t=texLoader.load('./assets/paint-'+color+'.jpg');t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=8;paintTextures[color]=t}
 new GLTFLoader().load('./assets/sports-car.glb',gltf=>{for(const cc of [player,...rivals]){
   const model=gltf.scene.clone(true);model.scale.setScalar(2.25);model.position.y=.735;
   model.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.map=paintTextures[cc.variant];o.material.color.set(0xffffff);o.material.envMapIntensity=1.65;o.material.roughness=Math.min(.82,o.material.roughness);o.castShadow=true;o.receiveShadow=true;}});
   for(const child of cc.g.children)if(child!==cc.boost&&!child.userData?.keepShadow)child.visible=false;
   cc.g.add(model);cc.model=model;
  }} ,undefined,e=>console.warn('Detailed car could not load',e));
}

let overtakes=0,ubfCount=0,bestKm=0;let state='menu',mode='race',dist=0,off=0,speed=0,nitro=100,elapsed=0,count=0,notice=0,cam=0,last=performance.now(),lastCP=0,lastPos=4,steerVel=0,frame=0,finishPlace=4, audioOn=true, audioCtx,osc,gain,engineFilter;
const keys=new Set;const controls=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','Space']);
function soundStart(){if(!audioOn)return;try{if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();osc=audioCtx.createOscillator();osc.type='sawtooth';engineFilter=audioCtx.createBiquadFilter();engineFilter.type='lowpass';engineFilter.frequency.value=180;gain=audioCtx.createGain();gain.gain.value=0;osc.connect(engineFilter).connect(gain).connect(audioCtx.destination);osc.start()}audioCtx.resume()}catch(e){}}
function soundUpdate(){if(!gain)return;const a=state==='playing'&&audioOn;gain.gain.setTargetAtTime(a?.038:0,audioCtx.currentTime,.1);osc.frequency.setTargetAtTime(35+speed*1.3,audioCtx.currentTime,.09);engineFilter.frequency.setTargetAtTime(180+speed*6,audioCtx.currentTime,.1);}
function down(...k){return k.some(x=>keys.has(x))}
function notify(s){$('notice').textContent=s;notice=2.0}
function pose(c,d,l,lean=0){const a=sample(d,l);c.g.position.copy(a.p);c.g.rotation.set(0,a.yaw+lean,0);return a;}
function init(m){mode=m;dist=0;overtakes=0;ubfCount=0;stream(0);for(let ch of chunks.values())for(let t of ch.tokens){t.got=false;t.sprite.visible=true;}off=0;speed=0;nitro=100;elapsed=0;count=3.0;lastCP=0;lastPos=4;steerVel=0;notice=0;state='count';keys.clear();$('notice').textContent='';$('countdown').textContent='3';cameraInit=false;$('overlay').classList.add('hidden');$('paused').classList.add('hidden');$('result').classList.add('hidden');$('hud').classList.remove('hidden');$('touch').classList.remove('hidden');$('mode').textContent=m==='race'?'ENDLESS RACE':'ENDLESS FREE DRIVE';$('checkpoint').textContent=m==='race'?'SECTOR 01':'EXPLORE WITHOUT LIMITS';for(let i=0;i<rivals.length;i++){Object.assign(rivals[i],{d:8+i*8,l:i%2?2.5:-2.5,v:0});rivals[i].g.visible=m==='race';pose(rivals[i],rivals[i].d,rivals[i].l)}pose(player,dist,off);soundStart()}
function menu(){stream(0);for(let ch of chunks.values())for(let t of ch.tokens){t.got=false;t.sprite.visible=true;}state='menu';keys.clear();speed=0;$('overlay').classList.remove('hidden');for(let id of ['hud','touch','paused','result'])$(id).classList.add('hidden');for(let i=0;i<rivals.length;i++){rivals[i].g.visible=true;pose(rivals[i],65+i*8,i%2?2.6:-2.8)}pose(player,48,1);}
function pause(){if(state==='playing'||state==='count'){state='paused';$('paused').classList.remove('hidden');keys.clear()}else if(state==='paused'){state=count>0?'count':'playing';$('paused').classList.add('hidden')}}
function cycle(){cam=(cam+1)%3;notify(['CHASE CAMERA','CLOSE CAMERA','HOOD CAMERA'][cam]);}
window.addEventListener('keydown',e=>{if(controls.has(e.code)){e.preventDefault();keys.add(e.code)}if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP')pause();if(e.code==='KeyC')cycle();if(e.code==='KeyR'&&state!=='menu')init(mode);});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='playing'||state==='count'))pause()});
document.querySelectorAll('[data-key]').forEach(b=>{const key=b.dataset.key;const up=e=>{keys.delete(key);b.classList.remove('pressed')};b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(key);b.classList.add('pressed')});b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)});
$('raceBtn').onclick=()=>init('race');$('freeBtn').onclick=()=>init('free');$('pause').onclick=pause;$('resume').onclick=pause;$('restart').onclick=()=>init(mode);$('again').onclick=()=>init('race');$('menu').onclick=menu;$('menu2').onclick=menu;$('view').onclick=cycle;$('sound').onclick=()=>{audioOn=!audioOn;$('sound').textContent='SOUND '+(audioOn?'ON':'OFF');if(audioOn)soundStart()};
document.querySelectorAll('.paint').forEach(b=>b.onclick=()=>{document.querySelectorAll('.paint').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');player.paint.color.set(b.dataset.color);player.variant=({'#fa5e29':'orange','#16b5ed':'blue','#97d63b':'lime','#eff8f8':'white'})[b.dataset.color]||'orange';if(player.model)player.model.traverse(o=>{if(o.isMesh){o.material.map=paintTextures[player.variant];o.material.needsUpdate=true}})});
function fmt(ms){let n=Math.max(0,ms),mi=Math.floor(n/60),s=Math.floor(n%60),h=Math.floor((n%1)*100);return [mi,s,h].map(x=>String(x).padStart(2,'0')).slice(0,2).join(':')+'.'+String(h).padStart(2,'0')}
const map=$('map'),ctx=map.getContext('2d');
function mapRender(){
 ctx.clearRect(0,0,200,148);const origin=dist;const car=sample(origin,off).p;const px=d=>100+(sample(d).p.x-car.x)*.34,py=d=>112-(d-origin)*.32;
 ctx.beginPath();for(let d=origin-95;d<=origin+325;d+=5){if(d===origin-95)ctx.moveTo(px(d),py(d));else ctx.lineTo(px(d),py(d))}
 ctx.strokeStyle='#07202e';ctx.lineWidth=10;ctx.stroke();ctx.strokeStyle='#c0d8d9';ctx.lineWidth=3;ctx.stroke();
 const dot=(d,l,color,r)=>{const p=sample(d,l).p,x=100+(p.x-car.x)*.34,y=py(d);if(x<0||x>200||y<0||y>148)return;ctx.beginPath();ctx.fillStyle=color;ctx.arc(x,y,r,0,6.283);ctx.fill()};
 if(mode==='race')rivals.forEach(r=>dot(r.d,r.l,'#c1f4ff',3));dot(origin,off,'#ff8548',5);
}
function updateHud(boosting){$('speed').textContent=String(Math.floor(speed*3.6)).padStart(3,'0');$('gear').textContent=speed<1?'N':Math.min(6,1+Math.floor(speed/11));$('rpm').style.setProperty('--deg',Math.min(270,270*speed/77)+'deg');$('boost').style.width=nitro+'%';$('boostnum').textContent=Math.round(nitro)+'%';$('timer').textContent=fmt(elapsed);$('ubfCount').textContent=String(ubfCount);$('dist').textContent=(dist/1000).toFixed(2)+' KM';document.documentElement.dataset.distance=Math.floor(dist);$('place').innerHTML=mode==='race'?String(overtakes):'∞';$('lap').innerHTML=String(Math.floor(dist/1000)+1);$('positionLabel').textContent=mode==='race'?'OVERTAKES':'UNLIMITED';$('lapLabel').textContent='SECTOR';$('progress').style.width=mod(dist,1000)/10+'%';$('checkpoint').textContent='SECTOR '+String(Math.floor(dist/1000)+1).padStart(2,'0')+' · ENDLESS';mapRender()}
let cameraInit=false;function cameraUpdate(a,dt){const hood=cam===2;const back=cam===0?9.7:cam===1?5.8:-.65;const up=cam===0?3.8:cam===1?2.8:1.45;const p=a.p.clone().addScaledVector(a.f,-back);p.y=up; const target=a.p.clone().addScaledVector(a.f,hood?30:17);target.y=hood?1:1.65; if(!cameraInit){camera.position.copy(p);cameraInit=true}camera.position.lerp(p,1-Math.exp(-dt*10));camera.lookAt(target);camera.fov=T.MathUtils.lerp(camera.fov,65+speed*.087,dt*4);camera.updateProjectionMatrix();player.g.visible=!hood;}
function animate(now){requestAnimationFrame(animate);let dt=Math.min(.16,(now-last)/1000);last=now;if(state==='menu'){const a=sample(48,1);camera.position.copy(a.p).addScaledVector(a.f,-9.0).addScaledVector(a.r,5.8+Math.sin(now*.00035)*1.8);camera.position.y=3.9;camera.lookAt(a.p.clone().addScaledVector(a.f,7).add(v(0,1.2,0)));player.g.visible=true;camera.fov=64;camera.updateProjectionMatrix();}else if(state==='count'){count-=dt; $('countdown').textContent=count>0?String(Math.max(1,Math.ceil(count))):'GO!';if(count<=0){state='playing';notice=.5;notify('GO!');$('countdown').textContent='';count=0;}cameraUpdate(pose(player,dist,off),dt);updateHud(false)}else if(state==='playing'){
elapsed+=dt;const accel=down('ArrowUp','KeyW'),brake=down('ArrowDown','KeyS','Space');const turning=(down('ArrowRight','KeyD')?1:0)-(down('ArrowLeft','KeyA')?1:0);const boosting=down('ShiftLeft','ShiftRight')&&nitro>0&&speed>4;let cap=Math.abs(off)>6.4?28:boosting?79:62;let power=accel?9.6:0; if(boosting)power+=17;speed+=dt*(power-(brake?25:0)-(.8+speed*speed*.00145)); if(speed>cap)speed-=dt*16;speed=T.MathUtils.clamp(speed,0,80);const lateral=(turning*-1)*(Math.min(speed/18,1)*7.5+.6);steerVel=T.MathUtils.lerp(steerVel,lateral,dt*6);off=T.MathUtils.clamp(off+steerVel*dt,-10,10);dist+=speed*dt;nitro=T.MathUtils.clamp(nitro+dt*(boosting?-21:2.3),0,100);player.boost.visible=boosting;
stream(dist);
if(mode==='race'){for(let i=0;i<rivals.length;i++){let r=rivals[i],before=r.d-dist+speed*dt,target=34+i*5+Math.sin(elapsed*.23+i)*6;r.v=Math.min(target,r.v+dt*7);r.d+=r.v*dt;r.l=(i%2?2.6:-2.5)+Math.sin(r.d*.008+i)*.6;
 if(before>1&&r.d-dist<=1){overtakes++;notify('OVERTAKE +1');nitro=Math.min(100,nitro+7);}
 if(r.d<dist-180){r.d=dist+155+i*40;r.v=target;}else if(r.d>dist+330&&speed>2){r.d=dist+235+i*22;r.v=target*.8;}
 pose(r,r.d,r.l);for(let w of r.wheels)w.rotation.x+=r.v*dt*.9;if(Math.abs(r.d-dist)<3.3&&Math.abs(r.l-off)<1.8&&speed>r.v){speed=Math.max(r.v*.8,speed-10*dt);off+=Math.sign(off-r.l||1)*dt*2;}}
}
let cp=Math.floor(dist/1000);if(cp>lastCP){lastCP=cp;nitro=Math.min(100,nitro+20);notify((cp)+' KM · KEEP GOING');}
for(let ch of chunks.values())for(let t of ch.tokens){if(!t.got&&t.d>=dist-speed*dt-2&&t.d<=dist+2&&Math.abs(t.l-off)<1.55){t.got=true;t.sprite.visible=false;ubfCount++;nitro=Math.min(100,nitro+12);notify('UBF TOKEN +1');}}
const a=pose(player,dist,off,steerVel*.018);for(let w of player.wheels)w.rotation.x+=speed*dt*.75;cameraUpdate(a,dt);updateHud(boosting);}
for(let ch of chunks.values())for(let t of ch.tokens){if(!t.got)t.sprite.position.y=1.42+.16*Math.sin(now*.003+t.d*.02);}sky.position.copy(camera.position);if(!software){seaMat.map.offset.set(now*.000005,now*.000002);const cp=camera.position;sun.position.set(cp.x-80,120,cp.z-55);sun.target.position.set(cp.x,0,cp.z+30);sun.target.updateMatrixWorld();}if(notice>0){notice-=dt;if(notice<=0)$('notice').textContent=''}soundUpdate();renderer.render(scene,camera);}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
menu();document.documentElement.dataset.renderer=software?'compatibility':'webgl';$('graphicsMode').textContent=software?'COMPATIBILITY GRAPHICS':'HIGH GRAPHICS · WEBGL';requestAnimationFrame(animate);

function softwareRenderer(canvas){
 const g=canvas.getContext('2d',{alpha:false});let w=1,h=1,ratio=1,objects=null,roads=null,prepared=-1,trees=[];
 const mtx=new T.Matrix4(), tmp=new T.Vector3();
 function size(W,H){w=Math.max(1,Math.floor(W*ratio));h=Math.max(1,Math.floor(H*ratio));canvas.width=w;canvas.height=h;canvas.style.width=W+'px';canvas.style.height=H+'px'}
 function projectWorld(x,y,z,m){return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],-(m[2]*x+m[6]*y+m[10]*z+m[14])]}
 function clip(poly){let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ia=a[2]>.65,ib=b[2]>.65;if(ia)out.push(a);if(ia!==ib){let t=(.65-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.65])}}return out}
 let fov=600;let asphaltPattern=null,grassPattern=null,oceanPattern=null;
 function draw(poly,color){poly=clip(poly);if(poly.length<3)return;g.beginPath();let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,pts=[];for(const p of poly){const x=w/2+p[0]/p[2]*fov,y=h/2-p[1]/p[2]*fov;pts.push([x,y]);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}if(maxX<0||minX>w||maxY<0||minY>h)return;g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.closePath();g.fillStyle=color;
 const asphaltFill=asphaltPattern&&(color==='#41484c'||color==='#464d50');
 if(oceanPattern&&color==='#67abb8')g.fillStyle=oceanPattern;
 g.fill();if(asphaltFill){g.save();g.globalAlpha=.26;g.fillStyle=asphaltPattern;g.fill();g.restore()}g.strokeStyle=typeof g.fillStyle==='string'?g.fillStyle:color;g.lineWidth=.5;g.stroke()}
 function shade(color,k=1){return 'rgb('+Math.min(255,Math.floor(color.r*255*k))+','+Math.min(255,Math.floor(color.g*255*k))+','+Math.min(255,Math.floor(color.b*255*k))+')'}
 function normalColor(m,k){let col=m.color?m.color.clone():new T.Color(0xf47b3c);col.convertLinearToSRGB();return shade(col,k)}
 function prepare(){prepared=streamVersion;roads=[...chunks.values()].flatMap(ch=>ch.roads);
 objects=[];trees=[];scene.traverse(o=>{if(o.userData.treeType)trees.push(o);if(!o.isMesh||o.isInstancedMesh||(o.geometry.type==='PlaneGeometry'&&!o.material.map&&!o.userData.ridge)||o.userData.roadSurface||o.userData.ubfBoard||o.geometry.type==='SphereGeometry'||(o.parent===scene&&o.geometry.type==='BufferGeometry'))return;let p=o.geometry.attributes.position,idx=o.geometry.index; if(!p)return;const n=idx?idx.count:p.count;let tris=[];for(let i=0;i+2<n;i+=3){const ids=idx?[idx.getX(i),idx.getX(i+1),idx.getX(i+2)]:[i,i+1,i+2];const q=ids.map(j=>[p.getX(j),p.getY(j),p.getZ(j)]);if(o.userData.ridge&&q.every(v=>v[1]<.2))continue;tris.push(q);}o.geometry.computeBoundingSphere();objects.push({o,tris,rad:o.geometry.boundingSphere?.radius||1});});
 }
 function render(s,cam){if(!roads||prepared!==streamVersion)prepare();cam.updateMatrixWorld(true);s.updateMatrixWorld(true);const M=cam.matrixWorldInverse.elements;fov=h/(2*Math.tan(cam.fov*Math.PI/360));const look=new T.Vector3();cam.getWorldDirection(look);let horizon=h/2+look.y/Math.max(.1,Math.sqrt(1-look.y*look.y))*fov;horizon=Math.max(h*.16,Math.min(h*.68,horizon));const skyGrad=g.createLinearGradient(0,0,0,horizon);skyGrad.addColorStop(0,'#69a0c2');skyGrad.addColorStop(.76,'#c8d8d0');skyGrad.addColorStop(1,'#f5d6aa');g.fillStyle=skyGrad;g.fillRect(0,0,w,h);
 if(skyImage.complete&&skyImage.naturalWidth){const yaw=Math.atan2(look.x,look.z);const iw=skyImage.naturalWidth,ih=skyImage.naturalHeight,vieww=iw*.28;let start=((yaw/(2*Math.PI)*iw+iw*.35)%iw+iw)%iw;g.save();g.beginPath();g.rect(0,0,w,horizon+2);g.clip();if(start+vieww<=iw)g.drawImage(skyImage,start,ih*.12,vieww,ih*.38,0,0,w,horizon+2);else {let frac=(iw-start)/vieww;g.drawImage(skyImage,start,ih*.12,iw-start,ih*.38,0,0,w*frac,horizon+2);g.drawImage(skyImage,0,ih*.12,vieww-iw+start,ih*.38,w*frac,0,w*(1-frac),horizon+2);}g.restore();}
 if(!asphaltPattern&&roadImage.complete&&roadImage.naturalWidth){asphaltPattern=g.createPattern(roadImage,'repeat');asphaltPattern.setTransform(new DOMMatrix().scale(.26));}
 if(!grassPattern&&grassImage.complete&&grassImage.naturalWidth){grassPattern=g.createPattern(grassImage,'repeat');grassPattern.setTransform(new DOMMatrix().scale(.34));}
 if(!oceanPattern&&oceanImage.complete&&oceanImage.naturalWidth){oceanPattern=g.createPattern(oceanImage,'repeat');oceanPattern.setTransform(new DOMMatrix().scale(.50));}let land=g.createLinearGradient(0,horizon,0,h);land.addColorStop(0,'#acba90');land.addColorStop(1,'#738552');g.fillStyle=land;g.fillRect(0,horizon,w,h-horizon);if(grassPattern){g.save();g.globalAlpha=.40;g.fillStyle=grassPattern;g.fillRect(0,horizon,w,h-horizon);g.restore()}
 let polys=[];const view=(a)=>projectWorld(...a,M);

 const roadp=[];for(let r of roads){let x=r.center.x-cam.position.x,z=r.center.z-cam.position.z;if(x*x+z*z>350000)continue;let poly=r.vs.map(view);let depth=poly.reduce((k,p)=>k+p[2],0)/4;if(depth>0.2)roadp.push({poly,col:r.col,depth})}roadp.sort((a,b)=>b.depth-a.depth);for(let colors of [['#67abb8','#d9bc88'],['#8b7958'],['#41484c','#464d50'],['#e1e3d6','#f7d26b']])for(let q of roadp)if(colors.includes(q.col))draw(q.poly,q.col);
 // Render every nearby car and scenic model with real perspective projection, software shaded triangles.
 const cars=[player,...rivals];const carMeshes=new Set();for(let tree of trees){const data=vegetation[tree.userData.treeType];if(data?.im?.complete&&data.im.naturalWidth)tree.traverse(o=>carMeshes.add(o));}cars.forEach(cc=>{const img=spriteCache.get(cc.variant+':0');if(img?.complete&&img.naturalWidth)cc.g.traverse(o=>carMeshes.add(o));});
 for(let {o,tris,rad} of objects){if(carMeshes.has(o))continue;if(!o.visible||!o.parent?.visible||o===player.boost&&!player.boost.visible)continue;let E=o.matrixWorld.elements;let center=projectWorld(E[12],E[13],E[14],M);let rr=rad*Math.max(Math.hypot(E[0],E[1],E[2]),Math.hypot(E[4],E[5],E[6]),Math.hypot(E[8],E[9],E[10]));if(center[2]+rr<.65||center[2]-rr>630||Math.abs(center[0])>center[2]*1.7+rr+15)continue;if(center[2]>65&&rr<.7)continue;if(center[2]>100&&rr<1)continue;
 mtx.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);let L=mtx.elements; const fog=Math.min(.65,Math.max(0,(center[2]-70)/560));const palette=Array.from({length:9},(_,i)=>{let color=o.material.color?o.material.color.clone():new T.Color(0xf47b3c);if(o.userData.ridge){const co=o.geometry.attributes.color;if(co)color.setRGB(co.getX(Math.floor(co.count*.53)),co.getY(Math.floor(co.count*.53)),co.getZ(Math.floor(co.count*.53)));}color.lerp(new T.Color(0xa5c0ce),fog);color.convertLinearToSRGB();return shade(color,.62+i*.06)});for(let ti=0;ti<tris.length;ti+=(center[2]>120&&tris.length>120&&!o.userData.ridge?3:1)){const tri=tris[ti];let poly=tri.map(p=>projectWorld(...p,L));let dep=(poly[0][2]+poly[1][2]+poly[2][2])/3;if(dep<.2)continue;let a=poly[0],b=poly[1],c=poly[2],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];if(nx*a[0]+ny*a[1]+nz*a[2]>0&&!o.userData.ridge&&o.material.side!==T.DoubleSide)continue;let mag=Math.hypot(nx,ny,nz)||1;let lighting=.66+.32*Math.abs(ny/mag)+.10*Math.abs(nx/mag);polys.push({poly,depth:dep,col:palette[Math.min(8,Math.max(0,Math.round((lighting-.62)/.06)))]})}}
 polys.sort((a,b)=>b.depth-a.depth);for(let q of polys)draw(q.poly,q.col);
 // Roadside rails and detailed scatter are generated from the same moving road.
 let railPolys=[],drawDist=state==='menu'?48:dist;for(let d=Math.floor((drawDist-30)/4)*4;d<drawDist+200;d+=4){
  for(let side of [1,-1]){if(side<0&&Math.sin(d/180)<=.1)continue;let a=sample(d,side*7.6).p,b=sample(d+3.8,side*7.6).p;
   const pa=view([a.x,.57,a.z]),pb=view([b.x,.57,b.z]),pc=view([b.x,.88,b.z]),pd=view([a.x,.88,a.z]);let dep=(pa[2]+pb[2])/2;if(dep>.4){railPolys.push({poly:[pa,pb,pc,pd],depth:dep,col:'#a0a5a1'});if(mod(d,8)<4){let r=.085;railPolys.push({poly:[view([a.x-r,.02,a.z]),view([a.x+r,.02,a.z]),view([a.x+r,.93,a.z]),view([a.x-r,.93,a.z])],depth:dep,col:'#777f80'});}}
  }}
 railPolys.sort((a,b)=>b.depth-a.depth);for(let r of railPolys)draw(r.poly,r.col);
 let visibleTrees=[];for(let tree of trees){let data=vegetation[tree.userData.treeType];if(!data?.im?.complete||!data.im.naturalWidth)continue;let p=tree.position,q=view([p.x,.02,p.z]);if(q[2]<1.0||q[2]>320||Math.abs(q[0])>q[2]*1.25+12)continue;visibleTrees.push({tree,q,data})}
 visibleTrees.sort((a,b)=>b.q[2]-a.q[2]);for(let {tree,q,data} of visibleTrees){let sh=data.height*tree.scale.x*fov/q[2],sw=sh*data.im.naturalWidth/data.im.naturalHeight,x=w/2+q[0]/q[2]*fov,y=h/2-q[1]/q[2]*fov;
  g.save();g.globalAlpha=1-Math.min(.48,Math.max(0,(q[2]-60)/550));g.translate(x,y);g.scale(1,.28);const shadow=g.createRadialGradient(0,0,1,0,0,sw*.68);shadow.addColorStop(0,'rgba(22,38,25,.36)');shadow.addColorStop(1,'rgba(22,38,25,0)');g.fillStyle=shadow;g.beginPath();g.arc(0,0,sw*.68,0,Math.PI*2);g.fill();g.restore();
  g.save();g.globalAlpha=1-Math.min(.35,Math.max(0,(q[2]-65)/650));g.drawImage(data.im,x-sw/2,y-sh,sw,sh);g.restore();
 }

 // UBF sponsor signage and pickups use the same road coordinates in compatibility mode.
 let branding=[];for(let ch of chunks.values()){
  for(let b of ch.boards){let p=sample(b.d,b.off).p,q=view([p.x,5.05,p.z]);if(q[2]>1&&q[2]<270&&Math.abs(q[0])<q[2]*1.6)branding.push({q,im:ubfCanvas,size:7.8,ratio:3})}
  for(let t of ch.tokens){if(t.got)continue;let p=t.sprite.position,q=view([p.x,p.y,p.z]);if(q[2]>1&&q[2]<190&&Math.abs(q[0])<q[2]*1.6)branding.push({q,im:tokenCanvas,size:2.35,ratio:1})}
 }
 branding.sort((a,b)=>b.q[2]-a.q[2]);for(let b of branding){let x=w/2+b.q[0]/b.q[2]*fov,y=h/2-b.q[1]/b.q[2]*fov,sw=b.size*fov/b.q[2],sh=sw/b.ratio;g.drawImage(b.im,x-sw/2,y-sh/2,sw,sh);}
 // True 3D position + projection, with carefully rendered real-model sprites when GPU support is absent.
 let racers=[];for(const cc of cars){if(!cc.g.visible)continue;let pos=cc.g.position;let q=projectWorld(pos.x,pos.y+.03,pos.z,M);if(q[2]<.8||q[2]>170)continue;racers.push({cc,q,depth:q[2]});}
 racers.sort((a,b)=>b.depth-a.depth);for(const {cc,q} of racers){const ang=cc.g.rotation.y;const dx=cam.position.x-cc.g.position.x,dz=cam.position.z-cc.g.position.z;const F=dx*Math.sin(ang)+dz*Math.cos(ang),R=dx*Math.cos(ang)-dz*Math.sin(ang);const angle=Math.atan2(R,-F)*180/Math.PI;const best=[0,30,-30,60,-60,180].reduce((a,b)=>Math.abs(((angle-b+540)%360)-180)<Math.abs(((angle-a+540)%360)-180)?b:a,0);const im=spriteCache.get(cc.variant+':'+best);if(!im?.complete||!im.naturalWidth)continue;
 const rw=(2.75+Math.abs(Math.sin(best*Math.PI/180))*1.25)*fov/q[2],rh=rw*im.naturalHeight/im.naturalWidth,x=w/2+q[0]/q[2]*fov,y=h/2-q[1]/q[2]*fov;
 g.save();g.translate(x,y-7);g.scale(1,.29);const shadow=g.createRadialGradient(0,0,rw*.14,0,0,rw*.66);shadow.addColorStop(0,'rgba(5,13,18,.62)');shadow.addColorStop(1,'rgba(5,13,18,0)');g.fillStyle=shadow;g.beginPath();g.arc(0,0,rw*.66,0,Math.PI*2);g.fill();g.restore();
 g.drawImage(im,x-rw/2,y-rh,rw,rh);
 if(cc===player&&cc.boost.visible){g.save();g.globalCompositeOperation='screen';g.fillStyle='#61d7ff';g.shadowColor='#35adff';g.shadowBlur=14;for(const k of [-1,1]){g.beginPath();g.moveTo(x+k*rw*.22,y-4);g.lineTo(x+k*rw*.25,y+rw*.24);g.lineTo(x+k*rw*.13,y);g.fill()}g.restore();}
 }
 
 }
 return {setPixelRatio(r){ratio=Math.min(r,1.0)},setSize:size,render};
}
