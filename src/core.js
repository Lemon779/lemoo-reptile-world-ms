
// Pure game logic — testable, no DOM.
// msg is VI, msgEn is EN: numbers inside each use that locale's grouping
// (VI 1.234 / EN 1,234), never raw JS concatenation.
const _fmtVi=(n)=>new Intl.NumberFormat("vi-VN").format(n);
const _fmtEn=(n)=>new Intl.NumberFormat("en-US").format(n);
export const SPECIES = [{"name": "Tắc kè hoa", "nameEn": "Chameleon", "color": "#22c55e", "price": 0}, {"name": "Rắn ngô", "nameEn": "Corn snake", "color": "#f97316", "price": 150}, {"name": "Rùa cạn", "nameEn": "Tortoise", "color": "#a16207", "price": 300}, {"name": "Kỳ nhông", "nameEn": "Iguana", "color": "#0ea5e9", "price": 600}, {"name": "Rồng râu", "nameEn": "Bearded dragon", "color": "#a855f7", "price": 1200}];
export const DECOR = ["Cành cây", "Hang đá", "Thảm rêu", "Đèn UV", "Thác mini"];
export const DECOR_EN = ["Branch", "Rock cave", "Moss carpet", "UV lamp", "Mini waterfall"];
export function newState(now=Date.now()){
  return {v:1, coins:200, gems:5, xp:0, level:1, food:10, habitatLevel:1,
    creatures:[{id:1, sp:0, name:SPECIES[0].name, hunger:80, happy:80, health:90, growth:10, born:now}],
    decor:[], pro:false, adsRemoved:false, lastTick:now, lastDaily:0, dailyStreak:0, bestStreak:0, actionBest:0,
    totalFed:0, totalCollected:0, visits:0, lastVisitAt:0, name:"Người chơi LEMOO"};
}
export function clamp(x){return Number.isFinite(x)?Math.max(0,Math.min(100,x)):0;}
// Security r4 (25/12): parseState siet save luc nap, nhung state trong phien
// bi sua tay/NaN van qua duoc kiem mua (coins NaN<gia=false -> mua mien phi,
// food NaN cho an vo han, level am farm xu qua gainXp, habitatLevel NaN lam
// vi NaN vinh vien). Moi mutator tu lam sach truong so truoc khi dung; bien
// rong hon gia tri choi that nen khong doi hanh vi hop le.
const _fin=(v,lo,hi,dflt)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):dflt;
function _fix(s){
  if(!s||typeof s!=="object") return s;
  s.coins=Math.floor(_fin(s.coins,0,10000000,0));
  s.gems=Math.floor(_fin(s.gems,0,1000000,0));
  s.food=Math.floor(_fin(s.food,0,1000000,0));
  s.xp=_fin(s.xp,0,1000000,0);
  s.level=Math.floor(_fin(s.level,1,999,1));
  s.habitatLevel=Math.floor(_fin(s.habitatLevel,1,999,1));
  if(!Array.isArray(s.creatures)) s.creatures=[];
  if(!Array.isArray(s.decor)) s.decor=[];
  for(const c of s.creatures){ if(!c||typeof c!=="object") continue;
    c.hunger=clamp(c.hunger); c.happy=clamp(c.happy);
    c.health=clamp(c.health); c.growth=clamp(c.growth); }
  return s;
}
export function tick(s, now=Date.now()){
  _fix(s); if(!Number.isFinite(now)) now=Date.now();
  if(!Number.isFinite(s.lastTick)||s.lastTick>now) s.lastTick=now;
  const hours=Math.max(0,(now-s.lastTick)/3600000);
  if(hours>0){
    for(const c of s.creatures){
      c.hunger=clamp(c.hunger-hours*4); c.happy=clamp(c.happy-hours*2.5);
      const care=(c.hunger+c.happy)/2;
      c.health=clamp(c.health+(care>50?hours*1.5:-hours*3));
      if(care>40) c.growth=Math.min(100,c.growth+hours*2);
    }
    s.lastTick=now;
  }
  return s;
}
export function score(s){ _fix(s);
  const avg=s.creatures.reduce((a,c)=>a+c.hunger+c.happy+c.health+c.growth,0)/Math.max(1,s.creatures.length);
  return Math.round(s.level*1000+avg*10+s.creatures.length*250+s.decor.length*100+s.totalCollected*5);
}
export function gainXp(s,n){ _fix(s); n=Number.isFinite(n)?Math.max(0,Math.min(100000,n)):0; s.xp+=n; while(s.level<999&&s.xp>=s.level*100){s.xp-=s.level*100;s.level++;s.gems+=2;s.coins+=100;} return s; }
export function act(s, kind){ _fix(s);
  const c=s.creatures[0]; if(!c) return {ok:false,msg:"Chưa có sinh vật",msgEn:"No creature yet"};
  if(kind==="feed"){ if(s.food<=0) return {ok:false,msg:"Hết thức ăn — mua thêm hoặc xem quảng cáo thưởng",msgEn:"Out of food — buy more or watch a rewarded ad"};
    s.food--; c.hunger=clamp(c.hunger+35); c.happy=clamp(c.happy+8); s.totalFed++; gainXp(s,10);
    return {ok:true,msg:"Đã cho ăn, no +35",msgEn:"Fed! Hunger +35"}; }
  if(kind==="mist"){ c.health=clamp(c.health+15); c.happy=clamp(c.happy+10); gainXp(s,8); return {ok:true,msg:"Môi trường tươi mát, sức khỏe +15",msgEn:"Fresh mist, health +15"}; }
  if(kind==="bask"){ c.happy=clamp(c.happy+18); c.growth=Math.min(100,c.growth+4); gainXp(s,8); return {ok:true,msg:"Ấm áp dễ chịu, vui +18",msgEn:"Warm and cozy, happy +18"}; }
  if(kind==="clean"){ c.health=clamp(c.health+20); gainXp(s,8); return {ok:true,msg:"Sạch sẽ, sức khỏe +20",msgEn:"Clean terrarium, health +20"}; }
  return {ok:false,msg:"Hành động không rõ",msgEn:"Unknown action"};
}
export function collect(s){ _fix(s);
  const ready=s.creatures.filter(c=>c.growth>=30&&c.health>=50);
  if(!ready.length) return {ok:false,msg:"Chưa sẵn sàng thu thập (cần trưởng thành ≥30, khỏe ≥50)",msgEn:"Not ready to collect (needs growth ≥30, health ≥50)"};
  const coins=ready.reduce((a,c)=>a+Math.round(20+c.growth/2),0)*(s.pro?2:1);
  for(const c of ready) c.growth=Math.max(10,c.growth-25);
  s.coins+=coins; s.totalCollected+=ready.length; gainXp(s,15);
  return {ok:true,coins,msg:"Thu thập +"+_fmtVi(coins)+" xu",msgEn:"Collected +"+_fmtEn(coins)+" coins"};
}
export function buySpecies(s, idx){ _fix(s);
  if(!Number.isInteger(idx)) return {ok:false,msg:"Không có loài này",msgEn:"No such species"};
  const sp=SPECIES[idx]; if(!sp) return {ok:false,msg:"Không có loài này",msgEn:"No such species"};
  if(s.coins<sp.price) return {ok:false,msg:"Thiếu xu",msgEn:"Not enough coins"};
  if(s.creatures.length>=s.habitatLevel*3) return {ok:false,msg:"Hết chỗ — nâng cấp nơi ở",msgEn:"No room — upgrade the habitat"};
  s.coins-=sp.price;
  s.creatures.push({id:Date.now(),sp:idx,name:sp.name,hunger:80,happy:80,health:90,growth:5,born:Date.now()});
  gainXp(s,20); return {ok:true,msg:"Đón "+sp.name+" về nhà!",msgEn:"Welcome home, "+(sp.nameEn||sp.name)+"!"};
}
export function buyDecor(s, idx){ _fix(s);
  if(!Number.isInteger(idx)||!DECOR[idx]) return {ok:false,msg:"Không có trang trí này",msgEn:"No such decor"};
  const price=100+idx*100; if(s.coins<price) return {ok:false,msg:"Thiếu xu",msgEn:"Not enough coins"};
  if(s.decor.includes(idx)) return {ok:false,msg:"Đã có rồi",msgEn:"Already owned"};
  s.coins-=price; s.decor.push(idx); for(const c of s.creatures)c.happy=clamp(c.happy+10);
  gainXp(s,15); return {ok:true,msg:"Trang trí thêm "+DECOR[idx],msgEn:"Decorated with "+DECOR_EN[idx]};
}
export function upgradeHabitat(s){ _fix(s);
  const price=s.habitatLevel*400; if(s.coins<price) return {ok:false,msg:"Thiếu xu nâng cấp",msgEn:"Not enough coins to upgrade"};
  s.coins-=price; s.habitatLevel++; gainXp(s,30);
  return {ok:true,msg:"Nơi ở cấp "+_fmtVi(s.habitatLevel)+", chứa tối đa "+_fmtVi(s.habitatLevel*3),msgEn:"Habitat level "+_fmtEn(s.habitatLevel)+", holds up to "+_fmtEn(s.habitatLevel*3)};
}
export function buyFood(s){ _fix(s); if(s.coins<50) return {ok:false,msg:"Thiếu xu",msgEn:"Not enough coins"}; s.coins-=50; s.food+=10; return {ok:true,msg:"+10 thức ăn",msgEn:"+10 food"}; }
// Daily-login streak (virtual-pet retention loop): reward escalates over a
// 7-day cycle, streak survives a claim 20-48h after the previous one and
// resets after a longer gap. Old saves without streak fields are migrated.
export const DAILY_STREAK_REWARDS=[
  {coins:150,food:5,gems:0},{coins:170,food:5,gems:0},{coins:190,food:8,gems:0},
  {coins:220,food:8,gems:1},{coins:260,food:10,gems:0},{coins:320,food:12,gems:1},
  {coins:500,food:20,gems:3}];
export function dailyReward(s, now=Date.now()){ _fix(s);
  if(!Number.isFinite(now)) now=Date.now();
  if(!Number.isFinite(s.lastDaily)) s.lastDaily=now; // tuong lai: giu, chan claim toi han
  s.dailyStreak=Math.floor(_fin(s.dailyStreak,0,10000,0));
  s.bestStreak=Math.floor(_fin(s.bestStreak,0,10000,0));
  if(now-s.lastDaily<20*3600000)
    return {ok:false,streak:s.dailyStreak||0,msg:"Đã nhận quà hôm nay (chuỗi "+_fmtVi(s.dailyStreak||0)+" ngày)",msgEn:"Already claimed today ("+_fmtEn(s.dailyStreak||0)+"-day streak)"};
  const kept=s.lastDaily>0 && now-s.lastDaily<=48*3600000;
  s.dailyStreak=kept?(s.dailyStreak||0)+1:1;
  s.bestStreak=Math.max(s.bestStreak||0,s.dailyStreak);
  const r=DAILY_STREAK_REWARDS[(s.dailyStreak-1)%7];
  s.lastDaily=now; s.coins+=r.coins; s.food+=r.food; s.gems+=r.gems; gainXp(s,10);
  return {ok:true,streak:s.dailyStreak,coins:r.coins,food:r.food,gems:r.gems,
    msg:"Quà chuỗi ngày "+_fmtVi(s.dailyStreak)+": +"+_fmtVi(r.coins)+" xu +"+_fmtVi(r.food)+" thức ăn"+(r.gems?" +"+_fmtVi(r.gems)+" ngọc":""),msgEn:"Day "+_fmtEn(s.dailyStreak)+" streak gift: +"+_fmtEn(r.coins)+" coins +"+_fmtEn(r.food)+" food"+(r.gems?" +"+_fmtEn(r.gems)+(r.gems===1?" gem":" gems"):"")};
}
export const ACTION_HITS_MAX=60; // 20s mini-game: spawn 650ms + click-respawn, 60 la tran nguoi that
export function actionReward(s, hits){ _fix(s);
  hits=Number.isFinite(hits)?Math.max(0,Math.min(ACTION_HITS_MAX,Math.floor(hits))):0;
  const coins=hits*5; s.coins+=coins; s.food+=Math.floor(hits/5);
  if(hits>s.actionBest)s.actionBest=hits;
  for(const c of s.creatures)c.happy=clamp(c.happy+Math.min(25,hits));
  gainXp(s,hits*2);
  return {coins,msg:"Chạm trúng "+_fmtVi(hits)+" lần: +"+_fmtVi(coins)+" xu",msgEn:"Hit "+_fmtEn(hits)+(hits===1?" time":" times")+": +"+_fmtEn(coins)+" coins"};
}
// Visit reward: +10 xu nhung cooldown 30s toan cuc — truoc day click
// nut ghe tham vo han farm xu khong gioi han (main.js cong thang).
export const VISIT_COOLDOWN_MS=30000;
export function visitReward(s, now=Date.now()){ _fix(s);
  if(!Number.isFinite(s.lastVisitAt)) s.lastVisitAt=now;
  if(!Number.isFinite(now)||now-(s.lastVisitAt||0)<VISIT_COOLDOWN_MS)
    return {ok:false,coins:0,msg:"Vừa ghé thăm xong, chờ một chút rồi quay lại",msgEn:"Just visited — wait a bit and come back"};
  s.lastVisitAt=now; s.visits=(s.visits||0)+1; s.coins+=10;
  return {ok:true,coins:10,msg:"+10 xu giao lưu",msgEn:"+10 social coins"};
}
// Combo bonus tran 50: truoc day cb*5 moi click trong cua so 8s tang bac hai.
export function comboBonus(cb){
  return Number.isFinite(cb)&&cb>=3 ? Math.min(Math.floor(cb),10)*5 : 0;
}
export const RIVALS=[["Minh Anh",4200],["Tuấn Kiệt",3600],["Lan Chi",2900],["Đức Huy",2100],["Phương Linh",1400],["Quốc Bảo",800]];
export function leaderboard(s){
  const rows=RIVALS.map(([name,sc])=>({name,score:sc,me:false}));
  rows.push({name:s.name+" (bạn)",score:score(s),me:true});
  return rows.sort((a,b)=>b.score-a.score);
}

export function moodOf(c,lang="vi"){const avg=(c.hunger+c.happy+c.health)/3;
  if(lang==="en")return avg>=75?"😍 Very happy":avg>=55?"🙂 OK":avg>=35?"😐 Needs care":"😢 Weak";
  return avg>=75?"😍 Rất vui":avg>=55?"🙂 Ổn":avg>=35?"😐 Cần chăm":"😢 Đang yếu";}
export function careNeed(c){const rows=[["hunger",c.hunger,"feed"],["happy",c.happy,"bask"],["health",c.health,"clean"]];
  rows.sort((a,b)=>a[1]-b[1]);return{stat:rows[0][0],value:Math.round(rows[0][1]),act:rows[0][2],
  urgent:rows[0][1]<50};}
export function collectProgress(s){const c=s.creatures[0];if(!c)return 0;
  return Math.round(Math.min(100,Math.min(c.growth/30,c.health/50)*100));}
// Decor seed theo từng màn/chương (cổng 37 nhánh 2D): cùng chương luôn
// cùng bố cục, chương khác bố cục khác — deterministic, không Math.random.
// level.id là số chương 1..10; trả vị trí chuẩn hoá 0..1 cho canvas vẽ.
export function seededDecor(level, count=53){
  const levelId = Math.max(1, Math.floor(level?.id ?? level) || 1);
  let seed = (levelId * 2654435761) >>> 0;
  const rnd = () => { // mulberry32
    seed = (seed + 0x6D2B79F5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({length: count}, (_, i) => ({
    x: rnd(), y: 0.55 + rnd() * 0.45, scale: 0.6 + rnd() * 0.9,
    kind: i < 7 ? "tree" : (i % 6 === 0 ? "flower" : "grass"),
    flip: rnd() < 0.5,
  }));
}

// --- Save validation (security round 4, 23/12/2026) ---
// Save nap thang tu localStorage truoc day: name chua HTML vao innerHTML
// leaderboard, pro/adsRemoved tu bat khong bien lai, coins 1e308/am,
// creatures sai kieu lam crash tick/score, sp ngoai bang lam sprite undefined.
// parseState dung lai object sach tu truong hop le; du lieu choi that
// (bien rong hon moi gia tri UI tao duoc) giu nguyen.
const _num=(v,lo,hi,dflt)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):dflt;
const _int=(v,lo,hi,dflt)=>Math.floor(_num(v,lo,hi,dflt));
const _str=(v,max,dflt)=>typeof v==="string"&&v.trim()?v.replace(/[<>\u0000-\u001f]/g,"").slice(0,max)||dflt:dflt;
export const MAX_SAVE_CHARS=2000000;
export function parseState(raw, receipts=[], now=Date.now(), msEnt=null){
  let saved=raw;
  if(typeof raw==="string"){
    if(!raw||raw.length>MAX_SAVE_CHARS) return newState(now);
    try{ saved=JSON.parse(raw); }catch{ return newState(now); }
  }
  if(!saved||typeof saved!=="object"||Array.isArray(saved)) return newState(now);
  const base=newState(now);
  const habitatLevel=_int(saved.habitatLevel,1,999,1);
  const seen=new Set(), creatures=[];
  if(Array.isArray(saved.creatures)) for(const c of saved.creatures){
    if(creatures.length>=Math.min(300,habitatLevel*3)) break;
    if(!c||typeof c!=="object"||Array.isArray(c)) continue;
    const sp=c.sp;
    if(!Number.isInteger(sp)||!SPECIES[sp]) continue; // sp ngoai bang: loai, khong clamp thanh loai khac
    const id=Number.isFinite(c.id)?c.id:(typeof c.id==="string"&&c.id?c.id.slice(0,64):"c"+creatures.length);
    if(seen.has(String(id))) continue; seen.add(String(id));
    creatures.push({id,sp,name:_str(c.name,40,SPECIES[sp].name),
      hunger:_num(c.hunger,0,100,80),happy:_num(c.happy,0,100,80),
      health:_num(c.health,0,100,90),growth:_num(c.growth,0,100,10),
      born:_num(c.born,0,now,now)});
  }
  const decor=[...new Set((Array.isArray(saved.decor)?saved.decor:[])
    .filter(i=>Number.isInteger(i)&&DECOR[i]))];
  const dailyStreak=_int(saved.dailyStreak,0,10000,0);
  // Quyen sandbox chi giu khi co bien lai sandbox khop: sua tay 1 truong
  // pro/adsRemoved trong save khong con mo duoc quyen. Quyen that van chi
  // tu may chu (restorePurchases), bien lai sandbox khong mo quyen that.
  const rc=Array.isArray(receipts)?receipts.filter(r=>r&&typeof r==="object"&&r.sandbox===true&&!r.cancelled):[];
  const hasPro=rc.some(r=>typeof r.planId==="string"&&r.planId!=="remove-ads");
  const hasAds=rc.length>0;
  // Quyen Microsoft that (28/12): profile.msEntitlement ghi sau khi
  // listPurchases/purchase xac nhan (starter_pro/unlock_lifetime);
  // khong co proof nay thi pro tu bat trong save van bi cat nhu cu.
  // Restore luc khoi dong/shop doi chieu lai voi Store va xoa neu het.
  const msPro=!!(msEnt&&typeof msEnt==="object"&&msEnt.pro===true);
  const msAds=!!(msEnt&&typeof msEnt==="object"&&msEnt.removeAds===true);
  return {v:1,
    coins:_int(saved.coins,0,10000000,base.coins),
    gems:_int(saved.gems,0,1000000,base.gems),
    xp:_num(saved.xp,0,1000000,0),
    level:_int(saved.level,1,999,1),
    food:_int(saved.food,0,1000000,base.food),
    habitatLevel,
    creatures:creatures.length?creatures:base.creatures,
    decor,
    pro:saved.pro===true&&(hasPro||msPro),
    adsRemoved:saved.adsRemoved===true&&(hasAds||msAds),
    lastTick:_num(saved.lastTick,0,now,now),
    lastDaily:_num(saved.lastDaily,0,now,0),
    dailyStreak,
    bestStreak:Math.max(dailyStreak,_int(saved.bestStreak,0,10000,0)),
    actionBest:_int(saved.actionBest,0,ACTION_HITS_MAX,0),
    totalFed:_int(saved.totalFed,0,1000000000,0),
    totalCollected:_int(saved.totalCollected,0,1000000000,0),
    visits:_int(saved.visits,0,1000000000,0),
    lastVisitAt:_num(saved.lastVisitAt,0,now,0),
    name:_str(saved.name,40,base.name)};
}
