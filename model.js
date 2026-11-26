"use strict";
/* LENTERA model engine: deterministic techno-economic simulation. All outputs are SIMULATED. */
const SCEN = {
  baseline:{name:"Baseline", desc:"Tanpa intervensi, seluruh listrik dari PLN."},
  pv:{name:"PV", desc:"PLTS atap on-grid; kelebihan produksi tidak bernilai."},
  pvbess:{name:"PV + BESS", desc:"PLTS atap + baterai untuk menyerap kelebihan produksi."},
  pvbio:{name:"PV + Biogas", desc:"PLTS atap + digester sisa makanan kantin."},
  phased:{name:"Bertahap", desc:"PV 50% di tahun 0, 50% di tahun ke-3, BESS di tahun ke-3."},
  custom:{name:"Kustom", desc:"Ukuran dan fase diatur sendiri."}
};
const WD = 261, WE = 104;

function bioAdequate(a){ return a.wasteKg.v!=null && a.wasteKg.st!==ST.NA && a.wasteKg.v>=100; }

function components(key, a, custom){
  const pv=a.pvKWp.v, bess=a.bessKWh.v;
  switch(key){
    case "baseline": return [];
    case "pv": return [{t:"pv",size:pv,yr:0}];
    case "pvbess": return [{t:"pv",size:pv,yr:0},{t:"bess",size:bess,yr:0}];
    case "pvbio": return bioAdequate(a)?[{t:"pv",size:pv,yr:0},{t:"bio",size:a.wasteKg.v,yr:0}]:null;
    case "phased": return [{t:"pv",size:pv/2,yr:0},{t:"pv",size:pv/2,yr:3},{t:"bess",size:bess,yr:3}];
    case "custom": {
      const c=custom, out=[];
      if(c.phase){ if(c.pv>0) out.push({t:"pv",size:c.pv/2,yr:0},{t:"pv",size:c.pv/2,yr:3}); if(c.bess>0) out.push({t:"bess",size:c.bess,yr:3}); }
      else { if(c.pv>0) out.push({t:"pv",size:c.pv,yr:0}); if(c.bess>0) out.push({t:"bess",size:c.bess,yr:0}); }
      if(c.bio && bioAdequate(a)) out.push({t:"bio",size:a.wasteKg.v,yr:0});
      return out;
    }
  }
  return [];
}

function simulate(key, opt){
  opt = opt || {};
  const a = opt.a || A();
  const g = k => (opt.over && opt.over[k]!=null) ? opt.over[k] : a[k].v;
  const tariff = (opt.tariff!=null) ? opt.tariff : TARIFFS[S.tariff].v;
  const comps = components(key, a, S.custom);
  if(comps===null) return null;
  const N = Math.round(g("life")), r = g("disc")/100, esc = g("esc")/100;
  const loadKWh = g("loadMWh")*1000;
  const Dwd = loadKWh/(WD+WE*g("wkendF")), Dwe = Dwd*g("wkendF");
  const Lwd = Dwd*g("dayShare"), Lwe = Dwe*g("dayShare");
  const nightWd = Dwd-Lwd, nightWe = Dwe-Lwe;
  const yieldDay = g("H")*g("PR");
  const capexPVu=g("capexPV")*1e6, capexBu=g("capexBESS")*1e6;
  const yrs=[];
  const capexAt=new Array(N+1).fill(0), replAt=new Array(N+1).fill(0);
  let cPV=0,cB=0,cBio=0;
  comps.forEach(c=>{
    let cost=0;
    if(c.t==="pv"){ cost=c.size*capexPVu; cPV+=cost; if(c.yr+12<=N) replAt[c.yr+12]+=cost*g("invRepl")/100; }
    if(c.t==="bess"){ cost=c.size*capexBu; cB+=cost; if(c.yr+12<=N) replAt[c.yr+12]+=cost*g("bessRepl")/100; }
    if(c.t==="bio"){ cost=g("capexBio")*1e6; cBio+=cost; }
    if(c.yr<=N) capexAt[c.yr]+=cost;
  });
  let npv=-capexAt[0], cum=-capexAt[0], payback=null, dE=0, dC=capexAt[0];
  const cfs=[-capexAt[0]];
  for(let y=1;y<=N;y++){
    let pvDay=0,bessKWh=0,bioDay=0,opex=0,active=0;
    comps.forEach(c=>{ if(y>c.yr){ const age=y-c.yr;
      if(c.t==="pv"){ pvDay+=c.size*yieldDay*Math.pow(1-g("deg")/100,age-1); opex+=c.size*capexPVu*g("omPV")/100; }
      if(c.t==="bess"){ bessKWh+=c.size; opex+=c.size*capexBu*g("omBESS")/100; }
      if(c.t==="bio"){ bioDay+=c.size*g("ch4")*9.97*g("genEff"); opex+=g("capexBio")*1e6*g("omBio")/100; }
      active++; }});
    if(active>0) opex+=g("mv")*1e6;
    const selfWd=Math.min(pvDay,Lwd), exWd=Math.max(0,pvDay-Lwd);
    const selfWe=Math.min(pvDay,Lwe), exWe=Math.max(0,pvDay-Lwe);
    const rte=g("rte");
    const bWd=Math.min(Math.min(exWd,bessKWh*0.9)*rte,nightWd), bWe=Math.min(Math.min(exWe,bessKWh*0.9)*rte,nightWe);
    const pvGen=pvDay*(WD+WE), pvSelf=selfWd*WD+selfWe*WE, bessOut=bWd*WD+bWe*WE;
    const curtail=Math.max(0,(exWd*WD+exWe*WE)-(bWd/rte)*WD-(bWe/rte)*WE);
    const bio=bioDay*WD, used=pvSelf+bessOut+bio;
    const tar=tariff*Math.pow(1+esc,y-1), savings=used*tar;
    const repl=replAt[y]||0, capexY=capexAt[y]||0;
    const net=savings-opex-repl-capexY, df=Math.pow(1+r,y);
    npv+=net/df; dE+=used/df; dC+=(opex+repl+capexY)/df;
    const prev=cum; cum+=net;
    if(payback===null && cum>=0 && prev<0) payback=(y-1)+(-prev)/(net||1);
    cfs.push(net);
    yrs.push({y,pvGen,pvSelf,bessOut,bio,used,curtail,savings,opex,repl,capexY,net,cum,tariff:tar});
  }
  const sum=f=>yrs.reduce((s,o)=>s+o[f],0);
  return {key, comps, N, yrs, capex0:capexAt[0], capexTot:cPV+cB+cBio, capexPV:cPV, capexB:cB, capexBio:cBio,
    npv, irr: comps.length? IRR(cfs):null, payback, lcoe: dE>0? dC/dE:null, loadKWh,
    y1: yrs[0], life:{used:sum("used"),gen:sum("pvGen")+sum("bio"),savings:sum("savings"),opex:sum("opex"),repl:sum("repl"),curtail:sum("curtail")},
    tariff, ef:g("ef")};
}
function IRR(cfs){
  const f=r=>cfs.reduce((s,c,i)=>s+c/Math.pow(1+r,i),0);
  let lo=-0.95, hi=1.5, flo=f(lo), fhi=f(hi);
  if(!isFinite(flo)||!isFinite(fhi)||flo*fhi>0) return null;
  for(let i=0;i<120;i++){ const m=(lo+hi)/2, fm=f(m); if(flo*fm<=0){hi=m;} else {lo=m;flo=fm;} }
  return (lo+hi)/2;
}
function annuity(P,i,n){ return n<=0?0: i===0? P/n : P*i/(1-Math.pow(1+i,-n)); }

const CONTRACTS = {
  fund:{name:"Dana bergulir antarkampus (jalur A)", short:"Dana", risk:"Kampus mencicil sebagian penghematan bersih ke dana hingga lunas, lalu seluruh penghematan menjadi milik kampus. Kampus menanggung O&M dan M&V.", legal:"Dana di jendela pendanaan BPDLH (PMK 124/2020); kedudukan PTN sebagai debitur dikonfirmasi pada Fase 0.", ok:true, src:"bpdlh-pmk"},
  perf:{name:"Sewa tetap + jaminan produksi (jalur B)", short:"Sewa", risk:"Sewa tetap 90% penghematan tahun pertama; sewa dipotong bila produksi terverifikasi di bawah kurva proyeksi. ESCO menanggung O&M dan M&V.", legal:"Sewa aset pola BOT melalui KSO (PMK 129/2020); M&V bersertifikat (Permen ESDM 1/2026). Tidak menjual kWh.", ok:true, src:"permen1-2026"},
  shared:{name:"Shared savings", short:"Shared", risk:"Risiko produksi dibagi sesuai porsi penghematan.", legal:"Pola shared saving (Permen ESDM 1/2026). Sulit dibiayai bila ESCO kecil.", ok:true, src:"permen1-2026"},
  ppa:{name:"PPA (beli per kWh)", short:"PPA", risk:"ESCO menanggung produksi; kampus membeli kWh.", legal:"Berisiko: penjualan listrik oleh swasta memerlukan wilayah usaha.", ok:false, src:"wilus"}
};
function contractEval(model, res){
  const a=A(), g=k=>a[k].v;
  if(!res || !res.comps.length) return null;
  const T=Math.min(Math.round(g("term")),res.N), r=g("disc")/100, perf=g("perf")/100;
  if(model==="fund"){
    const share=(g("fundShare")||90)/100, rf=(g("fundRate")||0)/100;
    let debt=res.capex0, ulmNPV=0, paidY1=0, payoff=null, paidTot=0, savTot=0;
    res.yrs.forEach((o,i)=>{ const y=i+1, df=Math.pow(1+r,y), aSav=o.savings*perf, net=aSav-o.opex-o.repl-o.capexY;
      let pay=0; if(debt>1){ debt*=1+rf; pay=Math.min(share*Math.max(net,0),debt); debt-=pay; if(debt<=1&&payoff==null) payoff=y; }
      if(y===1) paidY1=pay; paidTot+=pay; savTot+=aSav; ulmNPV+=(net-pay)/df; });
    return {ulmNPV, escoIRR:null, paidY1, T:res.N, payoff, debtLeft:debt, escoShare: savTot>0? paidTot/savTot : null, fund:true};
  }
  const fixedFee=0.9*res.y1.savings;
  const equity=res.capex0*(1-g("debt")/100), loan=res.capex0*g("debt")/100;
  const tenor=Math.round(g("tenor")), ds=annuity(loan,g("rate")/100,tenor);
  let ulmNPV=0, paidY1=0, paidTot=0, savTot=0; const esco=[-equity];
  res.yrs.forEach((o,i)=>{
    const y=i+1, df=Math.pow(1+r,y), aSav=o.savings*perf, aKWh=o.used*perf;
    if(y<=T){
      let pay=0;
      if(model==="perf"){ pay=fixedFee; if(aKWh<o.used) pay-=(o.used-aKWh)*o.tariff; pay=Math.max(0,pay); }
      if(model==="shared") pay=0.85*aSav;
      if(model==="ppa") pay=0.95*o.tariff*aKWh;
      if(y===1) paidY1=pay;
      paidTot+=pay; savTot+=aSav;
      ulmNPV+=(aSav-pay)/df;
      esco.push(pay-o.opex-o.repl-o.capexY-(y<=tenor?ds:0));
    } else ulmNPV+=(aSav-o.opex-o.repl-o.capexY)/df;
  });
  return {ulmNPV, escoIRR:IRR(esco), paidY1, T, ds, equity, loan, escoShare: savTot>0? paidTot/savTot : null};
}
/* M7: berapa proyek yang dapat dibiayai dana bergulir dari modal awal tertentu dalam N tahun */
function fundRevolve(res, seedRp, years){
  const a=A(), g=k=>a[k].v, C=res.capex0, share=(g("fundShare")||90)/100, rf=(g("fundRate")||0)/100;
  if(!C||C<=0) return null;
  let bal=seedRp, projs=[], n=0; const starts=[];
  for(let yr=0; yr<=years; yr++){
    while(bal>=C-1){ bal-=C; projs.push({age:0,debt:C}); n++; starts.push(yr); }
    projs.forEach(p=>{ p.age++; if(p.debt<=1||p.age>res.yrs.length) return; p.debt*=1+rf; const o=res.yrs[p.age-1];
      const net=o.savings-o.opex-o.repl-o.capexY, pay=Math.min(share*Math.max(net,0),p.debt); p.debt-=pay; bal+=pay; });
  }
  return {n, base:Math.floor(seedRp/C), starts};
}

const CALC = {
  gen:{t:"Produksi energi terbarukan", f:"E_PV,y = P x H x 365 x PR x (1-d)^(y-1)\nE_bio = sisa makanan x 0,11 m³/kg x 9,97 kWh/m³ x efisiensi genset x 261 hari", keys:["pvKWp","H","PR","deg","wasteKg","ch4","genEff"]},
  used:{t:"Listrik EBT yang terpakai", f:"Per jenis hari: min(PV harian, beban siang harian)\n+ efisiensi BESS x min(kelebihan PV, 0,9 x kapasitas BESS), dibatasi beban malam\n+ E_biogas\nKelebihan lain terbuang: ekspor tidak dihargai (Permen ESDM 2/2024).", keys:["loadMWh","dayShare","wkendF","bessKWh","rte"]},
  share:{t:"Pangsa EBT", f:"Pangsa = E_terpakai / konsumsi tahunan", keys:["loadMWh"]},
  cost:{t:"Biaya listrik baseline", f:"Biaya = konsumsi tahunan x tarif golongan terpilih", keys:["loadMWh"]},
  sav:{t:"Penghematan", f:"Kotor_y = E_terpakai,y x tarif x (1+g)^(y-1)\nBersih_y = Kotor_y - O&M - M&V - penggantian", keys:["esc","omPV","omBESS","omBio","mv"]},
  co2:{t:"Emisi terhindari", f:"tCO₂ = E_terpakai (MWh) x faktor emisi grid. Rentang: batas bawah (asumsi faktor emisi) hingga 1,163 tCO₂/MWh (faktor regional Barito 2014, JCM).", keys:["ef"]},
  npv:{t:"NPV", f:"NPV = -CAPEX_0 + Σ (Kotor_y - O&M_y - Ganti_y - CAPEX_y) / (1+r)^y", keys:["disc","life","capexPV","capexBESS","capexBio"]},
  irr:{t:"IRR", f:"r yang membuat NPV = 0 (metode bisection)", keys:[]},
  pb:{t:"Payback sederhana", f:"Tahun pertama arus kas kumulatif >= 0 (interpolasi linier)", keys:[]},
  lcoe:{t:"LCOE", f:"LCOE = [CAPEX_0 + Σ (O&M + Ganti + CAPEX_y)/(1+r)^y] / Σ E_terpakai,y/(1+r)^y\nDihitung atas energi terpakai, bukan energi terproduksi.", keys:["disc"]},
  capex:{t:"CAPEX", f:"PV: kWp x CAPEX/kWp; BESS: kWh x CAPEX/kWh; Biogas: paket digester + genset", keys:["capexPV","capexBESS","capexBio"]},
  alloc:{t:"Alokasi PV per gedung", f:"kWp gedung = kWp skenario x (luas tapak konseptual gedung / total luas tapak kandidat)\nLuas tapak konseptual bukan luas atap nyata.", keys:["pvKWp","m2kWp"]},
  ready:{t:"Kesiapan replikasi", f:"Skor = kriteria terpenuhi / kriteria yang diketahui. Penilaian kualitatif penulis.", keys:[]},
  esco:{t:"Evaluasi kontrak", f:"Kampus: Σ (penghematan aktual - pembayaran ke ESCO)/(1+r)^y selama kontrak + penghematan bersih setelah serah terima.\nESCO: -ekuitas, lalu pembayaran - O&M - M&V - ganti - cicilan pinjaman.\nDana bergulir (jalur A): cicilan = porsi x (penghematan - O&M - M&V - ganti) hingga pokok (+bunga dana) lunas; manfaat kampus = sisanya, lalu 100% setelah lunas.\nSewa + jaminan (jalur B): sewa tetap 90% penghematan th-1, dipotong (kurva proyeksi - produksi terverifikasi) x tarif. Shared: 85% penghematan aktual. PPA: 0,95 x tarif x kWh.", keys:["term","debt","rate","tenor","perf","fundShare","fundRate"]},
  fund:{t:"Dana bergulir: jumlah proyek", f:"Setiap tahun, cicilan semua proyek aktif masuk ke dana; setiap kali saldo >= CAPEX satu proyek, satu proyek baru dibiayai. Jumlah proyek dihitung hingga tahun ke-20.", keys:["fundSeed","fundShare","fundRate"]}
};

const LIMITS = [
  "Belum ada data konsumsi, tagihan, daya tersambung atau profil beban kampus yang terukur; konsumsi memakai placeholder SIMULATED. Ketiadaan data energi kampus yang terbuka adalah bagian masalah yang dijawab tahap Asesmen LENTERA.",
  "Model 3D adalah model konseptual. Posisi, bentuk, tinggi dan luas atap gedung tidak disurvei.",
  "Model energi memakai rata-rata harian tanpa variasi musim, cuaca dan libur semester.",
  "Faktor emisi memakai rentang grid Barito 0,653-1,163 tCO2/MWh (JCM); nilai resmi Kepmen ESDM 163.K/2021 belum terbaca.",
  "Dana bergulir memakai modal konsesional; keunggulannya dibanding jalur ESCO terutama berasal dari biaya modal. Sumber modal awal dan kedudukan PTN sebagai debitur BPDLH belum dikonfirmasi.",
  "BESS dinilai hanya dari penyerapan kelebihan PV; tidak ada tarif waktu (WBP/LWBP) dalam model.",
  "CAPEX biogas dan beberapa biaya O&M adalah asumsi penulis tanpa sumber.",
  "Kepatuhan hukum skema kontrak perlu ditelaah ahli hukum; kuota PLTS atap PLN harus diverifikasi.",
  "Studi ITK adalah studi desain/kelayakan, bukan bukti aset terpasang."
];
