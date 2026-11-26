"use strict";
/* LENTERA data layer.
   Entities: Campus, Building, EnergyRecord (empty: no ACTUAL data yet), TechnologyAsset,
   Scenario, FinancialModel, Partnership, SourceRecord.
   Every number is {v, unit, st, ref | note}. */
const ST = {ACT:"ACTUAL", SEC:"SECONDARY", SIM:"SIMULATED", NA:"NOT AVAILABLE"};
const ACCESSED = "2026-11-23";

const SOURCES = {
  "uigm-ulm": {title:"Profil Universitas Lambung Mangkurat - UI GreenMetric", url:"https://uigreenmetric.com/university/unlam.ac.id", pub:"UI GreenMetric", note:"Peringkat ditampilkan tanpa tahun pada halaman profil."},
  "statuta-ulm": {title:"Permendikbudristek No. 13 Tahun 2024 tentang Statuta ULM", url:"https://peraturan.go.id/files/permendikbudristek-no-13-tahun-2024.pdf", pub:"Kemendikbudristek"},
  "blu-ulm": {title:"ULM berstatus PTN-BLU (KMK No. 82/KMK.05/2022)", url:"https://kalsel.antaranews.com/amp/berita/411930/tentang-kami", pub:"Antara Kalsel"},
  "gedung-ulm": {title:"Menristekdikti resmikan 12 gedung baru ULM", url:"https://kalsel.antaranews.com/berita/86585/menristekdikti-12-gedung-baru-capaian-luar-biasa-ulm", pub:"Antara Kalsel", note:"Hanya keberadaan gedung; posisi dan dimensi tidak tersedia."},
  "kampus-ulm": {title:"Lokasi kampus ULM (Kampus I Kayu Tangi, Banjarmasin)", url:"https://www.quipper.com/id/blog/quipper-campus/ini-yang-perlu-kamu-tahu-tentang-universitas-lambung-mangkurat", pub:"Quipper"},
  "irr-kal": {title:"Potensi energi surya wilayah monsun Kalimantan, RCP4.5 (4,56-5,03 kWh/m²/hari)", url:"https://ppjp.ulm.ac.id/journal/index.php/es/article/download/15750/8880", pub:"EnviroScienteae (ULM), 2023"},
  "yield-id": {title:"Produksi PV kota Indonesia 1.293-1.453 kWh/kWp", url:"https://ejurnal.itenas.ac.id/index.php/elkomika/article/download/14947/4343", pub:"Elkomika, Itenas"},
  "permen2-2024": {title:"Permen ESDM No. 2/2024: ekspor PLTS atap tidak mengurangi tagihan; kapasitas mengikuti kuota PLN", url:"https://www.esdm.go.id/id/media-center/arsip-berita/aturan-terbaru-plts-atap-terbit-kini-kapasitas-pemasangan-tidak-dibatasi", pub:"Kementerian ESDM"},
  "permen1-2026": {title:"Permen ESDM No. 1/2026 tentang Usaha Jasa Konservasi Energi (pola usaha dan M&V)", url:"https://www.peraturan.go.id/files/permen-esdm-no-1-tahun-2026.pdf", pub:"Kementerian ESDM"},
  "wilus": {title:"Swasta tidak boleh menjual listrik tanpa wilayah usaha; PLTS atap memakai EPC atau leasing", url:"https://www.dunia-energi.com/?p=46008", pub:"Dunia Energi"},
  "kepmen163": {title:"Kepmen ESDM 163.K/HK.02/MEM.S/2021 Faktor Emisi GRK Sistem Ketenagalistrikan", url:"https://jdih.esdm.go.id/dokumen/view?id=2183", pub:"JDIH ESDM", note:"Lampiran berupa pindaian; nilai sistem Kalimantan belum terbaca."},
  "ef-barito": {title:"Faktor emisi grid Barito: operating margin 0,653 tCO₂/MWh (data 2016-2018); batas atas 1,163 tCO₂/MWh (faktor regional 2014)", url:"https://www.jcm.go.jp/jc/wp-content/uploads/sites/3/JCM_ID_PM037_ADD1.pdf", pub:"Joint Crediting Mechanism"},
  "bpdlh-pmk": {title:"PMK 124/PMK.05/2020: pengelolaan dana lingkungan hidup oleh BLU BPDLH (penghimpunan, pemupukan, penyaluran; hibah dan donasi dapat digulirkan)", url:"https://peraturan.go.id/files/bn1005-2020.pdf", pub:"Kementerian Keuangan"},
  "bkf-jpet": {title:"Optimalisasi BPDLH dalam pengembangan energi terbarukan: rancangan Jendela Pendanaan Energi Terbarukan dengan komite pengarah", url:"https://fiskal.kemenkeu.go.id/kajian/2021/04/09/120723052679068-optimalisasi-bpdlh-dalam-pengembangan-energi-terbarukan-di-sektor-ketenagalistrikan", pub:"Badan Kebijakan Fiskal (2021)"},
  "dfi-bcf": {title:"Prinsip pembiayaan konsesional: adisionalitas dan konsesionalitas minimum (2017)", url:"https://www.adb.org/documents/blended-concessional-finance-private-sector-projects", pub:"DFI Working Group on Blended Concessional Finance"},
  "grf": {title:"Dana bergulir hijau kampus: penghematan dikembalikan ke dana hingga lunas, disertai M&V", url:"https://wmich.edu/facilities/engineering/green-revolving-fund", pub:"Western Michigan University"},
  "eesl": {title:"EESL, super-ESCO India: agregasi permintaan menurunkan harga pengadaan LED", url:"https://policy.asiapacificenergy.org/sites/default/files/UJALA%20Programme.pdf", pub:"Asia Pacific Energy Portal"},
  "smi": {title:"PT SMI: pembiayaan proyek energi terbarukan Rp27,6 triliun per Maret 2026", url:"https://katadata.co.id/ekonomi-hijau/investasi-hijau/6a2269cb5dbad/pt-smi-salurkan-pembiayaan-syariah-rp-950-miliar-untuk-proyek-plts-indika-energy", pub:"Katadata (2026)"},
  "tarif-s2": {title:"Tarif S-2/TM >200 kVA Rp925/kWh (Sep 2026)", url:"https://www.metrotvnews.com/read/b3JC5Qg2-tarif-listrik-september-2026-tidak-berubah-cek-rinciannya", pub:"Metro TV News"},
  "tarif-p2": {title:"Tarif P-2/TM Rp1.522,88/kWh; B-3/TM Rp1.114,74/kWh (Apr-Jun 2026)", url:"https://economy.okezone.com/read/2026/03/24/320/3208367/rincian-tarif-listrik-per-kwh-di-april-juni-2026", pub:"Okezone"},
  "tarif-q4": {title:"Tarif PLN triwulan IV-2026 tidak berubah", url:"https://www.metrotvnews.com/read/NA0CzpEz-daftar-lengkap-tarif-listrik-pln-akhir-oktober-2026-per-kwh", pub:"Metro TV News"},
  "capex-pv": {title:"Biaya PLTS atap Rp14-17 juta/kWp (ESDM, 2022)", url:"https://www.cnbcindonesia.com/news/20220509172236-4-337576/tertarik-pasang-plts-atap-segini-nih-biayanya", pub:"CNBC Indonesia"},
  "bess-ember": {title:"BESS all-in di luar China/AS sekitar USD125/kWh (Okt 2025)", url:"https://ember-energy.org/latest-insights/how-cheap-is-battery-storage/", pub:"Ember"},
  "biogas-e3s": {title:"Biodigester kantin: 363,5 kg sisa makanan menghasilkan 40,7 m³ metana", url:"https://www.e3s-conferences.org/10.1051/e3sconf/202448505003/pdf", pub:"E3S Web of Conferences"},
  "esco-cpi": {title:"Model ESCO shared savings terhambat akses pembiayaan di Indonesia", url:"https://www.climatepolicyinitiative.org/wp-content/uploads/2021/11/Exploring-viable-energy-efficiency-business-models-in-Indonesia.pdf", pub:"Climate Policy Initiative"},
  "itk-lab": {title:"Nurrachman (2025) PLTS on-grid Lab Terpadu ITK: rancangan 330 kWp", url:"https://repository.itk.ac.id/22882/", pub:"Repository ITK"},
  "itk-efg": {title:"Afandi (2025) PLTS on-grid Gedung Perkuliahan E, F, G ITK", url:"https://repository.itk.ac.id/view/subjects/T1.html", pub:"Repository ITK"},
  "itk-lab2": {title:"Wardhana (2022) Studi kelayakan PLTS Gedung Laboratorium ITK: 363 kWp", url:"https://repository.itk.ac.id/18930/", pub:"Repository ITK"},
  "itk-b": {title:"Pratiwi (2022) Feasibility study PLTS on-grid atap Gedung B ITK", url:"https://repository.itk.ac.id/18996/", pub:"Repository ITK"}
};

function baseAssumptions(){
  return {
    loadMWh:   {label:"Konsumsi listrik tahunan", unit:"MWh/tahun", v:6000, st:ST.SIM, note:"Placeholder orde besaran. BUKAN data kampus. Ganti dengan tagihan PLN 12 bulan.", step:100, grp:"Beban kampus"},
    dayShare:  {label:"Porsi beban jam 08-16", unit:"fraksi", v:0.60, st:ST.SIM, note:"Asumsi pola kampus siang hari.", step:0.05, grp:"Beban kampus"},
    wkendF:    {label:"Beban akhir pekan / hari kerja", unit:"fraksi", v:0.35, st:ST.SIM, note:"Asumsi penulis.", step:0.05, grp:"Beban kampus"},
    H:         {label:"Iradiasi harian", unit:"kWh/m²/hari", v:4.6, st:ST.SEC, ref:"irr-kal", note:"Dalam rentang 4,56-5,03 (proyeksi wilayah monsun Kalimantan).", step:0.1, grp:"PLTS"},
    PR:        {label:"Performance ratio PV", unit:"fraksi", v:0.78, st:ST.SIM, note:"Kisaran umum 0,75-0,80.", step:0.01, grp:"PLTS"},
    pvKWp:     {label:"Kapasitas PV", unit:"kWp", v:500, st:ST.SIM, note:"Dibatasi luas atap yang belum diketahui.", step:50, grp:"PLTS"},
    roofM2:    {label:"Luas atap layak", unit:"m²", v:null, st:ST.NA, note:"Perlu denah dan survei atap.", grp:"Sumber daya"},
    m2kWp:     {label:"Luas per kWp", unit:"m²/kWp", v:6.5, st:ST.SIM, note:"Asumsi tata letak modul.", step:0.5, grp:"PLTS"},
    deg:       {label:"Degradasi modul", unit:"%/tahun", v:0.5, st:ST.SIM, note:"Asumsi umum.", step:0.1, grp:"PLTS"},
    capexPV:   {label:"CAPEX PV", unit:"Rp juta/kWp", v:14, st:ST.SEC, ref:"capex-pv", note:"Batas bawah rentang ESDM 2022.", step:0.5, grp:"PLTS"},
    omPV:      {label:"O&M PV", unit:"% CAPEX/tahun", v:1.0, st:ST.SIM, note:"Asumsi.", step:0.1, grp:"PLTS"},
    invRepl:   {label:"Ganti inverter (tahun ke-12)", unit:"% CAPEX PV", v:10, st:ST.SIM, note:"Asumsi.", step:1, grp:"PLTS"},
    bessKWh:   {label:"Kapasitas BESS", unit:"kWh", v:200, st:ST.SIM, note:"Asumsi ukuran awal.", step:50, grp:"BESS"},
    capexBESS: {label:"CAPEX BESS", unit:"Rp juta/kWh", v:4.125, st:ST.SIM, ref:"bess-ember", note:"USD125/kWh (Ember) x 2 faktor skala kecil x Rp16.500/USD.", step:0.25, grp:"BESS"},
    rte:       {label:"Efisiensi bolak-balik BESS", unit:"fraksi", v:0.90, st:ST.SIM, note:"Asumsi LFP.", step:0.01, grp:"BESS"},
    bessRepl:  {label:"Ganti baterai (tahun ke-12)", unit:"% CAPEX BESS", v:60, st:ST.SIM, note:"Asumsi.", step:5, grp:"BESS"},
    omBESS:    {label:"O&M BESS", unit:"% CAPEX/tahun", v:1.5, st:ST.SIM, note:"Asumsi.", step:0.1, grp:"BESS"},
    wasteKg:   {label:"Sisa makanan kantin", unit:"kg/hari", v:200, st:ST.SIM, note:"Data kampus NOT AVAILABLE. Placeholder untuk survei kantin.", step:10, grp:"Biogas"},
    ch4:       {label:"Hasil metana", unit:"m³ CH₄/kg", v:0.11, st:ST.SEC, ref:"biogas-e3s", note:"40,7 m³ dibagi 363,5 kg di kampus lain.", step:0.01, grp:"Biogas"},
    genEff:    {label:"Efisiensi genset biogas", unit:"fraksi", v:0.30, st:ST.SIM, note:"Asumsi; nilai kalor metana 9,97 kWh/m³.", step:0.01, grp:"Biogas"},
    capexBio:  {label:"CAPEX digester + genset", unit:"Rp juta", v:350, st:ST.SIM, note:"Tidak bersumber. Perlu penawaran vendor.", step:10, grp:"Biogas"},
    omBio:     {label:"O&M biogas", unit:"% CAPEX/tahun", v:5, st:ST.SIM, note:"Asumsi.", step:0.5, grp:"Biogas"},
    esc:       {label:"Eskalasi tarif", unit:"%/tahun", v:0, st:ST.SIM, ref:"tarif-q4", note:"Konservatif: tarif 2026 tidak berubah.", step:0.5, grp:"Keuangan"},
    disc:      {label:"Suku diskonto", unit:"%", v:8, st:ST.SIM, note:"Asumsi.", step:0.5, grp:"Keuangan"},
    life:      {label:"Umur proyek", unit:"tahun", v:20, st:ST.SIM, note:"Asumsi.", step:1, grp:"Keuangan"},
    mv:        {label:"Biaya M&V independen", unit:"Rp juta/tahun", v:50, st:ST.SIM, ref:"permen1-2026", note:"Asumsi biaya; kewajiban M&V dari Permen ESDM 1/2026.", step:5, grp:"Keuangan"},
    ef:        {label:"Faktor emisi grid (batas bawah)", unit:"tCO₂/MWh", v:0.653, st:ST.SEC, ref:"ef-barito", note:"Operating margin grid Barito (JCM). Batas atas 1,163 ditampilkan di halaman Dampak. Nilai resmi Kepmen ESDM 163.K/2021 belum terbaca.", step:0.01, grp:"Keuangan"},
    debt:      {label:"Porsi pinjaman ESCO", unit:"%", v:70, st:ST.SIM, note:"Asumsi.", step:5, grp:"Kemitraan"},
    rate:      {label:"Bunga pinjaman", unit:"%/tahun", v:10, st:ST.SIM, note:"Asumsi.", step:0.5, grp:"Kemitraan"},
    tenor:     {label:"Tenor pinjaman", unit:"tahun", v:10, st:ST.SIM, note:"Asumsi.", step:1, grp:"Kemitraan"},
    term:      {label:"Masa kontrak ESCO", unit:"tahun", v:20, st:ST.SIM, note:"Setelahnya aset diserahkan ke kampus (pola BOT).", step:1, grp:"Kemitraan"},
    perf:      {label:"Realisasi kinerja vs rencana", unit:"%", v:100, st:ST.SIM, note:"Uji risiko: turunkan untuk melihat siapa menanggung kekurangan.", step:5, grp:"Kemitraan"},
    fundShare: {label:"Porsi cicilan ke dana bergulir", unit:"% penghematan bersih", v:90, st:ST.SIM, note:"Sisa penghematan menjadi manfaat kampus sejak tahun pertama.", step:5, grp:"Kemitraan"},
    fundRate:  {label:"Bunga dana bergulir", unit:"%/tahun", v:0, st:ST.SIM, note:"0% = modal konsesional penuh. Uji 3% untuk menjaga nilai riil dana.", step:0.5, grp:"Kemitraan"},
    fundSeed:  {label:"Modal awal dana bergulir", unit:"Rp miliar", v:35, st:ST.SIM, note:"Ilustrasi: setara lima PLTS 500 kWp. Dihimpun melalui jendela pendanaan BPDLH.", step:5, grp:"Kemitraan"},
    connKVA:   {label:"Daya tersambung", unit:"kVA", v:null, st:ST.NA, note:"Ada di tagihan PLN.", grp:"Sumber daya"},
    peakKW:    {label:"Beban puncak", unit:"kW", v:null, st:ST.NA, note:"Perlu data AMR/tagihan.", grp:"Sumber daya"},
    billMonth: {label:"Tagihan listrik bulanan", unit:"Rp juta/bulan", v:null, st:ST.NA, note:"Perlu tagihan PLN.", grp:"Sumber daya"},
    opHours:   {label:"Jam operasi gedung", unit:"jam/hari", v:10, st:ST.SIM, note:"Asumsi jam kuliah 07-17.", step:1, grp:"Sumber daya"},
    flow:      {label:"Debit air", unit:"m³/detik", v:null, st:ST.NA, note:"Kampus dataran rendah pasang surut; perlu survei.", grp:"Sumber daya"},
    head:      {label:"Tinggi jatuh (head)", unit:"m", v:null, st:ST.NA, note:"Perlu survei topografi.", grp:"Sumber daya"},
    wind:      {label:"Kecepatan angin rata-rata", unit:"m/detik", v:null, st:ST.NA, note:"Perlu data BMKG/pengukuran.", grp:"Sumber daya"},
    biomass:   {label:"Residu biomassa", unit:"ton/hari", v:null, st:ST.NA, note:"Kampus urban; tidak ada data.", grp:"Sumber daya"}
  };
}
const ASM = { ulm: baseAssumptions(), itk: baseAssumptions() };
Object.assign(ASM.itk.loadMWh, {v:3000, note:"Placeholder orde besaran. BUKAN data ITK."});
Object.assign(ASM.itk.pvKWp, {v:330, st:ST.SEC, ref:"itk-lab", note:"Rancangan studi Lab Terpadu ITK (237,6 kWp atap + 92,4 kWp taman). Studi desain, bukan aset terpasang."});
Object.assign(ASM.itk.H, {st:ST.SIM, ref:null, note:"Nilai pilot ULM dipakai sebagai placeholder untuk Balikpapan."});
Object.assign(ASM.itk.wasteKg, {v:null, st:ST.NA, note:"Tidak ada data kantin ITK."});

const TARIFFS = {
  S2:{label:"S-2/TM sosial", v:925, ref:"tarif-s2"},
  B3:{label:"B-3/TM bisnis", v:1114.74, ref:"tarif-p2"},
  P2:{label:"P-2/TM pemerintah", v:1522.88, ref:"tarif-p2"}
};

const CAMPUS = {
  ulm:{short:"ULM", name:"Universitas Lambung Mangkurat", site:"Kampus I, Jl. Brigjen H. Hasan Basry, Kayu Tangi, Banjarmasin", role:"Pilot project",
    facts:[
      ["Status kelembagaan","PTN-BLU sejak 2022",ST.SEC,"blu-ulm"],
      ["Visi","Unggul berbasis lingkungan lahan basah",ST.SEC,"statuta-ulm"],
      ["Mahasiswa (seluruh ULM)","33.903",ST.SEC,"uigm-ulm"],
      ["UIGM Setting & Infrastructure","#4 Indonesia - #25 dunia",ST.SEC,"uigm-ulm"],
      ["UIGM Energy & Climate Change","#103 Indonesia - #1023 dunia",ST.SEC,"uigm-ulm"]
    ]},
  itk:{short:"ITK", name:"Institut Teknologi Kalimantan", site:"Balikpapan, Kalimantan Timur", role:"Pembanding",
    facts:[
      ["Studi PLTS Lab Terpadu","Rancangan 330 kWp (2025)",ST.SEC,"itk-lab"],
      ["Studi PLTS Gedung Laboratorium","Rancangan 363 kWp; payback hybrid 17,22 th (2022)",ST.SEC,"itk-lab2"],
      ["Studi Gedung Kuliah E, F, G","Analisis PLTS on-grid (2025)",ST.SEC,"itk-efg"],
      ["Status aset PLTS","Tidak ada bukti terpasang",ST.NA,null]
    ]}
};

/* Buildings: conceptual geometry in metres (x east, y south on plan), floors x 4 m.
   Existence status per record; position/shape never surveyed. */
const BUILDINGS = {
  ulm:[
    {id:"rek", name:"Gedung Rektorat", type:"Administrasi", x:144,y:42,w:60,d:30,fl:4, pv:true, exist:ST.SEC, ref:"kampus-ulm"},
    {id:"gen", name:"General Building", type:"Akademik", x:62,y:48,w:46,d:34,fl:5, pv:true, exist:ST.SEC, ref:"gedung-ulm"},
    {id:"fkip", name:"Dekanat FKIP", type:"Akademik", x:236,y:46,w:42,d:28,fl:4, pv:true, exist:ST.SEC, ref:"gedung-ulm"},
    {id:"labips", name:"Lab IPS FKIP", type:"Laboratorium", x:292,y:52,w:34,d:26,fl:3, pv:true, exist:ST.SEC, ref:"gedung-ulm"},
    {id:"labmipa", name:"Lab MIPA FKIP", type:"Laboratorium", x:292,y:114,w:34,d:28,fl:3, pv:true, exist:ST.SEC, ref:"gedung-ulm"},
    {id:"fh", name:"Fakultas Hukum", type:"Akademik", x:62,y:122,w:42,d:30,fl:4, pv:true, exist:ST.SEC, ref:"gedung-ulm"},
    {id:"fisip", name:"FISIP", type:"Akademik", x:62,y:176,w:42,d:30,fl:4, pv:true, exist:ST.SEC, ref:"gedung-ulm"},
    {id:"feb", name:"Fakultas Ekonomi dan Bisnis", type:"Akademik", x:236,y:146,w:48,d:30,fl:4, pv:true, exist:ST.SEC, ref:"gedung-ulm"},
    {id:"lt", name:"Lecture Theater FEB", type:"Akademik", x:236,y:194,w:36,d:26,fl:2, pv:true, exist:ST.SEC, ref:"gedung-ulm"},
    {id:"lib", name:"Perpustakaan (generik)", type:"Perpustakaan", x:140,y:186,w:46,d:28,fl:3, pv:true, exist:ST.NA, ref:null},
    {id:"kantin", name:"Kantin (generik)", type:"Fasilitas", x:190,y:212,w:28,d:16,fl:1, pv:false, exist:ST.NA, ref:null},
    {id:"gardu", name:"Gardu distribusi (asumsi)", type:"Utilitas", x:16,y:92,w:12,d:10,fl:1, pv:false, exist:ST.NA, ref:null}
  ],
  itk:[
    {id:"e", name:"Gedung Kuliah E", type:"Akademik", x:60,y:52,w:46,d:28,fl:4, pv:true, exist:ST.SEC, ref:"itk-efg", studied:true},
    {id:"f", name:"Gedung Kuliah F", type:"Akademik", x:126,y:52,w:46,d:28,fl:4, pv:true, exist:ST.SEC, ref:"itk-efg", studied:true},
    {id:"g", name:"Gedung Kuliah G", type:"Akademik", x:192,y:52,w:46,d:28,fl:4, pv:true, exist:ST.SEC, ref:"itk-efg", studied:true},
    {id:"lab", name:"Gedung Laboratorium Terpadu", type:"Laboratorium", x:90,y:132,w:70,d:40,fl:4, pv:true, exist:ST.SEC, ref:"itk-lab", studied:true},
    {id:"b", name:"Gedung B", type:"Akademik", x:198,y:132,w:46,d:34,fl:3, pv:true, exist:ST.SEC, ref:"itk-b", studied:true},
    {id:"adm", name:"Gedung administrasi (generik)", type:"Administrasi", x:266,y:120,w:40,d:28,fl:3, pv:false, exist:ST.NA, ref:null},
    {id:"lib", name:"Perpustakaan (generik)", type:"Perpustakaan", x:266,y:160,w:36,d:26,fl:2, pv:false, exist:ST.NA, ref:null},
    {id:"kantin", name:"Kantin (generik)", type:"Fasilitas", x:168,y:204,w:28,d:16,fl:1, pv:false, exist:ST.NA, ref:null},
    {id:"gardu", name:"Gardu distribusi (asumsi)", type:"Utilitas", x:16,y:108,w:12,d:10,fl:1, pv:false, exist:ST.NA, ref:null}
  ]
};

/* Landscape (plan coordinates, metres). Campus extent 360 x 270. */
const SCENE_LAYOUT = {
  ulm:{
    water:[{name:"Sungai (konseptual)", poly:[[-80,246],[440,234],[440,300],[-80,300]]},{name:"Kolam retensi (konseptual)", poly:[[338,150],[352,150],[354,196],[338,200]]}],
    roads:[[[122,-40],[132,-40],[132,236],[122,236]],[[-80,96],[440,96],[440,106],[-80,106]],[[36,-40],[46,-40],[46,236],[36,236]],[[132,178],[300,178],[300,184],[132,184]]],
    paths:[[[110,84],[230,84],[230,90],[110,90]],[[110,112],[230,112],[230,118],[110,118]]],
    lawn:[[[110,118],[228,118],[228,156],[110,156]],[[54,6],[150,6],[150,34],[54,34]]],
    park:[{name:"Parkir (konseptual)", poly:[[192,8],[282,8],[282,36],[192,36]]},{name:"Parkir (konseptual)", poly:[[-4,120],[32,120],[32,180],[-4,180]]}],
    hub:{x:12,y:64,w:16,d:12,h:5}, bess:{x:12,y:42,w:14,d:5,h:3}, bio:{x:206,y:196,r:5}
  },
  itk:{
    water:[{name:"Embung (konseptual)", poly:[[290,196],[340,196],[346,240],[294,246]]}],
    roads:[[[-80,104],[440,104],[440,114],[-80,114]],[[252,-40],[262,-40],[262,300],[252,300]],[[30,-40],[40,-40],[40,300],[30,300]]],
    paths:[[[60,90],[240,90],[240,96],[60,96]]],
    lawn:[[[60,186],[156,186],[156,246],[60,246]],[[282,30],[340,30],[340,78],[282,78]]],
    park:[{name:"Parkir (konseptual)", poly:[[180,186],[240,186],[240,240],[180,240]]}],
    hub:{x:10,y:78,w:16,d:12,h:5}, bess:{x:10,y:58,w:14,d:5,h:3}, bio:{x:180,y:178,r:5}
  }
};
