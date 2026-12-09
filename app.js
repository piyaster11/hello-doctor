(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let lang='en';
function setLang(l){lang=l;document.documentElement.lang=l;
 $$('[data-en]').forEach(e=>{e.textContent=e.dataset[l]||e.dataset.en});
 $$('.lang button').forEach(b=>b.classList.toggle('on',b.dataset.lang===l));
 const pi=$('.msgs+.foot2 input');
 try{localStorage.setItem('hd-lang',l)}catch(e){}}
$$('.lang button').forEach(b=>b.onclick=()=>setLang(b.dataset.lang));
// keep inner labels w/ svg intact: spans only carry data attrs, fine
let saved;try{saved=localStorage.getItem('hd-lang')}catch(e){}
if(saved==='th'||(!saved&&(navigator.language||'').startsWith('th')))setLang('th');
// date min
const d=$('#dateIn');if(d){const t=new Date();t.setMinutes(t.getMinutes()-t.getTimezoneOffset());d.min=t.toISOString().slice(0,10)}
// messenger
const panel=$('#panel'),fab=$('#fab');
function tp(open){panel.hidden=!open;fab.setAttribute('aria-expanded',open)}
fab.onclick=()=>tp(panel.hidden);$('#closeP').onclick=()=>tp(false);
$$('[data-open-messenger]').forEach(b=>b.onclick=()=>tp(true));
$('#panelBook').onclick=()=>tp(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){tp(false);lb.hidden=true}});
// booking
const f=$('#bookForm'),done=$('#done'),err=$('#err');
f.addEventListener('submit',e=>{e.preventDefault();
 let ok=true;['name','phone','date','time'].forEach(n=>{const i=f.elements[n];const bad=!i.value.trim();i.classList.toggle('bad',bad);if(bad)ok=false});
 err.hidden=ok;if(!ok)return;
 const v=Object.fromEntries(new FormData(f));
 const L={en:['Name','Phone','Date','Time','Room','Reason'],th:['ชื่อ','โทร','วันที่','เวลา','ห้อง','เหตุผล']}[lang];
 const dt=new Date(v.date+'T00:00').toLocaleDateString(lang==='th'?'th-TH':'en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const rows=[[L[0],v.name],[L[1],v.phone],[L[2],dt],[L[3],v.time],[L[4],v.room||(lang==='th'?'ไม่ระบุ':'No preference')]];
 if(v.reason.trim())rows.push([L[5],v.reason]);
 const sum=$('#sum');sum.innerHTML='';
 rows.forEach(([a,b])=>{const dt=document.createElement('dt');dt.textContent=a;const dd=document.createElement('dd');dd.textContent=b;sum.append(dt,dd)});
 f.hidden=true;done.hidden=false;done.scrollIntoView({behavior:'smooth',block:'center'})});
$('#again').onclick=()=>{f.reset();f.hidden=false;done.hidden=true};
// video
const v=$('#tour'),pb=$('#playBtn');
pb.onclick=()=>{if(v.__load)v.__load();v.preload='auto';v.play();pb.classList.add('hide')};
v.onclick=()=>{if(v.__load)v.__load();if(v.paused){v.play();pb.classList.add('hide')}else{v.pause();pb.classList.remove('hide')}};
// lightbox
const imgs=$$('.g img'),lb=$('#lb'),lbi=$('#lbi');let ci=0;
function show(i){ci=(i+imgs.length)%imgs.length;lbi.src=imgs[ci].src;lbi.alt=imgs[ci].alt;lb.hidden=false}
$$('.g').forEach(b=>b.onclick=()=>show(+b.dataset.i));
$('#lbx').onclick=()=>lb.hidden=true;$('#lbp').onclick=()=>show(ci-1);$('#lbn').onclick=()=>show(ci+1);
lb.onclick=e=>{if(e.target===lb)lb.hidden=true};
})();
