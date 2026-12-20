const SHAPES=[['Закалка','прямые строгие углы',0,0,88],['Микрорелакс','слегка скруглённые углы',.28,1.3,92],['Расплав','сильно скруглённые углы',.5,2.3,88]];
const F=[['Чёрный',['#000000','#262626','#404040','#525252'],'#f1f1f1'],['Горн',['#1b1117','#8a2b00','#c2410c','#ea580c'],'#fff0d2'],['Терракота',['#8c3b2a','#b4533f','#d46a52','#e8987a'],'#fde0d0'],['Хвоя',['#1d3b2a','#2a5c43','#4d7d63','#7a9c84'],'#d5e2d0'],['Океан',['#062f4a','#0b4a6b','#046c7e','#2b93a3'],'#e2f3f4'],['Аметист',['#3b2366','#57398a','#7257a8','#9b83c6'],'#eee6f8'],['Золото',['#5c4304','#80600a','#a67c0c','#c99a1e'],'#fcf3d8'],['Вино',['#4c1028','#6e1f3f','#90354f','#ab6072'],'#f3dade'],['Красный',['#7f1d1d','#b91c1c','#dc2626','#ef4444'],'#fee8e8'],['Синий',['#172554','#1e40af','#2563eb','#3b82f6'],'#e5eefe'],['Зелёный',['#064e1f','#166534','#15803d','#22a34a'],'#e3f8e9'],['Розовый',['#831843','#be185d','#db2777','#ec4899'],'#fde9f3'],['Бронза',['#3b2412','#5c3a1e','#7d4f26','#a2703a'],'#f6ead8'],['Мох',['#2f3a14','#4b5a1e','#657b27','#7f9a3a'],'#eef2db'],['Сталь',['#1f2a3a','#33475f','#4a6381','#6b87a8'],'#e6edf5']];
const ORD=[0,1,2,3,4,5,12,13,14,6,7,8,9,10,11];let RID=0;
function rr(x,y,w,h,a,b,c,d){return `M${x+a} ${y}H${x+w-b}Q${x+w} ${y} ${x+w} ${y+b}V${y+h-c}Q${x+w} ${y+h} ${x+w-c} ${y+h}H${x+d}Q${x} ${y+h} ${x} ${y+h-d}V${y+a}Q${x} ${y} ${x+a} ${y}Z`}
const box=(x,y,s,r)=>rr(x,y,s,s,r,r,r,r);
function lum(h){const c=[1,3,5].map(i=>{let v=parseInt(h.substr(i,2),16)/255;return v<=.04?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function render(S,data,cap,logo){
 const fam=F[S.f],main=S.own||fam[1][S.t],bg=S.bg?'#ffffff':fam[2];
 qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];const q=qrcode(0,S.seal?'H':'M');q.addData(data);q.make();
 const n=q.getModuleCount(),finder=(r,c)=>(r<7&&(c<7||c>=n-7))||(r>=n-7&&c<7);
 const hole=S.seal?Math.floor(n*.24)|1:0,h0=(n-hole)/2;
 const on=(r,c)=>r>=0&&c>=0&&r<n&&c<n&&!finder(r,c)&&!(hole&&r>=h0&&r<h0+hole&&c>=h0&&c<h0+hole)&&q.isDark(r,c);
 const w=S.w/100,o=(1-w)/2,R=SHAPES[S.shape][2]*w,paths={};
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(!on(r,c))continue;
  const col=S.fill===2&&!S.own?fam[1][(r*7+c*13+(r*c)%5)%3]:main;
  const U=on(r-1,c),D=on(r+1,c),L=on(r,c-1),Rt=on(r,c+1),x=c+o,y=r+o;
  let p=rr(x,y,w,w,U||L?0:R,U||Rt?0:R,D||Rt?0:R,D||L?0:R);
  if(Rt)p+=box0(c+.5,y,1,w);if(D)p+=box0(x,r+.5,w,1);
  if(Rt&&D&&on(r+1,c+1))p+=box0(c+.5,r+.5,1,1);
  paths[col]=(paths[col]||'')+p}
 const fr=SHAPES[S.shape][3];let eyes='',pupil='';
 [[0,0],[n-7,0],[0,n-7]].forEach(([x,y])=>{eyes+=box(x,y,7,fr)+box(x+w,y+w,7-2*w,Math.max(0,fr-w));pupil+=box(x+2,y+2,3,fr*.45)});
 const grad=S.fill===1,c2=S.own?'#111111':fam[1][S.t>1?0:2],gid='g'+(++RID),paint=c=>grad?`url(#${gid})`:c;
 const W=n+8,H=W+(cap?4:0);
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${W} ${H}" width="${W*32}" height="${H*32}"><defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${n}" y2="${n}"><stop stop-color="${main}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect x="-4" y="-4" width="${W}" height="${H}" fill="${bg}"/>`;
 for(const c in paths)s+=`<path fill="${paint(c)}" d="${paths[c]}"/>`;
 s+=`<path fill="${paint(main)}" fill-rule="evenodd" d="${eyes}"/><path fill="${paint(main)}" d="${pupil}"/>`;
 if(hole)s+=`<image href="${logo}" x="${h0+.2}" y="${h0+.2}" width="${hole-.4}" height="${hole-.4}"/>`;
 if(cap){const e=cap.replace(/[&<>"]/g,m=>'&#'+m.charCodeAt(0)+';');s+=`<text x="${n/2}" y="${n+5}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="${Math.min(2.8,(W-4)/cap.length*1.5)}" fill="${main}">${e}</text>`}
 const svg=s+"</svg>";
 const low=[main,grad?c2:main,...Object.keys(paths)].some(c=>(lum(bg)+.05)/(lum(c)+.05)<3);
 return{svg,low,w:W,h:H};
}
function box0(x,y,w,h){return `M${x} ${y}h${w}v${h}h${-w}z`}

let LOGO='';const logoReady=fetch('/static/img/logo.webp').then(r=>r.blob()).then(b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(LOGO=f.result);f.readAsDataURL(b)}));
function png(q,name){const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=q.w*32;c.height=q.h*32;c.getContext('2d').drawImage(i,0,0);c.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name+'.png';a.click()})};i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(q.svg)}
async function api(url,method,body){const r=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:body&&JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(typeof d.detail==='string'?d.detail:'Проверьте поля: ссылка, имя или пароль заполнены неверно.');return d}

const host=u=>{try{return new URL(u).hostname}catch(e){return String(u).slice(0,40)}};
{const n=performance.getEntriesByType('navigation')[0];if(n&&n.type==='reload')try{sessionStorage.removeItem('guest')}catch(e){}}
const Guest={all(){try{return JSON.parse(sessionStorage.guest||'[]')}catch(e){return[]}},add(x){try{sessionStorage.guest=JSON.stringify([x,...this.all()])}catch(e){}},edit(c,p){try{sessionStorage.guest=JSON.stringify(this.all().map(x=>x.code===c?{...x,...p,short:p.url||x.short}:x))}catch(e){}},clear(){try{sessionStorage.removeItem('guest')}catch(e){}},del(c){try{sessionStorage.guest=JSON.stringify(this.all().filter(x=>x.code!==c))}catch(e){}}};
