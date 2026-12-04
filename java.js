(() => {
'use strict';
const cv = document.getElementById('game'), ctx = cv.getContext('2d'), nameInput = document.getElementById('nameInput');
const W = 800, H = 520;
const C = {bg:'#14130f',panel:'#1d1b16',edge:'#3a352a',brass:'#c8a24a',cream:'#ece4d0',red:'#b5473a',green:'#5f9a6b',mute:'#8a8372',dark:'#0b0a08'};
const SERIF = 'Georgia, "Times New Roman", serif', MONO = '"Courier New", ui-monospace, monospace';
const MOVES = ['Rock','Paper','Scissors'];
const CHARS = [{name:'Masked'},{name:'Suit'},{name:'Wildcat'}];
const TIPS = ['Watch for patterns in CPU behaviour.','Boss rounds deal heavier damage.','Three wins in a row starts a combo.','Critical hits deal double damage.','The daily bonus resets every 24 hours.'];
const BETS = [5,10,20,50];
const ACH = {first:['First Blood','Win a round'],streak5:['On Fire','Reach a 5 win streak'],boss:['Boss Slayer','Win a boss round'],victory:['Victor','Defeat the CPU'],broke:['Bankrupt','Run out of coins']};
const TEXT = {
  about:['Objective: reduce the CPU health to 0 before it does the same to you. Each win deals damage; each loss costs health and coins.','Rules: Rock beats Scissors, Paper beats Rock, Scissors beats Paper.','Damage: normal win 20, boss round 30, critical hit x2.','Combo: three or more wins in a row deals x1.5 damage and pays double coins.','Boss rounds: every 5th round the CPU hits harder (25 damage). Run out of coins and the game ends.','Keys: 1, 2, 3 or R, P, S to play a move.'],
  history:['Origin: Rock Paper Scissors is traced to China during the Han Dynasty, roughly 2,000 years ago, as a hand game called shoushiling.','Japan: known as jan-ken, it spread widely there from about the 17th century.','West: it reached Europe and the US in the early 1900s and is now used worldwide to settle decisions.','Today: organised championships are held around the world.'],
  credits:['Game design: FELIX','Code: FELIX','Studio: NEFELINT GAMES','Built with HTML5 canvas, plain JavaScript and localStorage.','SlotRPS v2.0 · Arcade Edition','© 2026 FELIX NEFELINT GAMES. All rights reserved.']
};

// ---------- storage ----------
const store = {
  get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};
const def = {name:'',char:0,bet:5,best:0,games:0,wins:0,board:[],ach:[],daily:'',bonus:0,opts:{sound:true,music:true,boss:true,crit:true}};
const save = Object.assign({}, def, store.get('slotrps2', {}));
save.opts = Object.assign({}, def.opts, save.opts);
const persist = () => store.set('slotrps2', save);

// ---------- audio (generated in code: no files, no licences) ----------
let muted = false, ac = null, musicTimer = null, nextT = 0, step = 0;
const getAC = () => { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if(ac.state === 'suspended') ac.resume(); return ac; };
function tone(f,d,type='square',slide=0,vol=.06,delay=0){
  try{
    const a = getAC(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + Math.max(0,delay);
    o.type = type; o.frequency.setValueAtTime(f,t);
    if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t+d);
  }catch(e){}
}
const synth = {
  click: () => tone(520,.05,'square',0,.04),
  spin: () => { for(let i=0;i<8;i++) tone(260+i*35,.05,'square',0,.03,i*.1); },
  win: () => { [523,659,784,1047].forEach((f,i)=>{ tone(f,.18,'triangle',0,.1,i*.09); tone(f*2,.1,'square',0,.02,i*.09); }); tone(1047,.4,'triangle',0,.08,.38); },
  lose: () => { [392,349,311,262].forEach((f,i)=>tone(f,.28,'sawtooth',-30,.06,i*.16)); },
  tie: () => { tone(440,.1,'triangle',0,.08); tone(440,.1,'triangle',0,.08,.16); },
  crit: () => { tone(900,.15,'square',-500,.07); tone(1200,.1,'square',-600,.05,.08); },
  boss: () => { tone(110,.6,'sawtooth',0,.08); tone(116,.6,'sawtooth',0,.06); tone(220,.5,'square',220,.04,.1); tone(98,.5,'sawtooth',0,.08,.6); tone(104,.5,'sawtooth',0,.06,.6); },
  ach: () => { tone(880,.08,'triangle',0,.08); tone(1320,.18,'triangle',0,.08,.08); }
};
const sfx = k => { if(save.opts.sound && !muted && synth[k]) synth[k](); };
const PROG = [{b:55,a:[220,262,330,262]},{b:43.7,a:[175,220,262,220]},{b:65.4,a:[262,330,392,330]},{b:49,a:[196,247,294,247]}];
function musicTick(){
  if(!ac) return;
  while(nextT < ac.currentTime + .25){
    const ch = PROG[Math.floor(step/16)%4], i = step%16, d = nextT - ac.currentTime;
    if(i%4 === 0){ tone(ch.b,.24,'sawtooth',0,.045,d); tone(120,.12,'sine',-80,.11,d); }
    if(i%2 === 0) tone(ch.a[(i/2)%4],.12,'square',0,.016,d);
    if(i%4 === 2) tone(6500,.03,'square',0,.005,d);
    nextT += 60/130/4; step++;
  }
}
function syncMusic(){
  const on = S.scene === 'play' && save.opts.music && !muted && !document.hidden;
  if(on && !musicTimer){ try{ getAC(); nextT = ac.currentTime + .05; step = 0; musicTimer = setInterval(musicTick,80); }catch(e){} }
  if(!on && musicTimer){ clearInterval(musicTimer); musicTimer = null; }
}

// ---------- state ----------
const S = {scene:'loading',modal:null,loadStart:performance.now(),tip:TIPS[Math.floor(Math.random()*TIPS.length)],
  coins:100,round:1,hp:100,cpu:100,streak:0,pw:0,cw:0,bet:save.bet,busy:false,spinStart:0,pick:null,cpuPick:null,cpuChar:1,
  msg:'Choose your move',msgCol:C.cream,shake:0,flash:0,parts:[],toasts:[],over:null,hover:null,t:0,confirmReset:false};
let buttons = [];
const today = () => new Date().toDateString();
const dailyReady = () => save.daily !== today();

// ---------- helpers ----------
const rr = (x,y,w,h,r) => { ctx.beginPath(); ctx.roundRect(x,y,w,h,r); };
function text(s,x,y,size,col,align='left',font=SERIF,weight='bold'){
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s,x,y);
}
function wrap(s,x,y,maxW,lh,size,col){
  ctx.font = `${size}px ${MONO}`; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let line = '';
  for(const w of s.split(' ')){
    const t = line ? line + ' ' + w : w;
    if(ctx.measureText(t).width > maxW && line){ ctx.fillText(line,x,y); y += lh; line = w; } else line = t;
  }
  ctx.fillText(line,x,y); return y + lh;
}
function button(id,x,y,w,h,label,fn,o={}){
  buttons.push({id,x,y,w,h,fn});
  const hov = S.hover === id, on = o.active;
  rr(x,y,w,h,6); ctx.fillStyle = on ? C.brass : hov ? '#2a271f' : C.panel; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = on || hov ? C.brass : C.edge; ctx.stroke();
  if(label) text(label,x+w/2,y+h/2+1,o.size||16,on ? C.dark : C.cream,'center');
}
function icon(k,x,y,s,col,alpha=1){
  ctx.save(); ctx.translate(x,y); ctx.globalAlpha *= alpha; ctx.scale(s/100,s/100);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = C.dark; ctx.fillStyle = col;
  const part = p => { ctx.beginPath(); p(); ctx.fill(); ctx.stroke(); };
  const rect = (px,py,w,h,r) => () => ctx.roundRect(px,py,w,h,r);
  if(k === 0){ // fist
    [-21,-7,7,21].forEach((fx,i)=>part(()=>ctx.arc(fx,-4-(i%3===1?2:0),11,0,7)));
    part(rect(-30,-2,60,46,16));
    ctx.beginPath(); [-14,0,14].forEach(fx=>{ ctx.moveTo(fx,6); ctx.lineTo(fx,17); }); ctx.stroke();
    part(rect(-34,18,38,17,8.5));
  } else if(k === 1){ // open palm
    [[-27,34],[-13,44],[1,40],[15,32]].forEach(([fx,h])=>part(rect(fx,4-h,12,h,6)));
    part(rect(-27,0,54,46,15));
    ctx.save(); ctx.translate(-24,28); ctx.rotate(-.9); part(rect(-28,-7,30,14,7)); ctx.restore();
  } else if(k === 2){ // scissors
    ctx.save(); ctx.translate(-9,12); ctx.rotate(-.2); part(rect(-6,-52,12,58,6)); ctx.restore();
    ctx.save(); ctx.translate(9,12); ctx.rotate(.2); part(rect(-6,-52,12,58,6)); ctx.restore();
    part(rect(8,4,30,22,10)); part(rect(-28,8,56,38,14)); part(rect(-34,24,36,16,8));
  } else { ctx.font = `bold 80px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 0; ctx.fillText('?',0,0); }
  ctx.restore();
}
function avatar(i,x,y,s,sel){
  ctx.save(); rr(x,y,s,s,8); ctx.clip();
  ctx.fillStyle = ['#2a2c33','#2f2a22','#22302b'][i%3]; ctx.fillRect(x,y,s,s);
  ctx.translate(x,y); ctx.scale(s/100,s/100); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.strokeStyle = C.dark;
  const f = (col,p) => { ctx.fillStyle = col; ctx.beginPath(); p(); ctx.fill(); ctx.stroke(); };
  const eye = (ex,ey,col) => f(col,()=>ctx.ellipse(ex,ey,4,3,0,0,7));
  const SK = '#d9b48f';
  if(i === 0){ // masked
    f('#1c1d22',()=>ctx.ellipse(50,110,42,40,0,Math.PI,0));
    f('#1c1d22',()=>ctx.arc(50,46,32,0,7));
    f(SK,()=>ctx.ellipse(50,50,19,23,0,0,7));
    f(C.brass,()=>ctx.roundRect(29,40,42,14,5));
    eye(40,47,C.dark); eye(60,47,C.dark);
    f('#1c1d22',()=>{ctx.moveTo(40,64);ctx.lineTo(60,64);ctx.lineTo(56,70);ctx.lineTo(44,70);ctx.closePath();});
  } else if(i === 1){ // suit
    f('#2b2f3a',()=>ctx.ellipse(50,112,44,40,0,Math.PI,0));
    f(SK,()=>ctx.roundRect(44,64,12,16,3));
    f('#e8e4d8',()=>{ctx.moveTo(40,76);ctx.lineTo(60,76);ctx.lineTo(50,98);ctx.closePath();});
    f('#8c2f2a',()=>{ctx.moveTo(47,84);ctx.lineTo(53,84);ctx.lineTo(55,102);ctx.lineTo(50,107);ctx.lineTo(45,102);ctx.closePath();});
    f(SK,()=>ctx.ellipse(50,46,18,22,0,0,7));
    f('#2a1f17',()=>ctx.ellipse(50,38,19,14,0,Math.PI,0));
    eye(43,48,'#f2eee3'); eye(57,48,'#f2eee3');
    ctx.beginPath(); ctx.moveTo(44,59); ctx.lineTo(56,59); ctx.stroke();
  } else { // wildcat
    f('#c9782f',()=>{ctx.moveTo(24,34);ctx.lineTo(28,8);ctx.lineTo(46,24);ctx.closePath();});
    f('#c9782f',()=>{ctx.moveTo(76,34);ctx.lineTo(72,8);ctx.lineTo(54,24);ctx.closePath();});
    f('#c9782f',()=>ctx.ellipse(50,54,28,25,0,0,7));
    f('#efe0c6',()=>ctx.ellipse(50,64,13,10,0,0,7));
    eye(39,48,'#9bc46a'); eye(61,48,'#9bc46a');
    f('#d98a8a',()=>{ctx.moveTo(45,58);ctx.lineTo(55,58);ctx.lineTo(50,64);ctx.closePath();});
    ctx.strokeStyle = '#efe0c6'; ctx.beginPath();
    [[-1,0],[-1,5],[1,0],[1,5]].forEach(([d,o])=>{ctx.moveTo(50+d*12,64+o-2);ctx.lineTo(50+d*34,62+o*1.4);}); ctx.stroke();
    ctx.strokeStyle = C.dark; ctx.beginPath(); [43,50,57].forEach(px=>{ctx.moveTo(px,32);ctx.lineTo(px,40);}); ctx.stroke();
    f('#c9782f',()=>ctx.ellipse(50,112,40,36,0,Math.PI,0));
  }
  ctx.restore();
  rr(x,y,s,s,8); ctx.lineWidth = sel ? 4 : 2; ctx.strokeStyle = sel ? C.brass : C.edge; ctx.stroke();
}
function burst(x,y,col,n=24){ for(let i=0;i<n;i++){ const a = Math.random()*6.28, v = 1+Math.random()*4; S.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,l:1,col,s:2+Math.random()*3}); } }
function toast(s){ S.toasts.push({s,t:0}); sfx('ach'); }
function unlock(id){ if(save.ach.includes(id)) return; save.ach.push(id); persist(); toast('Unlocked: ' + ACH[id][0]); }

// ---------- game logic ----------
const isBoss = () => save.opts.boss && S.round % 5 === 0;
function newGame(){
  const start = 100 + save.bonus; save.bonus = 0; persist();
  let c; do { c = Math.floor(Math.random()*3); } while(c === save.char);
  Object.assign(S,{scene:'play',modal:null,coins:start,round:1,hp:100,cpu:100,streak:0,pw:0,cw:0,busy:false,pick:null,cpuPick:null,cpuChar:c,msg:'Choose your move',msgCol:C.cream,over:null,bet:Math.min(save.bet,start)});
  syncInput(); syncMusic();
}
function choose(i){
  if(S.busy || S.scene !== 'play' || S.modal) return;
  S.busy = true; S.pick = i; S.cpuPick = Math.floor(Math.random()*3); S.spinStart = S.t; S.msg = '...'; S.msgCol = C.mute; sfx('spin');
  setTimeout(resolve, 900);
}
function resolve(){
  if(S.scene !== 'play') { S.busy = false; return; }
  const p = S.pick, c = S.cpuPick, boss = isBoss();
  const res = p === c ? 0 : ((p-c+3)%3 === 1 ? 1 : -1);
  const crit = save.opts.crit && res !== 0 && Math.random() < .1;
  if(res === 1){
    S.streak++; S.pw++;
    const combo = S.streak >= 3 ? 1.5 : 1;
    S.cpu = Math.max(0, S.cpu - (boss?30:20)*combo*(crit?2:1));
    S.coins += S.bet * (S.streak >= 3 ? 2 : 1);
    S.msg = `${MOVES[p]} beats ${MOVES[c]}${crit?' · CRITICAL':''}${combo>1?' · COMBO x1.5':''}`; S.msgCol = C.green;
    sfx('win'); if(crit) synth.crit(); burst(590,220,C.brass);
    unlock('first'); if(S.streak >= 5) unlock('streak5'); if(boss) unlock('boss');
  } else if(res === -1){
    S.streak = 0; S.cw++;
    S.hp = Math.max(0, S.hp - (boss?25:15)*(crit?2:1)); S.coins -= S.bet; S.shake = 14;
    S.msg = `${MOVES[c]} beats ${MOVES[p]}${crit?' · CRITICAL':''}`; S.msgCol = C.red;
    sfx('lose'); if(crit) synth.crit(); burst(210,220,C.red);
  } else { S.streak = 0; S.msg = `Tie · both chose ${MOVES[p]}`; S.msgCol = C.cream; sfx('tie'); }
  S.coins = Math.max(0,S.coins); S.busy = false;
  if(S.cpu <= 0 || S.hp <= 0 || S.coins <= 0) endGame(S.cpu <= 0 && S.hp > 0 && S.coins > 0);
  else {
    S.round++; S.bet = Math.min(S.bet, S.coins);
    if(isBoss()){ S.flash = 1; sfx('boss'); setTimeout(()=>{ if(S.scene==='play' && !S.busy && isBoss()){ S.msg = 'BOSS ROUND · heavier damage'; S.msgCol = C.red; } },700); }
  }
}
function endGame(won){
  const score = S.pw*10 + S.coins + (won?50:0);
  save.games++; if(won){ save.wins++; unlock('victory'); }
  if(S.coins <= 0) unlock('broke');
  save.best = Math.max(save.best,score);
  save.board.push({name:save.name||'Player',score,won,round:S.round});
  save.board.sort((a,b)=>b.score-a.score); save.board = save.board.slice(0,10);
  persist();
  S.over = {won,score,reason: won ? 'CPU defeated' : S.coins <= 0 ? 'Out of coins' : 'Out of health'};
  S.scene = 'over'; won ? sfx('win') : sfx('lose'); syncMusic();
}
function claimDaily(){ if(!dailyReady()) return; save.daily = today(); save.bonus += 50; persist(); toast('Daily bonus: +50 starting coins'); }
function openModal(m){ S.modal = m; S.confirmReset = false; syncInput(); sfx('click'); }
function closeModal(){ S.modal = null; S.confirmReset = false; syncInput(); sfx('click'); }
function resetData(){
  if(!S.confirmReset){ S.confirmReset = true; return; }
  try{ localStorage.removeItem('slotrps2'); }catch(e){}
  Object.assign(save, JSON.parse(JSON.stringify(def))); nameInput.value = ''; S.bet = 5; S.confirmReset = false; S.modal = null; persist(); syncInput(); toast('All data reset');
}

// ---------- drawing ----------
function backdrop(){
  ctx.fillStyle = C.bg; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle = 'rgba(200,162,74,.045)'; ctx.lineWidth = 1;
  for(let i=-H;i<W;i+=14){ ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i+H,H); ctx.stroke(); }
  const g = ctx.createRadialGradient(W/2,H/2,150,W/2,H/2,520); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.65)');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle = C.brass; ctx.lineWidth = 3; rr(10,10,W-20,H-20,10); ctx.stroke();
  ctx.strokeStyle = C.edge; ctx.lineWidth = 1; rr(18,18,W-36,H-36,6); ctx.stroke();
}
function bar(x,y,w,v,col,label,right){
  rr(x,y,w,16,3); ctx.fillStyle = C.dark; ctx.fill(); ctx.strokeStyle = C.edge; ctx.lineWidth = 2; ctx.stroke();
  const fw = Math.max(0,(w-4)*v/100);
  if(fw > 0){ ctx.fillStyle = col; ctx.fillRect(right ? x+2+(w-4-fw) : x+2, y+2, fw, 12); }
  text(label,right?x+w:x,y-12,13,C.mute,right?'right':'left',MONO);
  text(Math.ceil(v)+'',right?x:x+w,y-12,13,C.cream,right?'left':'right',MONO);
}
function reel(x,y,w,h,idx,spinning,label){
  rr(x,y,w,h,8); ctx.fillStyle = C.dark; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.brass; ctx.stroke();
  ctx.save(); rr(x+4,y+4,w-8,h-8,5); ctx.clip();
  if(spinning){
    const step = h*.8, pos = (S.t*9)%step, base = Math.floor(S.t*9/step);
    for(let i=-1;i<=2;i++) icon((base+i+30)%3,x+w/2,y+i*step+pos-step*.3,80,C.cream,.4);
  } else icon(idx == null ? 3 : idx,x+w/2,y+h/2,100,idx == null ? C.mute : C.cream);
  ctx.restore();
  text(label,x+w/2,y+h+18,13,C.mute,'center',MONO);
}
function drawLoading(){
  const p = Math.min(1,(performance.now()-S.loadStart)/2400);
  text('NEFELINT GAMES',W/2,190,40,C.brass,'center');
  text('PRESENTS',W/2,226,12,C.mute,'center',MONO);
  rr(250,270,300,14,3); ctx.fillStyle = C.dark; ctx.fill(); ctx.strokeStyle = C.edge; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = C.brass; ctx.fillRect(252,272,296*p,10);
  text(S.tip,W/2,316,13,C.mute,'center',MONO);
  if(p >= 1){ S.scene = 'menu'; syncInput(); }
}
function drawMenu(){
  text('SLOTRPS',W/2,58,56,C.brass,'center');
  text('ROCK · PAPER · SCISSORS — ARCADE EDITION',W/2,98,12,C.mute,'center',MONO);
  text(`BEST ${save.best}`,40,44,13,C.mute,'left',MONO);
  CHARS.forEach((c,i)=>{
    const x = 250 + i*105, y = 168;
    buttons.push({id:'ch'+i,x,y,w:90,h:90,fn:()=>{save.char=i;persist();sfx('click')}});
    avatar(i,x,y,90,save.char===i); text(c.name.toUpperCase(),x+45,y+104,11,save.char===i?C.brass:C.mute,'center',MONO);
  });
  text('CHOOSE CHARACTER',W/2,158,11,C.mute,'center',MONO);
  text('BET',W/2-170,296,13,C.mute,'left',MONO);
  BETS.forEach((b,i)=>button('mb'+b,W/2-130+i*75,282,66,28,b+'',()=>{S.bet=b;save.bet=b;persist();sfx('click')},{active:S.bet===b,size:14}));
  button('play',W/2-110,326,220,48,'PLAY',()=>{sfx('click');newGame()},{active:true,size:22});
  const nav = [['ABOUT','about'],['HISTORY','history'],['LEADERBOARD','board'],['ACHIEVEMENTS','ach'],['SETTINGS','settings'],['CREDITS','credits']];
  nav.forEach(([l,m],i)=>button('n'+m,W/2-255+(i%3)*175,388+Math.floor(i/3)*40,165,32,l,()=>openModal(m),{size:13}));
  if(dailyReady()) button('daily',W/2-110,472,220,26,'CLAIM DAILY BONUS +50',claimDaily,{size:12});
  else text(save.bonus ? `BONUS READY: +${save.bonus} COINS NEXT GAME` : 'DAILY BONUS CLAIMED',W/2,485,11,C.mute,'center',MONO);
}
function drawPlay(){
  text('SLOTRPS',34,40,22,C.brass,'left');
  text(`ROUND ${S.round}`,W-34,34,14,C.mute,'right',MONO);
  text(`COINS ${S.coins}`,W-34,54,18,C.cream,'right',MONO);
  avatar(save.char,40,78,44,false); avatar(S.cpuChar,716,78,44,false);
  bar(92,100,248,S.hp,C.green,(save.name||'PLAYER').toUpperCase(),false);
  bar(460,100,248,S.cpu,isBoss()?C.red:C.brass,isBoss()?'CPU · BOSS':'CPU',true);
  const sh = S.shake > 0 ? (Math.random()-.5)*S.shake : 0;
  ctx.save(); ctx.translate(sh,0);
  reel(120,145,200,175,S.pick,S.busy,'YOU'); reel(480,145,200,175,S.cpuPick,S.busy,'CPU');
  ctx.restore();
  text('VS',W/2,225,28,C.brass,'center');
  text(`STREAK ${S.streak}${S.streak>=3?' · COMBO x1.5':''}`,W/2,268,12,S.streak>=3?C.brass:C.mute,'center',MONO);
  text(S.msg,W/2,358,20,S.msgCol,'center');
  MOVES.forEach((m,i)=>{
    const x = 125+i*200, y = 388, w = 150, h = 68;
    button('mv'+i,x,y,w,h,'',()=>{sfx('click');choose(i)});
    icon(i,x+34,y+h/2,40,C.cream);
    text(m.toUpperCase(),x+62,y+h/2-6,15,C.cream,'left'); text('KEY '+(i+1),x+62,y+h/2+14,11,C.mute,'left',MONO);
  });
  text('BET',30,404,12,C.mute,'left',MONO);
  BETS.forEach((b,i)=>{
    const bx = 30, by = 412+i*24;
    if(b > S.coins && S.bet !== b){ rr(bx,by,70,20,5); ctx.fillStyle = '#17150f'; ctx.fill(); text(b+'',bx+35,by+11,12,'#4a4538','center',MONO); return; }
    button('bet'+b,bx,by,70,20,b+'',()=>{ if(!S.busy){ S.bet = b; save.bet = b; persist(); sfx('click'); } },{active:S.bet===b,size:12});
  });
  button('mute',W-212,H-58,80,30,muted?'MUTED':'SOUND',()=>{muted=!muted;syncMusic();if(!muted)sfx('click')},{size:12});
  button('menu',W-120,H-58,90,30,'MENU',()=>{S.scene='menu';S.busy=false;syncInput();syncMusic();sfx('click')},{size:13});
  if(S.flash > 0){ ctx.fillStyle = `rgba(181,71,58,${S.flash*.25})`; ctx.fillRect(0,0,W,H); }
}
function drawOver(){
  drawPlay(); ctx.fillStyle = 'rgba(8,7,5,.82)'; ctx.fillRect(0,0,W,H); buttons = [];
  const o = S.over;
  rr(220,70,360,380,10); ctx.fillStyle = C.panel; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = o.won ? C.brass : C.red; ctx.stroke();
  text(o.won?'VICTORY':'GAME OVER',W/2,115,38,o.won?C.brass:C.red,'center');
  text(o.reason,W/2,150,13,C.mute,'center',MONO);
  text(`SCORE ${o.score}`,W/2,185,24,C.cream,'center',MONO);
  text(`BEST ${save.best}`,W/2,210,13,C.mute,'center',MONO);
  text('TOP 5',W/2,242,12,C.brass,'center',MONO);
  const mine = save.board.findIndex(b => b.score === o.score);
  save.board.slice(0,5).forEach((e,i)=>text(`${i+1}. ${e.name.slice(0,10).padEnd(10,' ')} ${String(e.score).padStart(4,' ')} ${e.won?'WIN ':'LOSS'}`,W/2,266+i*22,13,i===mine?C.brass:C.cream,'center',MONO));
  button('again',240,392,150,40,'PLAY AGAIN',()=>{sfx('click');newGame()},{active:true,size:15});
  button('menu2',410,392,150,40,'MENU',()=>{S.scene='menu';syncInput();sfx('click')},{size:15});
}
function drawModal(){
  ctx.fillStyle = 'rgba(8,7,5,.86)'; ctx.fillRect(0,0,W,H); buttons = [];
  rr(100,50,600,420,10); ctx.fillStyle = C.panel; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.brass; ctx.stroke();
  const titles = {about:'HOW TO PLAY',history:'HISTORY',board:'LEADERBOARD',ach:'ACHIEVEMENTS',settings:'SETTINGS',credits:'CREDITS'};
  text(titles[S.modal],W/2,92,26,C.brass,'center');
  const m = S.modal;
  if(TEXT[m]){ let y = 140; TEXT[m].forEach(p => { y = wrap(p,130,y,540,20,13,C.cream) + 8; }); }
  else if(m === 'board'){
    text('RANK   NAME           SCORE   RESULT',130,136,12,C.mute,'left',MONO);
    if(!save.board.length) text('No games played yet.',W/2,200,14,C.mute,'center',MONO);
    save.board.forEach((e,i)=>text(`${String(i+1).padStart(2,' ')}     ${e.name.slice(0,12).padEnd(12,' ')}   ${String(e.score).padStart(5,' ')}   ${e.won?'WIN':'LOSS'}`,130,164+i*26,14,i===0?C.brass:C.cream,'left',MONO));
  } else if(m === 'ach'){
    Object.entries(ACH).forEach(([id,[n,d]],i)=>{
      const got = save.ach.includes(id), y = 130+i*58;
      rr(130,y,540,48,6); ctx.fillStyle = C.dark; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = got ? C.brass : C.edge; ctx.stroke();
      text(n,150,y+17,16,got?C.cream:'#5a5547','left'); text(d,150,y+35,12,got?C.mute:'#4a4538','left',MONO);
      text(got?'UNLOCKED':'LOCKED',650,y+24,12,got?C.brass:'#4a4538','right',MONO);
    });
  } else if(m === 'settings'){
    [['sound','SOUND EFFECTS'],['music','BACKGROUND MUSIC'],['boss','BOSS ROUNDS EVERY 5'],['crit','CRITICAL HITS 10%']].forEach(([k,l],i)=>
      button('s'+k,200,130+i*52,400,40,`${l}: ${save.opts[k]?'ON':'OFF'}`,()=>{save.opts[k]=!save.opts[k];persist();syncMusic();sfx('click')},{size:14}));
    button('reset',200,350,400,40,S.confirmReset?'TAP AGAIN TO ERASE ALL DATA':'RESET ALL DATA',resetData,{size:14,active:S.confirmReset});
  }
  button('close',W/2-60,418,120,34,'CLOSE',closeModal,{size:14,active:true});
}
function syncInput(){
  const show = S.scene === 'menu' && !S.modal;
  nameInput.style.display = show ? 'block' : 'none';
  if(show && document.activeElement !== nameInput) nameInput.value = save.name;
}
function layoutInput(){
  const k = cv.clientWidth / W;
  Object.assign(nameInput.style,{left:(W/2-110)/W*100+'%',top:(116)/H*100+'%',width:220/W*100+'%',height:30*k+'px',fontSize:14*k+'px'});
}
nameInput.addEventListener('input',()=>{ save.name = nameInput.value.trim().slice(0,12); persist(); });
nameInput.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Enter') nameInput.blur(); });

// ---------- loop ----------
function frame(ts){
  S.t = ts/16.67; buttons = [];
  backdrop();
  if(S.scene === 'loading') drawLoading();
  else if(S.scene === 'menu') drawMenu();
  else if(S.scene === 'play') drawPlay();
  else drawOver();
  if(S.modal) drawModal();
  S.parts = S.parts.filter(p => p.l > 0);
  S.parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .12; p.l -= .02; ctx.globalAlpha = Math.max(0,p.l); ctx.fillStyle = p.col; ctx.fillRect(p.x,p.y,p.s,p.s); });
  ctx.globalAlpha = 1;
  if(S.shake > 0) S.shake -= .8; if(S.flash > 0) S.flash -= .03;
  S.toasts = S.toasts.filter(t => t.t < 150);
  S.toasts.forEach((t,i)=>{
    t.t++; const a = Math.min(1,t.t/10,(150-t.t)/20), y = 24+i*40;
    ctx.globalAlpha = Math.max(0,a); rr(W/2-150,y,300,32,6); ctx.fillStyle = C.dark; ctx.fill(); ctx.strokeStyle = C.brass; ctx.lineWidth = 2; ctx.stroke();
    text(t.s,W/2,y+17,13,C.brass,'center',MONO); ctx.globalAlpha = 1;
  });
  requestAnimationFrame(frame);
}

// ---------- input ----------
const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]; };
const hit = (x,y) => { for(let i=buttons.length-1;i>=0;i--){ const b = buttons[i]; if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h) return b; } return null; };
cv.addEventListener('pointermove',e=>{ const [x,y] = pos(e), b = hit(x,y); S.hover = b ? b.id : null; cv.style.cursor = b ? 'pointer' : 'default'; });
cv.addEventListener('pointerdown',e=>{ const [x,y] = pos(e), b = hit(x,y); cv.focus(); if(b) b.fn(); });
window.addEventListener('keydown',e=>{
  if(S.modal){ if(e.key === 'Escape') closeModal(); return; }
  if(S.scene === 'play'){
    const i = ['1','2','3'].indexOf(e.key); if(i > -1) choose(i);
    const k = {r:0,p:1,s:2}[e.key.toLowerCase()]; if(k != null) choose(k);
  } else if(S.scene === 'over' && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); newGame(); }
  else if(S.scene === 'menu' && e.key === 'Enter'){ newGame(); }
});
document.addEventListener('visibilitychange',()=>{ syncMusic(); });

function fit(){
  const d = Math.min(window.devicePixelRatio||1,2), w = cv.clientWidth || W;
  cv.width = Math.round(w*d); cv.height = Math.round(w*d*H/W);
  ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0); layoutInput();
}
window.addEventListener('resize',fit); fit(); syncInput();
requestAnimationFrame(frame);
})();
