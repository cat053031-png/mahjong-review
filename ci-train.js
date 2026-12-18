// GitHub Actions で実行する学習。強くなったと判定できた場合だけ weights.json を更新する
const fs=require('fs'),path=require('path'),dir=path.join(__dirname,'site');
eval(fs.readFileSync(path.join(__dirname,'core.js'),'utf8')+`
const file=path.join(dir,'weights.json'),best=JSON.parse(fs.readFileSync(file)),st=JSON.parse(JSON.stringify(best));
const minutes=+(process.env.TRAIN_MINUTES||20),end=Date.now()+minutes*60000;
while(Date.now()<end)generation(st,32);
function match(a,b,n){let d=0;for(let g=0;g<n;g++){const s=[0,1,2,3].map(p=>(p+(g>>1))%2^(g&1)?b:a);const r=playHand(s,2e8+st.gen*10000+(g>>1));s.forEach((x,p)=>{if(x===a)d+=r.delta[p]})}return d/n}
const n=+(process.env.MATCH_HANDS||2000),diff=match(st.w,best.w,n);
console.log('世代',st.gen,'前回の最良との点差/局',diff.toFixed(1));
if(diff>0){const t=bench(st.w,200);st.hist.push([st.gen,t.ten,t.win,t.deal,t.pts]);st.hist=st.hist.slice(-200);fs.writeFileSync(file,JSON.stringify(st));console.log('更新しました')}
else{best.gen=st.gen;best.games=st.games;fs.writeFileSync(file,JSON.stringify(best));console.log('強くなっていないため重みは据え置き')}
`)
