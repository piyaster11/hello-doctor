/* Hello Doctor! layered parallax story (images: Nano Banana 3). Mobile-optimised pass. */
(function(){
var q=new URLSearchParams(location.search), root=document.documentElement;
var story=document.querySelector('.story'), stage=document.getElementById('stage'), topbar=document.getElementById('topbar');
var shot=q.has('screenshot');
var reduce=q.has('reducedMotion')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var scenes=[].slice.call(document.querySelectorAll('.stage>.scene'));
var conn=navigator.connection||{};
var saveData=!!conn.saveData;
var lowPower=(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.deviceMemory&&navigator.deviceMemory<=2);
var smallMQ=window.matchMedia('(max-width: 900px)');
var portraitMQ=window.matchMedia('(orientation: portrait) and (max-width: 900px)'); // portrait phones use the 9:16 outpainted art

function clamp(v){return v<0?0:v>1?1:v}
function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}

/* ---------- deferred layers (scenes 2-4) + video poster ---------- */
var deferred=[].slice.call(document.querySelectorAll('picture[data-defer]'));
function hydrate(pic){
  if(!pic.hasAttribute('data-defer')) return;
  pic.removeAttribute('data-defer');
  [].slice.call(pic.querySelectorAll('source[data-srcset]')).forEach(function(s){ s.srcset=s.getAttribute('data-srcset'); s.removeAttribute('data-srcset'); });
  var img=pic.querySelector('img[data-src]');
  if(img){ img.src=img.getAttribute('data-src'); img.removeAttribute('data-src'); }
}
function hydrateScene(i){ if(scenes[i]) [].slice.call(scenes[i].querySelectorAll('picture[data-defer]')).forEach(hydrate); }
function hydrateAll(withPoster){ deferred.forEach(hydrate); var v=document.getElementById('tour'); if(withPoster&&v&&v.dataset.poster&&!v.poster){v.poster=v.dataset.poster;} }
var idle=window.requestIdleCallback?function(f,t){requestIdleCallback(f,{timeout:t})}:function(f){setTimeout(f,200)};
// video poster: set it only when the video is near the viewport
var vid=document.getElementById('tour');
if(vid&&vid.dataset.poster){
  function loadPoster(){ if(vid.dataset.poster&&!vid.poster) vid.poster=vid.dataset.poster; if(vid.dataset.src&&!vid.getAttribute('src')) vid.src=vid.dataset.src; }
  vid.__load=loadPoster;
  if('IntersectionObserver' in window){ var io=new IntersectionObserver(function(es){ if(es.some(function(e){return e.isIntersecting})){ loadPoster(); io.disconnect(); } },{rootMargin:'400px 0px'}); io.observe(vid); }
  else loadPoster();
}
function afterLoad(f){ if(document.readyState==='complete') f(); else window.addEventListener('load',f,{once:true}); }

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

if(reduce||!story){
  root.classList.add('static');
  hydrateAll(); // stacked scenes are normal page content here
  markReady(); return;
}
root.classList.add('live');
// lite = smaller movement, near-lens layer moves with the midground, no clip-path, no blur
var lite=smallMQ.matches||lowPower||saveData;
if(lite) root.classList.add('lite');

var N=scenes.length, T=[[.20,.28],[.46,.54],[.72,.80]];
var near=[ // per scene: transform-origin and motion of the near-lens layer (percent of frame)
  {o:'0% 0%',   f:function(u,k,m){return [-(m?16:9)-5*u, -7-14*u-40*k]}},
  {o:'100% 0%', f:function(u,k){return [5*u, -14*u-40*k]}},
  {o:'100% 50%',f:function(u,k){return [5+8*u+30*k, (.5-u)*8]}},
  {o:'0% 100%', f:function(u,k){return [-5*u, (1-u)*12]}}
];
var S=scenes.map(function(el,i){
  var n=el.querySelector('.L.near'); if(n) n.style.transformOrigin=near[i].o;
  return {el:el, sc:el.querySelector('.L.bg'), mid:el.querySelector('.L.mid'), near:n,
    copy:el.querySelector('.copy'), cover:el.querySelector('.cover-copy'), chip:el.querySelector('.chip'),
    start:i?T[i-1][0]:0, end:i<N-1?T[i][1]:1,
    last:{vis:null,clip:null,slide:null,sc:null,mid:null,near:null,cover:null,chip:null,op:null}};
});
var fine=!lite&&window.matchMedia('(pointer: fine)').matches, mx=0,my=0,tx=0,ty=0;

/* geometry cached on resize only: no layout reads while scrolling */
var storyTop=0, storyH=0, vh=innerHeight, topH=0;
function measure(){
  var y=window.scrollY||window.pageYOffset;
  storyTop=story.getBoundingClientRect().top+y;
  storyH=story.offsetHeight;
  vh=innerHeight;
  topH=topbar?topbar.offsetHeight:0;
}
function set(el,prop,val,cache,key){ if(cache[key]!==val){ cache[key]=val; el.style[prop]=val; } }

var lastTop={cover:null,photo:null}, lastStage=null, hydratedUpTo=1;

function render(){
  var y=window.scrollY||window.pageYOffset;
  var span=storyH-vh;
  var p=clamp((y-storyTop)/(span>0?span:1));
  var bottom=storyTop+storyH-y;
  var mob=smallMQ.matches;
  for(var i=0;i<N;i++){
    var s=S[i], L=s.last;
    var a=i?T[i-1][0]:0, b=i?T[i-1][1]:0;
    var vis=(i===0? p<=s.end : (p>a));
    if(i===N-1 && bottom<0) vis=false; // story fully scrolled past: content below covers it
    set(s.el,'visibility',vis?'visible':'hidden',L,'vis');
    if(!vis){
      if(L.wc){L.wc=false; s.el.classList.remove('wc');}
      continue;
    }
    if(!L.wc){L.wc=true; s.el.classList.add('wc');}
    var u=clamp((p-s.start)/(s.end-s.start));
    var kOut=i<N-1?clamp((p-T[i][0])/(T[i][1]-T[i][0])):0;
    var kIn=i?clamp((p-a)/(b-a)):1;
    if(lite){
      // one-way slide up over the previous scene (transform only)
      var sl=i&&kIn<1?'translate3d(0,'+((1-ease(kIn))*100).toFixed(2)+'%,0)':'translate3d(0,0,0)';
      set(s.el,'transform',sl,L,'slide');
    }else{
      set(s.el,'clipPath',i&&kIn<1?'inset('+((1-ease(kIn))*100).toFixed(2)+'% 0 0 0)':'none',L,'clip');
    }
    var d=lite?0.5:1; // smaller depth movement on phones / low-power devices
    set(s.sc,'transform','translate3d('+(mx*-4)+'px,'+((1.5-3*u)*d).toFixed(2)+'%,0) scale('+(1.08-.03*u*d).toFixed(4)+')',L,'sc');
    var midT='translate3d('+(mx*-10)+'px,'+(((1-u)*8 - kOut*10)*d).toFixed(2)+'%,0)';
    if(s.mid) set(s.mid,'transform',midT,L,'mid');
    if(s.near){
      if(lite){
        if(i===0&&smallMQ.matches){ // cover: keep the palm fronds tucked off the left edge, away from the title (same as before)
          var v0=near[0].f(u,kOut,true);
          var px0=v0[0]-(portraitMQ.matches?18:0); // portrait art: palm reaches further in, tuck it further left of the title
          set(s.near,'transform','translate3d('+px0.toFixed(2)+'%,'+v0[1].toFixed(2)+'%,0)',L,'near');
        } else set(s.near,'transform',midT,L,'near'); // near layer rides with the midground: one less moving plane
      }
      else { var v=near[i].f(u,kOut,mob); set(s.near,'transform','translate3d(calc('+v[0].toFixed(2)+'% + '+(mx*-22)+'px),calc('+v[1].toFixed(2)+'% + '+(my*-10)+'px),0) scale(1.12)',L,'near'); }
    }
    if(s.cover){ var c=clamp((p-.025)/.12); set(s.cover,'opacity',(1-c).toFixed(3),L,'cover'); set(s.cover,'transform','translate3d(0,'+(-c*14).toFixed(2)+'%,0)',L,'coverT'); }
    if(s.chip){ set(s.chip,'opacity',(1-clamp((p-.01)/.05)).toFixed(3),L,'chip'); }
    if(s.copy){
      var cin=i?clamp((kIn-.55)/.45):1, cout=i<N-1?clamp(kOut/.35):0;
      var o=Math.min(cin,1-cout);
      var inner=clamp((u-.02)/.18); o=Math.min(o, i===N-1?Math.max(inner,cin):1);
      var os=o.toFixed(3);
      set(s.copy,'opacity',os,L,'op');
      set(s.copy,'visibility',o<.02?'hidden':'visible',L,'cvis');
      var base=(mob||s.copy.classList.contains('center'))?'translateX(-50%)':(s.copy.classList.contains('left')||s.copy.classList.contains('right'))?'translateY(-50%)':'';
      set(s.copy,'transform',base+' translate3d(0,'+((1-o)*24).toFixed(1)+'px,0)',L,'ct');
    }
    // load the next scene's layers when this one is on screen
    if(i>0 || p>0.005 || !lite) hydrateScene(i); // make sure the scene on screen is loaded
    if(i+1<N && (i>0 || p>0.005 || !lite)) hydrateScene(i+1); // phones: next scene loads once the user starts scrolling // phones: next scene loads once the user starts scrolling
  }
  if(topbar){
    var onStory=bottom>topH+6;
    var atCover=onStory && p<.02;
    if(lastTop.cover!==atCover){lastTop.cover=atCover; topbar.classList.toggle('at-cover',atCover);}
    if(lastTop.photo!==onStory){lastTop.photo=onStory; topbar.classList.toggle('on-photo',onStory);}
  }
  var sv=bottom<0?'hidden':'visible';
  if(lastStage!==sv){lastStage=sv; stage.style.visibility=sv;}
}

var ticking=false;
function req(){ if(!ticking){ticking=true;requestAnimationFrame(function(){ticking=false;render()})} }
var looping=false;
function loop(){ mx+=(tx-mx)*.06; my+=(ty-my)*.06; render(); if(Math.abs(tx-mx)>.002||Math.abs(ty-my)>.002) requestAnimationFrame(loop); else looping=false; }
if(fine) window.addEventListener('pointermove',function(e){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1; if(!looping){looping=true;requestAnimationFrame(loop)}},{passive:true});
window.addEventListener('scroll',req,{passive:true});
var rT;
window.addEventListener('resize',function(){ clearTimeout(rT); rT=setTimeout(function(){ measure(); lite=smallMQ.matches||lowPower||saveData; root.classList.toggle('lite',lite); S.forEach(function(s){s.last={vis:null};s.el.classList.remove('wc');}); lastTop={}; lastStage=null; render(); },120); },{passive:true});
if(smallMQ.addEventListener) smallMQ.addEventListener('change',function(){ measure(); render(); });

measure();
// QA hook: ?p=0..1 jumps to a story position
if(q.has('p')){ var pv=clamp(parseFloat(q.get('p'))||0); root.style.scrollBehavior='auto';
  window.scrollTo(0,storyTop + pv*(storyH-vh)); }
if(shot) hydrateAll(true);
render(); markReady();

// after first load: fetch the next scene soon, the rest when idle (never on save-data until needed)
if(!shot&&!saveData){
  afterLoad(function(){
    if(lite) return; // phones: later scenes load only when the user scrolls toward them (see render)
    setTimeout(function(){ hydrateScene(1); },200);
    idle(function(){ hydrateAll(); },3000); });
}
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){ measure(); render(); });
})();
