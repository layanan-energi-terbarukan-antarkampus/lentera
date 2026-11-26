"use strict";
/* ================= STATE ================= */
const S = {
  page:"beranda", campus:"ulm", period:"y1", scen:"pv", tariff:"S2", contract:"fund",
  custom:{pv:800, bess:300, bio:true, phase:false},
  layers:{bld:true, pv:true, prop:true, bio:true, flow:true, labels:true},
  view:"3d", time:"day", sel:null, portPattern:"single", fact:0
};
const A = () => ASM[S.campus];
const $ = s => document.querySelector(s);
const esc = s => String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nf = (v,d=0) => (v==null||!isFinite(v)) ? "--" : Number(v).toLocaleString("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d});
const minus = s => s.replace(/^-/, "−");
function rp(v,short){ if(v==null||!isFinite(v)) return "--"; const s=v<0?"−":""; v=Math.abs(v);
  if(v>=1e12) return s+"Rp"+nf(v/1e12,2)+" T"; if(v>=1e9) return s+"Rp"+nf(v/1e9,2)+" M"; if(v>=1e6) return s+"Rp"+nf(v/1e6,0)+" jt"; return s+"Rp"+nf(v,0); }
const mwh = (k,d=0) => k==null ? "--" : nf(k/1000,d);
const pct = (v,d=1) => (v==null||!isFinite(v)) ? "--" : minus(nf(v*100,d))+"%";
const SBC = {[ST.ACT]:"sb-act",[ST.SEC]:"sb-sec",[ST.SIM]:"sb-sim",[ST.NA]:"sb-na"};
const badge = (st, ref) => `<button class="sb ${SBC[st]}" data-ref="${ref||""}" title="Lihat sumber atau rumus">${st}</button>`;
function toast(t){ const el=$("#toast"); el.textContent=t; el.style.display="block"; clearTimeout(toast.t); toast.t=setTimeout(()=>el.style.display="none",2600); }

const PAGES = [["beranda","Beranda"],["peta","Peta kampus"],["asesmen","Asesmen"],["simulasi","Simulasi"],["keuangan","Keuangan"],["kemitraan","Kemitraan"],["dampak","Dampak"]];
const PERIODS = {y1:"Tahun ke-1", m1:"Per bulan", avg:"Rata-rata/th", life:"Umur proyek"};
const PERIOD_LONG = {y1:"tahun operasi ke-1", m1:"per bulan pada tahun ke-1", avg:"rata-rata per tahun", life:"total umur proyek"};

function curRes(){ return simulate(S.scen) || simulate("pv"); }
function pick(res,f){ if(!res||!res.y1) return 0; if(S.period==="y1") return res.y1[f]; if(S.period==="m1") return res.y1[f]/12; const t=res.yrs.reduce((s,o)=>s+o[f],0); return S.period==="avg"? t/res.N : t; }
function periodFactor(res){ return S.period==="m1"?1/12 : S.period==="life"? res.N : 1; }
function pvAlloc(res){ const out={}; const tot=res? res.comps.filter(c=>c.t==="pv").reduce((s,c)=>s+c.size,0):0;
  const c=BUILDINGS[S.campus].filter(b=>b.pv), area=c.reduce((s,b)=>s+b.w*b.d,0); c.forEach(b=>out[b.id]=tot*b.w*b.d/area); return out; }

/* ================= DRAWER ================= */
function openDrawer(ref){
  const d=$("#drawer"); let h="";
  if(!ref) h=`<h3>Belum ada sumber</h3><p class="note">Nilai ini berstatus NOT AVAILABLE, atau posisi konseptual tanpa rujukan.</p>`;
  else if(ref.startsWith("src:")){ const s=SOURCES[ref.slice(4)]; if(s) h=`<h3>Sumber</h3><div class="kv"><div>Judul</div><div>${esc(s.title)}</div><div>Penerbit</div><div>${esc(s.pub)}</div><div>Diakses</div><div>${ACCESSED}</div><div>Tautan</div><div><a href="${s.url}" target="_blank" rel="noopener">${esc(s.url)}</a></div>${s.note?`<div>Catatan</div><div>${esc(s.note)}</div>`:""}</div>`; }
  else if(ref.startsWith("as:")){ const k=ref.slice(3), x=A()[k]; h=`<h3>${esc(x.label)}</h3><div class="kv"><div>Nilai</div><div class="tnum">${x.v==null?"--":nf(x.v,2)} ${esc(x.unit)}</div><div>Status</div><div>${badge(x.st,"")}</div><div>Keterangan</div><div>${esc(x.note||"")}</div>${x.ref?`<div>Sumber</div><div><a href="${SOURCES[x.ref].url}" target="_blank" rel="noopener">${esc(SOURCES[x.ref].title)}</a></div>`:""}</div><p class="note">Ubah nilainya di halaman Simulasi atau Asesmen.</p>`; }
  else if(ref.startsWith("calc:")){ const c=CALC[ref.slice(5)]; if(c) h=`<h3>${esc(c.t)}</h3><div class="formula">${esc(c.f)}</div>${c.keys.length?`<p class="eyebrow" style="margin:14px 0 6px">Asumsi yang dipakai</p><table>${c.keys.map(k=>{const x=A()[k];return `<tr><td>${esc(x.label)}</td><td class="r">${x.v==null?"--":nf(x.v,2)} <span class="dim">${esc(x.unit)}</span></td><td>${badge(x.st,"as:"+k)}</td></tr>`}).join("")}</table>`:""}<p class="note" style="margin-top:12px">Tarif: ${esc(TARIFFS[S.tariff].label)} Rp${nf(TARIFFS[S.tariff].v,2)}/kWh. Semua hasil berstatus SIMULATED.</p>`; }
  d.innerHTML=`<div class="row" style="margin-bottom:12px"><span class="sp"></span><button class="btn" id="dClose">Tutup</button></div>`+h;
  d.classList.add("on"); $("#dClose").onclick=()=>d.classList.remove("on"); $("#dClose").focus();
}
document.addEventListener("click",e=>{ const b=e.target.closest(".sb[data-ref]"); if(b){ e.preventDefault(); openDrawer(b.dataset.ref||null); }});
document.addEventListener("keydown",e=>{ if(e.key==="Escape") $("#drawer").classList.remove("on"); });

/* ================= CHARTS ================= */
function niceStep(v){ if(v<=0) return 1; const p=Math.pow(10,Math.floor(Math.log10(v))), n=v/p; return (n<=1?1:n<=2?2:n<=5?5:10)*p; }
function vbars(cats, series, opt={}){
  const W=opt.w||640, H=opt.h||240, L=56, R=10, T=16, B=30;
  const all=series.flatMap(s=>s.values).concat(opt.line?opt.line.values:[]).filter(v=>v!=null&&isFinite(v));
  const mx=Math.max(0,...all), mn=Math.min(0,...all), step=niceStep((mx-mn)/4||1);
  const top=Math.ceil(mx/step)*step||step, bot=Math.floor(mn/step)*step, nt=Math.round((top-bot)/step);
  const y=v=>T+(H-T-B)*(top-v)/(top-bot||1), gw=(W-L-R)/cats.length, bw=Math.min(26,(gw*.7)/series.length);
  let g="";
  for(let i=0;i<=nt;i++){ const v=bot+step*i; g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="#1D3B32"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end" font-size="10.5" fill="#7F8A84">${minus(opt.fmt?opt.fmt(v):nf(v))}</text>`; }
  g+=`<line x1="${L}" x2="${W-R}" y1="${y(0)}" y2="${y(0)}" stroke="#5F8F4A"/>`;
  cats.forEach((c,i)=>{ const x0=L+gw*i+(gw-bw*series.length)/2;
    series.forEach((s,j)=>{ const v=s.values[i]; if(v==null) return; const yy=Math.min(y(v),y(0)), hh=Math.max(Math.abs(y(v)-y(0)),.8); const col=typeof s.color==="function"?s.color(v,i):s.color;
      g+=`<rect x="${x0+j*bw+1}" y="${yy}" width="${bw-3}" height="${hh}" rx="2" fill="${col}"><title>${esc(c)} - ${esc(s.name)}: ${minus(opt.fmt?opt.fmt(v):nf(v))}</title></rect>`;
      if(opt.labels) g+=`<text x="${x0+j*bw+bw/2}" y="${v>=0?yy-5:yy+hh+12}" text-anchor="middle" font-size="11" fill="#FCFDFC">${minus(opt.fmt?opt.fmt(v):nf(v))}</text>`; });
    if(!opt.skip||i%opt.skip===0) g+=`<text x="${L+gw*i+gw/2}" y="${H-B+18}" text-anchor="middle" font-size="11" fill="#BCBFB7">${esc(c)}</text>`; });
  if(opt.line){ const pts=opt.line.values.map((v,i)=>`${L+gw*i+gw/2},${y(v)}`).join(" "); g+=`<polyline points="${pts}" fill="none" stroke="${opt.line.color}" stroke-width="2.2" stroke-linejoin="round"/>`;
    const k=opt.line.values.length-1; g+=`<circle cx="${L+gw*k+gw/2}" cy="${y(opt.line.values[k])}" r="4" fill="${opt.line.color}"/>`; }
  const leg=(opt.legend||[]).map(l=>`<span style="margin-right:16px"><span class="sw" style="background:${l[1]}"></span>${esc(l[0])}</span>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>${leg?`<div class="note" style="margin-top:6px">${leg}</div>`:""}`;
}
function donut(parts, center, sub){
  const tot=parts.reduce((s,p)=>s+p.value,0)||1, r=46, C=2*Math.PI*r; let off=0, g="";
  parts.forEach(p=>{ const len=C*p.value/tot; if(len>0.3) g+=`<circle cx="60" cy="60" r="${r}" fill="none" stroke="${p.color}" stroke-width="16" stroke-dasharray="${len-1.5} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"><title>${esc(p.label)}</title></circle>`; off+=len; });
  return `<div class="donut"><svg viewBox="0 0 120 120" style="width:128px;flex:none" role="img"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#0A251F" stroke-width="16"/>${g}<text x="60" y="58" text-anchor="middle" font-size="17" fill="#FCFDFC" style="font-family:var(--f-display)">${center||""}</text><text x="60" y="75" text-anchor="middle" font-size="10" fill="#BCBFB7">${sub||""}</text></svg>
  <div class="lg">${parts.map(p=>`<span><span class="sw" style="background:${p.color}"></span><span class="lt">${esc(p.label)}</span><b>${pct(p.value/tot,0)}</b></span>`).join("")}</div></div>`;
}
function tornado(rows, base, fmt){
  const W=420, rh=30, L=118, R=14, H=rows.length*rh+26;
  const ext=Math.max(...rows.flatMap(r=>[Math.abs(r.lo-base),Math.abs(r.hi-base)]))||1, cx=L+(W-L-R)/2, sc=(W-L-R)/2/ext;
  let g=`<line x1="${cx}" x2="${cx}" y1="2" y2="${H-20}" stroke="#5F8F4A"/>`;
  rows.forEach((r,i)=>{ const y=6+i*rh, x1=cx+(r.lo-base)*sc, x2=cx+(r.hi-base)*sc;
    g+=`<text x="${L-8}" y="${y+15}" text-anchor="end" font-size="11.5" fill="#BCBFB7">${esc(r.label)}</text>`;
    g+=`<rect x="${Math.min(cx,x1)}" y="${y+4}" width="${Math.max(Math.abs(x1-cx),.5)}" height="16" rx="2" fill="#E8907F"><title>−20%: ${fmt(r.lo)}</title></rect>`;
    g+=`<rect x="${Math.min(cx,x2)}" y="${y+4}" width="${Math.max(Math.abs(x2-cx),.5)}" height="16" rx="2" fill="#AED458"><title>+20%: ${fmt(r.hi)}</title></rect>`; });
  g+=`<text x="${cx}" y="${H-5}" text-anchor="middle" font-size="10.5" fill="#7F8A84">NPV dasar ${fmt(base)}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}</svg><div class="note"><span class="sw" style="background:#E8907F"></span>parameter −20% <span class="sw" style="background:#AED458;margin-left:12px"></span>parameter +20%</div>`;
}
const kpi=(lab,val,unit,st,ref,foot="",cls="")=>`<div class="card kpi ${cls}"><div class="lab">${lab}</div><div class="val">${val}${unit?`<small>${unit}</small>`:""}</div><div class="foot"><span>${foot}</span>${badge(st,ref)}</div></div>`;

/* ================= NAV / RAIL / ROUTE ================= */
function buildNav(){ $("#navLinks").innerHTML=PAGES.map(p=>`<a href="#${p[0]}" data-p="${p[0]}">${p[1]}</a>`).join(""); }
function renderRail(){
  const ch=(grp,items,cur,dis)=>`<div class="chips">${items.map(([k,l])=>`<button class="chip ${k===cur?"on":""}" data-g="${grp}" data-k="${k}" ${dis&&dis(k)?"disabled title=\"Asumsi bahan baku belum memadai\"":""}>${l}</button>`).join("")}</div>`;
  $("#rail").innerHTML=`
   <div class="grp"><p class="eyebrow">Kampus</p>${ch("campus",[["ulm","ULM - pilot"],["itk","ITK - pembanding"]],S.campus)}</div>
   <div class="grp"><p class="eyebrow">Skenario</p>${ch("scen",Object.entries(SCEN).map(([k,s])=>[k,s.name]),S.scen,k=>k==="pvbio"&&!bioAdequate(A()))}</div>
   <div class="grp"><p class="eyebrow">Tarif PLN</p>${ch("tariff",Object.entries(TARIFFS).map(([k,t])=>[k,t.label.split("/")[0]]),S.tariff)}<p class="note" style="margin:6px 0 0;font-size:11.5px">Rp${nf(TARIFFS[S.tariff].v,2)}/kWh. Golongan kampus belum diketahui.</p></div>
   <div class="grp"><p class="eyebrow">Kontrak</p>${ch("contract",Object.entries(CONTRACTS).map(([k,c])=>[k,c.short]),S.contract)}</div>
   <div class="grp"><p class="eyebrow">Periode</p>${ch("period",Object.entries(PERIODS),S.period)}</div>
   <div class="legend"><p class="eyebrow" style="color:var(--muted)">Status data</p>
     <span>${badge(ST.ACT,"")} diukur di kampus</span><span>${badge(ST.SEC,"")} sumber terbit</span><span>${badge(ST.SIM,"")} asumsi / hitungan</span><span>${badge(ST.NA,"")} belum ada data</span>
     <span class="note" style="font-size:11.5px">Klik status untuk melihat sumber atau rumus.</span></div>`;
  $("#rail").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{ const g=b.dataset.g, k=b.dataset.k;
    if(g==="campus"){ S.campus=k; S.sel=null; } else if(g==="scen") S.scen=k; else if(g==="tariff") S.tariff=k; else if(g==="contract") S.contract=k; else if(g==="period") S.period=k;
    render(); });
}
function route(){
  let h=(location.hash||"#beranda").slice(1); if(h==="alur"){ h="beranda"; } if(!PAGES.find(p=>p[0]===h)) h="beranda";
  S.page=h;
  $("#home").classList.toggle("on",h==="beranda"); $("#shell").classList.toggle("on",h!=="beranda");
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("on",p.id===h));
  document.querySelectorAll("#navLinks a").forEach(a=>a.classList.toggle("on",a.dataset.p===h));
  if(location.hash==="#alur") setTimeout(()=>document.getElementById("alur").scrollIntoView({behavior:"smooth"}),50); else window.scrollTo(0,0);
  if(H3D) H3D.setActive(h==="beranda"); if(M3D) M3D.setActive(h==="peta" && S.view==="3d");
  render();
}

/* ================= BERANDA ================= */
const FACTS=[
  {big:"#103", txt:"Peringkat nasional ULM untuk Energy & Climate Change di UI GreenMetric, padahal #4 untuk infrastruktur.", ref:"uigm-ulm"},
  {big:"4,56-5,03", txt:"kWh/m²/hari potensi energi surya wilayah monsun Kalimantan (proyeksi RCP4.5).", ref:"irr-kal"},
  {big:"6 pola", txt:"usaha jasa konservasi energi yang diakui Permen ESDM 1/2026, termasuk energy as a service.", ref:"permen1-2026"}
];
function renderFact(){ const f=FACTS[S.fact];
  $("#fact").innerHTML=`<div class="big">${f.big}</div><div class="txt">${f.txt}</div><div class="foot"><button class="sb sb-sec" data-ref="src:${f.ref}">Secondary</button><div class="dots">${FACTS.map((_,i)=>`<button class="${i===S.fact?"on":""}" data-i="${i}" aria-label="Fakta ${i+1}"></button>`).join("")}</div></div>`;
  $("#fact").querySelectorAll(".dots button").forEach(b=>b.onclick=()=>{ S.fact=+b.dataset.i; renderFact(); }); }
function renderHome(){
  renderFact();
  $("#why").innerHTML=[
    ["#103 vs #4","Peringkat nasional ULM di UI GreenMetric: unggul di infrastruktur, tertinggal di energi dan perubahan iklim.",badge(ST.SEC,"src:uigm-ulm")],
    ["Rp0","Nilai kelebihan listrik PLTS atap yang masuk ke jaringan PLN. Kapasitas harus dirancang untuk dipakai sendiri.",badge(ST.SEC,"src:permen2-2024")],
    ["Modal","ESCO kecil sulit mengakses pinjaman bank, sehingga model shared savings jarang berhasil di Indonesia.",badge(ST.SEC,"src:esco-cpi")],
    ["--","Data konsumsi listrik kampus belum terbuka untuk publik. Tahap pertama LENTERA adalah audit energi dan pembukaan data.",badge(ST.NA,"")]
  ].map(c=>`<div class="card"><div class="big">${c[0]}</div><p class="note" style="margin:0 0 12px">${c[1]}</p>${c[2]}</div>`).join("");
  $("#flow").innerHTML=[
    ["01","Asesmen","Audit energi, data atap, iradiasi dan bahan baku. Data kampus dibuka dan diberi status.","asesmen"],
    ["02","Portofolio","Teknologi dipilih per lokasi, lalu diuji dalam simulasi teknis dan finansial.","simulasi"],
    ["03","Pembiayaan kinerja","Dana bergulir antarkampus (jalur A) dan kontrak ESCO (jalur B) yang saling melengkapi. Tanpa investasi awal dari kampus pengguna.","kemitraan"],
    ["04","Verifikasi","Verifikator M&V bersertifikat mengukur energi dan penghematan secara independen.","dampak"],
    ["05","Replikasi","Kampus jangkar melayani kampus di klasternya; penghematan mengisi ulang dana untuk kampus berikutnya.","kemitraan"]
  ].map(s=>`<a href="#${s[3]}"><span class="n">${s[0]}</span><h3>${s[1]}</h3><p>${s[2]}</p></a>`).join("");
  $("#duo").innerHTML=["ulm","itk"].map(k=>{const c=CAMPUS[k]; return `<div class="card"><p class="eyebrow">${c.role}</p><h3 style="font-size:20px;margin:6px 0 2px">${c.name}</h3><p class="note" style="margin:0 0 12px">${c.site}</p><table>${c.facts.map(f=>`<tr><td class="dim">${esc(f[0])}</td><td>${esc(f[1])}</td><td class="r">${badge(f[2],f[3]?"src:"+f[3]:"")}</td></tr>`).join("")}</table></div>`}).join("");
}

/* ================= PETA ================= */
let H3D=null, M3D=null;
function state3d(campus){ const res=curRes(); return {campus:campus||S.campus, alloc:pvAlloc(res), m2kWp:A().m2kWp.v, hasPV:res.comps.some(c=>c.t==="pv"), hasBess:res.comps.some(c=>c.t==="bess"), bessKWh:res.comps.filter(c=>c.t==="bess").reduce((s,c)=>s+c.size,0), hasBio:res.comps.some(c=>c.t==="bio"), layers:S.layers}; }
function init3D(){
  if(!window.L3D) return;
  try{
    H3D=L3D.create($("#hero3d"),{mode:"hero", time:"dusk", labels:false, interactive:false});
    const sv=S.campus; S.campus="ulm"; H3D.update(state3d("ulm")); S.campus=sv;
    $("#hero").dataset.time="dusk";
    M3D=L3D.create($("#map3d"),{mode:"map", time:S.time, labels:true, interactive:true,
      onSelect:id=>{ S.sel=id; renderBldPanel(); },
      onHover:(id,e)=>{ const tip=$("#tip"); if(!id){ tip.style.display="none"; return; } const b=BUILDINGS[S.campus].find(x=>x.id===id), box=$("#mapbox").getBoundingClientRect(), kw=pvAlloc(curRes())[id]||0;
        tip.innerHTML=`<b>${esc(b.name)}</b><br><span class="dim">${esc(b.type)} - keberadaan ${b.exist}</span>${kw?`<br>PV usulan ${nf(kw,0)} kWp (SIMULATED)`:""}`; tip.style.display="block"; tip.style.left=Math.min(e.clientX-box.left+14,box.width-260)+"px"; tip.style.top=(e.clientY-box.top+14)+"px"; }});
    M3D.update(state3d()); M3D.setActive(S.page==="peta"&&S.view==="3d"); H3D.setActive(S.page==="beranda");
    $("#mzIn").onclick=()=>M3D.zoom(.8); $("#mzOut").onclick=()=>M3D.zoom(1.25); $("#mrL").onclick=()=>M3D.rotate(-Math.PI/4); $("#mrR").onclick=()=>M3D.rotate(Math.PI/4); $("#mReset").onclick=()=>M3D.reset();
  }catch(err){ console.error(err); $("#nogl").style.display="grid"; }
}
window.addEventListener("l3d-ready", init3D);
setTimeout(()=>{ if(!window.L3D){ $("#nogl").style.display="grid"; } }, 15000);

function plan2d(){
  const L=SCENE_LAYOUT[S.campus], res=curRes(), al=pvAlloc(res), hasPV=res.comps.some(c=>c.t==="pv"), hasB=res.comps.some(c=>c.t==="bess"), hasBio=res.comps.some(c=>c.t==="bio");
  const P=poly=>poly.map(p=>p.join(",")).join(" ");
  let g=`<rect x="-80" y="-40" width="520" height="340" fill="#203f2b"/>`;
  L.lawn.forEach(p=>g+=`<polygon points="${P(p)}" fill="#2f5a3a"/>`); L.water.forEach(w=>g+=`<polygon points="${P(w.poly)}" fill="#1f5866"/>`);
  L.roads.forEach(p=>g+=`<polygon points="${P(p)}" fill="#2c3135"/>`); L.paths.forEach(p=>g+=`<polygon points="${P(p)}" fill="#8f8a7d"/>`); L.park.forEach(p=>g+=`<polygon points="${P(p.poly)}" fill="#353b40" stroke="#6b6f6a" stroke-dasharray="2 3"/>`);
  BUILDINGS[S.campus].forEach(b=>{ const kw=al[b.id]||0, sel=S.sel===b.id;
    g+=`<g data-id="${b.id}" style="cursor:pointer"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.d}" fill="#E4E2DA" stroke="${sel?"#AED458":"#0A251F"}" stroke-width="${sel?2:1}"/>`;
    if(kw && S.layers.pv){ const f=Math.min(1,kw*A().m2kWp.v/((b.w-4)*(b.d-6))); g+=`<rect x="${b.x+2}" y="${b.y+b.d-3-(b.d-6)*f}" width="${b.w-4}" height="${(b.d-6)*f}" fill="#13284a" stroke="#D99A35" stroke-dasharray="3 2"/>`; }
    if(S.layers.labels) g+=`<text x="${b.x+b.w/2}" y="${b.y-3}" text-anchor="middle" font-size="7" fill="#FCFDFC">${esc(b.name)}</text>`; g+=`</g>`; });
  if(S.layers.prop && hasPV){ const h=L.hub; g+=`<rect x="${h.x}" y="${h.y}" width="${h.w}" height="${h.d}" fill="#E7E2D4" stroke="#D99A35"/>`; if(hasB){ const b=L.bess; g+=`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.d}" fill="#D99A35"/>`; } }
  if(S.layers.bio && hasBio) g+=`<circle cx="${L.bio.x}" cy="${L.bio.y}" r="${L.bio.r}" fill="#D99A35"/>`;
  $("#plan2d").innerHTML=`<svg viewBox="-70 -30 500 320" style="width:100%;height:100%">${g}<text x="-60" y="282" font-size="8" fill="#D99A35">DENAH KONSEPTUAL - TIDAK DISURVEI</text></svg>`;
  $("#plan2d").querySelectorAll("g[data-id]").forEach(el=>el.onclick=()=>{ S.sel=el.dataset.id; if(M3D) M3D.select(S.sel); renderBldPanel(); plan2d(); });
}
function renderPeta(){
  $("#petaTitle").textContent=`Peta 3D ${CAMPUS[S.campus].short} - ${CAMPUS[S.campus].role.toLowerCase()}`;
  const LBL={bld:"Gedung",pv:"PV atap usulan",prop:"Hub dan BESS usulan",bio:"Biogas (jika skenario)",flow:"Aliran energi",labels:"Label gedung"};
  $("#layers").innerHTML=Object.entries(LBL).map(([k,l])=>`<label for="ly-${k}"><input type="checkbox" id="ly-${k}" data-k="${k}" ${S.layers[k]?"checked":""}>${l}</label>`).join("");
  $("#layers").querySelectorAll("input").forEach(i=>i.onchange=()=>{ S.layers[i.dataset.k]=i.checked; renderPeta(); });
  document.querySelectorAll("#segView button").forEach(b=>{ b.classList.toggle("on",b.dataset.v===S.view); b.onclick=()=>{ S.view=b.dataset.v; renderPeta(); }; });
  document.querySelectorAll("#segTime button").forEach(b=>{ b.classList.toggle("on",b.dataset.v===S.time); b.onclick=()=>{ S.time=b.dataset.v; if(M3D) M3D.setTime(S.time); $("#mapbox").dataset.time=S.time; renderPeta(); }; });
  $("#mapbox").dataset.time=S.time;
  $("#plan2d").style.display=S.view==="2d"?"block":"none"; $("#map3d").style.visibility=S.view==="3d"?"visible":"hidden"; document.querySelector(".mapctl").style.display=S.view==="3d"?"flex":"none";
  if(S.view==="2d") plan2d();
  if(M3D){ M3D.update(state3d()); M3D.select(S.sel); M3D.setActive(S.view==="3d"); }
  renderBldPanel();
}
function renderBldPanel(){
  const el=$("#bldPanel"), res=curRes(), al=pvAlloc(res), a=A(), b=BUILDINGS[S.campus].find(x=>x.id===S.sel), c=CAMPUS[S.campus];
  if(!b){ el.innerHTML=`<p class="eyebrow">${c.role}</p><h3 style="font-size:19px;margin:6px 0 2px">${c.name}</h3><p class="note" style="margin:0 0 12px">${c.site}</p>
    <table>${c.facts.map(f=>`<tr><td class="dim">${esc(f[0])}</td><td>${esc(f[1])}</td><td class="r">${badge(f[2],f[3]?"src:"+f[3]:"")}</td></tr>`).join("")}</table>
    <p class="eyebrow" style="margin:18px 0 6px">Aset usulan - ${SCEN[res.key].name}</p>
    <table>${res.comps.length?res.comps.map(x=>`<tr><td>${{pv:"PV atap",bess:"BESS",bio:"Biogas"}[x.t]}</td><td class="r">${nf(x.size,0)} ${{pv:"kWp",bess:"kWh",bio:"kg/hari"}[x.t]}</td><td class="dim">tahun ${x.yr}</td><td class="r">${badge(ST.SIM,"calc:capex")}</td></tr>`).join(""):`<tr><td class="dim">Tidak ada (baseline)</td></tr>`}</table>
    <p class="note" style="margin-top:12px">Klik gedung di peta untuk detail.</p>`; return; }
  const kw=al[b.id]||0;
  el.innerHTML=`<div class="row"><div><p class="eyebrow">${esc(b.type)}</p><h3 style="font-size:19px;margin:6px 0 0">${esc(b.name)}</h3></div><span class="sp"></span><button class="btn" id="bClose">Tutup</button></div>
   <table style="margin-top:12px">
    <tr><td class="dim">Keberadaan gedung</td><td>${b.exist===ST.SEC?"Terkonfirmasi di publikasi":"Belum diverifikasi (generik)"}</td><td class="r">${badge(b.exist,b.ref?"src:"+b.ref:"")}</td></tr>
    <tr><td class="dim">Posisi dan bentuk</td><td>Konseptual</td><td class="r">${badge(ST.NA,"")}</td></tr>
    <tr><td class="dim">Luas atap</td><td>--</td><td class="r">${badge(ST.NA,"as:roofM2")}</td></tr>
    <tr><td class="dim">Konsumsi listrik</td><td>--</td><td class="r">${badge(ST.NA,"")}</td></tr>
    <tr><td class="dim">PV usulan</td><td class="tnum">${kw?nf(kw,0)+" kWp":"--"}</td><td class="r">${kw?badge(ST.SIM,"calc:alloc"):""}</td></tr>
    <tr><td class="dim">Produksi PV/tahun</td><td class="tnum">${kw?nf(kw*a.H.v*a.PR.v*365/1000,0)+" MWh":"--"}</td><td class="r">${kw?badge(ST.SIM,"calc:gen"):""}</td></tr>
    <tr><td class="dim">Atap yang dibutuhkan</td><td class="tnum">${kw?nf(kw*a.m2kWp.v,0)+" m²":"--"}</td><td class="r">${kw?badge(a.m2kWp.st,"as:m2kWp"):""}</td></tr>
    ${b.studied?`<tr><td class="dim">Studi PLTS</td><td>Studi desain, bukan aset terpasang</td><td class="r">${badge(ST.SEC,"src:"+b.ref)}</td></tr>`:""}
   </table>`;
  $("#bClose").onclick=()=>{ S.sel=null; if(M3D) M3D.select(null); renderBldPanel(); if(S.view==="2d") plan2d(); };
}

/* ================= ASESMEN + PORTOFOLIO ================= */
const AS_FIELDS=["loadMWh","billMonth","connKVA","peakKW","opHours","roofM2","H","wasteKg","flow","head","wind","biomass"];
function screenTech(a){
  const has=k=>a[k].v!=null && a[k].st!==ST.NA, out=[]; const maxPV=has("roofM2")? a.roofM2.v/a.m2kWp.v:null;
  out.push({id:"pv",name:"PLTS atap",...(has("H")?(a.H.v>=3.5?{cls:"p-ok",v:"Layak (indikatif)",why:`Iradiasi ${nf(a.H.v,2)} kWh/m²/hari. ${maxPV?`Atap membatasi sekitar ${nf(maxPV,0)} kWp.`:"Kapasitas maksimum belum bisa ditentukan karena luas atap belum ada."}`}:{cls:"p-no",v:"Kurang layak",why:"Iradiasi rendah."}):{cls:"p-na",v:"Tidak dapat dinilai",why:"Iradiasi belum diisi."})});
  out.push({id:"bio",name:"Biogas",...(has("wasteKg")?(a.wasteKg.v>=100?{cls:a.wasteKg.st===ST.ACT?"p-ok":"p-mid",v:a.wasteKg.st===ST.ACT?"Layak (indikatif)":"Indikatif, perlu survei",why:`${nf(a.wasteKg.v,0)} kg/hari (${a.wasteKg.st}). Kontribusi kecil, sekitar ${nf(a.wasteKg.v*a.ch4.v*9.97*a.genEff.v,0)} kWh/hari.`}:{cls:"p-no",v:"Bahan baku kurang",why:"Di bawah 100 kg/hari."}):{cls:"p-na",v:"Tidak dapat dinilai",why:"Data sisa makanan belum ada."})});
  out.push({id:"biomass",name:"Biomassa",...(has("biomass")?(a.biomass.v>=1?{cls:"p-mid",v:"Perlu kajian",why:`${nf(a.biomass.v,1)} ton/hari residu.`}:{cls:"p-no",v:"Tidak layak",why:"Residu terlalu sedikit."}):{cls:"p-na",v:"Tidak dapat dinilai",why:"Kampus urban; data residu belum ada."})});
  out.push({id:"micro",name:"Mikrohidro",...((has("flow")&&has("head"))?(a.head.v>=2?{cls:"p-mid",v:"Perlu kajian",why:`Potensi sekitar ${nf(9.81*a.flow.v*a.head.v*0.7,1)} kW.`}:{cls:"p-no",v:"Tidak layak",why:`Head ${nf(a.head.v,1)} m terlalu rendah.`}):{cls:"p-na",v:"Tidak dapat dinilai",why:S.campus==="ulm"?"Debit dan head belum ada. Kampus di dataran rendah pasang surut, kemungkinan tidak layak (perlu verifikasi).":"Debit dan head belum ada."})});
  out.push({id:"wind",name:"Angin",...(has("wind")?(a.wind.v>=4?{cls:"p-mid",v:"Perlu kajian",why:`Rata-rata ${nf(a.wind.v,1)} m/detik.`}:{cls:"p-no",v:"Tidak layak",why:"Di bawah ambang 4 m/detik."}):{cls:"p-na",v:"Tidak dapat dinilai",why:"Data angin belum ada."})});
  const r=simulate("pv"), ex=r? r.life.curtail/r.N:0;
  out.push({id:"bess",name:"BESS",...(ex>1000?{cls:"p-ok",v:"Bernilai",why:`Ada sekitar ${mwh(ex,1)} MWh/tahun kelebihan PV untuk diserap.`}:{cls:"p-mid",v:"Nilai ekonomi rendah",why:"Produksi PV belum melebihi beban siang, dan tarif datar tidak memberi selisih harga siang-malam."})});
  return out;
}
function renderAsesmen(){
  const a=A();
  $("#asInputs").innerHTML=`<div class="asm" style="grid-template-columns:1fr 112px 150px">${AS_FIELDS.map(k=>{const x=a[k]; return `<label for="in-${k}">${esc(x.label)}<span class="u">${esc(x.unit)}${k==="loadMWh"?` - sekitar ${nf(x.v*1000/12,0)} kWh/bulan`:""}</span></label>
    <input type="number" id="in-${k}" data-k="${k}" step="any" value="${x.v==null?"":x.v}" placeholder="--">
    <select id="st-${k}" data-k="${k}" aria-label="Status ${esc(x.label)}">${Object.values(ST).map(s=>`<option ${s===x.st?"selected":""}>${s}</option>`).join("")}</select>`}).join("")}</div>
    <p class="note" style="margin:12px 0 0">Mengisi angka otomatis mengubah status NOT AVAILABLE menjadi SIMULATED. Pilih ACTUAL hanya untuk data yang benar-benar diukur di kampus.</p>`;
  $("#asInputs").querySelectorAll("input").forEach(i=>i.onchange=()=>{ const x=a[i.dataset.k], v=i.value===""?null:parseFloat(i.value);
    if(v==null && i.dataset.k==="loadMWh"){ toast("Konsumsi wajib untuk simulasi"); i.value=x.v; return; }
    x.v=v; if(v==null) x.st=ST.NA; else if(x.st!==ST.ACT) x.st=ST.SIM;
    if(i.dataset.k==="billMonth"&&v!=null) toast("Tarif efektif sekitar Rp"+nf(v*1e6/(a.loadMWh.v*1000/12),0)+"/kWh"); render(); });
  $("#asInputs").querySelectorAll("select").forEach(s=>s.onchange=()=>{ const x=a[s.dataset.k]; if(s.value===ST.NA && s.dataset.k==="loadMWh"){ toast("Konsumsi wajib untuk simulasi"); s.value=x.st; return; } x.st=s.value; if(s.value===ST.NA) x.v=null; render(); });
  const sc=screenTech(a);
  $("#asScreen").innerHTML=`<table><thead><tr><th>Teknologi</th><th>Hasil</th><th>Alasan</th></tr></thead><tbody>${sc.map(t=>`<tr><td><b style="font-weight:500">${t.name}</b></td><td><span class="pill ${t.cls}">${t.v}</span></td><td class="note">${t.why}</td></tr>`).join("")}</tbody></table>
   <p class="note" style="margin:12px 0 0">Ambang indikatif penulis: iradiasi minimal 3,5 kWh/m²/hari; sisa organik minimal 100 kg/hari; head minimal 2 m; angin minimal 4 m/detik. ${badge(ST.SIM,"")}</p>`;
  const PP={single:["Tunggal","pv"],hybrid:["Hibrida","pvbess"],phased:["Bertahap","phased"],custom:["Kustom","custom"]};
  $("#segPort").innerHTML=Object.entries(PP).map(([k,p])=>`<button data-k="${k}" class="${S.portPattern===k?"on":""}">${p[0]}</button>`).join("");
  $("#segPort").querySelectorAll("button").forEach(b=>b.onclick=()=>{ S.portPattern=b.dataset.k; S.scen=PP[b.dataset.k][1]; render(); });
  $("#portNote").textContent=`Terhubung ke skenario ${SCEN[S.scen].name}. Ubah ukuran di halaman Simulasi.`;
  const res=curRes(), scr=id=>sc.find(t=>t.id===id), pvK=res.comps.filter(c=>c.t==="pv").reduce((s,c)=>s+c.size,0), bK=res.comps.filter(c=>c.t==="bess").reduce((s,c)=>s+c.size,0), bio=res.comps.some(c=>c.t==="bio");
  const comp=keys=>{ const n=keys.filter(k=>a[k].v!=null&&a[k].st!==ST.NA).length, good=keys.filter(k=>a[k].st===ST.ACT||a[k].st===ST.SEC).length; return `<div class="row" style="gap:8px"><div class="bar" style="flex:1"><i style="width:${n/keys.length*100}%;background:${good===keys.length?"#AED458":"#D99A35"}"></i></div><span class="dim tnum" style="font-size:12px">${n}/${keys.length}</span></div>`; };
  const yPV=pvK*a.H.v*a.PR.v*365, yBio=bio?a.wasteKg.v*a.ch4.v*9.97*a.genEff.v*WD:0;
  const T=[
    {id:"pv",name:"PLTS atap",req:"Atap tanpa bayangan, iradiasi memadai, kuota PLN",cap:pvK?nf(pvK,0)+" kWp":"--",gen:pvK?mwh(yPV)+" MWh":"--",capex:pvK?rp(pvK*a.capexPV.v*1e6):"--",opex:pvK?rp(pvK*a.capexPV.v*1e6*a.omPV.v/100):"--",ops:"Pembersihan modul, inspeksi inverter",risk:"Kuota PLN, struktur atap, kelembapan lahan basah",keys:["H","roofM2","loadMWh","connKVA"]},
    {id:"bess",name:"BESS",req:"Kelebihan PV atau selisih tarif; ruang berventilasi",cap:bK?nf(bK,0)+" kWh":"--",gen:bK?mwh(res.y1.bessOut,1)+" MWh":"--",capex:bK?rp(bK*a.capexBESS.v*1e6):"--",opex:bK?rp(bK*a.capexBESS.v*1e6*a.omBESS.v/100):"--",ops:"BMS, manajemen suhu, proteksi kebakaran",risk:"Nilai rendah pada tarif datar; ganti baterai sekitar tahun ke-12",keys:["peakKW","loadMWh"]},
    {id:"bio",name:"Biogas",req:"Sisa makanan minimal 100 kg/hari, pemilahan di kantin",cap:bio?nf(a.wasteKg.v,0)+" kg/hari":"--",gen:bio?mwh(yBio,1)+" MWh":"--",capex:bio?rp(a.capexBio.v*1e6):"--",opex:bio?rp(a.capexBio.v*1e6*a.omBio.v/100):"--",ops:"Pemasukan bahan harian, pengurasan digestat",risk:"Pasokan turun saat libur, bau, CAPEX belum bersumber",keys:["wasteKg","ch4"]},
    {id:"biomass",name:"Biomassa",req:"Residu biomassa stabil minimal 1 ton/hari",cap:"--",gen:"--",capex:"--",opex:"--",ops:"Logistik bahan bakar, boiler atau gasifier",risk:"Emisi lokal, rantai pasok",keys:["biomass"]},
    {id:"micro",name:"Mikrohidro",req:"Head minimal 2 m dan debit sepanjang tahun",cap:"--",gen:"--",capex:"--",opex:"--",ops:"Intake, pembersihan sampah sungai",risk:"Pasang surut, sedimentasi",keys:["flow","head"]},
    {id:"wind",name:"Angin",req:"Kecepatan rata-rata minimal 4 m/detik",cap:"--",gen:"--",capex:"--",opex:"--",ops:"Inspeksi bilah dan menara",risk:"Turbulensi area perkotaan",keys:["wind"]}
  ];
  $("#portCards").innerHTML=T.map(t=>{const s=scr(t.id); return `<div class="card"><h3>${t.name}<span class="pill ${s.cls}">${s.v}</span></h3>
    <table><tr><td class="dim">Kebutuhan</td><td>${t.req}</td></tr><tr><td class="dim">Kapasitas</td><td class="tnum">${t.cap}</td></tr><tr><td class="dim">Produksi/tahun</td><td class="tnum">${t.gen}</td></tr><tr><td class="dim">CAPEX</td><td class="tnum">${t.capex}</td></tr><tr><td class="dim">OPEX/tahun</td><td class="tnum">${t.opex}</td></tr><tr><td class="dim">Operasional</td><td>${t.ops}</td></tr><tr><td class="dim">Risiko</td><td>${t.risk}</td></tr></table>
    <div style="margin-top:12px"><div class="row" style="margin-bottom:5px"><span class="dim" style="font-size:12px">Kelengkapan data</span><span class="sp"></span>${badge(t.cap==="--"?ST.NA:ST.SIM,t.cap==="--"?"":"calc:gen")}</div>${comp(t.keys)}</div></div>`;}).join("");
}

/* ================= SIMULASI ================= */
const SIM_KEYS=["loadMWh","dayShare","wkendF","H","PR","pvKWp","bessKWh","capexPV","capexBESS","omPV","wasteKg","capexBio","esc","disc","life","mv","ef"];
function renderSimulasi(){
  $("#simTitle").textContent=`Skenario ${SCEN[S.scen].name}`; $("#simDesc").textContent=`${SCEN[S.scen].desc} Tarif ${TARIFFS[S.tariff].label} Rp${nf(TARIFFS[S.tariff].v,2)}/kWh. Pilih skenario di panel kiri.`;
  const c=S.custom;
  $("#customBox").innerHTML=S.scen==="custom"?`<div class="card"><div class="row" style="gap:18px">
    <label class="row" for="cPV" style="gap:8px">PV <input id="cPV" type="number" step="50" value="${c.pv}" style="width:110px"> kWp</label>
    <label class="row" for="cB" style="gap:8px">BESS <input id="cB" type="number" step="50" value="${c.bess}" style="width:110px"> kWh</label>
    <label class="row" for="cBio" style="gap:8px"><input id="cBio" type="checkbox" ${c.bio?"checked":""}> Biogas</label>
    <label class="row" for="cPh" style="gap:8px"><input id="cPh" type="checkbox" ${c.phase?"checked":""}> Bertahap (50% di tahun ke-3)</label></div></div>`:"";
  if(S.scen==="custom"){ $("#cPV").onchange=e=>{c.pv=Math.max(0,+e.target.value||0);render();}; $("#cB").onchange=e=>{c.bess=Math.max(0,+e.target.value||0);render();}; $("#cBio").onchange=e=>{c.bio=e.target.checked;render();}; $("#cPh").onchange=e=>{c.phase=e.target.checked;render();}; }
  const r=simulate(S.scen);
  if(!r){ $("#simWarn").innerHTML=`<div class="banner bad">Skenario PV + Biogas tidak dijalankan: data sisa makanan belum ada atau di bawah 100 kg/hari. Isi data kantin di halaman Asesmen.</div>`; $("#simKpi").innerHTML=""; }
  else {
    let w=""; if(r.key==="baseline") w=`<div class="banner ok">Baseline: kampus membeli seluruh listrik dari PLN, sekitar ${rp(r.loadKWh*r.tariff)}/tahun. ${badge(ST.SIM,"calc:cost")}</div>`;
    if(r.life.curtail>1000) w+=`<div class="banner">Rata-rata ${mwh(r.life.curtail/r.N,1)} MWh/tahun produksi PV terbuang karena melebihi beban siang dan tidak diserap BESS.</div>`;
    if(r.comps.some(x=>x.t==="bess") && r.y1.bessOut<1) w+=`<div class="banner">BESS tidak menyerap energi pada asumsi ini: produksi PV selalu di bawah beban siang. Coba PV lebih besar di skenario Kustom.</div>`;
    $("#simWarn").innerHTML=w;
    const y1=r.y1||{pvGen:0,bio:0,used:0,savings:0,opex:0};
    $("#simKpi").innerHTML=[
      kpi("Pangsa EBT",pct(y1.used/r.loadKWh),"",ST.SIM,"calc:share","tahun ke-1","hl"),
      kpi("Produksi EBT",mwh(y1.pvGen+y1.bio),"MWh",ST.SIM,"calc:gen","tahun ke-1"),
      kpi("Listrik PLN tergantikan",mwh(y1.used),"MWh",ST.SIM,"calc:used","tahun ke-1"),
      kpi("Emisi terhindari",nf(y1.used/1000*r.ef,0),"tCO₂",ST.SIM,"calc:co2","faktor emisi proksi"),
      kpi("CAPEX",rp(r.capexTot),"",ST.SIM,"calc:capex"),
      kpi("Penghematan bersih",rp(y1.savings-y1.opex),"",ST.SIM,"calc:sav",`kotor ${rp(y1.savings)}`),
      kpi("NPV",`<span class="${r.npv<0?"neg":""}">${rp(r.npv)}</span>`,"",ST.SIM,"calc:npv",`IRR ${r.irr==null?"--":pct(r.irr)}`),
      kpi("Payback",r.payback==null?"&gt; umur":nf(r.payback,1),r.payback==null?"":"tahun",ST.SIM,"calc:pb",`LCOE ${r.lcoe?"Rp"+nf(r.lcoe,0):"--"}/kWh`)
    ].join("");
  }
  const keys=Object.keys(SCEN), rs=keys.map(k=>simulate(k));
  $("#cmpBadge").innerHTML=badge(ST.SIM,"calc:npv");
  $("#simCompare").innerHTML=vbars(keys.map(k=>SCEN[k].name),[{name:"NPV",color:(v,i)=>keys[i]===S.scen?(v>=0?"#AED458":"#E8907F"):(v>=0?"#5F8F4A":"#8a5a50"),values:rs.map(x=>x&&x.comps.length?x.npv/1e9:null)}],{fmt:v=>nf(v,1),labels:true,h:230,legend:[["NPV Rp miliar; skenario aktif lebih terang","#AED458"]]});
  $("#simTable").innerHTML=`<table style="margin-top:12px"><thead><tr><th>Skenario</th><th class="r">CAPEX</th><th class="r">Pangsa EBT</th><th class="r">NPV</th><th class="r">IRR</th><th class="r">Payback</th><th class="r">LCOE</th></tr></thead><tbody>${keys.map((k,i)=>{const x=rs[i]; if(!x) return `<tr><td>${SCEN[k].name}</td><td colspan="6" class="dim">Tidak dijalankan: bahan baku belum memadai</td></tr>`;
    const base=k==="baseline"; return `<tr class="${k===S.scen?"sel":""}"><td>${SCEN[k].name}</td><td class="r">${rp(x.capexTot)}</td><td class="r">${pct(x.y1?x.y1.used/x.loadKWh:0)}</td><td class="r ${x.npv<0?"neg":""}">${base?"--":rp(x.npv)}</td><td class="r">${x.irr==null?"--":pct(x.irr)}</td><td class="r">${base?"--":x.payback==null?"&gt; umur":nf(x.payback,1)+" th"}</td><td class="r">${x.lcoe?"Rp"+nf(x.lcoe,0):"--"}</td></tr>`;}).join("")}</tbody></table>`;
  renderAssump("#simAssump",SIM_KEYS);
  $("#simFormula").innerHTML=["gen","used","sav","npv","lcoe","co2"].map(k=>`<p class="eyebrow" style="color:var(--white);text-transform:none;letter-spacing:0;font-size:13px">${CALC[k].t}</p><div class="formula">${esc(CALC[k].f)}</div>`).join("");
}
function renderAssump(sel, keys){
  const a=A(), groups={}; keys.forEach(k=>(groups[a[k].grp]=groups[a[k].grp]||[]).push(k));
  $(sel).innerHTML=Object.entries(groups).map(([gname,ks])=>`<p class="eyebrow asm-grp">${gname}</p><div class="asm">${ks.map(k=>{const x=a[k]; return `<label for="as${sel.slice(1)}-${k}">${esc(x.label)}<span class="u">${esc(x.unit)}</span></label><input type="number" id="as${sel.slice(1)}-${k}" data-k="${k}" step="${x.step||"any"}" value="${x.v==null?"":x.v}" placeholder="--">${badge(x.st,"as:"+k)}`}).join("")}</div>`).join("");
  $(sel).querySelectorAll("input").forEach(i=>i.onchange=()=>{ const x=a[i.dataset.k], v=i.value===""?null:parseFloat(i.value);
    if(v==null && ["loadMWh","H","PR","life","disc"].includes(i.dataset.k)){ toast("Nilai ini wajib untuk simulasi"); i.value=x.v; return; }
    x.v=v; if(v==null) x.st=ST.NA; else if(x.st!==ST.ACT) x.st=ST.SIM; render(); });
}

/* ================= KEUANGAN ================= */
function renderKeuangan(){
  const r=curRes(), a=A();
  $("#finSub").textContent=`${CAMPUS[S.campus].short} - skenario ${SCEN[r.key].name} - tarif ${TARIFFS[S.tariff].label} - kontrak ${CONTRACTS[S.contract].name}`;
  if(!r.comps.length){ $("#finKpi").innerHTML=`<div class="card" style="grid-column:1/-1"><p class="note" style="margin:0">Baseline tidak memiliki investasi. Pilih skenario lain di panel kiri.</p></div>`; ["#finCost","#finShare","#finCF","#finCtr","#finTornado","#finFin"].forEach(s=>$(s).innerHTML=""); return; }
  $("#finKpi").innerHTML=[
    kpi("CAPEX",rp(r.capexTot),"",ST.SIM,"calc:capex",SCEN[r.key].name),
    kpi("NPV",`<span class="${r.npv<0?"neg":""}">${rp(r.npv)}</span>`,"",ST.SIM,"calc:npv",`diskonto ${nf(a.disc.v,1)}%`),
    kpi("IRR",r.irr==null?"--":pct(r.irr),"",ST.SIM,"calc:irr",`vs ${nf(a.disc.v,1)}%`),
    kpi("Payback",r.payback==null?"&gt; "+r.N:nf(r.payback,1),"tahun",ST.SIM,"calc:pb",`umur ${r.N} th`),
    kpi("LCOE",r.lcoe?nf(r.lcoe,0):"--","Rp/kWh",ST.SIM,"calc:lcoe",`tarif Rp${nf(r.tariff,0)}`)
  ].join("");
  const df=y=>Math.pow(1+a.disc.v/100,y), mvY=a.mv.v*1e6;
  const pvC=r.capex0+r.yrs.reduce((s,o)=>s+o.capexY/df(o.y),0), pvO=r.yrs.reduce((s,o)=>s+(o.opex-mvY)/df(o.y),0), pvMV=r.yrs.reduce((s,o)=>s+mvY/df(o.y),0), pvR=r.yrs.reduce((s,o)=>s+o.repl/df(o.y),0);
  $("#bCost").innerHTML=badge(ST.SIM,"calc:npv");
  $("#finCost").innerHTML=donut([{label:"CAPEX",value:pvC,color:"#AED458"},{label:"O&M",value:pvO,color:"#5F8F4A"},{label:"M&V",value:pvMV,color:"#D99A35"},{label:"Penggantian",value:pvR,color:"#3E5248"}], rp(pvC+pvO+pvMV+pvR).replace("Rp",""), "nilai kini");
  const ev=contractEval(S.contract,r); $("#bShare").innerHTML=badge(ST.SIM,"calc:esco");
  const esh=ev&&ev.escoShare!=null?Math.max(0,Math.min(1,ev.escoShare)):0;
  $("#finShare").innerHTML=donut([{label:"Kampus",value:1-esh,color:"#AED458"},{label:ev&&ev.fund?"Cicilan ke dana":"ESCO",value:esh,color:"#5F8F4A"}], CONTRACTS[S.contract].short, ev&&ev.fund?(ev.payoff?`lunas th-${ev.payoff}`:"belum lunas"):`${ev?ev.T:"--"} th kontrak`)+`<p class="note" style="margin:10px 0 0">${ev&&ev.fund?"Porsi penghematan selama 20 tahun. Setelah dana lunas, seluruh penghematan menjadi milik kampus.":"Porsi penghematan selama masa kontrak. Setelah serah terima, seluruh penghematan menjadi milik kampus."}</p>`;
  const cats=["0"].concat(r.yrs.map(o=>String(o.y))), net=[-r.capex0].concat(r.yrs.map(o=>o.net)).map(v=>v/1e6); let cum=0; const cv=net.map(v=>cum+=v);
  $("#finCF").innerHTML=vbars(cats,[{name:"Arus kas bersih",color:v=>v>=0?"#AED458":"#E8907F",values:net}],{line:{color:"#D99A35",values:cv},fmt:v=>nf(v,0),h:250,skip:2,legend:[["Arus kas bersih","#AED458"],["Negatif","#E8907F"],["Kumulatif","#D99A35"]]});
  const evs=Object.keys(CONTRACTS).map(k=>[k,contractEval(k,r)]).sort((x,y)=>y[1].ulmNPV-x[1].ulmNPV), mx=Math.max(...evs.map(e=>Math.abs(e[1].ulmNPV)))||1;
  $("#bCtr").innerHTML=badge(ST.SIM,"calc:esco");
  $("#finCtr").innerHTML=`<div class="hbars">${evs.map(([k,e])=>`<div class="hb ${k===S.contract?"sel":""}"><span>${CONTRACTS[k].short}${CONTRACTS[k].ok?"":" *"}</span><div class="bar" style="height:9px"><i style="width:${Math.abs(e.ulmNPV)/mx*100}%;background:${k===S.contract?"#AED458":"#5F8F4A"};${CONTRACTS[k].ok?"":"opacity:.5"}"></i></div><span class="v ${e.ulmNPV<0?"neg":""}">${rp(e.ulmNPV)}</span></div>`).join("")}</div>
   <table style="margin-top:12px;table-layout:fixed"><thead><tr><th style="width:38%">Model</th><th class="r" style="white-space:normal">IRR ESCO / lunas</th></tr></thead><tbody>${evs.map(([k,e])=>`<tr class="${k===S.contract?"sel":""}"><td>${CONTRACTS[k].short}</td><td class="r ${!e.fund&&e.escoIRR!=null&&e.escoIRR<a.disc.v/100?"neg":""}">${e.fund?(e.payoff?`lunas th-${e.payoff}`:"belum lunas"):(e.escoIRR==null?"tidak tercapai":pct(e.escoIRR))}</td></tr>`).join("")}</tbody></table>
   <p class="note" style="margin:8px 0 0">* PPA berisiko hukum tanpa wilayah usaha. ${badge(ST.SEC,"src:wilus")}</p>`;
  const base=r.npv, tests=[["Tarif listrik","tariff"],["CAPEX PV","capexPV"],["Iradiasi","H"],["Suku diskonto","disc"],["Konsumsi","loadMWh"],["O&M PV","omPV"]];
  const rows=tests.map(([lab,k])=>{ const run=f=>k==="tariff"?simulate(r.key,{tariff:r.tariff*f}).npv:simulate(r.key,{over:{[k]:a[k].v*f}}).npv; return {label:lab,lo:run(.8),hi:run(1.2)}; }).sort((x,y)=>Math.abs(y.hi-y.lo)-Math.abs(x.hi-x.lo));
  $("#finTornado").innerHTML=tornado(rows,base,v=>rp(v));
  const e=contractEval(S.contract==="fund"?"perf":S.contract,r); $("#bFin").innerHTML=badge(ST.SIM,"calc:esco");
  $("#finFin").innerHTML=`<table>
    <tr><td class="dim">Pinjaman ${nf(a.debt.v,0)}%</td><td class="r">${rp(e.loan)}</td></tr>
    <tr><td class="dim">Ekuitas ESCO</td><td class="r">${rp(e.equity)}</td></tr>
    <tr><td class="dim">Cicilan per tahun</td><td class="r">${rp(e.ds)}</td></tr>
    <tr><td class="dim">Bunga - tenor</td><td class="r">${nf(a.rate.v,1)}% - ${a.tenor.v} th</td></tr>
    <tr><td class="dim">Total biaya bunga</td><td class="r">${rp(e.ds*a.tenor.v-e.loan)}</td></tr>
    <tr><td class="dim">Bayar ke ESCO th-1</td><td class="r">${rp(e.paidY1)}</td></tr>
    <tr><td class="dim">M&V per tahun</td><td class="r">${rp(a.mv.v*1e6)}</td></tr>
    <tr><td class="dim">Penggantian aset</td><td class="r">${rp(r.life.repl)}</td></tr></table>
    <details style="margin-top:12px"><summary>Ubah asumsi pembiayaan</summary><div id="finAsm" style="margin-top:10px"></div></details>`;
  renderAssump("#finAsm",["debt","rate","tenor","term"]);
}

/* ================= KEMITRAAN ================= */
const ROLES=[
  ["Kampus jangkar (pilot: ULM)","Unit layanan energi: audit, pengadaan teragregasi, O&M untuk kampus sendiri dan kampus di klaster; membuka data","Ruang lingkup layanan BLU ke institusi lain; benturan peran","Audit tepat waktu; ketersediaan sistem; pengadaan diaudit"],
  ["BPDLH (pengelola dana bergulir)","Jendela pendanaan kampus: menghimpun modal awal, menyalurkan pembiayaan, menagih cicilan berbasis laporan M&V","Perputaran lambat; nilai riil dana; kedudukan PTN sebagai debitur","Dana kembali sesuai jadwal; jumlah kampus terbiayai"],
  ["Kampus pengguna (debitur)","Menyediakan atap dan data; mencicil dari penghematan terverifikasi","Produksi di bawah proyeksi; dasar hukum berbeda (PTN-BH, PTS)","Cicilan tepat waktu; penghematan bersih positif"],
  ["ESCO / pengembang / EPC","Jalur A: kontraktor dan garansi; jalur B: membiayai, memiliki, mengoperasikan, menjamin produksi","Produksi di bawah jaminan; arus kas","Energi terverifikasi vs kurva proyeksi"],
  ["Penyedia modal dan lembaga keuangan","Hibah, donasi, filantropi, CSR, pinjaman lunak (mis. PT SMI) ke dana; pinjaman proyek jalur B","Dana tidak kembali; kredit macet","Laporan M&V berkala; portofolio teragregasi"],
  ["Komite pengarah antarkampus","LLDIKTI, kampus anggota dan BPDLH menyetujui proyek dan mengawasi kampus jangkar","Keputusan lambat","Waktu persetujuan; transparansi"],
  ["Verifikator M&V independen","Mengukur produksi dan penghematan; bersertifikat (Permen ESDM 1/2026); pemicu setiap pembayaran","Independensi, metode baseline","Laporan M&V tepat waktu"],
  ["PLN (pemegang IUPTLU)","Kuota dan persetujuan PLTS atap, sambungan","Kuota penuh, jendela pendaftaran","Persetujuan sambungan"]
];
function partnerSVG(){
  const N={seed:[110,46,"Penyedia modal","hibah - CSR - lunak"],fund:[330,46,"Dana Bergulir","jendela di BPDLH"],kom:[560,46,"Komite pengarah","LLDIKTI - kampus"],
    anc:[110,190,"Kampus jangkar","audit - pengadaan - O&M"],usr:[330,190,"Kampus pengguna","debitur - atap - data"],ver:[560,190,"Verifikator M&V","independen"],
    esco:[220,322,"ESCO / EPC","kontraktor / jalur B"],fin:[450,322,"Lembaga keuangan","mis. PT SMI"]};
  const E=[["seed","fund","modal awal",.5,0,"middle",-9],["kom","fund","persetujuan",.5,0,"middle",-9],["fund","usr","pembiayaan",.45,9,"start",4],["usr","fund","cicilan dari penghematan",.55,-9,"end",4],["anc","usr","layanan",.5,0,"middle",-9],["anc","esco","pengadaan agregat",.5,-10,"end",4],["esco","usr","pasang PLTS",.5,10,"start",4],["ver","usr","laporan M&V",.5,0,"middle",-9],["fin","esco","pinjaman",.5,0,"middle",-9]];
  let g=`<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#AED458"/></marker></defs>`;
  E.forEach(([a,b,l,t,dx,anc,dy])=>{ const P=N[a],Q=N[b],ddx=Q[0]-P[0],ddy=Q[1]-P[1],d=Math.hypot(ddx,ddy),ux=ddx/d,uy=ddy/d, off=(a==="usr"&&b==="fund")?-14:(a==="fund"&&b==="usr")?14:0;
    const x1=P[0]+ux*72+off,y1=P[1]+uy*28,x2=Q[0]-ux*76+off,y2=Q[1]-uy*30;
    g+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${a==="usr"&&b==="fund"?"#AED458":"#3E6B4A"}" stroke-width="1.6" marker-end="url(#ah)"/>`;
    if(l) g+=`<text x="${(x1+(x2-x1)*t+dx).toFixed(1)}" y="${(y1+(y2-y1)*t+dy).toFixed(1)}" text-anchor="${anc}" font-size="10.5" fill="#BCBFB7" stroke="#0D2B24" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${l}</text>`; });
  Object.entries(N).forEach(([k,n])=>{ const main=k==="fund"||k==="anc";
    g+=`<rect x="${n[0]-72}" y="${n[1]-26}" width="144" height="52" rx="12" fill="${main?"#AED458":"#0A251F"}" stroke="${main?"#AED458":"#26302C"}"/><text x="${n[0]}" y="${n[1]-3}" text-anchor="middle" font-size="13" font-weight="500" fill="${main?"#07201B":"#FCFDFC"}" style="font-family:var(--f-display)">${n[2]}</text><text x="${n[0]}" y="${n[1]+14}" text-anchor="middle" font-size="10.5" fill="${main?"#2b4a1a":"#BCBFB7"}">${n[3]}</text>`; });
  return `<svg class="chart" viewBox="0 0 660 356" role="img" aria-label="Arsitektur jaringan LENTERA">${g}</svg>`;
}
function renderKemitraan(){
  const r=curRes();
  $("#ctrPick").innerHTML=Object.entries(CONTRACTS).map(([k,c])=>`<label for="ct-${k}" style="display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid ${S.contract===k?"var(--lime)":"var(--line)"};border-radius:12px;margin-bottom:8px;cursor:pointer"><input type="radio" name="ct" id="ct-${k}" value="${k}" ${S.contract===k?"checked":""} style="accent-color:#AED458;margin-top:4px"><span><b style="font-weight:500">${c.name}</b> ${c.ok?"":'<span class="pill p-no">risiko hukum</span>'}<br><span class="note">${c.risk}</span></span></label>`).join("")+`<div id="ctrAsm" style="margin-top:8px"></div>`;
  $("#ctrPick").querySelectorAll("input[name=ct]").forEach(i=>i.onchange=()=>{ S.contract=i.value; render(); });
  renderAssump("#ctrAsm", S.contract==="fund"?["fundShare","fundRate","perf"]:["term","perf"]);
  $("#ptDiagram").innerHTML=partnerSVG()+`<p class="note" style="margin:8px 0 0">Dana dipegang BPDLH, bukan kampus jangkar; proyek disetujui komite pengarah; setiap pembayaran dipicu laporan M&V. ${badge(ST.SEC,"src:bpdlh-pmk")} ${badge(ST.SEC,"src:bkf-jpet")}</p>`;
  $("#bCtr2").innerHTML=badge(ST.SIM,"calc:esco");
  if(!r.comps.length){ $("#ctrTable").innerHTML=`<p class="note">Baseline tidak memiliki proyek untuk dikontrakkan.</p>`; $("#ctrNote").innerHTML=""; $("#fundSim").innerHTML=`<p class="note">Pilih skenario dengan proyek untuk menghitung perputaran dana.</p>`; }
  else{ const ev=Object.keys(CONTRACTS).map(k=>[k,contractEval(k,r)]);
    $("#ctrTable").innerHTML=`<table><thead><tr><th>Model</th><th class="r">Bayar th-1</th><th class="r">NPV manfaat kampus</th><th class="r">IRR ekuitas ESCO / pelunasan dana</th><th>Kepatuhan regulasi</th></tr></thead><tbody>${ev.map(([k,e])=>`<tr class="${k===S.contract?"sel":""}"><td><b style="font-weight:500">${CONTRACTS[k].name}</b></td><td class="r">${rp(e.paidY1)}</td><td class="r ${e.ulmNPV<0?"neg":"pos"}">${rp(e.ulmNPV)}</td><td class="r">${e.fund?(e.payoff?`lunas th-${e.payoff}`:"belum lunas"):(e.escoIRR==null?"tidak tercapai":pct(e.escoIRR))}</td><td class="note">${CONTRACTS[k].legal} ${badge(ST.SEC,"src:"+CONTRACTS[k].src)}</td></tr>`).join("")}</tbody></table>`;
    const bank=ev.filter(([k,e])=>!e.fund&&CONTRACTS[k].ok&&e.escoIRR!=null&&e.escoIRR>A().disc.v/100);
    const f=ev.find(([k])=>k==="fund")[1];
    $("#ctrNote").innerHTML=(CONTRACTS[S.contract].ok?"":`<div class="banner bad" style="margin-bottom:10px">PPA tidak disarankan: swasta memerlukan wilayah usaha untuk menjual listrik.</div>`)+
      (bank.length?"":`<div class="banner" style="margin-bottom:10px">Pada asumsi ini jalur B belum memberi ESCO imbal hasil di atas suku diskonto. Jalur A (dana bergulir) tetap dapat berjalan karena modalnya konsesional${f&&f.payoff?`, dengan pelunasan pada tahun ke-${f.payoff}`:""}.</div>`)+
      `<p class="note" style="margin:0">Selisih manfaat jalur A dan jalur B terutama berasal dari biaya modal: dana bergulir memakai modal konsesional, ESCO menuntut imbal hasil komersial. Jalur B: masa kontrak ${A().term.v} tahun, lalu aset diserahkan ke kampus. Aturan alokasi: tarif rendah (S-2/TM) memakai dana tanpa bunga, tarif menengah (B-3/TM) memakai dana berbunga 3%, tarif tinggi (P-2/TM) memilih ESCO atau dana berbunga 3%, agar modal konsesional dipakai hanya bila pembiayaan komersial belum tersedia ${badge(ST.SEC,"src:dfi-bcf")} ${badge(ST.SEC,"src:grf")}</p>`;
    const fr=fundRevolve(r, (A().fundSeed.v||0)*1e9, 20);
    $("#fundSim").innerHTML=fr?`<div class="grid g3" style="margin:0 0 12px">${kpi("Modal awal",nf(A().fundSeed.v,0),"Rp miliar",ST.SIM,"as:fundSeed",`setara ${fr.base} proyek skenario ini`)}${kpi("Proyek terbiayai",String(fr.n),"dalam 20 tahun",ST.SIM,"calc:fund","dengan dana bergulir","hl")}${kpi("Tanpa bergulir",String(fr.base),"proyek",ST.SIM,"calc:fund","modal habis sekali pakai")}</div><div id="fundAsm"></div><p class="note" style="margin:8px 0 0">Satu proyek = skenario yang dipilih di halaman Simulasi. Perputaran PLTS lambat (pelunasan 7-18 tahun), sehingga portofolio dipadukan dengan proyek efisiensi yang cepat balik modal; datanya keluaran audit Fase 0. ${badge(ST.SEC,"src:eesl")} ${badge(ST.SEC,"src:smi")}</p>`:`<p class="note">CAPEX skenario belum tersedia.</p>`;
    if(fr) renderAssump("#fundAsm",["fundSeed"]);
  }
  $("#ptRoles").innerHTML=`<table><thead><tr><th>Pihak</th><th>Tanggung jawab</th><th>Risiko utama</th><th>Indikator kinerja</th></tr></thead><tbody>${ROLES.map(x=>`<tr><td><b style="font-weight:500">${x[0]}</b></td><td>${x[1]}</td><td class="note">${x[2]}</td><td class="note">${x[3]}</td></tr>`).join("")}</tbody></table>`;
}

/* ================= DAMPAK ================= */
function readiness(c){ const a=ASM[c], has=k=>a[k].v!=null&&(a[k].st===ST.ACT||a[k].st===ST.SEC);
  return [["Data konsumsi listrik terukur",has("loadMWh")],["Luas atap tersurvei",has("roofM2")],["Data iradiasi bersumber",has("H")],["Studi desain PLTS tersedia",c==="itk"],["Tata kelola keuangan fleksibel (BLU/BH)",c==="ulm"?true:null],["Partisipasi UI GreenMetric terdokumentasi",c==="ulm"?true:null],["Data sampah organik kantin",has("wasteKg")]]; }
function renderDampak(){
  const r=curRes(), a=A(), used=pick(r,"used"), load=a.loadMWh.v*1000*periodFactor(r);
  $("#imKpi").innerHTML=[
    kpi("EBT dipakai",mwh(used),"MWh",ST.SIM,"calc:used",`dari ${mwh(pick(r,"pvGen")+pick(r,"bio"))} MWh diproduksi`,"hl"),
    kpi("Pangsa EBT",pct(load?used/load:0),"",ST.SIM,"calc:share",PERIOD_LONG[S.period]),
    kpi("Penghematan bersih",rp(pick(r,"savings")-pick(r,"opex")-pick(r,"repl")),"",ST.SIM,"calc:sav",PERIOD_LONG[S.period]),
    kpi("Emisi terhindari",`${nf(used/1000*a.ef.v,0)}-${nf(used/1000*1.163,0)}`,"tCO₂",ST.SIM,"calc:co2","rentang faktor emisi grid Barito")
  ].join("");
  $("#imPerf").innerHTML=r.comps.length?vbars(r.yrs.map(o=>String(o.y)),[{name:"Terpakai",color:"#AED458",values:r.yrs.map(o=>o.used/1000)},{name:"Terbuang",color:"#E8907F",values:r.yrs.map(o=>o.curtail/1000)}],{fmt:v=>nf(v,0),h:240,skip:2,legend:[["Terpakai","#AED458"],["Terbuang","#E8907F"]]}):`<p class="note">Baseline tidak menghasilkan energi terbarukan.</p>`;
  const R=["ulm","itk"].map(readiness), sc=rr=>{const v=rr.filter(x=>x[1]!==null); return v.filter(x=>x[1]).length+"/"+v.length;};
  const cell=v=>v===true?'<span class="pill p-ok">ya</span>':v===false?'<span class="pill p-no">belum</span>':'<span class="pill p-na">tak diketahui</span>';
  $("#imReady").innerHTML=`<table><thead><tr><th>Kriteria</th><th>ULM</th><th>ITK</th></tr></thead><tbody>${R[0].map((x,i)=>`<tr><td>${x[0]}</td><td>${cell(x[1])}</td><td>${cell(R[1][i][1])}</td></tr>`).join("")}<tr><td><b style="font-weight:500">Skor</b> ${badge(ST.SIM,"calc:ready")}</td><td class="tnum"><b style="font-weight:500">${sc(R[0])}</b></td><td class="tnum"><b style="font-weight:500">${sc(R[1])}</b></td></tr></tbody></table>
   <p class="note" style="margin:10px 0 0">ITK unggul pada studi desain; ULM pada tata kelola BLU dan data GreenMetric. Keduanya belum punya data konsumsi terukur yang terbuka.</p>`;
}
function buildCSV(){
  const r=curRes(), a=A(), rows=[];
  rows.push(["LENTERA report","campus",CAMPUS[S.campus].name,"role",CAMPUS[S.campus].role,"scenario",SCEN[r.key].name,"tariff",TARIFFS[S.tariff].label,"generated",new Date().toISOString().slice(0,10)]);
  rows.push([]); rows.push(["SECTION","ASSUMPTIONS"]); rows.push(["key","label","value","unit","status","source_or_note"]);
  Object.entries(a).forEach(([k,x])=>rows.push([k,x.label,x.v==null?"":x.v,x.unit,x.st,x.ref?SOURCES[x.ref].url:(x.note||"")]));
  rows.push([]); rows.push(["SECTION","ANNUAL RESULTS (SIMULATED)"]);
  rows.push(["year","pv_generated_kWh","pv_self_kWh","bess_out_kWh","biogas_kWh","used_kWh","curtailed_kWh","gross_savings_Rp","opex_Rp","replacement_Rp","capex_Rp","net_cashflow_Rp","cumulative_Rp"]);
  rows.push([0,0,0,0,0,0,0,0,0,0,r.capex0,-r.capex0,-r.capex0]);
  r.yrs.forEach(o=>rows.push([o.y,o.pvGen,o.pvSelf,o.bessOut,o.bio,o.used,o.curtail,o.savings,o.opex,o.repl,o.capexY,o.net,o.cum].map(v=>typeof v==="number"?Math.round(v):v)));
  rows.push([]); rows.push(["SECTION","SUMMARY"]); rows.push(["npv_Rp",Math.round(r.npv)],["irr",r.irr==null?"":r.irr.toFixed(4)],["payback_years",r.payback==null?"":r.payback.toFixed(2)],["lcoe_Rp_per_kWh",r.lcoe==null?"":Math.round(r.lcoe)],["status","SIMULATED"]);
  rows.push([]); rows.push(["SECTION","SOURCES"]); rows.push(["id","title","publisher","url","accessed"]); Object.entries(SOURCES).forEach(([k,s])=>rows.push([k,s.title,s.pub,s.url,ACCESSED]));
  rows.push([]); rows.push(["SECTION","LIMITATIONS"]); LIMITS.forEach(l=>rows.push([l]));
  return rows.map(r=>r.map(c=>{const s=String(c); return /[",\n;]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(",")).join("\n");
}
function buildPDF(){
  const J=window.jspdf; if(!J) return null; const doc=new J.jsPDF({unit:"mm",format:"a4"}), r=curRes(), a=A(); let y=18; const L=16,W=178;
  const line=(t,sz=10,b=false,col=[20,30,40])=>{ doc.setFont("helvetica",b?"bold":"normal"); doc.setFontSize(sz); doc.setTextColor(...col); doc.splitTextToSize(t.replace(/−/g,"-").replace(/₂/g,"2").replace(/²/g,"2").replace(/³/g,"3").replace(/₄/g,"4").replace(/Σ/g,"Sum"),W).forEach(p=>{ if(y>282){doc.addPage();y=18;} doc.text(p,L,y); y+=sz*.45+1.2; }); };
  line("LENTERA - Layanan Energi Terbarukan Antarkampus",16,true,[7,32,27]); line("Laporan prototipe riset. Semua hasil berstatus SIMULATED kecuali disebut lain.",9,false,[110,110,110]); y+=3;
  line(`Kampus: ${CAMPUS[S.campus].name} (${CAMPUS[S.campus].role}) - ${CAMPUS[S.campus].site}`); line(`Skenario: ${SCEN[r.key].name}. Tarif: ${TARIFFS[S.tariff].label} Rp${nf(TARIFFS[S.tariff].v,2)}/kWh. Kontrak: ${CONTRACTS[S.contract].name}.`); y+=3;
  line("1. Ringkasan hasil (SIMULATED)",12,true);
  [["CAPEX",rp(r.capexTot)],["Produksi EBT tahun ke-1",mwh(r.y1?r.y1.pvGen+r.y1.bio:0)+" MWh"],["Listrik PLN tergantikan tahun ke-1",mwh(r.y1?r.y1.used:0)+" MWh"],["Pangsa EBT tahun ke-1",pct(r.y1?r.y1.used/r.loadKWh:0)],["Penghematan kotor tahun ke-1",rp(r.y1?r.y1.savings:0)],["NPV",rp(r.npv)],["IRR",r.irr==null?"--":pct(r.irr)],["Payback",r.payback==null?"> umur proyek":nf(r.payback,1)+" tahun"],["LCOE (energi terpakai)",r.lcoe?"Rp"+nf(r.lcoe,0)+"/kWh":"--"],["Emisi terhindari tahun ke-1",nf((r.y1?r.y1.used:0)/1000*a.ef.v,0)+" tCO2 (faktor emisi proksi)"]].forEach(x=>line(`- ${x[0]}: ${x[1]}`));
  y+=3; line("2. Asumsi",12,true); Object.values(a).forEach(x=>line(`- ${x.label}: ${x.v==null?"--":nf(x.v,2)} ${x.unit} [${x.st}]${x.ref?" - "+SOURCES[x.ref].pub:""}${x.note?" - "+x.note:""}`,8.5));
  y+=3; line("3. Metodologi",12,true); ["gen","used","sav","npv","lcoe","co2"].forEach(k=>line(`${CALC[k].t}: ${CALC[k].f.replace(/\n/g,"; ")}`,8.5));
  y+=3; line("4. Sumber data",12,true); Object.values(SOURCES).forEach(s=>line(`- ${s.pub}. ${s.title}. ${s.url} (diakses ${ACCESSED})`,8.5));
  y+=3; line("5. Keterbatasan",12,true); LIMITS.forEach(l=>line("- "+l,8.5));
  return doc.output("blob");
}
async function saveFile(name,data){ const m=$("#expMsg");
  try{ const dl=window.claude&&window.claude.use? await window.claude.use("downloads"):null; if(!dl){ const b=data instanceof Blob?data:new Blob([data],{type:name.endsWith(".csv")?"text/csv":"application/octet-stream"}); const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); m.textContent="File diunduh."; return; }
    await dl.save({filename:name,data}); m.textContent="File disimpan."; }
  catch(e){ m.textContent=e&&e.code==="declined"?"Penyimpanan dibatalkan.":"Tidak bisa menyimpan file ("+((e&&e.code)||"error")+")."; } }

/* ================= METODOLOGI ================= */
function renderMetodologi(){
  $("#abAbout").innerHTML=`<p style="margin-top:0"><b style="font-weight:500">LENTERA</b> (Layanan Energi Terbarukan Antarkampus) adalah jaringan layanan energi terbarukan berbasis kemitraan dan kinerja yang dikelola oleh dan untuk perguruan tinggi: kampus jangkar sebagai penyedia layanan, dana bergulir hijau antarkampus di BPDLH untuk kampus yang belum dapat dibiayai pasar, ESCO sebagai kontraktor sekaligus jalur pembiayaan pelengkap bagi kampus yang sudah layak secara komersial, dan verifikator M&V independen sebagai pemicu pembayaran.</p>
   <p>Platform ini memperagakan alur LENTERA: asesmen sumber daya, pemilihan teknologi per lokasi, simulasi teknis dan finansial, pembiayaan berbasis kinerja (dana bergulir atau kontrak ESCO) dengan verifikasi independen, pengukuran dampak, dan replikasi antarkampus. Ini prototipe riset, bukan sistem manajemen energi operasional.</p>
   <p><b style="font-weight:500">Pilot project:</b> ULM Kampus I Banjarmasin (Kayu Tangi); kampus ULM lain tidak digabung. <b style="font-weight:500">Pembanding:</b> ITK Balikpapan.</p>
   <p class="note" style="margin-bottom:0">Metode: studi literatur dan data sekunder; simulasi tekno-ekonomi deterministik dengan asumsi terbuka; sensitivitas ±20%; status data ACTUAL / SECONDARY / SIMULATED / NOT AVAILABLE.</p>`;
  $("#abSchema").innerHTML=`<div class="formula" style="margin-top:0">${esc(`Campus          {id, name, site, role, facts[]}
Building        {id, campusId, name, type, geom (konseptual),
                 pvCandidate, existenceStatus, sourceId}
EnergyRecord    {campusId, period, kWh, rupiah, status, sourceId}
                 kosong: belum ada data ACTUAL
TechnologyAsset {type: pv|bess|bio|biomass|micro|wind,
                 size, unit, startYear, status}
Scenario        {id, components[], assumptions{}}
FinancialModel  {scenarioId, capex, opex[], repl[], npv, irr,
                 payback, lcoe}
Partnership     {model: fund|perf|shared|ppa, termYears,
                 parties[], kpis[], legalNote, sourceId}
SourceRecord    {id, title, publisher, url, accessed, note}
Value           {v, unit, status, ref | note}`)}</div><p class="note" style="margin-bottom:0">Data disimpan sebagai JSON lokal di halaman; strukturnya siap dipindah ke basis data.</p>`;
  $("#abSources").innerHTML=`<table><thead><tr><th>ID</th><th>Sumber</th><th>Penerbit</th><th class="r">Diakses</th></tr></thead><tbody>${Object.entries(SOURCES).map(([k,s])=>`<tr><td class="dim" style="font-size:12px">${k}</td><td><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a></td><td class="dim">${esc(s.pub)}</td><td class="r dim">${ACCESSED}</td></tr>`).join("")}</tbody></table>`;
  $("#abNeeded").innerHTML=`<p class="eyebrow">ULM (pilot)</p><ul>${["Tagihan PLN 12 bulan Kampus Banjarmasin (kWh, Rp, golongan tarif, kVA)","Profil beban harian atau data WBP-LWBP","Data Energy & Climate Change yang dilaporkan ke UI GreenMetric","Denah kampus dan luas atap tiap gedung","Data sisa makanan kantin per hari","Aset energi eksisting (PLTS, genset, efisiensi)"].map(x=>`<li>${x}</li>`).join("")}</ul><p class="eyebrow">ITK (pembanding)</p><ul>${["Status PLTS: desain atau terpasang","Konsumsi dan golongan tarif","Rincian studi Gedung E, F, G dan Gedung B"].map(x=>`<li>${x}</li>`).join("")}</ul><p class="eyebrow">Umum</p><ul style="margin-bottom:0"><li>Faktor emisi sistem Kalimantan dari lampiran Kepmen ESDM 163.K/2021</li><li>Kuota PLTS atap PLN yang berlaku</li></ul>`;
  $("#abLimits").innerHTML=`<ul style="margin:0">${LIMITS.map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`;
}

/* ================= RENDER ================= */
let RENDERING=false;
function render(){
  if(RENDERING) return; RENDERING=true;
  try{ renderInner(); } finally { RENDERING=false; }
}
function renderInner(){
  if(S.page!=="beranda") renderRail();
  switch(S.page){
    case "beranda": renderHome(); break;
    case "peta": renderPeta(); break;
    case "asesmen": renderAsesmen(); break;
    case "simulasi": renderSimulasi(); break;
    case "keuangan": renderKeuangan(); break;
    case "kemitraan": renderKemitraan(); break;
    case "dampak": renderDampak(); break;
    case "metodologi": renderMetodologi(); break;
  }
  if(H3D && S.page==="beranda"){ const sv=S.campus; S.campus="ulm"; H3D.update(state3d("ulm")); S.campus=sv; }
}
buildNav();
function fitWord(){
  const svg=document.getElementById("wordSvg"); if(!svg) return; const st=svg.parentElement, W=st.clientWidth, H=st.clientHeight; if(!W||!H) return;
  const fam='"Bebas Neue", "Anton", sans-serif', c=document.createElement("canvas").getContext("2d"); c.font=`100px ${fam}`;
  const ls=0.012, wL=c.measureText("LENTER").width, wA=c.measureText("A").width, cap=(c.measureText("E").actualBoundingBoxAscent||70)/100;
  const nav=document.querySelector(".nav"), nb=nav?nav.getBoundingClientRect().bottom-st.getBoundingClientRect().top+10:80;
  const pad=Math.max(16,W*0.025), top=Math.max(60,nb), maxCap=H*0.79-top;
  let f=(W-2*pad)/((wL+wA)/100+ls*7); if(cap*f>maxCap) f=maxCap/cap; f*=0.85;
  const base=top+cap*f;
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  svg.innerHTML=`<text x="${W/2}" y="${base}" text-anchor="middle" font-size="${f}" letter-spacing="${ls*f}">LENTER<tspan class="a">A</tspan></text>`;
}
if(document.fonts){ document.fonts.load('100px "Bebas Neue"').then(fitWord).catch(()=>{}); document.fonts.ready.then(fitWord); }
window.addEventListener("resize",fitWord);
new ResizeObserver(fitWord).observe(document.querySelector(".stage"));
$("#btnCsv").onclick=()=>saveFile(`LENTERA_${S.campus}_${S.scen}.csv`,buildCSV());
$("#btnPdf").onclick=()=>{ const b=buildPDF(); if(!b){ $("#expMsg").textContent="Pustaka PDF gagal dimuat. Gunakan CSV."; return; } saveFile(`LENTERA_${S.campus}_${S.scen}.pdf`,b); };
$("#btnCopy").onclick=async()=>{ try{ await navigator.clipboard.writeText(buildCSV()); $("#expMsg").textContent="CSV disalin ke clipboard."; }catch(e){ $("#expMsg").textContent="Clipboard ditolak oleh browser."; } };
setInterval(()=>{ if(S.page==="beranda" && !matchMedia("(prefers-reduced-motion: reduce)").matches){ S.fact=(S.fact+1)%FACTS.length; renderFact(); } },7000);
window.addEventListener("hashchange",route);
route();
