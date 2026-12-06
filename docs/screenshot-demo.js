(() => {
  const HEX = { WHITE:'#f4f4f1', 'OFF WHITE':'#ebe4d6', BLACK:'#222', NAVY:'#26324f', GRAY:'#9b9b98', 'DARK GRAY':'#56585a',
    BEIGE:'#cfb58f', BROWN:'#7d5539', 'DARK BROWN':'#4a3224', BLUE:'#5d86c2', OLIVE:'#6b6a3a', CREAM:'#efe4c9' };
  function pic(kind, color){
    const c=document.createElement('canvas'); c.width=300; c.height=400; const g=c.getContext('2d');
    g.fillStyle='#ffffff'; g.fillRect(0,0,300,400);
    g.fillStyle=HEX[color]||'#888'; g.strokeStyle='rgba(0,0,0,.18)'; g.lineWidth=3; g.beginPath();
    if(kind==='top'){ g.moveTo(100,90);g.lineTo(40,130);g.lineTo(62,190);g.lineTo(92,176);g.lineTo(92,330);g.lineTo(208,330);g.lineTo(208,176);g.lineTo(238,190);g.lineTo(260,130);g.lineTo(200,90);g.quadraticCurveTo(150,125,100,90); }
    else if(kind==='long'){ g.moveTo(100,80);g.lineTo(50,110);g.lineTo(28,320);g.lineTo(60,326);g.lineTo(92,170);g.lineTo(92,330);g.lineTo(208,330);g.lineTo(208,170);g.lineTo(240,326);g.lineTo(272,320);g.lineTo(250,110);g.lineTo(200,80);g.quadraticCurveTo(150,112,100,80); }
    else if(kind==='pants'){ g.moveTo(95,70);g.lineTo(205,70);g.lineTo(222,340);g.lineTo(162,340);g.lineTo(150,150);g.lineTo(138,340);g.lineTo(78,340);g.closePath(); }
    else if(kind==='under'){ g.moveTo(85,150);g.lineTo(215,150);g.lineTo(225,240);g.lineTo(165,250);g.lineTo(150,215);g.lineTo(135,250);g.lineTo(75,240);g.closePath(); }
    else if(kind==='socks'){ g.moveTo(120,90);g.lineTo(170,90);g.lineTo(170,250);g.lineTo(220,280);g.quadraticCurveTo(235,320,195,322);g.lineTo(130,300);g.quadraticCurveTo(115,290,120,270);g.closePath(); }
    else { g.roundRect(70,150,160,120,18); }
    g.fill(); g.stroke();
    return c.toDataURL('image/jpeg',0.85);
  }
  const K = { 'Tシャツ・カットソー':'top','シャツ':'long','ニット':'long','スウェット':'long','アウター':'long','インナー':'long',
    'ボトムス':'pants','下着':'under','靴下':'socks','セットアップ・ルームウェア':'long' };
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
  memoryOnly = true;
  ITEMS = rows.map((r,i)=>{ const cat=guessCategory(r[0]); return { id:'demo-'+i, source:'purchase', brand:r[5], name:r[0], category:cat,
    colorName:r[1], colorCode:'', gender:'MEN', size:r[2], length:r[3], date:r[4], store:'オンラインストア', code:'', image:pic(K[cat]||'top', r[1]),
    status:'own', fit:'', note:'' }; });
  ITEMS.find(i=>i.name==='スウェットパンツ').status='gone';
  buildFilters(); render();
  if (typeof closeDetail === 'function' && document.querySelector('#detail').open) closeDetail();
  return ITEMS.length;
})();
