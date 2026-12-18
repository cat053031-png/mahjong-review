const idx=t=>t>50?(t-51)*9+4:(Math.floor(t/10)-1)*9+t%10-1;
const memo=new Map();
function suit(c,honor){const key=(honor?'z':'')+c.join('');let r=memo.get(key);if(r)return r;
 const set=new Set();const a=c.slice();
 (function f(i,m,t,p){while(i<a.length&&!a[i])i++;if(i>=a.length){set.add(m*100+t*10+p);return}
  const go=(use,dm,dt,dp)=>{use.forEach(k=>a[k]--);f(i,m+dm,t+dt,p+dp);use.forEach(k=>a[k]++)};
  if(a[i]>=3)go([i,i,i],1,0,0);
  if(a[i]>=2){if(!p)go([i,i],0,0,1);go([i,i],0,1,0)}
  if(!honor){if(i<7&&a[i+1]&&a[i+2])go([i,i+1,i+2],1,0,0);if(i<8&&a[i+1])go([i,i+1],0,1,0);if(i<7&&a[i+2])go([i,i+2],0,1,0)}
  const n=a[i];a[i]=0;f(i+1,m,t,p);a[i]=n})(0,0,0,0);
 r=[...set].map(v=>[v/100|0,(v/10|0)%10,v%10]);memo.set(key,r);return r}
function shanten(c,melds){let acc=[[melds,0,0]];
 for(let s=0;s<4;s++){const o=suit(c.slice(s*9,s*9+(s<3?9:7)),s==3),n=new Map();
  for(const x of acc)for(const y of o){if(x[2]&&y[2])continue;const v=[x[0]+y[0],x[1]+y[1],x[2]+y[2]];n.set(v.join(),v)}acc=[...n.values()]}
 let best=8;for(const [m,t,p] of acc){const mm=Math.min(m,4);best=Math.min(best,8-2*mm-Math.min(t,4-mm)-p)}
 if(!melds){let pr=0,k=0,y=0,yp=0;for(let i=0;i<34;i++){if(c[i]>=2)pr++;if(c[i])k++;if((i>=27||i%9==0||i%9==8)&&c[i]){y++;if(c[i]>1)yp=1}}
  best=Math.min(best,6-pr+Math.max(0,7-k),13-y-yp)}
 return best}
function evaluate(hand,melds,seen){const c=Array(34).fill(0);hand.forEach(t=>c[idx(t)]++);const out=[],done=new Set();
 for(const t of hand){const i=idx(t);if(done.has(i))continue;done.add(i);c[i]--;const s=shanten(c,melds);let n=0;const w=[];
  for(let d=0;d<34;d++){const left=4-seen[d]-c[d]-(d==i?1:0);if(left<=0||c[d]>=4)continue;c[d]++;if(shanten(c,melds)<s){n+=left;w.push(d)}c[d]--}
  c[i]++;out.push({i,t,s,n,w})}
 return out.sort((a,b)=>a.s-b.s||b.n-a.n)}
const pairs=s=>(s.match(/\d\d/g)||[]).map(Number);
function parseCall(s){const at=s.search(/[a-z]/),type=s[at],called=Number(s.substr(at+1,2));const all=pairs(s);const rest=all.slice();rest.splice(at/2,1);return{type,at,called,all,rest}}
function replay(k,me){const [round,,dora]=k;const hands=[],draws=[],dis=[];
 for(let p=0;p<4;p++){const h=k[4+p*3];if(!Array.isArray(h)||h.length!=13)throw Error('配牌が読めません（四人麻雀の天鳳形式のみ対応）');hands.push(h.slice());draws.push(k[5+p*3]);dis.push(k[6+p*3])}
 const ti=[0,0,0,0],di=[0,0,0,0],pub=Array(34).fill(0),river=[[],[],[],[]],safe=[null,null,null,null],melds=[0,0,0,0],myMelds=[],out=[];
 let kans=0;const see=t=>pub[idx(t)]++;if(dora[0])see(dora[0]);
 const take=(p,t)=>{let j=hands[p].indexOf(t);if(j<0)throw Error('牌譜の手牌と打牌が一致しません');hands[p].splice(j,1)};
 const newDora=()=>{kans++;if(dora[kans])see(dora[kans])};
 let p=round[0]!==undefined?round%4:k[0][0]%4;p=k[0][0]%4;let turn=0;
 for(let guard=0;guard<200;guard++){const d=draws[p][ti[p]++];if(d===undefined)break;let drawn=null;
  if(typeof d=='string'){const c=parseCall(d);c.rest.forEach(t=>{take(p,t);see(t)});melds[p]++;if(p==me)myMelds.push({type:c.type,tiles:c.all});
   if(c.type=='m'){di[p]++;newDora();continue}}
  else{drawn=d;hands[p].push(d)}
  let x=dis[p][di[p]++];if(x===undefined)break;
  if(typeof x=='string'&&/[ak]/.test(x)){const c=parseCall(x);
   if(c.type=='a'){c.all.forEach(t=>{take(p,t);see(t)});melds[p]++;if(p==me)myMelds.push({type:'a',tiles:c.all})}
   else{take(p,c.called);see(c.called);if(p==me){const m=myMelds.find(m=>idx(m.tiles[0])==idx(c.called));if(m){m.tiles.push(c.called);m.type='k'}}}
   newDora();continue}
  let riichi=false;if(typeof x=='string'){riichi=x[0]=='r';x=Number(x.slice(1))}
  if(x===60)x=drawn;
  if(p==me){turn++;const threats=[0,1,2,3].filter(q=>q!=me&&safe[q]);
   if(!safe[me]){const ev=evaluate(hands[p],melds[p],pub);const chosen=ev.find(e=>e.i==idx(x)),best=ev[0];
    const gen=threats.length?threats.every(q=>safe[q].has(idx(x))):false;
    let g='ok';if(chosen.s>best.s)g='back';else if(best.n-chosen.n>=4)g='bad';else if(best.n>chosen.n)g='minor';
    out.push({mdl:k.mdl||'Mortal-S42',ext:k.ext&&k.ext[me]&&k.ext[me][turn],turn,hand:hands[p].slice(),drawn,melds:myMelds.map(m=>({type:m.type,tiles:m.tiles.slice()})),seen:pub.slice(),dora:dora.slice(0,kans+1),rivers:river.map(r=>r.slice()),seat:(me-k[0][0]%4+4)%4,round:Math.min(3,k[0][0]/4|0),draws:Math.max(1,Math.min(18,Math.ceil((70-ti.reduce((a,b)=>a+b,0))/4))),riichiers:threats.map(q=>({q,safe:new Set(safe[q]),dealer:q==k[0][0]%4})),x,riichi,ev,chosen,best,g,threats,gen})}}
  take(p,x);see(x);river[p].push(x);for(let q=0;q<4;q++)if(safe[q])safe[q].add(idx(x));
  if(riichi)safe[p]=new Set(river[p].map(idx));
  let next=null,chi=null;
  for(let o=1;o<4;o++){const q=(p+o)%4,n=draws[q][ti[q]];if(typeof n!='string')continue;const c=parseCall(n);if(idx(c.called)!=idx(x))continue;
   const rel=(p-q+4)%4; /* 3=上家 2=対面 1=下家 */
   const from=c.at==0?3:c.at==2?2:1;if(rel!=from)continue;if(c.type=='c')chi=q;else next=q}
  if(next===null)next=chi;
  if(next!==null){see(x);pub[idx(x)]--;p=next}else p=(p+1)%4}
 return out}
function parseInput(text){let s=text.trim();if(!s)throw Error('牌譜データを貼り付けてください');
 if(/mahjongsoul|maj-soul|paipu=/.test(s)&&!s.startsWith('{'))throw Error('雀魂のリンクは直接読めません。天鳳形式（tenhou.net/6）のJSONに変換して貼り付けてください');
 const m=s.match(/#json=(.*)$/m);
 const docs=m?s.split(/\s+(?=https?:)/).map(u=>{let v=u.split('#json=')[1];if(/^%7B/i.test(v))v=decodeURIComponent(v);return JSON.parse(v)}):[JSON.parse(s)];
 const log=docs.flatMap(d=>d.log||[]);if(!log.length)throw Error('"log" が見つかりません。天鳳形式のJSONか確認してください');
 let off=0;for(const d of docs){if(d.eval)(d.log||[]).forEach((k,n)=>{k.mdl=String(d.model||'Mortal-S42').slice(0,40);k.ext={};for(const s in d.eval){k.ext[s]={};for(const key in d.eval[s]){const [kk,t]=key.split(':');if(+kk==n)k.ext[s][t]=d.eval[s][key]}}})}
 return{log,name:docs[0].name||['A','B','C','D']}}
const isY=i=>i>=27||i%9==0||i%9==8;
const doraOf=t=>{const i=idx(t);return i<27?i-i%9+(i%9+1)%9:i<31?27+(i-26)%4:31+(i-30)%3};
function decomp(c,need){const out=[],a=c.slice();for(let p=0;p<34;p++){if(a[p]<2)continue;a[p]-=2;const sets=[];(function f(i){while(i<34&&!a[i])i++;if(i==34){if(sets.length==need)out.push({p,sets:sets.slice()});return}
 if(a[i]>=3){a[i]-=3;sets.push({k:'t',i});f(i);sets.pop();a[i]+=3}
 if(i<27&&i%9<7&&a[i+1]&&a[i+2]){a[i]--;a[i+1]--;a[i+2]--;sets.push({k:'s',i});f(i);sets.pop();a[i]++;a[i+1]++;a[i+2]++}})(0);a[p]+=2}return out}
/* o:{tiles(門前,和了牌込),melds:[{type,tiles}],win,tsumo,riichi,seat,round,dora:[表示牌]} */
function score(o){const c=Array(34).fill(0);o.tiles.forEach(t=>c[idx(t)]++);const w=idx(o.win),closed=o.melds.every(m=>m.type=='a');
 const all=o.tiles.concat(...o.melds.map(m=>m.tiles)),ai=all.map(idx),suits=new Set(ai.filter(i=>i<27).map(i=>i/9|0)),hon=ai.some(i=>i>=27);
 let dora=all.filter(t=>t>50).length;for(const d of o.dora){const x=doraOf(d);dora+=ai.filter(i=>i==x).length}let ura=0;if(o.riichi)for(const d of(o.ura||[])){const x=doraOf(d);ura+=ai.filter(i=>i==x).length}
 const base=[];if(o.riichi)base.push(['立直',1]);if(o.riichi&&o.ippatsu)base.push(['一発',1]);if(o.rinshan)base.push(['嶺上開花',1]);if(o.haitei)base.push([o.tsumo?'海底摸月':'河底撈魚',1]);if(o.tsumo&&closed)base.push(['門前清自摸和',1]);
 if(ai.every(i=>!isY(i)))base.push(['断幺九',1]);
 if(suits.size==1)base.push(hon?['混一色',closed?3:2]:['清一色',closed?6:5]);
 if(ai.every(isY)&&suits.size&&hon)base.push(['混老頭',2]);
 const results=[];const yakuman=[];
 if(!o.melds.length&&c.every((n,i)=>!n||isY(i))&&c.filter(n=>n).length==13)yakuman.push('国士無双');
 if(ai.every(i=>i>=27))yakuman.push('字一色');if(ai.every(i=>i<27&&isY(i)))yakuman.push('清老頭');
 if(ai.every(i=>[19,20,21,23,25,32].includes(i)))yakuman.push('緑一色');
 const finish=(y,fu,ym)=>{const dealer=o.seat==0;let b,han=0;if(ym.length){b=8000*ym.length;y=ym.map(n=>[n,13])}else{if(!y.length)return;y=y.slice();han=y.reduce((s,x)=>s+x[1],0)+dora+ura;if(dora)y.push(['ドラ',dora]);if(ura)y.push(['裏ドラ',ura]);
   b=han>=13?8000:han>=11?6000:han>=8?4000:han>=6?3000:han>=5?2000:Math.min(2000,fu*2**(han+2))}
  const up=v=>Math.ceil(v/100)*100;const pts=o.tsumo?(dealer?3*up(2*b):up(2*b)+2*up(b)):up(b*(dealer?6:4));results.push({pts,han,fu,yaku:y,ko:up(b),oya:up(2*b)})};
 if(!o.melds.length&&c.filter(n=>n==2).length==7)finish(base.concat([['七対子',2]]),25,yakuman);
 if(yakuman.includes('国士無双'))finish([],0,yakuman);
 for(const d of decomp(c,4-o.melds.length)){const open=o.melds.map(m=>({k:m.type=='c'?'s':'t',i:Math.min(...m.tiles.map(idx)),open:m.type!='a',kan:'mak'.includes(m.type)}));
  const places=[];if(d.p==w)places.push('pair');d.sets.forEach((s,n)=>{if(s.k=='t'?s.i==w:w>=s.i&&w<=s.i+2&&(w/9|0)==(s.i/9|0))places.push(n)});
  for(const pl of new Set(places)){const sets=d.sets.map((s,n)=>({...s,open:n===pl&&!o.tsumo&&s.k=='t'})).concat(open),seq=sets.filter(s=>s.k=='s'),tri=sets.filter(s=>s.k=='t');
   const y=base.slice(),ym=yakuman.slice(),yh=i=>(i>=31)+(i==27+o.round)+(i==27+o.seat);
   let wait=0;if(pl==='pair')wait=2;else{const s=d.sets[pl];if(s.k=='s'){if(w==s.i+1||(w==s.i+2&&s.i%9==0)||(w==s.i&&s.i%9==6))wait=2}}
   const ryanmen=pl!=='pair'&&d.sets[pl].k=='s'&&!wait;
   const pinfu=closed&&seq.length==4&&!yh(d.p)&&ryanmen;if(pinfu)y.push(['平和',1]);
   for(const s of tri){if(s.i>=31)y.push(['役牌 '+'白發中'[s.i-31],1]);if(s.i==27+o.round)y.push(['場風',1]);if(s.i==27+o.seat)y.push(['自風',1])}
   const sq={};seq.forEach(s=>sq[s.i]=(sq[s.i]||0)+1);const pk=Object.values(sq).reduce((a,n)=>a+(n>>1),0);if(closed&&pk)y.push(pk==2?['二盃口',3]:['一盃口',1]);
   for(let r=0;r<7;r++)if([0,9,18].every(b=>sq[b+r])){y.push(['三色同順',closed?2:1]);break}
   if([0,9,18].some(b=>sq[b]&&sq[b+3]&&sq[b+6]))y.push(['一気通貫',closed?2:1]);
   if([0,1,2,3,4,5,6,7,8].some(r=>[0,9,18].every(b=>tri.some(s=>s.i==b+r))))y.push(['三色同刻',2]);
   if(tri.length==4)y.push(['対々和',2]);
   const an=tri.filter(s=>!s.open).length;if(an==3)y.push(['三暗刻',2]);if(an==4)ym.push('四暗刻');
   const kn=sets.filter(s=>s.kan).length;if(kn==3)y.push(['三槓子',2]);if(kn==4)ym.push('四槓子');
   const edge=s=>s.k=='t'?isY(s.i):s.i%9==0||s.i%9==6;
   if(seq.length&&isY(d.p)&&sets.every(edge))y.push(hon?['混全帯幺九',closed?2:1]:['純全帯幺九',closed?3:2]);
   const dg=tri.filter(s=>s.i>=31).length;if(dg==3)ym.push('大三元');else if(dg==2&&d.p>=31)y.push(['小三元',2]);
   const wd=tri.filter(s=>s.i>=27&&s.i<31).length;if(wd==4)ym.push('大四喜');else if(wd==3&&d.p>=27&&d.p<31)ym.push('小四喜');
   if(!o.melds.length&&suits.size==1&&!hon){const b=c.slice(d.p-d.p%9,d.p-d.p%9+9);if(b.every((n,r)=>n>=(r==0||r==8?3:1)))ym.push('九蓮宝燈')}
   let fu;if(pinfu)fu=o.tsumo?20:30;else{fu=20+(closed&&!o.tsumo?10:0)+(o.tsumo?2:0)+(wait?2:0)+yh(d.p)*2;
    for(const s of tri)fu+=2*(s.open?1:2)*(isY(s.i)?2:1)*(s.kan?4:1);fu=Math.ceil(fu/10)*10;if(fu==20)fu=30}
   finish(y,fu,ym)}}
 return results.sort((a,b)=>b.pts-a.pts||b.han-a.han)[0]||null}
function danger(i,th,seen){const g=th.safe;if(g.has(i))return[0,'現物'];
 if(i>=27){const n=seen[i];return[[8,5,2,1,1][Math.min(n,4)],`字牌 ${n}枚見え`]}
 const r=i%9,b=i-r,suji=x=>x<0||x>8||g.has(b+x),sides=[];if(r>=3)sides.push(r-3);if(r<=5)sides.push(r+3);
 const wall=(x,y)=>seen[b+x]>=4||seen[b+y]>=4,dead=(r<2||wall(r-1,r-2))&&(r>6||wall(r+1,r+2));
 const k=sides.filter(x=>g.has(b+x)).length;let v,l;
 if(k==sides.length){v=[3,5,6,5,5,5,6,5,3][r];l='スジ'}else{v=[7,9,10,13,13,13,10,9,7][r];l='無スジ';if(k){v=9;l='片スジ'}}
 if(dead){v=Math.min(v,3);l+='・壁'}return[v,l]}
/* 一人麻雀シミュレーション */
function simulate(q,trials){let s=12345+(q.seed||0)*7777;for(let i=0;i<3;i++)s=(s*48271)%2147483647;const rnd=()=>(s=(s*48271)%2147483647)/2147483647;
 const pool=[];for(let i=0;i<34;i++){const t=(Math.floor(i/9)+1)*10+i%9+1;for(let n=q.seen[i];n<4;n++)pool.push(t)}
 const closed=q.melds.every(m=>m.type=='a'),dset=new Set(q.dora.map(doraOf));
 const orders=[];for(let n=0;n<trials;n++){const p=pool.slice();const need=Math.min(p.length,q.draws*4);for(let i=0;i<need;i++){const j=i+(rnd()*(p.length-i)|0);[p[i],p[j]]=[p[j],p[i]]}orders.push([p.slice(0,need),rnd()])}
 return q.cands.map(x=>{let win=0,ten=0,sum=0;const yk={};
  for(const [p,u0] of orders){const h=q.hand.slice();h.splice(h.findIndex(t=>t==x),1);const c=Array(34).fill(0);h.forEach(t=>c[idx(t)]++);let sh=shanten(c,q.melds.length),reached=sh==0,pos=0;
   for(let d=0;d<q.draws&&pos<p.length;d++){if(d&&((u0*(d+1)*997)%1)<.07)break;/* 他家の和了で局が終わる仮定 */
    if(sh==0){let done=null;for(let k=1;k<2&&pos<p.length;k++){const t=p[pos++],i=idx(t);c[i]++;if(shanten(c,q.melds.length)<0&&d%2==0)done=score({...q,tiles:h.concat(t),win:t,tsumo:false,riichi:closed});c[i]--;if(done)break}
     if(done){win++;sum+=done.pts;done.yaku.forEach(y=>yk[y[0]]=(yk[y[0]]||0)+1);break}}
    if(pos>=p.length)break;const t=p[pos++];h.push(t);c[idx(t)]++;const now=shanten(c,q.melds.length);
    if(now<0){const r=score({...q,tiles:h,win:t,tsumo:true,riichi:closed&&reached});if(r){win++;sum+=r.pts;r.yaku.forEach(y=>yk[y[0]]=(yk[y[0]]||0)+1);break}}
    let drop=h.length-1;
    if(sh>0){let best=1e9;for(let j=0;j<h.length;j++){const u=h[j],i=idx(u);c[i]--;const v=shanten(c,q.melds.length);let use=(c[i])*6;if(i<27){const r=i%9;for(const[dd,wt]of[[-2,2],[-1,4],[1,4],[2,2]])if(r+dd>=0&&r+dd<9)use+=Math.min(c[i+dd],2)*wt;use+=Math.min(r,8-r,2)}else if(i>=31||i==27+q.seat||i==27+q.round)use+=2;if(dset.has(i)||u>50)use+=5;c[i]++;const key=v*1000+use;if(key<best){best=key;drop=j}}}
    const out=h.splice(drop,1)[0];c[idx(out)]--;sh=shanten(c,q.melds.length);if(sh==0)reached=true}
   if(reached)ten++}
  return{t:x,win:win/trials,ten:ten/trials,avg:win?sum/win:0,yaku:Object.entries(yk).sort((a,b)=>b[1]-a[1]).slice(0,4).map(e=>[e[0],e[1]/win])}})}
const NF=10,FN=['向聴数','受け入れ枚数','ドラ','タンヤオ','役牌の対子','染め手','対子','使いやすい形','安全度','遠い手での安全度'];
function feats(hand,nm,seen,ctx){const c=Array(34).fill(0);hand.forEach(t=>c[idx(t)]++);const dset=ctx.dora.map(doraOf),done=new Set(),list=[];
 for(const t of hand){const i=idx(t),key=i+(t>50?'r':'');if(done.has(key))continue;done.add(key);c[i]--;list.push({t,i,s:shanten(c,nm)});c[i]++}
 const min=Math.min(...list.map(x=>x.s));
 for(const x of list){c[x.i]--;let n=0;if(x.s<=min){for(let d=0;d<34;d++){const left=4-seen[d]-c[d]-(d==x.i?1:0);if(left<=0||c[d]>=4)continue;if(d<27){const r=d%9,b=d-r;let near=c[d];for(let k=-2;k<=2;k++)if(r+k>=0&&r+k<9)near+=c[b+r+k];if(!near&&x.s<3)continue}else if(!c[d])continue;c[d]++;if(shanten(c,nm)<x.s)n+=left;c[d]--}}
  const rest=hand.slice();rest.splice(rest.indexOf(x.t),1);let dora=0,mid=0,yk=0,pr=0,shape=0;const su=[0,0,0];let hon=0;
  for(const u of rest){const i=idx(u);if(u>50)dora++;dora+=dset.filter(d=>d==i).length;if(!isY(i))mid++;if(i<27){su[i/9|0]++;const r=i%9;for(const k of[-2,-1,1,2])if(r+k>=0&&r+k<9&&c[i+k])shape+=Math.abs(k)==1?1:.5}else hon++}
  for(let i=0;i<34;i++)if(c[i]>=2){pr++;if(i>=31||i==27+ctx.seat||i==27+ctx.round)yk++}
  let danger_=0;for(const th of ctx.threats)danger_+=danger(x.i,th,seen)[0]/13;
  const safe=ctx.threats.length?-danger_:0,L=rest.length||1;
  x.n=n;x.f=[-x.s*1.5,n/20,dora/2,mid/L*3,yk/2,(Math.max(...su)+hon)/L*3,Math.min(pr,3)/3,shape/8,safe*2,safe*Math.max(0,x.s)];c[x.i]++}
 return list}
const dot=(w,f)=>f.reduce((s,v,k)=>s+v*w[k],0);
function choose(w,list,rnd){let b,bv=-1e18;for(const x of list){const v=dot(w,x.f)+(rnd?rnd()*1e-3:0);if(v>bv){bv=v;b=x}}return b}
const rng=s=>{s=s%2147483646+1;for(let i=0;i<3;i++)s=(s*48271)%2147483647;return()=>(s=(s*48271)%2147483647)/2147483647};
/* 4人で1局（鳴きなし） ws:各席の重み */
function playHand(ws,seed){const rnd=rng(seed),tie=rng(seed+99),w=[];for(let i=0;i<34;i++)for(let n=0;n<4;n++){let t=(Math.floor(i/9)+1)*10+i%9+1;if(n==0&&(i==4||i==13||i==22))t=51+(i/9|0);w.push(t)}
 for(let i=135;i>0;i--){const j=rnd()*(i+1)|0;[w[i],w[j]]=[w[j],w[i]]}
 const dora=[w.pop()];w.length-=13;const h=[0,1,2,3].map(()=>w.splice(0,13)),river=[[],[],[],[]],safe=[null,null,null,null],seen=Array(34).fill(0),delta=[0,0,0,0],sh=[8,8,8,8];seen[idx(dora[0])]++;
 const cnt=a=>{const c=Array(34).fill(0);a.forEach(t=>c[idx(t)]++);return c};h.forEach((x,p)=>sh[p]=shanten(cnt(x),0));
 const win=(p,t,tsumo)=>score({tiles:h[p].concat(tsumo?[]:[t]),melds:[],win:t,tsumo,riichi:!!safe[p],seat:p,round:0,dora});
 for(let p=0;w.length;p=(p+1)%4){const t=w.pop();h[p].push(t);
  if(sh[p]==0&&shanten(cnt(h[p]),0)<0){const r=win(p,t,true);if(r){delta[p]+=r.pts;for(let q=0;q<4;q++)if(q!=p)delta[q]-=r.pts/3;return{delta,sh,winner:p}}}
  let x,decl=false;if(safe[p])x={t,s:sh[p]};else{const threats=[0,1,2,3].filter(q=>q!=p&&safe[q]).map(q=>({safe:safe[q]}));const sv=seen.slice();x=choose(ws[p],feats(h[p],0,sv,{dora,seat:p,round:0,threats}),tie);decl=x.s==0&&w.length>=4}
  h[p].splice(h[p].indexOf(x.t),1);const i=idx(x.t);seen[i]++;river[p].push(i);sh[p]=x.s;for(const s of safe)if(s)s.add(i);
  for(let k=1;k<4;k++){const q=(p+k)%4;if(sh[q]!=0||river[q].includes(idx(x.t)))continue;const c=cnt(h[q]);c[idx(x.t)]++;if(shanten(c,0)<0){const r=win(q,x.t,false);if(r){delta[q]+=r.pts;delta[p]-=r.pts;return{delta,sh,winner:q,loser:p}}}}
  if(decl){safe[p]=new Set(river[p]);delta[p]-=1000*0}}
 const ten=sh.filter(s=>s<=0).length;if(ten>0&&ten<4)for(let q=0;q<4;q++)delta[q]+=sh[q]<=0?3000/ten:-3000/(4-ten);return{delta,sh,winner:-1}}
const fit=(r,p)=>r.delta[p]/1000-Math.max(0,r.sh[p])*(r.winner==p?0:.8);
/* 進化戦略：+ノイズと-ノイズの打ち手を同じ山で対戦させ、良かった向きへ重みを動かす */
function noise(st){const r=rng(st.gen*7919+13);return st.w.map(()=>Math.sqrt(-2*Math.log(r()))*Math.cos(6.2832*r()))}
/* 対局 from〜to-1 の成績差の合計。並列で分担できる */
/* 殿堂（過去世代）の相手：st.opp が past=全員、top=強い上位3体。self か殿堂が空なら自己対戦 */
function pickOpp(st,g){if(!st.pool||!st.pool.length||!st.opp||st.opp=='self')return null;let src=st.pool;if(st.opp=='top')src=src.slice().sort((a,b)=>b.pts-a.pts).slice(0,3);const r=rng(st.gen*31+g+7);return[0,1,2].map(()=>src[r()*src.length|0].w)}
function duel(st,from,to){const sig=.35,eps=noise(st),a=st.w.map((v,k)=>v+sig*eps[k]),b=st.w.map((v,k)=>v-sig*eps[k]);let d=0;
 for(let g=from;g<to;g++){const seed=st.gen*1000+g+1,opp=pickOpp(st,g);
  if(opp){for(const s of[g%4,(g+2)%4]){const run=x=>{let j=0;const ws=[0,1,2,3].map(p=>p==s?x:opp[j++]);return fit(playHand(ws,seed),s)};d+=2*(run(a)-run(b))}continue}
  for(const flip of[0,1]){const seats=[0,1,2,3].map(p=>((p+(g>>1))%2)^flip?b:a);const res=playHand(seats,seed);seats.forEach((s,p)=>d+=(s===a?1:-1)*fit(res,p))}}return d}
function archive(st,e){st.pool=st.pool||[];if(st.pool.some(x=>x.gen==e.gen&&x.label==e.label))return;st.pool.push(e);
 while(st.pool.length>10){const c=st.pool.slice(0,-2).filter(x=>!x.pin).sort((a,b)=>a.pts-b.pts)[0]||st.pool[0];st.pool.splice(st.pool.indexOf(c),1)}}
function update(st,d,pairs){const eps=noise(st);d/=pairs*4;const step=.25*Math.tanh(d)*Math.max(.15,1-st.gen/1500);st.w=st.w.map((v,k)=>Math.max(-8,Math.min(8,v+step*eps[k])));st.gen++;st.games+=pairs*2;return st}
function generation(st,pairs){return update(st,duel(st,0,pairs),pairs)}
/* 固定の山で、学習前（でたらめ打ち）3人と比較する実力テスト */
function bench(w,n,opp){const z=opp||Array(NF).fill(0);let win=0,deal=0,ten=0,pts=0;for(let g=0;g<n;g++){const p=g%4,ws=[z,z,z,z];ws[p]=w;const r=playHand(ws,5e6+g);if(r.winner==p)win++;if(r.loser==p)deal++;if(r.sh[p]<=0)ten++;pts+=r.delta[p]}return{win:win/n,ten:ten/n,deal:deal/n,pts:Math.round(pts/n)}}

/* 実力テスト：base=hall なら殿堂で一番強いAI（自分と同じ重みを除く）3人が相手、rand ならでたらめ3人が相手。pr は常にでたらめ相手の収支 */
function strength(w,n,pool,base){const same=x=>x.w.every((v,k)=>Math.abs(v-w[k])<1e-9),c=base=='rand'?null:(pool||[]).filter(x=>!same(x)).sort((a,b)=>b.pts-a.pts)[0];
 const r=bench(w,n,c?c.w:null);r.opn=c?(c.label||'第'+c.gen+'世代'):'でたらめ打ち';r.pr=c?bench(w,Math.max(40,n>>1)).pts:r.pts;return r}
