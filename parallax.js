/* Hello Doctor! layered parallax cover (images: Nano Banana 3). Scenes 2-4 are static flat sections. */
(function(){
var q=new URLSearchParams(location.search), root=document.documentElement;
var story=document.querySelector('.story'), stage=document.getElementById('stage'), topbar=document.getElementById('topbar');
var shot=q.has('screenshot');
var reduce=q.has('reducedMotion')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var conn=navigator.connection||{};
var saveData=!!conn.saveData;
var lowPower=(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.deviceMemory&&navigator.deviceMemory<=2);
var smallMQ=window.matchMedia('(max-width: 900px)');
var portraitMQ=window.matchMedia('(orientation: portrait) and (max-width: 900px)'); // portrait phones use the 9:16 outpainted art

function clamp(v){return v<0?0:v>1?1:v}

// video poster: set it only when the video is near the viewport
var vid=document.getElementById('tour');
if(vid&&vid.dataset.poster){
  function loadPoster(){ if(vid.dataset.poster&&!vid.poster) vid.poster=vid.dataset.poster; if(vid.dataset.src&&!vid.getAttribute('src')) vid.src=vid.dataset.src; }
  vid.__load=loadPoster;
  if('IntersectionObserver' in window){ var io=new IntersectionObserver(function(es){ if(es.some(function(e){return e.isIntersecting})){ loadPoster(); io.disconnect(); } },{rootMargin:'400px 0px'}); io.observe(vid); }
  else loadPoster();
}

/* ---------- QA readiness flag (unchanged behaviour) ---------- */
function markReady(){
  var imgs=[].slice.call(document.querySelectorAll('.s1 img'));
  var done=0,fin=false;
  function one(){ if(++done>=imgs.length) go(); }
  function go(){ if(fin)return; fin=true;
    var f=document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve();
    f.then(function(){requestAnimationFrame(function(){requestAnimationFrame(function(){document.body.id='screenshot-ready'})})});
  }
  imgs.forEach(function(i){ if(i.complete&&i.naturalWidth>0) one(); else { i.addEventListener('load',one); i.addEventListener('error',one);} });
  setTimeout(go, shot?8000:4000);
  if(!imgs.length) go();
}

/* ---------- static scenes 2-4: load each flat picture only when it is about 0.75 screen away ---------- */
(function(){
  var pics=[].slice.call(document.querySelectorAll('.flat-pic'));
  function hydrate(pic){
    if(pic.__h) return; pic.__h=true;
    pic.querySelectorAll('source[data-srcset]').forEach(function(so){ so.srcset=so.dataset.srcset; });
    var img=pic.querySelector('img'); if(img&&img.dataset.src) img.src=img.dataset.src;
  }
  if(!pics.length) return;
  if(!('IntersectionObserver' in window)){ pics.forEach(hydrate); return; }
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ hydrate(e.target); io.unobserve(e.target); } }); },{rootMargin:'75% 0px 75% 0px'});
  // start watching only after the cover has loaded, so the flat scenes never compete with the first paint
  function start(){ pics.forEach(function(p){ io.observe(p); }); }
  if(document.readyState==='complete') setTimeout(start,0);
  else window.addEventListener('load',function(){ setTimeout(start,0); },{once:true});
})();

if(reduce||!story){
  root.classList.add('static');
  markReady(); return;
}
root.classList.add('live');
// lite = smaller movement on phones / low-power devices
var lite=smallMQ.matches||lowPower||saveData;
if(lite) root.classList.add('lite');

var s1=stage.querySelector('.scene.s1');
var bg=s1.querySelector('.L.bg'), mid=s1.querySelector('.L.mid'), near=s1.querySelector('.L.near');
var cover=s1.querySelector('.cover-copy'), chip=s1.querySelector('.chip');
if(near) near.style.transformOrigin='0% 0%';
// cover near-lens palm: [x, y] in % of frame, mobile keeps it off the left edge away from the title
function nearF(u,m){return [-(m?16:9)-5*u, -7-14*u]}

/* geometry cached on resize only: no layout reads while scrolling */
var storyTop=0, span=1, topH=0;
function measure(){
  var y=window.scrollY||window.pageYOffset;
  storyTop=story.getBoundingClientRect().top+y;
  span=Math.max(1,story.offsetHeight-stage.offsetHeight); // sticky travel of the cover
  topH=topbar?topbar.offsetHeight:0;
}
var last={};
function set(el,prop,val,key){ if(!el) return; if(last[key]!==val){ last[key]=val; el.style[prop]=val; } }

function render(){
  var y=window.scrollY||window.pageYOffset;
  var u=clamp((y-storyTop)/span);          // 0..1 while the cover is held
  var past=y-storyTop>span+2;              // cover has scrolled away: stop doing work
  if(topbar){
    var atCover=y-storyTop<span-topH && u<.02;
    var onCover=y-storyTop<span-topH;
    if(last.atCover!==atCover){last.atCover=atCover; topbar.classList.toggle('at-cover',atCover);}
    if(last.onCover!==onCover){last.onCover=onCover; topbar.classList.toggle('on-photo',onCover);}
  }
  if(past){
    if(!last.wcOff){last.wcOff=true; s1.classList.remove('wc');}
    return;
  }
  if(last.wcOff!==false){last.wcOff=false; s1.classList.add('wc');}
  var d=lite?0.5:1;
  set(bg,'transform','translate3d(0,'+((1.5-3*u)*d).toFixed(2)+'%,0) scale('+(1.03-.015*u*d).toFixed(4)+')','bg');
  set(mid,'transform','translate3d(0,'+((1-u)*8*d).toFixed(2)+'%,0)','mid');
  if(near){
    var mob=smallMQ.matches;
    var v=nearF(u,mob);
    var px=v[0]-(portraitMQ.matches?18:0); // portrait art: palm reaches further in, tuck it further left of the title
    set(near,'transform','translate3d('+px.toFixed(2)+'%,'+v[1].toFixed(2)+'%,0)','near');
  }
  if(cover){ var c=clamp((u-.12)/.6); set(cover,'opacity',(1-c).toFixed(3),'cop'); set(cover,'transform','translate3d(0,'+(-c*14).toFixed(2)+'%,0)','ctr'); }
  if(chip){ set(chip,'opacity',(1-clamp(u/.25)).toFixed(3),'chip'); }
}

var ticking=false;
function req(){ if(!ticking){ticking=true;requestAnimationFrame(function(){ticking=false;render()})} }
window.addEventListener('scroll',req,{passive:true});
var rT;
window.addEventListener('resize',function(){ clearTimeout(rT); rT=setTimeout(function(){ measure(); lite=smallMQ.matches||lowPower||saveData; root.classList.toggle('lite',lite); last={}; render(); },120); },{passive:true});

measure();
render(); markReady();
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){ measure(); render(); });
})();
