"use strict";
/* LENTERA - Peta transisi energi kampus Indonesia.
   Geometry: Highcharts Map Collection (countries/id/id-all), loaded from jsDelivr at runtime.
   PT counts: PDDikti, Statistik Pendidikan Tinggi 2025 (Tabel 1.2-1.4, 34 provinsi).
   Campus energy status: public news/reports only; incomplete by design and labelled so. */

const IM_SOURCES = {
  "pddikti25": {title:"Statistik Pendidikan Tinggi 2025, Tabel 1.2-1.4: jumlah lembaga PT negeri dan swasta per provinsi", url:"https://lldikti15.kemdiktisaintek.go.id/wp-content/uploads/2026/06/BUKU-STATISTIK-PENDIDIKAN-TINGGI-2025-REV-JUNI-202_260619_154442.pdf", pub:"PDDikti Kemdiktisaintek (revisi Juni 2026)"},
  "itera": {title:"ITERA meresmikan PLTS 1 MWp ground mounted (akhir 2020)", url:"https://southeastasiainfra.com/solar-power-systems-to-be-installed-across-multiple-universities-in-indonesia/", pub:"Southeast Asia Infrastructure"},
  "nommensen": {title:"PLTS atap kampus 618,8 kWp, Universitas HKBP Nommensen Medan", url:"https://sunenergy.id/hkbp-nommensen-medan", pub:"SUN Energy"},
  "sun9": {title:"Daftar proyek PLTS SUN Energy di perguruan tinggi (ITERA, ITB, Vokasi UNDIP, Nommensen, IT Del, UNTAN, ITN Malang, Polbeng) dan groundbreaking 400 kWp UNIMA", url:"https://wartaekonomi.co.id/read420802/sun-energy-dan-wika-energi-bangun-plts-pertama-di-lembaga-pendidikan-tinggi-kawasan-indonesia-timur", pub:"Warta Ekonomi (2022)"},
  "itn": {title:"PLTS ITN Malang 501,3 kWp on-grid, diresmikan 2022", url:"https://mongabay.co.id/2024/02/04/geliat-perguruan-tinggi-kembangkan-energi-surya/", pub:"Mongabay Indonesia"},
  "ugm": {title:"UGM dan Pertamina NRE: PLTS 326,25 kWp di 7 gedung (sekitar 1% konsumsi 25,63 GWh/tahun)", url:"https://ugm.ac.id/?p=55570", pub:"UGM (2023)"},
  "unpam": {title:"Implementasi PLTS 100 kWp di Kampus Viktor Universitas Pamulang", url:"https://ir.uitm.edu.my/144190/1/144190.pdf", pub:"Prosiding UiTM (2025)"},
  "untan": {title:"SUN Energy, WIKA Energy dan Universitas Tanjungpura meresmikan PLTS 1,5 MWp", url:"https://industri.kontan.co.id/news/sun-energy-resmikan-plts-atap-di-pontianak", pub:"Kontan (2023)"},
  "unhas": {title:"PLTS 25 kWp di atas Gedung Rektorat Universitas Hasanuddin (2020)", url:"https://www.unhas.ac.id/?p=22721", pub:"Universitas Hasanuddin"},
  "unud": {title:"PLTS Atap 26 kWp di Universitas Udayana (Peta Jalan PLTS Atap Bali)", url:"https://greenpeace.org/static/planet4-indonesia-stateless/2019/10/56784c1e-peta-jalan-plts-atap-di-bali.pdf", pub:"CORE Unud dan Greenpeace (2019)"},
  "unpatti": {title:"Universitas Pattimura memiliki laboratorium penelitian energi surya pertama di Maluku", url:"https://www.viva.co.id/edukasi/1493248-universitas-pattimura-ambon-punya-laboratorium-energi-surya", pub:"VIVA / Antara"},
  "uinjkt": {title:"UIN Syarif Hidayatullah Jakarta: PLTS atap 270,17 kWp akan dipasang bertahap", url:"https://listrikindonesia.com/detail/17296/kampus-uin-jakarta-bakal-pasang-plts-atap-langkah-nyata-menuju-kampus-hijau", pub:"Listrik Indonesia (Juli 2025)"},
  "ftui": {title:"FTUI akan memasang PLTS di Gedung I-Cell", url:"https://kemdiktisaintek.go.id/news/article/ftui-pasang-plts-wujudkan-gedung-laboratorium-hijau", pub:"Kemdiktisaintek"},
  "uipolicy": {title:"UI: peraturan penggunaan peralatan hemat energi dan implementasi smart building", url:"https://sustainability.ui.ac.id/wp-content/uploads/2022/12/17.-Separate-Report-of-SDGs-7.pdf", pub:"Universitas Indonesia (laporan SDG 7)"},
  "highcharts": {title:"Batas provinsi: Highcharts Map Collection, peta Indonesia (countries/id/id-all)", url:"https://code.highcharts.com/mapdata/", pub:"Highsoft"}
};
Object.assign(SOURCES, IM_SOURCES);

/* PT per province, PDDikti 2025 [negeri, swasta]. 34 provinces as printed. */
const PT_PROV = {
  "DKI Jakarta":[16,326],"Jawa Barat":[39,557],"Banten":[13,135],"Jawa Tengah":[30,309],"DI Yogyakarta":[13,119],"Jawa Timur":[42,525],
  "Aceh":[16,107],"Sumatera Utara":[14,280],"Sumatera Barat":[12,103],"Riau":[6,93],"Kepulauan Riau":[4,54],"Jambi":[4,54],"Sumatera Selatan":[7,110],"Bangka Belitung":[5,11],"Bengkulu":[5,20],"Lampung":[7,95],
  "Kalimantan Barat":[8,69],"Kalimantan Tengah":[6,32],"Kalimantan Selatan":[5,63],"Kalimantan Timur":[8,63],"Kalimantan Utara":[2,11],
  "Sulawesi Utara":[9,80],"Gorontalo":[3,12],"Sulawesi Tengah":[5,44],"Sulawesi Selatan":[23,198],"Sulawesi Barat":[3,25],"Sulawesi Tenggara":[7,54],
  "Maluku":[6,35],"Maluku Utara":[3,26],"Bali":[10,59],"Nusa Tenggara Barat":[5,88],"Nusa Tenggara Timur":[7,74],"Papua":[7,81],"Papua Barat":[9,32]
};
const ISLANDS = [
  {id:"sum", name:"Sumatera", provs:["Aceh","Sumatera Utara","Sumatera Barat","Riau","Kepulauan Riau","Jambi","Sumatera Selatan","Bangka Belitung","Bengkulu","Lampung"], label:[70,118], anchor:[100.6,0.4]},
  {id:"jaw", name:"Jawa", provs:["DKI Jakarta","Jawa Barat","Banten","Jawa Tengah","DI Yogyakarta","Jawa Timur"], label:[250,694], anchor:[109.6,-7.2]},
  {id:"kal", name:"Kalimantan", provs:["Kalimantan Barat","Kalimantan Tengah","Kalimantan Selatan","Kalimantan Timur","Kalimantan Utara"], label:[430,92], anchor:[114.4,0.6]},
  {id:"sul", name:"Sulawesi", provs:["Sulawesi Utara","Gorontalo","Sulawesi Tengah","Sulawesi Selatan","Sulawesi Barat","Sulawesi Tenggara"], label:[640,92], anchor:[121.3,-1.6]},
  {id:"bnt", name:"Bali dan Nusa Tenggara", provs:["Bali","Nusa Tenggara Barat","Nusa Tenggara Timur"], label:[520,694], anchor:[119.5,-8.8]},
  {id:"mal", name:"Maluku", provs:["Maluku","Maluku Utara"], label:[800,694], anchor:[128.6,-3.2]},
  {id:"pap", name:"Papua", provs:["Papua","Papua Barat"], label:[1000,694], anchor:[138.2,-4.2]}
];
/* Campus energy status.
   inst = PLTS terpasang (publikasi); build = rencana / groundbreaking; lab = fasilitas riset;
   study = studi desain saja; pilot = pilot LENTERA. mgmt = pengelolaan energi parsial yang ditemukan. */
const CAMPUS_PTS = [
  {n:"ITERA", f:"Institut Teknologi Sumatera", city:"Lampung Selatan", ll:[105.314,-5.358], st:"inst", cap:"1 MWp", src:"itera"},
  {n:"Univ. HKBP Nommensen", f:"Universitas HKBP Nommensen", city:"Medan", ll:[98.678,3.595], st:"inst", cap:"618,8 kWp", src:"nommensen"},
  {n:"IT Del", f:"Institut Teknologi Del", city:"Toba", ll:[99.149,2.383], st:"inst", cap:"--", src:"sun9"},
  {n:"Polbeng", f:"Politeknik Negeri Bengkalis", city:"Bengkalis", ll:[102.112,1.474], st:"inst", cap:"--", src:"sun9"},
  {n:"ITB", f:"Institut Teknologi Bandung", city:"Bandung", ll:[107.610,-6.891], st:"inst", cap:"--", src:"sun9"},
  {n:"Vokasi UNDIP", f:"Sekolah Vokasi Universitas Diponegoro", city:"Semarang", ll:[110.438,-7.050], st:"inst", cap:"--", src:"sun9"},
  {n:"ITN Malang", f:"Institut Teknologi Nasional Malang", city:"Malang", ll:[112.659,-7.917], st:"inst", cap:"501,3 kWp", src:"itn"},
  {n:"UGM", f:"Universitas Gadjah Mada", city:"Yogyakarta", ll:[110.378,-7.770], st:"inst", cap:"326,25 kWp", src:"ugm", mgmt:"Kemitraan dengan Pertamina NRE untuk pengembangan PLTS kampus"},
  {n:"UNPAM", f:"Universitas Pamulang (Kampus Viktor)", city:"Tangerang Selatan", ll:[106.687,-6.348], st:"inst", cap:"100 kWp", src:"unpam"},
  {n:"UIN Jakarta", f:"UIN Syarif Hidayatullah Jakarta", city:"Tangerang Selatan", ll:[106.756,-6.307], st:"build", cap:"270,17 kWp (rencana)", src:"uinjkt"},
  {n:"UI", f:"Universitas Indonesia (FTUI)", city:"Depok", ll:[106.823,-6.362], st:"build", cap:"rencana", src:"ftui", mgmt:"Peraturan peralatan hemat energi dan smart building", mgmtSrc:"uipolicy"},
  {n:"UNTAN", f:"Universitas Tanjungpura", city:"Pontianak", ll:[109.345,-0.059], st:"inst", cap:"1,5 MWp", src:"untan"},
  {n:"ITK", f:"Institut Teknologi Kalimantan", city:"Balikpapan", ll:[116.863,-1.150], st:"study", cap:"330-363 kWp (desain)", src:"itk-lab"},
  {n:"ULM", f:"Universitas Lambung Mangkurat", city:"Banjarmasin", ll:[114.587,-3.297], st:"pilot", cap:"--", src:"uigm-ulm"},
  {n:"UNHAS", f:"Universitas Hasanuddin", city:"Makassar", ll:[119.488,-5.132], st:"inst", cap:"25 kWp", src:"unhas"},
  {n:"UNIMA", f:"Universitas Negeri Manado", city:"Tondano", ll:[124.906,1.302], st:"build", cap:"400 kWp (groundbreaking 2022)", src:"sun9"},
  {n:"Unud", f:"Universitas Udayana", city:"Badung", ll:[115.170,-8.797], st:"inst", cap:"26 kWp", src:"unud"},
  {n:"Unpatti", f:"Universitas Pattimura", city:"Ambon", ll:[128.192,-3.656], st:"lab", cap:"lab riset", src:"unpatti"}
];
const CAPITALS = [
  ["Banda Aceh",95.32,5.55],["Medan",98.67,3.59],["Padang",100.35,-0.95],["Pekanbaru",101.45,0.51],["Tanjungpinang",104.45,0.92],["Jambi",103.61,-1.61],["Palembang",104.76,-2.99],["Pangkalpinang",106.11,-2.13],["Bengkulu",102.27,-3.80],["Bandar Lampung",105.26,-5.43],
  ["Jakarta",106.85,-6.20],["Bandung",107.61,-6.92],["Serang",106.15,-6.12],["Semarang",110.42,-6.97],["Yogyakarta",110.37,-7.80],["Surabaya",112.75,-7.25],
  ["Pontianak",109.33,-0.03],["Palangka Raya",113.92,-2.21],["Banjarmasin",114.59,-3.32],["Samarinda",117.15,-0.50],["Tanjung Selor",117.37,2.84],
  ["Manado",124.84,1.47],["Gorontalo",123.06,0.54],["Palu",119.87,-0.90],["Makassar",119.43,-5.15],["Mamuju",118.89,-2.68],["Kendari",122.51,-3.97],
  ["Denpasar",115.22,-8.65],["Mataram",116.12,-8.58],["Kupang",123.61,-10.17],["Ambon",128.18,-3.70],["Sofifi",127.56,0.74],["Jayapura",140.72,-2.53],["Manokwari",134.08,-0.86]
];
const ST_STYLE = {
  inst:{label:"PLTS terpasang", color:"#AED458", st:ST.SEC},
  build:{label:"Rencana / pembangunan", color:"#FCFDFC", st:ST.SEC},
  lab:{label:"Laboratorium riset surya", color:"#64C8D2", st:ST.SEC},
  study:{label:"Studi desain saja", color:"#BCBFB7", st:ST.SEC},
  pilot:{label:"Pilot LENTERA", color:"#D99A35", st:ST.SIM}
};

const IM = { feats:null, sel:"kal", campus:null, loaded:false, failed:false };
const GEO = { fwd:null, bb:null, exact:false };
const W=1200, H=720, MX=50, MY=186, MW=1100, MH=430;

function normProv(s){ s=(s||"").toLowerCase();
  const map=[["aceh","Aceh"],["north sumatra|sumatera utara","Sumatera Utara"],["west sumatra|sumatera barat","Sumatera Barat"],["riau islands|kepulauan riau","Kepulauan Riau"],["riau","Riau"],["jambi","Jambi"],["south sumatra|sumatera selatan","Sumatera Selatan"],["bangka","Bangka Belitung"],["bengkulu","Bengkulu"],["lampung","Lampung"],
    ["jakarta","DKI Jakarta"],["west java|jawa barat","Jawa Barat"],["banten","Banten"],["central java|jawa tengah","Jawa Tengah"],["yogyakarta","DI Yogyakarta"],["east java|jawa timur","Jawa Timur"],
    ["west kalimantan|kalimantan barat","Kalimantan Barat"],["central kalimantan|kalimantan tengah","Kalimantan Tengah"],["south kalimantan|kalimantan selatan","Kalimantan Selatan"],["east kalimantan|kalimantan timur","Kalimantan Timur"],["north kalimantan|kalimantan utara","Kalimantan Utara"],
    ["north sulawesi|sulawesi utara","Sulawesi Utara"],["gorontalo","Gorontalo"],["central sulawesi|sulawesi tengah","Sulawesi Tengah"],["south sulawesi|sulawesi selatan","Sulawesi Selatan"],["west sulawesi|sulawesi barat","Sulawesi Barat"],["southeast sulawesi|sulawesi tenggara","Sulawesi Tenggara"],
    ["north maluku|maluku utara","Maluku Utara"],["maluku|moluccas","Maluku"],["bali","Bali"],["west nusa|nusa tenggara barat","Nusa Tenggara Barat"],["east nusa|nusa tenggara timur","Nusa Tenggara Timur"],
    ["west papua|papua barat|irian jaya barat","Papua Barat"],["papua|irian","Papua"]];
  for(const [re,n] of map) if(new RegExp(re).test(s)) return n; return null; }
function islandOfLL(lon,lat){ if(lon<106.2 && lat>-6.3) return "sum"; if(lon<114.8 && lat<-5.6) return "jaw"; if(lat<-7.9 && lon>=114.4 && lon<127) return "bnt";
  if(lon>=108 && lon<119.3 && lat>-4.6) return "kal"; if(lon>=118.7 && lon<126 && lat>-6.5) return "sul"; if(lon>=126 && lon<131.5) return "mal"; if(lon>=131.5) return "pap"; if(lon<108) return "sum"; return "jaw"; }
function islandOfProv(p){ const isl=ISLANDS.find(i=>i.provs.includes(p)); return isl?isl.id:null; }

function loadGeo(){
  return new Promise((res,rej)=>{
    window.Highcharts = window.Highcharts || {}; window.Highcharts.maps = window.Highcharts.maps || {};
    const s=document.createElement("script"); s.src="https://cdn.jsdelivr.net/npm/@highcharts/map-collection@2.3.3/countries/id/id-all.js";
    s.onload=()=>{ const m=window.Highcharts.maps["countries/id/id-all"]; m&&m.features? res(m) : rej(new Error("format")); };
    s.onerror=()=>rej(new Error("load")); document.head.appendChild(s);
    setTimeout(()=>rej(new Error("timeout")),15000);
  });
}
/* Transverse Mercator forward (Snyder 1987, ellipsoidal), used to place lon/lat points
   in the same planar space as the Highcharts geometry via its hc-transform. */
function tmFactory(crs){
  const g=k=>{ const m=new RegExp("\\+"+k+"=([^ ]+)").exec(crs||""); return m?m[1]:null; };
  if(!/tmerc|utm/.test(crs||"")) return null;
  let lon0=parseFloat(g("lon_0")), lat0=parseFloat(g("lat_0")||"0"), k0=parseFloat(g("k")||g("k_0")||"1"), x0=parseFloat(g("x_0")||"0"), y0=parseFloat(g("y_0")||"0");
  if(/utm/.test(crs)){ const z=parseInt(g("zone"),10); lon0=z*6-183; k0=0.9996; x0=500000; y0=/south/.test(crs)?10000000:0; }
  if(!isFinite(lon0)) return null;
  let a=6378137, f=1/298.257223563; if(g("a")){ a=parseFloat(g("a")); const b=parseFloat(g("b")||a); f=(a-b)/a; } if(/ellps=intl/.test(crs)){ a=6378388; f=1/297; }
  const e2=2*f-f*f, ep2=e2/(1-e2), e4=e2*e2, e6=e4*e2, r=Math.PI/180;
  const M=p=>a*((1-e2/4-3*e4/64-5*e6/256)*p-(3*e2/8+3*e4/32+45*e6/1024)*Math.sin(2*p)+(15*e4/256+45*e6/1024)*Math.sin(4*p)-(35*e6/3072)*Math.sin(6*p));
  const M0=M(lat0*r);
  return (lon,lat)=>{ const p=lat*r, N=a/Math.sqrt(1-e2*Math.sin(p)**2), T=Math.tan(p)**2, C=ep2*Math.cos(p)**2, A=(lon-lon0)*r*Math.cos(p);
    const x=k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep2)*A**5/120);
    const y=k0*(M(p)-M0+N*Math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep2)*A**6/720));
    return [x+x0,y+y0]; };
}
function hcForward(tr){
  if(!tr) return null; const tm=tmFactory(tr.crs); if(!tm) return null;
  const rot=tr.rotation||0, ca=Math.cos(rot), sa=Math.sin(rot);
  return (lon,lat)=>{ const [px,py]=tm(lon,lat), rx=px*ca+py*sa, ry=-px*sa+py*ca;
    return [((rx-(tr.xoffset||0))*(tr.scale||1)+(tr.xpan||0))*(tr.jsonres||1)+(tr.jsonmarginX||0),
            (((tr.yoffset||0)-ry)*(tr.scale||1)+(tr.ypan||0))*(tr.jsonres||1)-(tr.jsonmarginY||0)]; };
}
function eachPt(rings,fn){ rings.forEach(p=>p.forEach(r=>r.forEach(fn))); }
function bboxOf(rings){ let x0=1e15,y0=1e15,x1=-1e15,y1=-1e15; eachPt(rings,([x,y])=>{ x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y); }); return [x0,y0,x1,y1]; }
function prepGeo(m){
  let feats=m.features.filter(f=>f.geometry).map(f=>{ const g=f.geometry, polys=g.type==="Polygon"?[g.coordinates]:g.type==="MultiPolygon"?g.coordinates:[];
    const name=(f.properties&&(f.properties.name||f.properties["woe-name"]))||""; return {name, prov:normProv(name), rings:polys}; }).filter(f=>f.rings.length);
  const cen=f=>{ const b=bboxOf(f.rings); return [(b[0]+b[2])/2,(b[1]+b[3])/2]; };
  const aceh=feats.find(f=>f.prov==="Aceh"), lamp=feats.find(f=>f.prov==="Lampung");
  // orient so north is up (smaller y = north)
  let oy=1; if(aceh&&lamp && cen(aceh)[1]>cen(lamp)[1]) oy=-1;
  feats.forEach(f=>{ f.rings=f.rings.map(p=>p.map(r=>r.map(([x,y])=>[x,oy*y]))); f.c=cen(f); });
  // unnamed fragments join the nearest named province
  feats.forEach(f=>{ if(f.prov) return; let best=null,d=1e30; feats.forEach(o=>{ if(!o.prov) return; const dd=(o.c[0]-f.c[0])**2+(o.c[1]-f.c[1])**2; if(dd<d){d=dd;best=o;} }); if(best) f.prov=best.prov; });
  feats.forEach(f=>f.isl=islandOfProv(f.prov));
  feats=feats.filter(f=>f.isl);
  const all=feats.flatMap(f=>f.rings), bb=bboxOf(all); GEO.bb=bb;
  // lon/lat -> planar: exact transform when available and validated, else linear fallback
  const base=hcForward(m["hc-transform"]&&(m["hc-transform"].default||Object.values(m["hc-transform"])[0]));
  const lin=(lon,lat)=>[bb[0]+(lon-95.0)/(141.02-95.0)*(bb[2]-bb[0]), bb[1]+(6.08-lat)/(6.08+11.0)*(bb[3]-bb[1])];
  let fwd=lin; GEO.exact=false;
  if(base&&aceh){ const ac=aceh.c, diag=Math.hypot(bb[2]-bb[0],bb[3]-bb[1]);
    const cands=[1,-1].map(s=>{ const fn=(lo,la)=>{ const [x,y]=base(lo,la); return [x,oy*s*y]; }; const p=fn(96.9,4.4); return {fn,d:Math.hypot(p[0]-ac[0],p[1]-ac[1])}; }).sort((a,b)=>a.d-b.d);
    if(cands[0].d<diag*0.04){ fwd=cands[0].fn; GEO.exact=true; } }
  GEO.fwd=fwd;
  return feats;
}
function fitter(bb,X,Y,Wd,Hd){ const k=Math.min(Wd/(bb[2]-bb[0]),Hd/(bb[3]-bb[1])), ox=X+(Wd-(bb[2]-bb[0])*k)/2, oy=Y+(Hd-(bb[3]-bb[1])*k)/2; return (x,y)=>[ox+(x-bb[0])*k, oy+(y-bb[1])*k]; }
function ringPath(rings,P){ return rings.map(poly=>poly.map(r=>{ let d="",lx=null,ly=null; r.forEach((c,i)=>{ const [x,y]=P(c[0],c[1]); if(i&&Math.abs(x-lx)<.6&&Math.abs(y-ly)<.6) return; d+=(i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1); lx=x;ly=y; }); return d+"Z"; }).join("")).join(""); }

function islandStats(id){ const isl=ISLANDS.find(i=>i.id===id); let n=0,s=0; isl.provs.forEach(p=>{ const v=PT_PROV[p]; if(v){ n+=v[0]; s+=v[1]; } });
  const cs=CAMPUS_PTS.filter(c=>islandOfLL(c.ll[0],c.ll[1])===id); return {isl,n,s,t:n+s,cs,inst:cs.filter(c=>c.st==="inst").length}; }
function islandFill(id){ const st=islandStats(id), k=st.inst, other=st.cs.some(c=>c.st!=="inst");
  if(k>=4) return "#3E7D45"; if(k>=1) return "#6E9E57"; if(other) return "#A9C98F"; return "#E4E0D2"; }

function landscapeBG(){
  const R=(()=>{let s=9; return ()=>(s=s*16807%2147483647)/2147483647;})();
  const ridge=(base,amp,col,op,fr)=>{ let d=`M0 ${H} L0 ${base}`; for(let x=0;x<=W;x+=16){ const y=base-amp*(.55+.45*Math.sin(x*fr+base))*(.75+R()*.25)-amp*.25*Math.sin(x*fr*3.3+base*.7); d+=` L${x} ${y.toFixed(1)}`; } d+=` L${W} ${H} Z`; return `<path d="${d}" fill="${col}" opacity="${op}"/>`; };
  let rows=""; for(let i=0;i<60;i++){ const y=500+i*4.4; rows+=`<path d="M-60 ${y+30} Q ${W*0.42} ${y-30+i*0.5} ${W+60} ${y+10}" stroke="${i%2?"#8FBF5A":"#4F8A3A"}" stroke-opacity="${0.18+0.004*i}" stroke-width="${1.4+i*0.03}" fill="none"/>`; }
  let trees=""; for(let i=0;i<70;i++){ const x=R()*W, y=452+R()*40, r=5+R()*9; trees+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#24502c" opacity=".8"/>`; }
  return `<defs><linearGradient id="imSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20413f"/><stop offset=".38" stop-color="#5d7262"/><stop offset=".58" stop-color="#c7a46c"/><stop offset=".7" stop-color="#8e9a63"/><stop offset="1" stop-color="#2b5430"/></linearGradient>
   <radialGradient id="imSun" cx=".72" cy=".55" r=".45"><stop offset="0" stop-color="#F5D28A" stop-opacity=".55"/><stop offset="1" stop-color="#F5D28A" stop-opacity="0"/></radialGradient>
   <linearGradient id="imFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05110C" stop-opacity=".55"/><stop offset=".45" stop-color="#05110C" stop-opacity=".18"/><stop offset="1" stop-color="#05110C" stop-opacity=".62"/></linearGradient>
   <filter id="imShadow" x="-5%" y="-5%" width="110%" height="120%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#05110C" flood-opacity=".55"/></filter></defs>
   <g pointer-events="none"><rect width="${W}" height="${H}" fill="url(#imSky)"/><rect width="${W}" height="${H}" fill="url(#imSun)"/>
   ${ridge(360,110,"#55665f",.55,.004)}${ridge(410,80,"#40564a",.75,.006)}${ridge(458,52,"#2f5a35",.9,.009)}${trees}${ridge(505,26,"#3d7a3b",.95,.012)}${rows}
   <rect width="${W}" height="${H}" fill="url(#imFade)"/></g>`;
}

function renderIndoMap(){
  const host=document.getElementById("imCanvas"); if(!host) return;
  if(!IM.feats){ host.innerHTML=`<svg viewBox="0 0 ${W} ${H}" class="im-svg">${landscapeBG()}<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="15" fill="#ECE8DE">${IM.failed?"Peta tidak dapat dimuat (perlu koneksi ke cdn.jsdelivr.net). Data tetap tersedia di panel bawah.":"Memuat peta Indonesia..."}</text></svg>`; renderIMPanel(); return; }
  const sel=IM.sel, S0=islandStats(sel), P=fitter(GEO.bb,MX,MY,MW,MH), pj=(lo,la)=>{ const q=GEO.fwd(lo,la); return P(q[0],q[1]); };
  let g=landscapeBG();
  const byIsl={}; IM.feats.forEach(f=>{ (byIsl[f.isl]=byIsl[f.isl]||[]).push(f); });
  // land
  g+=`<g filter="url(#imShadow)">`;
  ISLANDS.forEach(isl=>{ const fs=byIsl[isl.id]||[], fill=islandFill(isl.id), on=isl.id===sel;
    g+=`<g class="im-isl${on?" on":""}" data-isl="${isl.id}" tabindex="0" role="button" aria-label="${isl.name}, buka zoom">${fs.map(f=>`<path d="${ringPath(f.rings,P)}" fill="${fill}" stroke="${on?"#FCFDFC":"rgba(252,253,252,.35)"}" stroke-width="${on?1.1:.45}"/>`).join("")}</g>`; });
  g+=`</g>`;
  // selection box
  const sb=(()=>{ const b=bboxOf((byIsl[sel]||[]).flatMap(f=>f.rings)); const a=P(b[0],b[1]), c=P(b[2],b[3]); return [a[0],a[1],c[0],c[1]]; })(); const pad=9;
  // inset
  const IX=858, IY=20, IW=322, IH=282;
  g+=`<rect x="${sb[0]-pad}" y="${sb[1]-pad}" width="${sb[2]-sb[0]+2*pad}" height="${sb[3]-sb[1]+2*pad}" rx="10" fill="none" stroke="#FCFDFC" stroke-width="1.5"/>`;
  const cx=sb[2]+pad, cy=sb[1]-pad; g+=`<path d="M${cx} ${cy} L${IX} ${IY+IH-30}" stroke="#FCFDFC" stroke-width="1.2" fill="none"/><circle cx="${cx}" cy="${cy}" r="3" fill="#FCFDFC"/>`;
  const fsel=byIsl[sel]||[], ib=bboxOf(fsel.flatMap(f=>f.rings));
  const IP=fitter(ib,IX+16,IY+40,IW-32,IH-56), ipj=(lo,la)=>{ const q=GEO.fwd(lo,la); return IP(q[0],q[1]); };
  g+=`<g class="im-inset"><rect x="${IX}" y="${IY}" width="${IW}" height="${IH}" rx="16" fill="rgba(5,17,12,.72)" stroke="#FCFDFC" stroke-width="1.5"/>`;
  g+=`<clipPath id="imClip"><rect x="${IX+2}" y="${IY+2}" width="${IW-4}" height="${IH-4}" rx="14"/></clipPath><g clip-path="url(#imClip)">`;
  const provs=[...new Set(fsel.map(f=>f.prov))], shades=["#2f6b3c","#4f8a43","#3E7D45","#6e9e57","#57864a","#7FB04E","#3a7348","#689a50","#467c3f","#5F8F4A"];
  fsel.forEach(f=>{ g+=`<path d="${ringPath(f.rings,IP)}" fill="${shades[provs.indexOf(f.prov)%shades.length]}" stroke="#07201B" stroke-width=".7"/>`; });
  // labels with simple collision avoidance: campuses first, then capitals, then provinces
  const boxes=[], fits=(x,y,w,h)=>{ if(x<IX+6||x+w>IX+IW-6||y<IY+34||y+h>IY+IH-6) return false; if(boxes.some(b=>x<b[0]+b[2]&&x+w>b[0]&&y<b[1]+b[3]&&y+h>b[1])) return false; boxes.push([x,y,w,h]); return true; };
  const tw=(t,fs)=>t.length*fs*0.56;
  let camps="", caps="", provL="";
  S0.cs.forEach(c=>{ const [x,y]=ipj(c.ll[0],c.ll[1]), stl=ST_STYLE[c.st], on=IM.campus===c.n; boxes.push([x-6,y-6,12,12]);
    const w=tw(c.n,10); let lab=""; for(const [dx,dy] of [[8,-6],[8,12],[-8-w,-6],[-8-w,12]]){ if(fits(x+dx,y+dy-9,w,11)){ lab=`<text x="${(x+dx).toFixed(1)}" y="${(y+dy).toFixed(1)}" font-size="10" font-weight="600" fill="${stl.color}" paint-order="stroke" stroke="#07201B" stroke-width="2.5">${c.n}</text>`; break; } }
    camps+=`<g class="im-camp" data-c="${c.n}" tabindex="0" role="button" aria-label="${c.f}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on?13:9}" fill="${stl.color}" opacity="${on?.4:.25}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.4" fill="${c.st==="build"?"#07201B":stl.color}" stroke="${stl.color}" stroke-width="2"/>${c.st==="pilot"?`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7.5" fill="none" stroke="${stl.color}" stroke-width="1.3"/>`:""}${lab}</g>`; });
  CAPITALS.filter(c=>islandOfLL(c[1],c[2])===sel).forEach(c=>{ const [x,y]=ipj(c[1],c[2]); caps+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8" fill="#FCFDFC"/>`;
    const w=tw(c[0],8.5); for(const [dx,dy] of [[4,3],[-4-w,3],[4,11]]){ if(fits(x+dx,y+dy-8,w,9)){ caps+=`<text x="${(x+dx).toFixed(1)}" y="${(y+dy).toFixed(1)}" font-size="8.5" fill="#FCFDFC" opacity=".85">${c[0]}</text>`; break; } } });
  provs.forEach(p=>{ const fs=fsel.filter(f=>f.prov===p), big=fs.reduce((a,f)=>{ const b=bboxOf(f.rings); const ar=(b[2]-b[0])*(b[3]-b[1]); return ar>a.ar?{ar,b}:a; },{ar:-1,b:null}).b; if(!big) return;
    const [x,y]=IP((big[0]+big[2])/2,(big[1]+big[3])/2), t=shortProv(p).toUpperCase(), w=tw(t,8)+t.length*.3; if(fits(x-w/2,y-8,w,9)) provL+=`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="8" fill="#ECE8DE" opacity=".6" letter-spacing=".04em">${t}</text>`; });
  g+=provL+caps+camps;
  g+=`</g><text x="${IX+16}" y="${IY+24}" font-size="13" font-weight="500" fill="#FCFDFC" style="font-family:var(--f-display)">${S0.isl.name}</text><text x="${IX+IW-16}" y="${IY+24}" text-anchor="end" font-size="9.5" fill="#BCBFB7">PROVINSI - IBU KOTA - KAMPUS</text></g>`;
  // callouts
  ISLANDS.forEach(isl=>{ const st=islandStats(isl.id), [ax,ay]=pj(isl.anchor[0],isl.anchor[1]), [lx,ly]=isl.label, top=ly<300, on=isl.id===sel;
    const ty=top? ly : ly-18, ey=top? ly+30 : ly-40;
    const statTxt=`${nf(st.t)} PT - ${st.n} PTN / ${nf(st.s)} PTS`, tw=8+Math.max(isl.name.length*10, statTxt.length*6.6);
    const x1=Math.min(lx,ax), x2=Math.max(ax,lx+tw);
    g+=`<g class="im-call${on?" on":""}" data-isl="${isl.id}" role="button" tabindex="-1"><g fill="none" stroke="#FCFDFC" stroke-width="1" opacity="${on?1:.6}"><line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${ax.toFixed(1)}" y2="${ey}"/><line x1="${x1.toFixed(1)}" y1="${ey}" x2="${x2.toFixed(1)}" y2="${ey}"/></g><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="${on?5:4}" fill="#FCFDFC"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="${on?10:8}" fill="none" stroke="#FCFDFC" stroke-opacity=".5"/><circle cx="${x1.toFixed(1)}" cy="${ey}" r="2.5" fill="#FCFDFC"/>
      <text x="${lx+8}" y="${ty}" font-size="18" fill="${on?"#AED458":"#FCFDFC"}" style="font-family:var(--f-display);font-weight:500;letter-spacing:-.01em">${isl.name}</text>
      <text x="${lx+8}" y="${ty+18}" font-size="11.5" fill="#ECE8DE" class="tnum">${nf(st.t)} PT - ${st.n} PTN / ${nf(st.s)} PTS</text></g>`; });
  // pager
  const idx=ISLANDS.findIndex(i=>i.id===sel)+1;
  g+=`<text x="40" y="${H-18}" font-size="11" fill="#ECE8DE" class="tnum">0${idx}</text><line x1="62" x2="182" y1="${H-22}" y2="${H-22}" stroke="#ECE8DE" stroke-opacity=".35"/><line x1="62" x2="${62+120*idx/7}" y1="${H-22}" y2="${H-22}" stroke="#FCFDFC" stroke-width="1.8"/><text x="190" y="${H-18}" font-size="11" fill="#ECE8DE">07</text>`;
  if(!GEO.exact) g+=`<text x="${W-24}" y="${H-18}" text-anchor="end" font-size="10" fill="#BCBFB7">posisi titik kampus perkiraan</text>`;
  host.innerHTML=`<svg viewBox="0 0 ${W} ${H}" class="im-svg" role="img" aria-label="Peta Indonesia: pulau, jumlah perguruan tinggi dan status energi kampus">${g}</svg>`;
  host.querySelectorAll("[data-isl]").forEach(el=>{ const go=()=>{ IM.sel=el.dataset.isl; IM.campus=null; renderIndoMap(); }; el.addEventListener("click",go); el.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } }); });
  host.querySelectorAll(".im-camp").forEach(el=>{ const go=e=>{ e.stopPropagation(); IM.campus=el.dataset.c; renderIndoMap(); }; el.addEventListener("click",go); el.addEventListener("keydown",e=>{ if(e.key==="Enter") go(e); }); });
  renderIMPanel();
}
function shortProv(p){ return p.replace("Sumatera","Sum.").replace("Kalimantan","Kal.").replace("Sulawesi","Sul.").replace("Nusa Tenggara","NT").replace("Kepulauan","Kep.").replace("Bangka Belitung","Babel").replace("DI Yogyakarta","DIY").replace("DKI Jakarta","DKI"); }

function renderIMPanel(){
  const el=document.getElementById("imPanel"); if(!el) return;
  const S0=islandStats(IM.sel), tot=ISLANDS.reduce((a,i)=>a+islandStats(i.id).t,0), instAll=CAMPUS_PTS.filter(c=>c.st==="inst").length;
  const c=IM.campus? CAMPUS_PTS.find(x=>x.n===IM.campus):null;
  el.innerHTML=`
   <div class="card im-sum"><p class="eyebrow">${S0.isl.name}</p>
     <div class="im-big tnum">${nf(S0.t)}<small>perguruan tinggi</small></div>
     <div class="im-split"><span><b>${S0.n}</b> PTN</span><span><b>${nf(S0.s)}</b> PTS</span><span><b>${S0.inst}</b> PLTS terverifikasi</span></div>
     <div class="row" style="margin-top:10px;gap:6px">${badge(ST.SEC,"src:pddikti25")}<span class="note" style="font-size:12px">PDDikti 2025, PT Kemdiktisaintek, ${S0.isl.provs.length} provinsi</span></div>
     <div class="chips" style="margin-top:14px">${ISLANDS.map(i=>`<button class="chip ${i.id===IM.sel?"on":""}" data-pick="${i.id}">${i.name.replace(" dan "," & ")}</button>`).join("")}</div></div>
   <div class="card"><h3>Kampus di ${S0.isl.name} <span class="hint">dari publikasi terbuka</span></h3>
     ${S0.cs.length?`<table>${S0.cs.map(x=>`<tr class="${c&&c.n===x.n?"sel":""}" data-c="${x.n}" style="cursor:pointer"><td><span class="sw" style="background:${ST_STYLE[x.st].color}"></span><b style="font-weight:500">${x.n}</b><br><span class="dim" style="font-size:12px">${x.city}</span></td><td>${ST_STYLE[x.st].label}<br><span class="dim tnum" style="font-size:12px">${x.cap==="--"?"kapasitas tidak disebut":x.cap}</span>${x.mgmt?`<br><span class="pill p-mid" style="margin-top:4px">pengelolaan parsial</span>`:""}</td><td class="r">${badge(ST_STYLE[x.st].st,"src:"+x.src)}</td></tr>`).join("")}</table>`:`<p class="note">Belum ditemukan publikasi kampus dengan PLTS di wilayah ini. Itu tidak berarti tidak ada, tetapi datanya belum terbuka.</p>`}
     ${c?`<div class="im-detail"><p class="eyebrow" style="color:${ST_STYLE[c.st].color}">${ST_STYLE[c.st].label}</p><h4>${c.f}</h4><p class="note" style="margin:4px 0 8px">${c.city} - kapasitas ${c.cap==="--"?"tidak disebut di sumber":c.cap}</p>${c.mgmt?`<p style="margin:0 0 8px;font-size:13px">Pengelolaan energi: ${c.mgmt} ${badge(ST.SEC,"src:"+(c.mgmtSrc||c.src))}</p>`:`<p class="note" style="margin:0 0 8px">Pengelolaan energi terintegrasi seperti LENTERA: belum ditemukan publikasi ${badge(ST.NA,"")}</p>`}<a href="${SOURCES[c.src].url}" target="_blank" rel="noopener">${esc(SOURCES[c.src].pub)} →</a></div>`:""}
   </div>
   <div class="card"><h3>Indonesia</h3>
     <div class="im-big tnum">${instAll}<small>dari ${nf(tot)} PT Kemdiktisaintek</small></div>
     <p class="note" style="margin:6px 0 12px">kampus dengan PLTS terpasang yang ditemukan di publikasi terbuka. Pengelolaan energi terintegrasi berbasis kinerja dan verifikasi independen belum ditemukan.</p>
     <div class="im-leg">${Object.values(ST_STYLE).map(s=>`<span><span class="sw" style="background:${s.color}"></span>${s.label}</span>`).join("")}</div>
     <div class="im-leg" style="margin-top:10px"><span><span class="sw" style="background:#3E7D45"></span>4+ kampus ber-PLTS</span><span><span class="sw" style="background:#6E9E57"></span>1-3 kampus</span><span><span class="sw" style="background:#A9C98F"></span>riset / rencana saja</span><span><span class="sw" style="background:#E4E0D2"></span>belum ditemukan</span></div>
   </div>`;
  el.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{ IM.sel=b.dataset.pick; IM.campus=null; renderIndoMap(); });
  el.querySelectorAll("tr[data-c]").forEach(r=>r.onclick=()=>{ IM.campus=r.dataset.c; renderIndoMap(); });
}
function initIndoMap(){
  renderIndoMap();
  loadGeo().then(m=>{ IM.feats=prepGeo(m); IM.loaded=true; renderIndoMap(); }).catch(err=>{ console.warn("indomap",err); IM.failed=true; renderIndoMap(); });
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",initIndoMap); else initIndoMap();
