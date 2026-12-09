/* Hello Doctor! layered parallax story (images: Nano Banana 3) */
(function(){
var q=new URLSearchParams(location.search), root=document.documentElement;
var story=document.querySelector('.story'), stage=document.getElementById('stage'), topbar=document.getElementById('topbar');
var loader=document.getElementById('stage-loader');
var shot=q.has('screenshot');
var reduce=q.has('reducedMotion')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var scenes=[].slice.call(document.querySelectorAll('.scene'));
function clamp(v){return v<0?0:v>1?1:v}
function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function markReady(){
  var imgs=[].slice.call(document.querySelectorAll('.s1 img'));
  var done=0,fin=false;
  function one(){ if(++done>=imgs.length) go(); }
  function go(){ if(fin)return; fin=true; if(loader)loader.classList.add('gone');
    var f=document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve();
    f.then(function(){requestAnimationFrame(function(){requestAnimationFrame(function(){document.body.id='screenshot-ready'})})});
    // warm-decode the other scenes
    [].slice.call(document.querySelectorAll('.stage>.scene:not(.s1) img')).forEach(function(i){ if(i.decode) i.decode().catch(function(){}); });
  }
  imgs.forEach(function(i){ if(i.complete&&i.naturalWidth>0) one(); else { i.addEventListener('load',one); i.addEventListener('error',one);} });
  setTimeout(go, shot?8000:4000);
  if(!imgs.length) go();
}
if(reduce||!story){ root.classList.add('static'); markReady(); return; }
root.classList.add('live');
if(shot&&loader) loader.style.display='none';

var N=scenes.length, T=[[.20,.28],[.46,.54],[.72,.80]];
var near=[ // per scene: transform-origin and motion of the near-lens layer (percent of frame)
  {o:'0% 0%',   f:function(u,k){return [-(innerWidth<900?16:9)-5*u, -7-14*u-40*k]}},
  {o:'100% 0%', f:function(u,k){return [5*u, -14*u-40*k]}},
  {o:'100% 50%',f:function(u,k){return [5+8*u+30*k, (.5-u)*8]}},
  {o:'0% 100%', f:function(u,k){return [-5*u, (1-u)*12]}}
];
var S=scenes.map(function(el,i){
  var n=el.querySelector('.L.near'); if(n) n.style.transformOrigin=near[i].o;
  return {el:el, sc:el.querySelector('.L.bg'), mid:el.querySelector('.L.mid'), near:n,
    copy:el.querySelector('.copy'), cover:el.querySelector('.cover-copy'), chip:el.querySelector('.chip'),
    start:i?T[i-1][0]:0, end:i<N-1?T[i][1]:1};
});
var fine=window.matchMedia('(pointer: fine)').matches, mx=0,my=0,tx=0,ty=0;
if(fine) window.addEventListener('pointermove',function(e){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1},{passive:true});

function progress(){
  var r=story.getBoundingClientRect(), h=r.height-innerHeight;
  return {p:clamp(-r.top/h), r:r};
}
function render(){
  var pr=progress(), p=pr.p;
  S.forEach(function(s,i){
    var a=i?T[i-1][0]:0, b=i?T[i-1][1]:0;
    var vis=(i===0? p<=s.end : (p>a && p<=s.end+ (i===N-1?1:0)));
    s.el.style.visibility=vis?'visible':'hidden';
    if(!vis){ return; }
    var u=clamp((p-s.start)/(s.end-s.start));
    var kOut=i<N-1?clamp((p-T[i][0])/(T[i][1]-T[i][0])):0;
    var kIn=i?clamp((p-a)/(b-a)):1;
    // incoming wipe: reveal from the bottom up, both plates stay opaque
    s.el.style.clipPath = i&&kIn<1 ? 'inset('+((1-ease(kIn))*100).toFixed(2)+'% 0 0 0)' : 'none';
    s.el.style.zIndex=i+1;
    s.sc.style.transform='translate3d('+(mx*-4)+'px,'+(1.5-3*u).toFixed(2)+'%,0) scale('+(1.08-.03*u).toFixed(4)+')';
    if(s.mid) s.mid.style.transform='translate3d('+(mx*-10)+'px,'+((1-u)*8 - kOut*10).toFixed(2)+'%,0)';
    if(s.near){ var v=near[i].f(u,kOut); s.near.style.transform='translate3d(calc('+v[0].toFixed(2)+'% + '+(mx*-22)+'px),calc('+v[1].toFixed(2)+'% + '+(my*-10)+'px),0) scale(1.12)'; }
    if(s.cover){ var c=clamp((p-.025)/.12); s.cover.style.opacity=(1-c).toFixed(3); s.cover.style.transform='translate3d(0,'+(-c*14).toFixed(2)+'%,0)'; }
    if(s.chip){ s.chip.style.opacity=(1-clamp((p-.01)/.05)).toFixed(3); }
    if(s.copy){
      var cin=i?clamp((kIn-.55)/.45):1, cout=i<N-1?clamp(kOut/.35):0;
      var o=Math.min(cin,1-cout);
      var inner=clamp((u-.02)/.18); o=Math.min(o, i===N-1?Math.max(inner,cin):1);
      s.copy.style.opacity=o.toFixed(3);
      s.copy.style.visibility=o<.02?'hidden':'visible';
      s.copy.style.translate='0 '+((1-o)*24).toFixed(1)+'px';
    }
  });
  // header: hidden on the cover, transparent over photos, solid after the story
  if(topbar){
    var onStory=pr.r.bottom>80;
    topbar.classList.toggle('at-cover', onStory && p<.02);
    topbar.classList.toggle('on-photo', onStory);
  }
  stage.style.visibility = pr.r.bottom<0 ? 'hidden':'visible';
}
var ticking=false;
function req(){ if(!ticking){ticking=true;requestAnimationFrame(function(){ticking=false;render()})} }
function loop(){ mx+= (tx-mx)*.06; my+=(ty-my)*.06; render(); if(Math.abs(tx-mx)>.002||Math.abs(ty-my)>.002) requestAnimationFrame(loop); else looping=false; }
var looping=false;
if(fine) window.addEventListener('pointermove',function(){ if(!looping){looping=true;requestAnimationFrame(loop)} },{passive:true});
window.addEventListener('scroll',req,{passive:true});
window.addEventListener('resize',req);
// QA hook: ?p=0..1 jumps to a story position
if(q.has('p')){ var pv=clamp(parseFloat(q.get('p'))||0); root.style.scrollBehavior='auto';
  var y=story.offsetTop + pv*(story.offsetHeight-innerHeight); window.scrollTo(0,y); }
render(); markReady();
})();
