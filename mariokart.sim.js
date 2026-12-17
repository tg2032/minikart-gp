// mariokart.html の回帰テスト: DOM/canvasを疑似化し、乱数固定で1レースを最後まで走らせる。
// 使い方: node mariokart.sim.js [mariokart.html]   例外が出れば終了コード1、結果を1行のJSONで出力
const fs=require('fs');
const mk=()=>{const f=function(){return p;};const p=new Proxy(f,{get(t,k){if(k===Symbol.toPrimitive)return()=>0;if(k==='length')return 0;if(k==='width'||k==='height')return 308;if(k==='textContent'||k==='innerHTML')return t[k]||'';if(k==='style')return t._s||(t._s={});if(k==='classList')return{add(){},remove(){},toggle(){}};if(k==='getBoundingClientRect')return()=>({left:0,top:0,width:150,height:70,right:150});if(k==='createLinearGradient')return()=>({addColorStop(){}});if(k==='getContext')return()=>mk();if(k==='forEach')return()=>{};return t[k]!==undefined?t[k]:p;},set(t,k,v){t[k]=v;return true;},apply(){return p;}});return p;};
const els={};
global.document={getElementById:id=>els[id]||(els[id]=mk()),createElement:()=>mk(),querySelector:()=>mk(),addEventListener(){},body:{classList:{add(){}}},hidden:false};
const ls={};if(process.env.PREBEST)ls.mk_best=process.env.PREBEST; /* PREBEST: 事前ベスト(秒) */global.localStorage={getItem:k=>ls[k]||null,setItem:(k,v)=>{ls[k]=v;}};
const listeners={};
global.window=global;global.innerWidth=800;global.innerHeight=600;global.devicePixelRatio=1;
global.addEventListener=(t,fn)=>{(listeners[t]=listeners[t]||[]).push(fn);};
global.CanvasRenderingContext2D=function(){};global.CanvasRenderingContext2D.prototype.roundRect=function(){};
global.navigator={vibrate(){}};
let now=0;global.performance={now:()=>now};
let cb=null;global.requestAnimationFrame=f=>{cb=f;};
global.AudioContext=undefined;global.webkitAudioContext=undefined;
let _s=+(process.env.SEED||12345);Math.random=()=>{_s=(_s*1664525+1013904223)%4294967296;return _s/4294967296;};
const errs=[];console.error=(...a)=>errs.push(a.map(String).join(' '));
// 一度だけ使うsetTimeoutは即時スキップ
global.setTimeout=(f,ms)=>0;
(0,eval)((()=>{const h=fs.readFileSync(process.argv[2]||'mariokart.html','utf8');return h.slice(h.indexOf('<script>')+8,h.lastIndexOf('</script>'));})());
const key=(t,code)=>(listeners[t]||[]).forEach(fn=>fn({code,preventDefault(){},repeat:false}));
const frame=()=>{now+=16.7;const f=cb;cb=null;f(now);};
// スタート(Rキー)
key('keydown','KeyR');
const cov={skid:0,offroad:0,dust:0};let frames=0;const hud=()=>els.big.textContent;
for(;frames<60*400;frames++){
  // 簡易運転: 走行中は時々左右+ドリフトキーを押す
  const ph=Math.floor(frames/45)%6;
  key('keyup','ArrowLeft');key('keyup','ArrowRight');key('keyup','ShiftLeft');key('keyup','ArrowDown');
  if(ph===1)key('keydown','ArrowLeft');
  if(ph===3){key('keydown','ArrowRight');key('keydown','ShiftLeft');}
  if(frames%1200<30)key('keydown','ArrowDown'); // ブレーキ(ブレーキランプ)
  if(frames%900>=600&&frames%900<700){key('keydown','ArrowRight');} // 長押しでコース外へ(砂ぼこり)
  if(frames%300===0)key('keydown','Space');
  frame();
  const mk=window.__mk;if(mk){cov.skid=Math.max(cov.skid,mk.segs.filter(g=>g.skid!=null).length);cov.offroad=Math.max(cov.offroad,Math.abs(mk.P.x)>1.08?1:0);cov.dust=Math.max(cov.dust,mk.parts.filter(q=>q.c==='rgba(150,120,70,.8)').length);}
  if(errs.length>0)break;
  if(els.sub&&els.sub.style&&els.sub.style.display==='block')break;
}
// スリップストリーム: 再スタートして CPU を自機の真後ろ/真ん前に固定し、前にいる時だけ効くことを確認
const result={big:els.big.textContent,sub:(els.sub.innerHTML||'').slice(0,300),ls:{...ls}};
const draftWith=gap=>{const m=window.__mk;['ArrowLeft','ArrowRight','ShiftLeft','ArrowDown','Space'].forEach(c=>key('keyup',c));key('keydown','KeyR');
for(let i=0;i<60*12;i++){if(m.G.st==='race'){m.P.x=0;m.AI.forEach((a,n)=>{a.x=n?2:0;a.z=m.P.z+(n?-200*50:gap);});}frame();}return m.G.draft;};
const dFront=draftWith(200*4),dBack=draftWith(-200*4);
// 接触: 右隣に CPU を重ねると、自機は左へ弾かれて火花が出る
{const m=window.__mk;m.G.st='race';m.parts.length=0;m.P.x=0;m.P.speed=m.P.max;m.AI[0].x=0.2;m.AI[0].z=m.P.z;m.AI[0].speed=m.P.max;frame();
const sparks=m.parts.filter(q=>q.c==='#ffd24a').length;if(!(m.P.x<-0.05)||!sparks)errs.push('contact: x='+m.P.x+' sparks='+sparks);}
if(!(dFront>=0.6)||dBack!==0)errs.push('draft: front='+dFront+' back='+dBack);
if(!cov.skid||!cov.offroad||!cov.dust)errs.push('coverage: '+JSON.stringify(cov)); // 痕・コース外・砂ぼこりの経路を通ったか
console.log(JSON.stringify({frames,cov,errs:errs.slice(0,3),...result,savedKeys:Object.keys(result.ls)}));
process.exit(errs.length?1:0);
