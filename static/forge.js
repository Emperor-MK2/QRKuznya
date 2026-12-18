const $=id=>document.getElementById(id);
const S={shape:1,w:92,f:1,t:0,own:null,fill:0,bg:0,seal:0};let Q;
function group(id,items,key,cls,after){const el=$(id);el.innerHTML='';items.forEach((h,i)=>{const b=document.createElement('button');b.type='button';b.className=cls||'chip';b.innerHTML=h;b.setAttribute('aria-pressed',S[key]===i);b.onclick=()=>{S[key]=i;[...el.children].forEach((c,j)=>c.setAttribute('aria-pressed',i===j));after&&after(i);draw()};el.append(b)})}
function dots(id,list,key,after,cls){group(id,list.map(()=>''),key,cls||'dot',after);[...$(id).children].forEach((b,i)=>{b.style.background=list[i][0];b.title=list[i][1];b.setAttribute('aria-label',list[i][1])})}
function tones(){dots('tones',F[S.f][1].map((c,i)=>[c,'Тон '+(i+1)]),'t',()=>{S.own=null},'swatch')}
function link(){let v=$('url').value.trim();if(v&&!/^https?:\/\//i.test(v))v='https://'+v;return v}
function draw(data){try{Q=render(S,typeof data==='string'?data:link()||'QRForge',$('cap').value.trim(),LOGO);$('card').innerHTML=Q.svg;$('note').textContent=Q.low?'Тон слишком светлый, камера может не считать код.':''}catch(e){Q=null;$('note').textContent='Не удалось сковать код: сократите ссылку или обновите страницу.'}}
function fx(src,w,frames,ms){const p=new Image();p.src=src;p.alt='';p.className='spark';p.style.width=w+'px';p.style.left='calc(50% - '+w/2+'px)';p.style.top=(140-w*.4)+'px';$('stage').append(p);p.animate(frames,{duration:ms,easing:'cubic-bezier(.1,.7,.4,1)',fill:'forwards'}).onfinish=()=>p.remove()}
function strike(){const st=$('stage');st.classList.remove('strike');void st.offsetWidth;st.classList.add('strike');
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 setTimeout(()=>{fx("/static/img/burst.webp",340,[{transform:'scale(.3)',opacity:1},{transform:'scale(1.25)',opacity:0}],550);
 for(let i=0;i<18;i++){const a=Math.random()*6.28,d=90+Math.random()*150,x=Math.cos(a)*d,y=Math.sin(a)*d*.7,drop=i%3==0,r=drop?0:a+.6;
 fx(drop?"/static/img/drop.webp":"/static/img/streak.webp",drop?34:46,[{transform:`rotate(${r}rad)`,opacity:1},{transform:`translate(${x}px,${y+100}px) rotate(${r}rad) scale(.5)`,opacity:0}],600+Math.random()*500)}},270)}
group('shapes',SHAPES.map(s=>`<b>${s[0]}</b><small>${s[1]}</small>`),'shape','shape',i=>{S.w=SHAPES[i][4];$('w').value=S.w});
group('families',F.map(f=>{const t=f[1];return `<i style="background:linear-gradient(90deg,${t[0]} 25%,${t[1]} 25% 50%,${t[2]} 50% 75%,${t[3]} 75%)"></i><b>${f[0]}</b>`}),'f','chip tile',()=>{S.own=null;S.t=0;tones()});tones();
group('fill',['Сплошной','Перелив','Мозаика'],'fill');group('bg',['Тонированный фон','Белый фон'],'bg');$('seal').onchange=e=>{S.seal=+e.target.checked;draw()};
$('w').value=S.w;$('w').oninput=e=>{S.w=+e.target.value;draw()};$('url').oninput=$('cap').oninput=()=>draw();
function hit(after){const st=$('stage'),away=st.getBoundingClientRect().top<0;if(away)st.scrollIntoView({behavior:'smooth'});setTimeout(()=>{strike();after&&setTimeout(after,600)},away?500:0)}
const IN=!!$('who');
$('go').onclick=async()=>{const has=link();draw();if(!Q)return;let q=Q;
if(has&&!IN)Guest.add({code:'g'+Date.now(),title:($('cap').value.trim()||host(has)).slice(0,60),url:has,style:{...S,cap:$('cap').value.trim()},short:has,hits:0,guest:true});
if(has&&IN){try{const cap=$('cap').value.trim();const d=await api('/api/qr','POST',{title:(cap||host(has)).slice(0,60),url:has,style:{...S,cap}});draw(d.short);q=Q;$('note').textContent='Код сохранён в Арсенале.'}catch(e){$('note').textContent=e.message;return}}
hit(has&&(()=>png(q,'qrforge')));if(!has)$('note').textContent='Вставьте ссылку, чтобы скачать код.'};
logoReady.then(()=>draw());draw();
