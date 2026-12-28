/* 질문을 읽고 알맞은 답을 찾는 부분 */
const norm = s => s.toLowerCase().replace(/[\s?!.,~“”"'’‘·:;()]/g, "");
const grams = s => { const r = new Set(); for (let i=0;i<s.length-1;i++) r.add(s.slice(i,i+2)); return r; };
const dice = (a,b) => { if(!a.size||!b.size) return 0; let c=0; a.forEach(x=>b.has(x)&&c++); return 2*c/(a.size+b.size); };
Object.values(KB).forEach(e => e.g = [e.t, ...(e.ex||[])].map(x=>grams(norm(x))));
function productOf(q){
  if(/울트라|ultra/.test(q)) return "ultra";
  if(/카피|copy/.test(q)) return "copy";
  if(/멤버십|멤버쉽|회원권/.test(q)) return "mem";
  if(/mt5|엠티|메타트레이더|메타|골드|나스닥|외환|금현물/.test(q)) return "mt5";
  if(/바이낸스|코인|비트/.test(q)) return "bn";
  return null;
}
function parseUSD(raw){
  const s = raw.replace(/[,\s]/g,"").replace(/천만/g,"1000만").replace(/(\d)1000만/g,"$1000만").replace(/백만/g,"100만").replace(/(\d)100만/g,"$100만");
  let m = s.match(/\$(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)(만|천)?(?:달러|불|usd|usdt)/i);
  if(m) return +(m[1]||m[2]) * (m[3]==="만"?10000:m[3]==="천"?1000:1);
  m = s.match(/(\d+(?:\.\d+)?)억(?:(\d+)만)?/); if(m) return (+m[1]*1e8+(+(m[2]||0))*1e4)/1400;
  m = s.match(/(\d+(?:\.\d+)?)만/); if(m) return +m[1]*1e4/1400;
  m = s.match(/(\d{5,})원/); if(m) return +m[1]/1400;
  return null;
}
const usd = n => Math.round(n).toLocaleString("en-US")+"달러";
const won = n => { const m=Math.round(n*1400/1e4); return "약 "+(m>=10000 ? Math.floor(m/10000)+"억"+(m%10000?" "+(m%10000).toLocaleString()+"만":"") : m.toLocaleString()+"만")+" 원"; };
function calc(raw){
  const q = norm(raw), money = parseUSD(raw), pm = raw.match(/(\d+(?:\.\d+)?)\s*(?:%|퍼센트|프로)/), pct = pm ? +pm[1] : null;
  if(money && money>0 && pct && pct>0 && pct<=20 && /위험률|위험율|리스크|손절|한번|1회/.test(q)){
    const five = money*Math.pow(1-pct/100,5);
    return {t:"손실 계산",a:`자금 ${usd(money)}(${won(money)}), 위험률 ${pct}%라면\n\n· 한 번 손절: 약 ${usd(money*pct/100)}(${won(money*pct/100)})\n· 다섯 번 연속 손절 뒤 남는 돈: 약 ${usd(five)}(${won(five)})\n\n수수료를 뺀 단순 계산입니다. AI 비중을 켜거나 가격이 갑자기 뛰면 손실이 더 커질 수 있습니다.${pct>6?"\n\nMT5 오토에서 고를 수 있는 위험률은 최대 6%입니다.":pct>=3?"\n\n3%부터는 고위험 설정입니다.":""}`,l:["sim"],n:["riskpct","stoploss"]};
  }
  if(money && money>0 && !/벌|수익|맞나|환불|세금|요금이|잃|손실/.test(q) && (/추천|플랜|있|시작|가능|되나|될까|자금|투자|넣|뭐|어떤|할수|으로|로$/.test(q) || q.length<12)){
    const r=[];
    r.push(money>=100 ? "· 바이낸스 카피: 가능합니다"+(money<300?" (300달러 이상 권장)":"") : "· 바이낸스 카피: 100달러부터라 조금 부족합니다");
    r.push(money>=5000 ? "· MT5 오토: 권장 자금을 채웁니다" : "· MT5 오토: 권장 자금(5,000달러)보다 적습니다");
    if(money>=10000){ const f=money>=200000?149:money>=50000?79:39; r.push(`· 바이낸스 Ultra: 권장 자금을 채웁니다. 월 ${f}만 원이고, 세팅비를 포함한 첫해 이용료 ${(f*12+50).toLocaleString()}만 원은 자금의 약 ${((f*12+50)*1e4/1400/money*100).toFixed(1)}%입니다`); }
    else r.push("· 바이낸스 Ultra: 권장 자금(10,000달러)보다 적습니다");
    return {t:"자금으로 찾기",a:`${usd(money)}(${won(money)}) 기준입니다.\n\n${r.join("\n")}\n\n1달러를 1,400원으로 계산했고, 권장 자금만 비교한 결과입니다. 꼭 가진 돈 전부로 시작할 필요는 없습니다. 원금을 잃을 수 있으니 여유 자금으로만 하세요.`,l:["plan","sim"],n:["choose","loss","price"]};
  }
  return null;
}
function search(raw, ctx){
  const q = norm(raw), g = grams(q), p = productOf(q);
  const list = Object.entries(KB).map(([id,e])=>{
    let s = 0; (e.k||[]).forEach(([r,w])=>{ if(r.test(q)) s+=w; });
    const sim = Math.max(...e.g.map(x=>dice(g,x))); s += sim*6;
    if(e.p && p && p!==e.p && !(p==="bn" && e.p!=="mt5")) s -= 3;
    return {id,s,sim};
  }).sort((a,b)=>b.s-a.s);
  /* '울트라 연결 방법'처럼 플랜 이름과 주제가 함께 있으면 주제를 먼저 답한다 */
  const PL = ["mt5","copy","ultra","mem"], topic = list.find(x=>!PL.includes(x.id));
  if(PL.includes(list[0].id) && topic.s>=3.4 && topic.id!=="choose" && list[0].sim<0.75){ topic.s = Math.max(topic.s,4.2); list.splice(list.indexOf(topic),1); list.unshift(topic); }
  if(list[0].id==="choose" && p && p!=="bn" && !/차이|비교|추천|맞/.test(q)){ const o=list.find(x=>x.id===p); if(o){ list.splice(list.indexOf(o),1); list.unshift(o); } }
  return {list, p: p || (q.length<=14 ? ctx : null), asked:p};
}
function answerOf(id,p){
  const e = KB[id]; let a = e.a, l = e.l||[];
  if(a && typeof a==="object"){
    if(p==="bn" && a.copy && a.ultra) a = "[카피]\n"+a.copy+"\n\n[Ultra]\n"+a.ultra;
    else a = a[p] || a.all;
  }
  if(!Array.isArray(l)) l = l[p]||l.all;
  return {id,t:e.t,a,l,n:e.n||[],card:e.card,contact:e.contact};
}
function reply(raw, ctx){
  const q = norm(raw);
  if(q.length<1) return {type:"none"};
  if(/^(안녕|하이|ㅎㅇ|반가|hello|hi$)/.test(q) && q.length<10) return {type:"text",a:"안녕하세요. 무엇이 궁금하신가요?\n요금, 손실, 시작 방법처럼 편하게 적어 주세요."};
  if(/^(감사|고마|고맙|땡큐|thanks|ㄱㅅ|알겠|네$|넵|ㅇㅋ|오케이|ok$)/.test(q) && q.length<14) return {type:"text",a:"네, 더 궁금한 것이 있으면 언제든 적어 주세요."};
  if(/죽고싶|자살|극단적|살기싫/.test(q)) return {type:"text",a:"많이 힘드신 것 같아 걱정됩니다. 혼자 견디지 않으셔도 됩니다.\n\n지금 바로 자살예방상담전화 109에 전화해 주세요. 24시간 받습니다. 당장 위험하다면 119에 전화하거나 가까운 분에게 곁에 있어 달라고 해 주세요."};
  const c = calc(raw); if(c) return {type:"answer",...c};
  const {list,p,asked} = search(raw,ctx), top = list[0];
  if(top.s >= 4.2) return {type:"answer",score:top.s,...answerOf(top.id,p),ctx: asked&&asked!=="bn" ? asked : (KB[top.id].p||undefined)};
  if(asked && asked!=="bn" && q.length<14) return {type:"answer",...answerOf(asked),ctx:asked};
  return {type:"miss",near:list.filter(x=>x.s>1.3).slice(0,3).map(x=>x.id)};
}
if(typeof module!=="undefined") module.exports={reply,KB,MENU,L};
