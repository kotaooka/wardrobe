(() => {
  const HEX = { WHITE:'#f4f4f1', 'OFF WHITE':'#ebe4d6', BLACK:'#222', NAVY:'#26324f', GRAY:'#9b9b98', 'DARK GRAY':'#56585a',
    BEIGE:'#cfb58f', BROWN:'#7d5539', 'DARK BROWN':'#4a3224', BLUE:'#5d86c2', OLIVE:'#6b6a3a', CREAM:'#efe4c9' };
  const mix = (hex, t) => {
    const n = parseInt(hex.replace('#','').replace(/^(.)(.)(.)$/,'$1$1$2$2$3$3'),16);
    const c = [n>>16&255, n>>8&255, n&255].map(v => Math.round(t>0 ? v+(255-v)*t : v*(1+t)));
    return `rgb(${c.join(',')})`;
  };
  function pic(name, cat, color){
    const W=600, H=800, base=HEX[color]||'#888';
    const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
    g.fillStyle='#ffffff'; g.fillRect(0,0,W,H);
    const P = pts => { g.beginPath(); pts.forEach(([x,y],i)=> i?g.lineTo(x,y):g.moveTo(x,y)); g.closePath(); };
    const body = draw => {
      g.save(); g.shadowColor='rgba(0,0,0,.22)'; g.shadowBlur=36; g.shadowOffsetY=18; draw(); g.fillStyle=base; g.fill(); g.restore();
      g.save(); draw(); g.clip();
      const lg=g.createLinearGradient(0,0,W,H); lg.addColorStop(0,'rgba(255,255,255,.16)'); lg.addColorStop(.55,'rgba(255,255,255,0)'); lg.addColorStop(1,'rgba(0,0,0,.14)');
      g.fillStyle=lg; g.fillRect(0,0,W,H); g.restore();
      draw(); g.strokeStyle='rgba(0,0,0,.18)'; g.lineWidth=2; g.stroke();
    };
    const line = (pts, a=.16, w=2) => { g.beginPath(); pts.forEach(([x,y],i)=> i?g.lineTo(x,y):g.moveTo(x,y)); g.strokeStyle=`rgba(0,0,0,${a})`; g.lineWidth=w; g.stroke(); };
    const rib = (x0,x1,y0,y1,step=7) => { if(step>0) for(let x=x0+step/2;x<x1;x+=step) line([[x,y0],[x,y1]],.09,2); line([[x0,y0],[x1,y0]],.16,2); };
    const fold = (x,y0,y1) => { g.save(); const lg=g.createLinearGradient(x-18,0,x+18,0); lg.addColorStop(0,'rgba(0,0,0,0)'); lg.addColorStop(.5,'rgba(0,0,0,.07)'); lg.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=lg; g.fillRect(x-18,y0,36,y1-y0); g.restore(); };
    const isShirt = /シャツ/.test(name) && !/Tシャツ|スウェット/.test(name);
    const knit = /セーター|ニット|スウェット|ヒートテック/.test(name);
    if(cat==='ボトムス'){
      const d=()=>P([[190,120],[410,120],[438,700],[322,708],[300,300],[278,708],[162,700]]);
      body(d); rib(190,410,120,160,0);
      line([[190,160],[410,160]],.18); line([[300,160],[300,268]],.16); line([[300,268],[324,240]],.12);
      line([[212,176],[256,232]],.14); line([[388,176],[344,232]],.14); fold(232,300,640); fold(368,300,640);
      if(/スウェット|イージー/.test(name)) line([[284,140],[290,190]],.2,3), line([[316,140],[310,190]],.2,3);
    } else if(cat==='下着'){
      const d=()=>P([[160,300],[440,300],[456,470],[350,492],[300,420],[250,492],[144,470]]); body(d);
      rib(160,440,300,336,0); line([[160,336],[440,336]],.2); line([[300,336],[300,420]],.12);
    } else if(cat==='靴下'){
      const d=()=>{ g.beginPath(); g.moveTo(248,150); g.lineTo(352,150); g.lineTo(352,470); g.quadraticCurveTo(352,500,384,516); g.lineTo(454,552); g.quadraticCurveTo(500,580,478,628); g.quadraticCurveTo(462,660,418,650); g.lineTo(290,614); g.quadraticCurveTo(244,600,246,556); g.closePath(); };
      body(d); rib(248,352,150,250,8); line([[248,250],[352,250]],.18);
      g.save(); d(); g.clip(); g.fillStyle='rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(270,590,52,40,0.4,0,7); g.fill(); g.beginPath(); g.ellipse(468,600,36,44,0.5,0,7); g.fill(); g.restore();
    } else if(cat==='Tシャツ・カットソー' || cat==='インナー' && !/長袖|9分/.test(name)){
      const d=()=>{ g.beginPath(); g.moveTo(214,160); g.lineTo(96,236); g.lineTo(138,360); g.lineTo(190,336); g.lineTo(190,680); g.lineTo(410,680); g.lineTo(410,336); g.lineTo(462,360); g.lineTo(504,236); g.lineTo(386,160); g.quadraticCurveTo(300,228,214,160); g.closePath(); };
      body(d);
      g.beginPath(); g.moveTo(214,160); g.quadraticCurveTo(300,228,386,160); g.quadraticCurveTo(300,250,214,160); g.fillStyle='rgba(0,0,0,.14)'; g.fill(); g.beginPath(); g.moveTo(208,156); g.quadraticCurveTo(300,262,392,156); g.strokeStyle=mix(base,-.1); g.lineWidth=12; g.stroke();
      line([[136,350],[192,326]],.12); line([[464,350],[408,326]],.12); line([[190,664],[410,664]],.12);
      if(/ポロ/.test(name)){ P([[230,164],[300,226],[270,250],[214,176]]); g.fillStyle=base; g.fill(); line([[230,164],[300,226],[270,250]],.2); P([[370,164],[300,226],[330,250],[386,176]]); g.fillStyle=base; g.fill(); line([[370,164],[300,226],[330,250]],.2); line([[300,226],[300,318]],.18); [252,288].forEach(y=>{ g.beginPath(); g.arc(300,y,5,0,7); g.fillStyle='rgba(255,255,255,.7)'; g.fill(); }); }
    } else if(cat==='バッグ' || cat==='小物' || cat==='その他'){
      const d=()=>{ g.beginPath(); g.roundRect(150,330,300,240,28); }; body(d);
      line([[176,380],[424,380]],.14); g.beginPath(); g.moveTo(190,340); g.quadraticCurveTo(300,140,410,340); g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=10; g.stroke();
    } else {
      const long=()=>{ g.beginPath(); g.moveTo(212,140); g.lineTo(106,206); g.quadraticCurveTo(70,420,58,660); g.lineTo(130,672); g.lineTo(186,330); g.lineTo(188,690); g.lineTo(412,690); g.lineTo(414,330); g.lineTo(470,672); g.lineTo(542,660); g.quadraticCurveTo(530,420,494,206); g.lineTo(388,140); g.quadraticCurveTo(300,196,212,140); g.closePath(); };
      body(long); line([[186,330],[178,250]],.1); line([[414,330],[422,250]],.1);
      if(knit){ rib(188,412,646,690,7); rib(60,130,620,668,7); rib(470,540,620,668,7); }
      if(isShirt){
        P([[212,140],[300,214],[262,256],[196,166]]); g.fillStyle=base; g.fill(); line([[212,140],[300,214],[262,256],[196,166]],.22);
        P([[388,140],[300,214],[338,256],[404,166]]); g.fillStyle=base; g.fill(); line([[388,140],[300,214],[338,256],[404,166]],.22);
        line([[300,214],[300,690]],.18); for(let y=270;y<680;y+=70){ g.beginPath(); g.arc(306,y,6,0,7); g.fillStyle='rgba(255,255,255,.75)'; g.fill(); g.strokeStyle='rgba(0,0,0,.2)'; g.lineWidth=1.5; g.stroke(); }
        line([[220,300],[270,300],[270,350],[220,350],[220,300]],.12); line([[58,640],[130,650]],.2);
      } else if(/テーラード/.test(name)){
        P([[212,140],[300,420],[250,300],[200,230]]); g.fillStyle='rgba(0,0,0,.10)'; g.fill(); P([[388,140],[300,420],[350,300],[400,230]]); g.fill();
        line([[212,140],[300,420],[388,140]],.25); line([[300,420],[300,690]],.2); [470,560].forEach(y=>{ g.beginPath(); g.arc(312,y,8,0,7); g.fillStyle='rgba(0,0,0,.35)'; g.fill(); });
        line([[214,520],[270,516]],.18); line([[330,516],[386,520]],.18);
      } else if(/ダウン|フリース|ジャケット/.test(name)){
        line([[300,170],[300,690]],.35,3);
        if(/ダウン/.test(name)) for(let y=250;y<690;y+=62){ line([[188,y],[412,y]],.16,2); line([[110,y-40],[180,y-30]],.12); line([[490,y-40],[420,y-30]],.12); }
        g.beginPath(); g.moveTo(232,150); g.quadraticCurveTo(300,130,368,150); g.lineTo(368,112); g.quadraticCurveTo(300,96,232,112); g.closePath(); g.fillStyle=base; g.fill(); line([[232,150],[232,112]],.2); line([[368,150],[368,112]],.2);
      } else {
        g.beginPath(); g.moveTo(212,140); g.quadraticCurveTo(300,196,388,140); g.quadraticCurveTo(300,216,212,140); g.fillStyle='rgba(0,0,0,.14)'; g.fill(); g.beginPath(); g.moveTo(206,136); g.quadraticCurveTo(300,232,394,136); g.strokeStyle=mix(base,-.12); g.lineWidth=16; g.stroke(); g.beginPath(); g.moveTo(206,136); g.quadraticCurveTo(300,232,394,136); g.strokeStyle='rgba(0,0,0,.12)'; g.lineWidth=1.5; g.stroke();
        if(/タートル/.test(name)){ g.fillStyle=base; g.fillRect(244,92,112,62); rib(244,356,92,154,7); }
      }
    }
    return c.toDataURL('image/jpeg',0.9);
  }
  const rows = [
    ['クルーネックTシャツ','WHITE','M','','2026-10-12','ユニクロ'],['クルーネックTシャツ','BLACK','M','','2026-10-12','ユニクロ'],
    ['オックスフォードシャツ','BLUE','M','','2026-09-20','GU'],['ミラノリブセーター','BEIGE','M','','2026-10-30','ユニクロ'],
    ['ミラノリブセーター','DARK BROWN','M','','2026-10-30','ユニクロ'],['オーバーサイズスウェットシャツ','GRAY','L','','2026-01-15','ユニクロ'],
    ['フリースジャケット','OLIVE','M','','2025-11-03','GU'],['ダウンジャケット','BLACK','M','','2025-12-10','ユニクロ'],
    ['ワイドストレートパンツ','BLACK','82','73','2026-08-02','ユニクロ'],['ワイドストレートパンツ','NAVY','82','73','2026-08-02','ユニクロ'],
    ['イージーワイドパンツ','GRAY','M','','2026-05-18','GU'],['チノパンツ','BEIGE','79','73','2025-06-21','ユニクロ'],
    ['チノパンツ','OLIVE','76','73','2024-05-11','ユニクロ'],['スラックス','DARK GRAY','76','73','2023-09-02','ユニクロ'],
    ['スラックス','BLACK','73','73','2022-10-08','ユニクロ'],['ポロシャツ','NAVY','M','','2025-06-21','ユニクロ'],
    ['ボクサーブリーフ','NAVY','M','','2026-04-04','ユニクロ'],['ボクサーブリーフ','NAVY','M','','2026-04-04','ユニクロ'],
    ['ボクサーブリーフ','BLACK','M','','2025-09-14','GU'],['パイルソックス','BROWN','25-27','','2025-12-01','ユニクロ'],
    ['パイルソックス','OFF WHITE','25-27','','2025-12-01','ユニクロ'],['リブソックス','BLACK','27-29','','2021-07-04','ユニクロ'],
    ['テーラードジャケット','NAVY','M','','2024-03-10','ユニクロ'],['テーラードジャケット','NAVY','S','','2024-03-12','ユニクロ'],
    ['ラウンジセット','CREAM','L','','2026-11-20','GU'],['ヒートテックTシャツ','BLACK','M','','2025-11-03','ユニクロ'],
    ['フランネルシャツ','BROWN','M','','2023-12-02','ユニクロ'],['スウェットパンツ','GRAY','S','','2021-04-10','ユニクロ'],
  ];
  const PRICE = { 'クルーネックTシャツ':1500, 'オックスフォードシャツ':2490, 'ミラノリブセーター':3990, 'オーバーサイズスウェットシャツ':3990,
    'フリースジャケット':2990, 'ダウンジャケット':7990, 'ワイドストレートパンツ':3990, 'イージーワイドパンツ':1990, 'チノパンツ':3990,
    'スラックス':4990, 'ポロシャツ':2990, 'ボクサーブリーフ':990, 'パイルソックス':590, 'リブソックス':390, 'テーラードジャケット':6990,
    'ラウンジセット':2490, 'ヒートテックTシャツ':1500, 'フランネルシャツ':2990 };
  memoryOnly = true;
  ITEMS = rows.map((r,i)=>{ const cat=guessCategory(r[0]); return { id:'demo-'+i, source:'purchase', brand:r[5], name:r[0], category:cat,
    colorName:r[1], colorCode:'', gender:'MEN', size:r[2], length:r[3], date:r[4], store:'オンラインストア', code:'', image:pic(r[0], cat, r[1]),
    status:'own', fit:'', note:'', price:PRICE[r[0]] }; });
  ITEMS.find(i=>i.name==='スウェットパンツ').status='gone';
  buildFilters(); render();
  if (typeof closeDetail === 'function' && document.querySelector('#detail').open) closeDetail();
  return ITEMS.length;
})();
