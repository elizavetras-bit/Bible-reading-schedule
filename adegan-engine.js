/* Mesin adegan: menggambar SVG berlapis dari {latar, props, efek, waktu}.
   render(scene, {h:220, waktu:'auto'|'pagi'|..., still:false}) -> string <svg>
   W selalu 400; tinggi bebas (banner 220, story 711). Warna lewat atribut (bukan CSS) supaya bisa dijadikan gambar. */
const ADEGAN=(()=>{
const W=400,TIMES=['pagi','siang','senja','malam'],
EFF=new Set(['cahaya','hujan','kilat','pelangi','asap','merah','gelap','belah','manna','runtuh','belalang','burung','api','ombak']);
let uid=0;
const R=seed=>{let s=(seed*9301+49297)%233280||1;return()=>(s=(s*9301+49297)%233280)/233280};
const f=n=>Math.round(n*10)/10;
/* punggung bukit halus, ditutup sampai bawah */
function ridge(y,amp,n,seed,fill,H,extra=''){const r=R(seed),pts=[];for(let i=0;i<=n;i++)pts.push([-30+i*(W+60)/n,y+(r()-.5)*2*amp]);
 let d=`M${pts[0][0]},${f(pts[0][1])}`;for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;d+=` Q${f(p[0])},${f(p[1])} ${f(mx)},${f(my)}`}
 d+=` L${W+30},${H+5} L-30,${H+5}Z`;return`<path d="${d}" fill="${fill}" ${extra}/>`}
const SKY={pagi:['#ffcfa0','#ffe6c4','#fff4e2'],siang:['#8fcbea','#c4e6f4','#eef8fb'],senja:['#c9573f','#f0915e','#ffd39a'],malam:['#0a1434','#1b2a62','#3a4886']};
const TINT={pagi:['#ffb070',.07],siang:null,senja:['#b04a28',.16],malam:['#0b1640',.5]};

/* ---------------- properti ---------------- */
const P={
pohon:(x,y,s=1,v=0)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-3 0 Q-2 -14 -4 -26 L4 -26 Q2 -14 4 0Z" fill="#7a5636"/><g class="sw" style="transform-origin:0px -26px">
 <circle cx="0" cy="-40" r="17" fill="#4f9a4c"/><circle cx="-13" cy="-31" r="12" fill="#5aa556"/><circle cx="13" cy="-31" r="12" fill="#5aa556"/><circle cx="-5" cy="-46" r="9" fill="#6db667"/><circle cx="7" cy="-36" r="8" fill="#6db667"/>${v?'<circle cx="-7" cy="-33" r="2.6" fill="#d9483b"/><circle cx="8" cy="-42" r="2.6" fill="#d9483b"/><circle cx="3" cy="-28" r="2.6" fill="#d9483b"/>':''}</g></g>`,
kurma:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-2 0 Q-6 -24 2 -48 L5 -48 Q-1 -24 3 0Z" fill="#8a6440"/><g class="sw" style="transform-origin:3px -48px" fill="#4f8f4a">
 <path d="M3 -48 Q-18 -54 -30 -40 Q-14 -50 3 -46Z"/><path d="M3 -48 Q22 -56 34 -42 Q18 -50 3 -46Z"/><path d="M3 -48 Q-6 -66 -22 -66 Q-6 -60 3 -46Z"/><path d="M3 -48 Q14 -68 28 -64 Q12 -60 3 -46Z"/></g></g>`,
bunga:(x,y)=>Array.from({length:7},(_,i)=>`<g transform="translate(${x-36+i*12},${y+(i%2)*4})"><path d="M0 0 V-7" stroke="#5c8f45" stroke-width="1"/><circle cx="0" cy="-8" r="2.4" fill="${['#f7d34a','#f48fb1','#ffffff','#c99be8'][i%4]}"/></g>`).join(''),
domba:(x,y,s=1)=>[0,1,2].map(i=>`<g class="${i==1?'bb':''}"><g transform="translate(${x+i*15-15},${y+(i%2)*3}) scale(${s})"><ellipse cx="0" cy="-6" rx="8" ry="5.5" fill="#f3efe6"/><circle cx="-4" cy="-9" r="3.5" fill="#f8f5ee"/><circle cx="3" cy="-9" r="3.5" fill="#f8f5ee"/><ellipse cx="${i%2?-9:9}" cy="-7" rx="3" ry="2.4" fill="#4a3f38"/><path d="M-4 -1 V2 M4 -1 V2" stroke="#4a3f38" stroke-width="1.2"/></g></g>`).join(''),
unta:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-14 -14 Q-10 -26 -2 -20 Q4 -30 10 -18 L14 -18 Q16 -30 22 -30 L24 -26 L20 -24 L18 -14 Q16 -10 12 -10 L12 0 L10 0 L9 -9 L-6 -9 L-7 0 L-9 0 L-10 -10 Q-15 -10 -14 -14Z" fill="#c49a64"/></g>`,
keledai:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="-11" rx="11" ry="6" fill="#8d8379"/><path d="M9 -14 L16 -22 L20 -20 L14 -11Z" fill="#8d8379"/><path d="M15 -22 L14 -29 L17 -23 M17 -22 L19 -28 L19 -22" stroke="#6f665d" stroke-width="1.6"/><path d="M-7 -6 V0 M-3 -6 V0 M4 -6 V0 M8 -6 V0" stroke="#6f665d" stroke-width="2"/></g>`,
kuda:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="-14" rx="14" ry="7" fill="#f6f3ec"/><path d="M11 -17 L18 -30 L24 -28 L17 -14Z" fill="#f6f3ec"/><path d="M-9 -8 V2 M-4 -8 V2 M5 -8 V2 M10 -8 V2" stroke="#e2ddd2" stroke-width="2.6"/><path d="M17 -30 Q12 -26 10 -18" stroke="#e9d9a8" stroke-width="2" fill="none"/></g>`,
singa:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="-10" rx="15" ry="8" fill="#d29a4a"/><circle cx="14" cy="-17" r="10" fill="#a86a2c"/><circle cx="16" cy="-16" r="6" fill="#e0ad5e"/><circle cx="18" cy="-18" r="1" fill="#3b2a1a"/><path d="M-11 -4 V2 M-5 -4 V2 M6 -4 V2 M11 -4 V2" stroke="#b27a38" stroke-width="2.6"/><path d="M-15 -12 Q-24 -18 -22 -8" stroke="#b27a38" stroke-width="2" fill="none"/></g>`,
rusa:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="-12" rx="11" ry="5.5" fill="#b07a4a"/><path d="M8 -14 L13 -24 L16 -22 L12 -12Z" fill="#b07a4a"/><path d="M14 -24 L11 -32 M14 -24 L19 -31 M12 -28 L9 -30" stroke="#7a5534" stroke-width="1.3"/><path d="M-7 -8 V1 M-3 -8 V1 M4 -8 V1 M8 -8 V1" stroke="#8f633b" stroke-width="1.8"/></g>`,
anaklembu:(x,y)=>`<g transform="translate(${x},${y})"><rect x="-9" y="-3" width="18" height="4" fill="#9a8466"/><g transform="translate(0,-3)"><ellipse cx="0" cy="-8" rx="9" ry="5" fill="#e8b93a"/><circle cx="8" cy="-12" r="4" fill="#e8b93a"/><path d="M-5 -4 V0 M5 -4 V0" stroke="#c9961c" stroke-width="2"/></g></g>`,
semut:(x,y)=>[0,1,2,3].map(i=>`<circle cx="${x+i*7}" cy="${y-1}" r="1.3" fill="#3b2f2a"/>`).join(''),
tenda:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-16 0 L-2 -20 L16 0Z" fill="#efe6d4"/><path d="M-2 -20 L16 0 L22 0 L6 -19Z" fill="#d8c9ad"/><path d="M-5 0 L-2 -9 L1 0Z" fill="#6b5436"/><path d="M-2 -20 V-24" stroke="#6b5436" stroke-width="1"/></g>`,
kemah:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><rect x="-40" y="-10" width="80" height="10" fill="#f4efe6" stroke="#d9cdb6"/>${Array.from({length:9},(_,i)=>`<path d="M${-40+i*10} -10 V0" stroke="#c9b893" stroke-width=".8"/>`).join('')}
 <path d="M-14 -10 V-26 H18 V-10" fill="#7a4b66"/><path d="M-14 -26 L2 -32 L18 -26Z" fill="#5d3a4e"/><rect x="-14" y="-26" width="32" height="3" fill="#c9a24a"/><rect x="-3" y="-20" width="8" height="10" fill="#3a2433"/></g>`,
mezbah:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-12 0 L-10 -12 L10 -12 L12 0Z" fill="#9b8e7c"/><path d="M-10 -12 H10" stroke="#7d715f" stroke-width="2"/><path d="M-11 -6 H11 M-6 -12 V0 M5 -12 V-6" stroke="#857967" stroke-width=".7"/></g>`,
batu:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-14 0 Q-15 -10 -6 -12 Q0 -16 6 -11 Q14 -9 13 0Z" fill="#a49a8c"/><path d="M-6 -12 Q-2 -6 6 -11" stroke="#8a8072" fill="none"/><path d="M-4 -1 Q0 -14 10 -4" stroke="#b7ae9f" fill="none" opacity=".6"/></g>`,
sumur:(x,y)=>`<g transform="translate(${x},${y})"><ellipse cx="0" cy="-2" rx="14" ry="4" fill="#5f5548"/><path d="M-14 -2 V-12 H14 V-2" fill="#a2967f"/><ellipse cx="0" cy="-12" rx="14" ry="4" fill="#b8ac94"/><ellipse cx="0" cy="-12" rx="10" ry="2.6" fill="#3a4c5c"/><path d="M-12 -12 V-26 M12 -12 V-26 M-14 -26 H14" stroke="#7a5d3b" stroke-width="2"/></g>`,
gua:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-40 0 Q-38 -46 0 -52 Q38 -46 40 0Z" fill="#8d8172"/><path d="M-18 0 Q-18 -28 0 -30 Q18 -28 18 0Z" fill="#2c241e"/></g>`,
tangga:(x,y,s=1,H)=>`<g opacity=".85"><path d="M${x-14} ${y} L${x-4} 6 M${x+14} ${y} L${x+4} 6" stroke="#fff2c4" stroke-width="2"/>${Array.from({length:10},(_,i)=>{const t=i/10,yy=y+(6-y)*t;return`<path d="M${x-14+10*t} ${f(yy)} H${x+14-10*t}" stroke="#fff2c4" stroke-width="1.4"/>`}).join('')}<path d="M${x} 6 L${x} ${y}" stroke="#fff6d6" stroke-width="22" opacity=".12"/></g>`,
piramida:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-46 0 L0 -50 L46 0Z" fill="#e2c48e"/><path d="M0 -50 L46 0 L14 0Z" fill="#c9a96f"/><g transform="translate(70,0) scale(.6)"><path d="M-46 0 L0 -50 L46 0Z" fill="#dcbd86"/><path d="M0 -50 L46 0 L14 0Z" fill="#c4a368"/></g></g>`,
gandum:(x,y)=>Array.from({length:14},(_,i)=>`<g transform="translate(${x-40+i*6},${y})" class="${i%3?'':'sw'}"><path d="M0 0 Q1 -10 0 -18" stroke="#c9a24a" stroke-width="1.2" fill="none"/><ellipse cx="0" cy="-20" rx="1.8" ry="4" fill="#e2b956"/></g>`).join(''),
anggur:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-30 0 V-22 M30 0 V-22 M-34 -22 H34" stroke="#7a5d3b" stroke-width="2"/><path d="M-34 -22 Q-20 -30 -6 -22 Q8 -30 20 -22 Q28 -26 34 -22" stroke="#5f8f45" stroke-width="5" fill="none"/>${[-24,-8,8,22].map(cx=>`<g transform="translate(${cx},-16)">${[[0,0],[-2.5,-3],[2.5,-3],[0,-5],[-1.3,3],[1.3,3]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="2" fill="#6b3d7a"/>`).join('')}</g>`).join('')}</g>`,
buah:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-12 0 Q-14 -10 0 -10 Q14 -10 12 0Z" fill="#a8743f"/><circle cx="-5" cy="-12" r="4" fill="#e0533d"/><circle cx="3" cy="-13" r="4" fill="#f2a33a"/><circle cx="-1" cy="-17" r="4" fill="#8fbf4a"/></g>`,
keranjang:(x,y)=>`<g class="bb"><g transform="translate(${x},${y})"><ellipse cx="0" cy="-3" rx="13" ry="5" fill="#b38a4f"/><path d="M-12 -4 Q0 -2 12 -4" stroke="#8a6638" fill="none"/><ellipse cx="0" cy="-7" rx="9" ry="3" fill="#f2e6d0"/></g></g>`,
semak:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-14 0 Q-18 -12 -8 -16 Q-4 -24 4 -18 Q14 -20 13 -8 Q18 -2 12 0Z" fill="#4f7a3c"/><g class="fl" style="transform-origin:0px 0px"><path d="M-8 -6 Q-10 -22 0 -34 Q6 -22 9 -6Z" fill="#ff9a3c" opacity=".85"/><path d="M-3 -8 Q-4 -18 1 -26 Q5 -18 4 -8Z" fill="#ffe08a"/></g></g>`,
pintu:(x,y)=>`<g transform="translate(${x},${y})"><rect x="-13" y="-34" width="26" height="34" fill="#c9b79a"/><path d="M-10 0 V-26 Q0 -34 10 -26 V0Z" fill="#6b4a2f"/><path d="M-13 -34 H13" stroke="#a3302a" stroke-width="3"/><path d="M-13 -34 V0 M13 -34 V0" stroke="#a3302a" stroke-width="2" opacity=".85"/><circle cx="6" cy="-13" r="1.3" fill="#e2c26a"/></g>`,
gerbang:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-26 0 V-40 H26 V0 H12 V-20 Q0 -32 -12 -20 V0Z" fill="#cdb894"/><path d="M-28 -40 H28 V-46 H-28Z" fill="#b9a27a"/>${[-24,-14,-4,6,16].map(a=>`<rect x="${a}" y="-52" width="7" height="6" fill="#b9a27a"/>`).join('')}<path d="M-12 0 V-20 Q0 -32 12 -20 V0Z" fill="#5a4330"/></g>`,
tembok:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><rect x="-90" y="-26" width="180" height="26" fill="#cbb48c"/>${Array.from({length:12},(_,i)=>`<rect x="${-90+i*15}" y="-32" width="9" height="6" fill="#cbb48c"/>`).join('')}${Array.from({length:6},(_,i)=>`<path d="M-90 ${-22+i*4} H90" stroke="#b49c74" stroke-width=".5"/>`).join('')}<rect x="-60" y="-44" width="22" height="44" fill="#bfa67c"/><rect x="40" y="-44" width="22" height="44" fill="#bfa67c"/></g>`,
tali:(x,y)=>`<path d="M${x} ${y-40} Q${x+3} ${y-20} ${x-2} ${y}" stroke="#c0302a" stroke-width="2.2" fill="none"/>`,
menara:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-30 0 L-24 -20 L24 -20 L30 0Z" fill="#c9a77a"/><path d="M-22 -20 L-17 -40 L17 -40 L22 -20Z" fill="#d4b588"/><path d="M-15 -40 L-11 -58 L11 -58 L15 -40Z" fill="#c9a77a"/><path d="M-9 -58 L-6 -72 L6 -72 L9 -58Z" fill="#d4b588"/>${[-12,0,12].map(a=>`<rect x="${a-2}" y="-12" width="4" height="7" fill="#7a5a3a"/>`).join('')}<path d="M-6 -72 L0 -80 L6 -72" fill="#b08f62"/></g>`,
bahtera:(x,y,s=1)=>`<g class="bb"><g transform="translate(${x},${y}) scale(${s})"><path d="M-60 -10 Q-58 6 -40 8 H40 Q58 6 60 -10Z" fill="#7a5233"/><path d="M-60 -10 H60" stroke="#5c3c24" stroke-width="2"/><rect x="-34" y="-30" width="62" height="20" fill="#8f6440"/><path d="M-38 -30 L-4 -44 L32 -30Z" fill="#6b4529"/>${[-26,-14,-2,10].map(a=>`<rect x="${a}" y="-24" width="6" height="5" fill="#3b2818"/>`).join('')}${Array.from({length:6},(_,i)=>`<path d="M-58 ${-6+i*2.4} H58" stroke="#6b4529" stroke-width=".5"/>`).join('')}</g></g>`,
perahu:(x,y,s=1)=>`<g class="bb"><g transform="translate(${x},${y}) scale(${s})"><path d="M-26 -4 L26 -4 L20 8 L-20 8Z" fill="#8a5a36"/><path d="M-26 -4 H26" stroke="#5c3b22" stroke-width="1.6"/><path d="M-2 -4 V-42" stroke="#5c3b22" stroke-width="2"/><path d="M0 -40 Q20 -26 22 -8 H0Z" fill="#f4ecdc"/><circle cx="-12" cy="-9" r="3.2" fill="#6b4a33"/><circle cx="12" cy="-9" r="3.2" fill="#6b4a33"/><path d="M-15 -6 Q-12 -2 -9 -6 M9 -6 Q12 -2 15 -6" fill="#a07a5a"/></g></g>`,
kapal:(x,y,s=1)=>`<g class="rk" style="transform-origin:50% 90%"><g transform="translate(${x},${y}) scale(${s})"><path d="M-44 -6 Q-30 10 0 10 Q30 10 44 -6Z" fill="#6b4a2f"/><path d="M-46 -6 H46" stroke="#4a331f" stroke-width="2"/><path d="M-4 -6 V-66" stroke="#4a331f" stroke-width="2.4"/><path d="M-2 -62 Q30 -40 30 -10 H-2Z" fill="#efe6d4"/><path d="M-6 -58 Q-30 -40 -28 -14 H-6Z" fill="#e3d8c3"/><path d="M-4 -66 L8 -70 L-4 -72Z" fill="#a3302a"/>${[-30,-18,-6,6,18,30].map(a=>`<circle cx="${a}" cy="0" r="1.6" fill="#3a2818"/>`).join('')}</g></g>`,
ikan:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="0" rx="40" ry="16" fill="#5b7f99"/><path d="M36 0 L58 -14 L54 0 L58 14Z" fill="#5b7f99"/><ellipse cx="-4" cy="5" rx="30" ry="8" fill="#8fb0c4"/><circle cx="-26" cy="-4" r="2.4" fill="#16232e"/><path d="M-36 4 Q-30 8 -24 6" stroke="#16232e" fill="none"/></g>`,
jangkar:(x,y)=>`<g transform="translate(${x},${y})" stroke="#4a5a66" stroke-width="3" fill="none"><path d="M0 -36 V0"/><circle cx="0" cy="-40" r="4"/><path d="M-10 -28 H10"/><path d="M-16 -8 Q-12 4 0 2 Q12 4 16 -8"/></g>`,
ombak:()=>'',
orang:(x,y,s=1,c=0)=>{const robe=['#8a5a44','#5b6f8a','#a3783f','#6f7f5a','#9a4f4f'][c%5],scarf=['#e9dcc4','#d9c08f','#f1ece4','#c9b289'][c%4];return`<g transform="translate(${x},${y}) scale(${s})"><path d="M-6 0 L-4 -16 Q0 -19 4 -16 L6 0Z" fill="${robe}"/><path d="M-4 -14 L4 -14 L3 -9 L-3 -9Z" fill="${robe}" opacity=".7"/><circle cx="0" cy="-20" r="3.6" fill="#c08a64"/><path d="M-4.4 -19 Q0 -27 4.4 -19 L4 -14 L-4 -14Z" fill="${scarf}"/>${c%3==1?'<path d="M7 0 L5 -24" stroke="#6b4a2f" stroke-width="1.3"/>':''}</g>`},
sungai:(x,y,s,H)=>`<path d="M-10 ${y+2} Q120 ${y-14} 220 ${y-2} T410 ${y-6} V${y+12} Q300 ${y+6} 200 ${y+12} T-10 ${y+16}Z" fill="#6fb3cf"/><path d="M20 ${y+4} q20 -4 40 0 M180 ${y+4} q20 -4 40 0 M300 ${y} q20 -4 40 0" stroke="#d7eef7" fill="none" class="w"/>`,
kebun:(x,y)=>Array.from({length:3},(_,r)=>`<path d="M${x-50} ${y-r*8} H${x+50}" stroke="#5f8f45" stroke-width="3" stroke-dasharray="4 4"/>`).join(''),
jalan:(x,y)=>`<path d="M${x-10} ${y+6} Q${x+20} ${y-20} ${x+60} ${y-30}" stroke="#d8c39a" stroke-width="8" fill="none" stroke-linecap="round"/>`,
kecapi:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-10 0 Q-16 -18 -10 -34 L10 -34 Q16 -18 10 0Z" fill="none" stroke="#b8862f" stroke-width="3"/><path d="M-12 -34 H12" stroke="#8a6320" stroke-width="3"/>${[-6,-2,2,6].map(a=>`<path d="M${a} -33 V-2" stroke="#f3e2b0" stroke-width=".7"/>`).join('')}<path d="M-10 0 H10" stroke="#8a6320" stroke-width="3"/></g>`,
sangkakala:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-30 -20 Q-4 -24 14 -36 L18 -26 Q0 -16 -30 -16Z" fill="#e1b84a"/><ellipse cx="17" cy="-31" rx="4" ry="7" fill="#c9962c" transform="rotate(-30 17 -31)"/></g>`,
tabut:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-24 -6 H24 M-24 -3 H24" stroke="#8a6320" stroke-width="2"/><rect x="-16" y="-22" width="32" height="16" fill="#e1b84a"/><rect x="-16" y="-24" width="32" height="3" fill="#c9962c"/><path d="M-14 -24 Q-14 -36 -2 -30 M14 -24 Q14 -36 2 -30" stroke="#f0cf6a" stroke-width="3" fill="none"/><rect x="-12" y="-18" width="24" height="8" fill="none" stroke="#c9962c"/></g>`,
takhta:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><rect x="-30" y="-8" width="60" height="8" fill="#8f6b3a"/><rect x="-24" y="-14" width="48" height="6" fill="#a37b42"/><path d="M-16 -14 V-56 Q0 -66 16 -56 V-14Z" fill="#c9962c"/><path d="M-12 -18 V-52 Q0 -60 12 -52 V-18Z" fill="#8a2f3a"/><path d="M-20 -14 V-30 H-14 M20 -14 V-30 H14" stroke="#c9962c" stroke-width="3" fill="none"/><circle cx="0" cy="-58" r="2.6" fill="#ffe9a0"/></g>`,
tongkat:(x,y)=>`<g transform="translate(${x},${y})"><path d="M0 0 V-40" stroke="#c9962c" stroke-width="2.6"/><circle cx="0" cy="-42" r="3.6" fill="#e1b84a"/><path d="M0 -30 q6 -4 8 0 M0 -24 q-6 -4 -8 0" stroke="#6db667" stroke-width="2" fill="none"/></g>`,
ular:(x,y)=>`<g transform="translate(${x},${y})"><path d="M0 0 V-52 M-10 -46 H10" stroke="#8a6640" stroke-width="3"/><path d="M0 -50 Q12 -46 0 -40 Q-12 -34 0 -28 Q12 -22 0 -16" stroke="#c48a3a" stroke-width="3.4" fill="none"/><circle cx="2" cy="-52" r="2.6" fill="#c48a3a"/></g>`,
pelita:(x,y,s=1)=>`<g transform="translate(${x},${y}) scale(${s})"><path d="M-10 0 Q-12 -6 0 -6 Q12 -6 14 -2 L18 -3 L12 0Z" fill="#b07a4a"/><g class="gl" style="transform-origin:12px -6px"><circle cx="14" cy="-8" r="12" fill="#ffd27a" opacity=".25"/></g><g class="fl" style="transform-origin:14px -4px"><path d="M14 -4 Q11 -9 14 -15 Q17 -9 14 -4Z" fill="#ffb347"/><path d="M14 -5 Q13 -8 14 -11 Q15 -8 14 -5Z" fill="#fff3b0"/></g></g>`,
gulungan:(x,y)=>`<g transform="translate(${x},${y})"><rect x="-18" y="-10" width="36" height="9" fill="#efe2c4"/><path d="M-14 -7 H14 M-14 -4 H8" stroke="#b8a37f" stroke-width=".7"/><rect x="-22" y="-12" width="5" height="13" rx="2" fill="#8a6640"/><rect x="17" y="-12" width="5" height="13" rx="2" fill="#8a6640"/></g>`,
meja:(x,y)=>`<g transform="translate(${x},${y})"><rect x="-44" y="-22" width="88" height="5" fill="#8a6440"/><path d="M-38 -17 V0 M38 -17 V0" stroke="#6f5032" stroke-width="4"/></g>`,
roti:(x,y)=>`<g transform="translate(${x},${y})"><ellipse cx="-6" cy="-4" rx="8" ry="4" fill="#d9a35c"/><ellipse cx="7" cy="-5" rx="7" ry="4" fill="#e3b06a"/><path d="M-10 -6 L-2 -5 M4 -7 L10 -6" stroke="#b8833f"/></g>`,
ikan2:(x,y)=>`<g transform="translate(${x},${y})"><ellipse cx="0" cy="-3" rx="8" ry="3" fill="#7f9db0"/><path d="M7 -3 L12 -6 L12 0Z" fill="#7f9db0"/></g>`,
cawan:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-7 -16 H7 Q6 -8 0 -7 Q-6 -8 -7 -16Z" fill="#e1b84a"/><path d="M0 -7 V-2 M-5 0 H5" stroke="#c9962c" stroke-width="2"/></g>`,
periuk:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-10 0 Q-16 -10 -8 -18 L-6 -22 H6 L8 -18 Q16 -10 10 0Z" fill="#b8643c"/><path d="M-12 -10 H12" stroke="#93492a"/></g>`,
pedang:(x,y)=>`<g transform="translate(${x},${y}) rotate(-20)"><path d="M0 0 V-44" stroke="#cfd6dc" stroke-width="3"/><path d="M-7 -8 H7" stroke="#a37b42" stroke-width="3"/><path d="M0 -8 V2" stroke="#6b4a2f" stroke-width="3"/></g>`,
tombak:(x,y)=>`<g transform="translate(${x},${y}) rotate(15)"><path d="M0 0 V-46" stroke="#7a5d3b" stroke-width="2"/><path d="M0 -46 L-3 -52 L0 -60 L3 -52Z" fill="#b9c2c9"/></g>`,
panah:(x,y)=>`<g transform="translate(${x},${y}) rotate(-60)"><path d="M0 0 V-40" stroke="#7a5d3b" stroke-width="1.6"/><path d="M-3 -40 L0 -46 L3 -40Z" fill="#b9c2c9"/></g>`,
umban:(x,y)=>`<g transform="translate(${x},${y})"><path d="M0 -30 Q10 -10 0 0" stroke="#7a5d3b" stroke-width="1.4" fill="none"/><circle cx="2" cy="-3" r="3.4" fill="#9a9086"/></g>`,
kuk:(x,y)=>`<g transform="translate(${x},${y})"><path d="M-22 -12 Q0 -20 22 -12" stroke="#7a5636" stroke-width="5" fill="none"/><path d="M-14 -14 V-2 M14 -14 V-2" stroke="#7a5636" stroke-width="2"/></g>`,
kain:(x,y)=>`<path d="M${x-30} ${y-60} Q${x} ${y-52} ${x+30} ${y-60} L${x+24} ${y-36} Q${x} ${y-30} ${x-24} ${y-36}Z" fill="#f4efe6" opacity=".9"/>`,
tiang:(x,y)=>`<g transform="translate(${x},${y})">${[-30,-10,10,30].map(a=>`<rect x="${a-4}" y="-50" width="8" height="50" fill="#e4dccb"/><rect x="${a-6}" y="-54" width="12" height="4" fill="#d3c9b3"/>`).join('')}<path d="M-38 -54 L0 -70 L38 -54Z" fill="#d9d0bd"/></g>`,
patung:(x,y)=>`<g transform="translate(${x},${y})"><rect x="-10" y="-6" width="20" height="6" fill="#9a8a6a"/><rect x="-6" y="-34" width="12" height="28" fill="#c9962c"/><circle cx="0" cy="-40" r="6" fill="#e1b84a"/><path d="M-6 -30 L-12 -20 M6 -30 L12 -20" stroke="#c9962c" stroke-width="3"/></g>`,
tulang:(x,y)=>Array.from({length:8},(_,i)=>`<path d="M${x-60+i*16} ${y-(i%3)*3} l${8+(i%2)*4} ${-2-(i%3)}" stroke="#ede6d6" stroke-width="2.4" stroke-linecap="round"/>`).join(''),
reruntuhan:(x,y)=>`<path d="M${x-30} ${y} V${y-22} L${x-22} ${y-30} L${x-18} ${y-18} L${x-10} ${y-26} V${y}Z" fill="#8d8172"/>`,
bait:(x,y,s=.5)=>`<g transform="translate(${x},${y}) scale(${s})"><rect x="-60" y="-50" width="120" height="50" fill="#efe6d4"/>${[-48,-28,-8,12,32,52].map(a=>`<rect x="${a-4}" y="-48" width="8" height="48" fill="#d9ccb2"/>`).join('')}<path d="M-66 -50 L0 -74 L66 -50Z" fill="#e5d8bc"/><rect x="-66" y="-54" width="132" height="5" fill="#c9a24a"/></g>`,
kereta:(x,y)=>`<g class="drift2"><g transform="translate(${x},${y})"><g class="gl"><ellipse cx="0" cy="-10" rx="44" ry="20" fill="#ff9a3c" opacity=".35"/></g><path d="M-18 -12 H14 L10 0 H-14Z" fill="#ffcf6a"/><circle cx="-8" cy="2" r="6" fill="none" stroke="#ffb347" stroke-width="2"/><path d="M14 -12 Q30 -26 44 -20 Q34 -14 40 -6 Q26 -8 14 -2Z" fill="#ff8a3d"/><g class="fl" style="transform-origin:0 0"><path d="M-20 -10 Q-34 -22 -26 -34 Q-20 -24 -14 -16Z" fill="#ffd27a"/></g></g></g>`,
merpati:(x,y)=>`<g class="bb"><g transform="translate(${x},${y})"><path d="M0 0 Q-10 -8 -22 -4 Q-12 -2 -6 2Z" fill="#fff"/><path d="M0 0 Q10 -8 22 -4 Q12 -2 6 2Z" fill="#fff"/><ellipse cx="0" cy="1" rx="5" ry="3" fill="#fff"/><g class="gl"><circle cx="0" cy="0" r="18" fill="#fffbe6" opacity=".35"/></g></g></g>`,
salib:(x,y)=>[[-46,.8],[0,1],[46,.8]].map(([dx,s])=>`<g transform="translate(${x+dx},${y}) scale(${s})"><path d="M0 0 V-64 M-16 -48 H16" stroke="#4a3628" stroke-width="${dx?4:5}"/></g>`).join(''),
bintang:(x,y)=>`<g transform="translate(${x},${y})"><g class="gl" style="transform-origin:0 0"><circle r="34" fill="#fff3c4" opacity=".28"/></g><path d="M0 -18 L3 -3 L18 0 L3 3 L0 18 L-3 3 L-18 0 L-3 -3Z" fill="#fffbe6"/></g>`,
matahari:(x,y)=>`<g transform="translate(${x},${y})"><g class="gl" style="transform-origin:0 0"><circle r="40" fill="#fff1c4" opacity=".35"/></g><circle r="22" fill="#fff4cf"/></g>`,
tiangawan:(x,y,s,H)=>`<g class="bb" style="animation-duration:6s">${Array.from({length:Math.ceil(y/20)},(_,i)=>{const yy=y-i*20;return`<circle cx="${x+(i%2?4:-4)}" cy="${yy}" r="${24-i*.5}" fill="#fff" opacity=".93"/><circle cx="${x+12}" cy="${yy-6}" r="${15-i*.3}" fill="#fff"/>`}).join('')}</g>`,
tiangapi:(x,y)=>`<g><ellipse cx="${x}" cy="${y-80}" rx="60" ry="110" fill="#ff9a3c" opacity=".18" class="gl" style="transform-origin:${x}px ${y}px"/><g class="fl" style="transform-origin:${x}px ${y}px"><path d="M${x-14} ${y} C${x-20} ${y-60} ${x-2} ${y-100} ${x-4} ${y-170} C${x+10} ${y-110} ${x+18} ${y-60} ${x+14} ${y}Z" fill="#ff9a3c"/><path d="M${x-6} ${y} C${x-10} ${y-50} ${x} ${y-80} ${x} ${y-120} C${x+8} ${y-80} ${x+10} ${y-40} ${x+6} ${y}Z" fill="#ffe08a"/></g></g>`
};
/* properti yang menyala: digambar di atas lapisan malam */
const GLOW=new Set(['pelita','bintang','tiangapi','kereta','semak','matahari','merpati','tangga']);
const SKYPROP=new Set(['bintang','matahari','tiangawan','tiangapi','tangga','kereta','merpati','kain']);
const WATERP=new Set(['perahu','kapal','bahtera','ikan','jangkar']);
const TABLE=new Set(['gulungan','roti','cawan','periuk','pelita','ikan2']);

/* ---------------- latar ---------------- */
function L_outdoor(kind,H,t,o){const gy=H-95,s=[],an={g:[[70,H-30],[300,H-26],[190,H-22],[130,H-40],[350,H-44]],sky:[200,gy-60],w:null};
 const night=t==='malam';
 const far={taman:'#a8cf96',padang:'#bcc88a',gurun:'#e9c48e',gunung:'#b49a7c',perang:'#bfb48a',jalan:'#b8c08a',kebun:'#a6bf80',bukit:'#a99a7d',kota:'#b9c08f',bait:'#b9c08f',reruntuhan:'#8f8577',kubur:'#b8a888',sungai:'#a5c98f',danau:'#93b98a',laut:'#9fb6a6',surga:'#ffffff'}[kind]||'#b8c08a';
 const mid={taman:'#8cc47a',padang:'#a7b56f',gurun:'#ddb072',gunung:'#9c8468',perang:'#a89f74',jalan:'#a1ad72',kebun:'#8fb06a',bukit:'#958668',kota:'#a3ad78',bait:'#a3ad78',reruntuhan:'#7a7064',kubur:'#a5946f',sungai:'#8dbb76',danau:'#7fab74',laut:'#86a08e'}[kind]||'#a1ad72';
 const near={taman:'#76b363',padang:'#93a55e',gurun:'#cf9f5e',gunung:'#86705a',perang:'#968c62',jalan:'#8d9a60',kebun:'#7a9e58',bukit:'#827457',kota:'#8f9a64',bait:'#8f9a64',reruntuhan:'#6a6157',kubur:'#94835f',sungai:'#79a862',danau:'#6c9a62',laut:'#c9b48a'}[kind]||'#8d9a60';
 if(kind==='gunung'){s.push(ridge(gy-10,14,6,3,far,H));s.push(`<path d="M60 ${gy+10} L170 ${gy-120} L205 ${gy-96} L230 ${gy-112} L330 ${gy+10}Z" fill="#8a735c"/><path d="M170 ${gy-120} L205 ${gy-96} L190 ${gy-60} L150 ${gy-80}Z" fill="#a38a70"/><path d="M230 ${gy-112} L330 ${gy+10} L270 ${gy+10} L250 ${gy-40}Z" fill="#735f4b"/>`);an.peak=[200,gy-110]}
 else if(kind==='surga'){s.push(`<g class="dr" style="animation-duration:80s">${[0,400].map(o=>`<ellipse cx="${o+90}" cy="${gy+20}" rx="130" ry="34" fill="#fff" opacity=".9"/><ellipse cx="${o+300}" cy="${gy+30}" rx="150" ry="38" fill="#fffaf0"/>`).join('')}</g>`);
  s.push(`<ellipse cx="200" cy="${H+10}" rx="320" ry="90" fill="#fffaf0"/><ellipse cx="80" cy="${H-10}" rx="120" ry="40" fill="#fff"/><ellipse cx="330" cy="${H-6}" rx="130" ry="44" fill="#fff"/>`);an.g=[[200,H-46],[90,H-40],[310,H-40],[150,H-34],[260,H-34]];return{s:s.join(''),an}}
 else s.push(ridge(gy-6,kind==='gurun'?10:16,kind==='gurun'?5:7,kind.length,far,H));
 if(kind==='laut'){s.push(`<rect x="0" y="${gy+12}" width="${W}" height="${H}" fill="${o.merah?'#8a2b25':'#3f7fa0'}"/>`);
  if(o.belah){s.push(`<path d="M150 ${gy+12} L250 ${gy+12} L235 ${H} L165 ${H}Z" fill="#d9c08f"/><path d="M150 ${gy+12} L165 ${H} L138 ${H} L128 ${gy+12}Z" fill="#2f6687"/><path d="M250 ${gy+12} L235 ${H} L262 ${H} L272 ${gy+12}Z" fill="#2f6687"/>`+[0,1,2,3,4].map(i=>`<path d="M${128+i*2} ${gy+20+i*14} q5 -4 10 0" stroke="#d7eef7" fill="none" class="w"/><path d="M${262-i*2} ${gy+20+i*14} q5 -4 10 0" stroke="#d7eef7" fill="none" class="w"/>`).join(''));an.g=[[200,H-30],[180,H-56],[215,H-70]]}
  else{for(let i=0;i<4;i++)s.push(`<g class="w" style="animation-duration:${4+i}s"><path d="M-40 ${gy+22+i*18} ${Array.from({length:12},(_,k)=>`q10 -${3+i} 20 0 t20 0`).join(' ')}" stroke="${o.merah?'#c25a4f':'#a9d6e8'}" stroke-width="1.2" fill="none" opacity=".7"/></g>`);an.g=[[60,H-12],[340,H-12]]}
  an.w=[200,gy+40];return{s:s.join(''),an}}
 s.push(ridge(gy+14,kind==='gurun'?8:10,6,kind.length+7,mid,H));
 if(kind==='danau'||kind==='sungai'){const y0=kind==='danau'?gy+30:gy+44;s.push(`<path d="M-10 ${y0} Q200 ${y0-10} 410 ${y0} V${H-20} Q200 ${H-6} -10 ${H-20}Z" fill="${o.merah?'#8a2b25':'#4f9bb8'}"/>`);
  for(let i=0;i<3;i++)s.push(`<g class="w" style="animation-duration:${5+i}s"><path d="M-30 ${y0+12+i*12} ${Array.from({length:12},()=>'q10 -3 20 0 t20 0').join(' ')}" stroke="${o.merah?'#c25a4f':'#bfe3ef'}" stroke-width="1.1" fill="none" opacity=".7"/></g>`);
  s.push(`<path d="M-10 ${H-18} Q200 ${H-4} 410 ${H-18} V${H+5} H-10Z" fill="${near}"/>`);
  if(kind==='sungai'){s.push(P.kurma(36,H-18,1.1)+P.kurma(372,H-16,.9));s.push(Array.from({length:10},(_,i)=>`<path d="M${90+i*24} ${H-14} q-2 -14 1 -22" stroke="#6f8f45" stroke-width="1.4" fill="none" class="sw"/>`).join(''))}
  an.w=[200,y0+18];an.g=[[60,H-14],[330,H-10],[200,H-8],[130,H-12]];return{s:s.join(''),an}}
 s.push(ridge(H-42,kind==='gurun'?6:8,5,kind.length+11,near,H));
 if(kind==='gurun')s.push(Array.from({length:6},(_,i)=>`<path d="M${20+i*66} ${H-20+(i%2)*6} q20 -5 40 0" stroke="#c18f52" stroke-width=".8" fill="none" opacity=".6"/>`).join(''));
 if(kind==='taman'||kind==='padang')s.push(Array.from({length:16},(_,i)=>`<path d="M${10+i*25} ${H-14+(i%3)*4} l-2 -6 m2 6 l2 -6" stroke="#5e8f45" stroke-width="1"/>`).join(''));
 if(kind==='jalan')s.push(`<path d="M150 ${H+4} Q190 ${H-40} 230 ${H-50} Q300 ${gy+20} 250 ${gy+6} Q230 ${gy} 236 ${gy-6}" stroke="#d8c39a" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M150 ${H+4} Q190 ${H-40} 230 ${H-50} Q300 ${gy+20} 250 ${gy+6}" stroke="#e8d7b2" stroke-width="5" fill="none" stroke-dasharray="2 6"/>`);
 if(kind==='kebun')s.push(Array.from({length:6},(_,r)=>`<path d="M-10 ${gy+20+r*12} Q200 ${gy+12+r*12} 410 ${gy+20+r*12}" stroke="#5f8f45" stroke-width="${2+r*.6}" stroke-dasharray="${3+r} ${3+r}" fill="none"/>`).join('')+P.menara(330,gy+18,.35));
 if(kind==='perang')s.push([60,110,280,330].map((x,i)=>`<g transform="translate(${x},${gy+16})"><path d="M0 0 V-34" stroke="#5c4632" stroke-width="1.5"/><path d="M0 -34 L18 -30 L0 -24Z" fill="${['#a3302a','#2f5f8a'][i%2]}" class="sw"/></g>`).join('')+Array.from({length:22},(_,i)=>`<path d="M${i*19} ${H-22} l2 -30" stroke="#5c4632" stroke-width="1.4"/><path d="M${i*19+2} ${H-52} l-1.5 -5 l3 0Z" fill="#b9c2c9"/>`).join(''));
 if(kind==='bukit'){s.push(`<path d="M80 ${H} Q130 ${gy-6} 200 ${gy-14} Q270 ${gy-6} 320 ${H}Z" fill="#7d6f55"/>`);an.g=[[200,gy-12],[90,H-20],[320,H-20]]}
 if(kind==='kubur'){s.push(`<path d="M110 ${H-24} Q120 ${gy-50} 180 ${gy-52} Q240 ${gy-50} 250 ${H-24}Z" fill="#9c8565"/><ellipse cx="180" cy="${H-58}" rx="24" ry="30" fill="#2f251c"/><ellipse cx="180" cy="${H-58}" rx="18" ry="24" fill="#fff4cc" class="glo"/><circle cx="246" cy="${H-50}" r="28" fill="#8b7558"/><circle cx="246" cy="${H-50}" r="28" fill="none" stroke="#6f5c43" stroke-width="3"/>`);
  s.push(`<g class="ry">${Array.from({length:9},(_,i)=>`<path d="M180 ${H-60} L${i*50} 0 L${i*50+20} 0Z" fill="#fffbe6" opacity=".18"/>`).join('')}</g>`);an.g=[[60,H-18],[320,H-18],[350,H-26]]}
 if(kind==='kota'||kind==='bait'){const y=gy+30;s.push(`<rect x="-10" y="${y-30}" width="420" height="40" fill="#d4bf98"/>`+Array.from({length:24},(_,i)=>`<rect x="${-6+i*18}" y="${y-37}" width="10" height="7" fill="#d4bf98"/>`).join('')+[40,170,320].map(x=>`<rect x="${x}" y="${y-56}" width="30" height="66" fill="#c9b289"/>`+Array.from({length:3},(_,k)=>`<rect x="${x+2+k*10}" y="${y-62}" width="6" height="6" fill="#c9b289"/>`).join('')).join(''));
  const houses=[[80,y-48,34,22],[116,y-56,26,30],[210,y-52,30,26],[246,y-46,36,20],[284,y-58,28,32],[360,y-50,30,24],[10,y-44,26,18]];
  s.push(houses.map(([x,yy,w,h],i)=>`<rect x="${x}" y="${yy}" width="${w}" height="${h}" fill="${i%2?'#e6d6b6':'#dccaa6'}"/><rect x="${x+w/2-3}" y="${yy+h/2-3}" width="6" height="6" fill="${night?'#ffd27a':'#7a6246'}" class="${night?'win':''}"/>`).join(''));
  if(kind==='bait')s.push(P.bait(200,y-28,.7));an.g=[[60,H-16],[330,H-14],[200,H-12],[130,H-18],[260,H-20]];an.gate=[200,y+10]}
 if(kind==='reruntuhan')s.push(`<path d="M20 ${H-30} V${gy-10} L40 ${gy-26} L52 ${gy-4} L70 ${gy-20} V${H-30}Z" fill="#6f655a"/><path d="M250 ${H-30} V${gy-16} L270 ${gy-2} L286 ${gy-30} L300 ${gy-8} L318 ${gy-18} V${H-30}Z" fill="#6f655a"/>`+Array.from({length:12},(_,i)=>`<rect x="${30+i*30}" y="${H-28+(i%3)*4}" width="${10+(i%3)*4}" height="7" fill="#7f7468" transform="rotate(${(i%5-2)*8} ${36+i*30} ${H-24})"/>`).join(''));
 return{s:s.join(''),an}}
function L_indoor(kind,H,t,o){const s=[],an={},fl=H-40;
 if(kind==='penjara'){s.push(`<rect width="${W}" height="${H}" fill="#5d564e"/>`+Array.from({length:Math.ceil(H/22)},(_,r)=>Array.from({length:9},(_,c)=>`<rect x="${c*48-(r%2)*24}" y="${r*22}" width="46" height="20" fill="${['#68615a','#625b54','#6d665e'][(r+c)%3]}"/>`).join('')).join(''));
  const wy=Math.max(30,H*.18);s.push(`<rect x="250" y="${wy}" width="60" height="44" fill="${SKY[t][1]}"/>`+[262,276,290,304].map(x=>`<rect x="${x-2}" y="${wy}" width="4" height="44" fill="#2e2a26"/>`).join('')+`<g class="ry"><path d="M250 ${wy+44} L310 ${wy+44} L220 ${fl+30} L60 ${fl+30}Z" fill="#fff4cc" opacity="${t==='malam'?.08:.18}"/></g>`);
  s.push(`<rect y="${fl}" width="${W}" height="${H}" fill="#4a443d"/>`+Array.from({length:14},(_,i)=>`<path d="M${30+i*26} ${fl+10+(i%3)*6} l12 -3" stroke="#b89a5a" stroke-width="1.2"/>`).join('')+`<path d="M40 ${fl-80} q6 20 0 40 q-6 20 0 40" stroke="#3a352f" stroke-width="3" fill="none" stroke-dasharray="5 3"/>`);
  an.g=[[200,fl+20],[110,fl+22],[300,fl+22]];an.table=[150,fl+16];return{s:s.join(''),an,indoor:true}}
 if(kind==='gua'){s.push(`<rect width="${W}" height="${H}" fill="#2c241e"/><path d="M60 ${H} Q70 ${H*.25} 200 ${H*.18} Q330 ${H*.25} 340 ${H}Z" fill="${SKY[t][1]}"/><path d="M60 ${H} Q70 ${H*.25} 200 ${H*.18} Q330 ${H*.25} 340 ${H}" stroke="#4a3d32" stroke-width="18" fill="none"/>`+
  `<path d="M0 0 H400 V${H*.3} Q300 ${H*.12} 200 ${H*.15} Q90 ${H*.12} 0 ${H*.3}Z" fill="#3a3028"/><rect y="${fl}" width="${W}" height="${H}" fill="#3d332a"/><path d="M90 ${fl} Q200 ${fl-8} 310 ${fl}" stroke="#5a4b3d" fill="none"/>`);
  an.g=[[110,fl+16],[290,fl+18],[200,fl+12]];return{s:s.join(''),an,indoor:true}}
 /* ruang & istana */
 const wall=kind==='istana'?'#e9dcc4':'#e6d7bb',wy=Math.max(26,H*.12),wh=Math.min(110,H*.34);
 s.push(`<rect width="${W}" height="${H}" fill="${wall}"/>`);
 if(kind==='istana'){s.push(`<rect width="${W}" height="${wy}" fill="#d9c8a8"/><path d="M0 ${wy} H400" stroke="#c9a24a" stroke-width="3"/>`+
  [[110,0],[290,0]].map(([x])=>`<path d="M${x-30} ${wy+wh+20} V${wy+36} Q${x} ${wy+4} ${x+30} ${wy+36} V${wy+wh+20}Z" fill="${SKY[t][1]}"/><path d="M${x-30} ${wy+wh+20} V${wy+36} Q${x} ${wy+4} ${x+30} ${wy+36} V${wy+wh+20}" stroke="#c9a24a" stroke-width="2" fill="none"/>`).join('')+
  [20,180,220,380].map(x=>`<rect x="${x-9}" y="${wy}" width="18" height="${fl-wy}" fill="#f4ecdc"/><rect x="${x-12}" y="${wy}" width="24" height="7" fill="#d9c8a8"/><rect x="${x-12}" y="${fl-7}" width="24" height="7" fill="#d9c8a8"/>`).join('')+
  `<path d="M150 ${wy} Q200 ${wy+40} 250 ${wy} V${fl} H150Z" fill="#8a2f3a" opacity=".9"/>`);
  s.push(`<rect y="${fl}" width="${W}" height="${H}" fill="#cdb48a"/>`+Array.from({length:8},(_,i)=>`<path d="M${i*60-20} ${H} L200 ${fl}" stroke="#b99f74" stroke-width=".8"/>`).join('')+`<path d="M0 ${fl+14} H400 M0 ${fl+32} H400" stroke="#b99f74" stroke-width=".8"/><path d="M170 ${H} L190 ${fl} H210 L230 ${H}Z" fill="#a3302a" opacity=".8"/>`);
  an.g=[[200,fl+6],[100,fl+24],[300,fl+24]];an.table=[100,fl+14];an.center=[200,fl+4];return{s:s.join(''),an,indoor:true}}
 /* ruang */
 s.push(Array.from({length:30},(_,i)=>`<circle cx="${(i*73)%400}" cy="${(i*41)%Math.max(60,fl-10)}" r="${6+i%5*3}" fill="#dccaa8" opacity=".25"/>`).join(''));
 s.push(`<path d="M230 ${wy+wh} V${wy+30} Q270 ${wy-6} 310 ${wy+30} V${wy+wh}Z" fill="${SKY[t][1]}"/><path d="M230 ${wy+wh} V${wy+30} Q270 ${wy-6} 310 ${wy+30} V${wy+wh}" stroke="#a8875a" stroke-width="5" fill="none"/><path d="M226 ${wy+wh+3} H314" stroke="#a8875a" stroke-width="5"/>`);
 if(t==='malam')s.push(`<circle cx="290" cy="${wy+40}" r="9" fill="#fff6d6"/>`+[[250,wy+50],[272,wy+70],[298,wy+80]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1" fill="#fff" class="tw"/>`).join(''));
 else s.push(`<path d="M230 ${wy+40} Q250 ${wy+70} 240 ${wy+wh}" stroke="#7aa877" stroke-width="12" fill="none" opacity=".6"/>`);
 s.push(`<rect x="40" y="${wy+20}" width="110" height="6" fill="#9c7a4c"/>`+[50,64,80,96,112,128].map((x,i)=>`<rect x="${x}" y="${wy+20-14-(i%2)*4}" width="10" height="${14+(i%2)*4}" fill="${['#8a5a36','#a3302a','#5b7d8a','#c9a24a'][i%4]}" rx="2"/>`).join(''));
 s.push(`<rect y="${fl}" width="${W}" height="${H}" fill="#b89768"/>`+Array.from({length:6},(_,i)=>`<path d="M0 ${fl+i*8+4} H400" stroke="#a6855a" stroke-width=".7"/>`).join(''));
 s.push(P.meja(150,fl+18));an.table=[150,fl-4];an.g=[[320,fl+20],[60,fl+22]];return{s:s.join(''),an,indoor:true}}

/* ---------------- efek ---------------- */
const E={
hujan:H=>`<g>${Array.from({length:42},(_,i)=>`<line x1="${(i*41)%440}" y1="0" x2="${(i*41)%440-6}" y2="14" stroke="#cfdbe6" stroke-width="1" opacity=".6" class="rn" style="animation-duration:${.6+i%3*.15}s;animation-delay:-${i*.05}s"/>`).join('')}</g>`,
kilat:H=>`<rect width="400" height="${H}" fill="#fff" class="fx"/><path d="M300 10 L288 48 L302 48 L286 92" stroke="#fff6c2" stroke-width="2.6" fill="none" class="fx"/>`,
cahaya:(H,an)=>{const c=an.sky||[200,0];return`<g class="ry">${Array.from({length:9},(_,i)=>`<path d="M${c[0]} ${-10} L${c[0]-200+i*50} ${H} L${c[0]-180+i*50} ${H}Z" fill="#fffbe6" opacity=".14"/>`).join('')}</g>`},
burung:H=>[0,1,2].map(i=>`<g class="fy" style="animation-duration:${14+i*5}s;animation-delay:-${i*4}s"><path d="M0 ${30+i*18} q5 -5 10 0 q5 -5 10 0" stroke="#3d3d3d" stroke-width="1.3" fill="none"/></g>`).join(''),
asap:(H,an)=>[[90,H-60],[300,H-70]].map(([x,y],i)=>`<g>${[0,1,2,3].map(k=>`<circle cx="${x+k*4}" cy="${y-k*18}" r="${14+k*6}" fill="#7a736b" class="sm" style="animation-delay:-${k*1.2+i}s"/>`).join('')}</g>`).join(''),
api:(H,an)=>{const [x,y]=an.fire||an.g[0];return`<g><ellipse cx="${x}" cy="${y-8}" rx="40" ry="26" fill="#ff9a3c" opacity=".25" class="gl" style="transform-origin:${x}px ${y}px"/><g class="fl" style="transform-origin:${x}px ${y}px"><path d="M${x-12} ${y} Q${x-16} ${y-18} ${x-4} ${y-34} Q${x} ${y-20} ${x+4} ${y-30} Q${x+16} ${y-14} ${x+12} ${y}Z" fill="#ff8a3d"/><path d="M${x-6} ${y} Q${x-8} ${y-12} ${x} ${y-22} Q${x+8} ${y-12} ${x+6} ${y}Z" fill="#ffe08a"/></g>${Array.from({length:8},(_,i)=>`<circle cx="${x-10+i*3}" cy="${y-20}" r="1.2" fill="#ffcf6a" class="sp" style="animation-delay:-${i*.4}s"/>`).join('')}</g>`},
pelangi:(H)=>`<g opacity=".55">${['#e5533d','#f2a33a','#f7d34a','#6bb36a','#4f9bd1','#7b5bbf'].map((c,i)=>`<path d="M20 ${H-60} A180 150 0 0 1 380 ${H-60}" stroke="${c}" stroke-width="6" fill="none" transform="translate(0,${i*6})"/>`).join('')}</g>`,
manna:H=>Array.from({length:32},(_,i)=>`<circle cx="${(i*53)%400}" cy="0" r="${1.3+i%3*.5}" fill="#fffaf0" stroke="#e6d3b0" stroke-width=".4" class="fa" style="animation-duration:${5+i%4}s;animation-delay:-${i*.33%5}s"/>`).join(''),
runtuh:(H,an)=>Array.from({length:14},(_,i)=>`<rect x="${120+(i*17)%160}" y="${H-120}" width="${6+i%3*3}" height="${5+i%2*3}" fill="#bfa67c" class="fa" style="animation-duration:${2.5+i%3}s;animation-delay:-${i*.3}s"/>`).join('')+`<rect width="400" height="${H}" fill="#d9c8a8" opacity=".15"/>`,
belalang:H=>`<g class="dr" style="animation-duration:12s">${Array.from({length:80},(_,i)=>`<circle cx="${(i*37)%800}" cy="${20+(i*23)%(H*.5)}" r="1.3" fill="#3d3a26"/>`).join('')}</g>`,
gelap:H=>`<rect width="400" height="${H}" fill="#140f1a" opacity=".45"/>`
};

/* ---------------- gabungkan ---------------- */
function classify(sc){const out={latar:sc.latar,props:[],efek:[...(sc.efek||[])],waktu:sc.waktu||''};
 for(const p of sc.props||[]){if(TIMES.includes(p))out.waktu=p;else if(EFF.has(p))out.efek.push(p);else if(p==='manna')out.efek.push('manna');else out.props.push(p)}
 out.efek=out.efek.filter(e=>{if(TIMES.includes(e)){out.waktu=e;return false}if(e==='bintang'){out.waktu=out.waktu||'malam';return false}if(e==='matahari'){out.props.push('matahari');return false}return true});
 return out}
function book_seed(sc){return (sc.latar.length+sc.props.length*3+sc.efek.length)%5}
function timeAuto(){const h=new Date().getHours();return h>=5&&h<8?'pagi':h<16?'siang':h<18.5?'senja':'malam'}
function render(scene,opt={}){const H=opt.h||220,id='a'+(++uid),sc=classify(scene);
 let t=opt.waktu&&opt.waktu!=='auto'?opt.waktu:(sc.waktu||timeAuto());
 if(sc.efek.includes('gelap'))t=t==='malam'?'malam':'senja';
 if(['surga'].includes(sc.latar))t=t==='malam'?'malam':'siang';
 const o={merah:sc.efek.includes('merah'),belah:sc.efek.includes('belah')},indoorK=['penjara','gua','ruang','istana'].includes(sc.latar);
 const sky=SKY[t],parts=[],glow=[];
 parts.push(`<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sc.latar==='surga'?'#fff1c4':sky[0]}"/><stop offset=".55" stop-color="${sc.latar==='surga'?'#ffe7a8':sky[1]}"/><stop offset="1" stop-color="${sc.latar==='surga'?'#fffaf0':sky[2]}"/></linearGradient></defs><rect width="400" height="${H}" fill="url(#${id}s)"/>`);
 const gy=H-95;
 if(!indoorK){
  if(t==='malam')parts.push(Array.from({length:40},(_,i)=>`<circle cx="${(i*89)%400}" cy="${(i*31)%(gy-10)+4}" r="${i%4?0.8:1.3}" fill="#fff" class="tw" style="animation-delay:-${i%7*.4}s;animation-duration:${2+i%5}s"/>`).join('')+`<circle cx="320" cy="${Math.min(46,gy-50)}" r="13" fill="#f5f1e0"/><circle cx="326" cy="${Math.min(42,gy-54)}" r="11" fill="${sky[0]}" opacity=".9"/>`);
  else if(!sc.efek.includes('gelap')&&!sc.props.includes('matahari')&&sc.latar!=='surga')parts.push(`<circle cx="${t==='pagi'?80:t==='senja'?330:320}" cy="${t==='siang'?40:gy-14}" r="${t==='siang'?18:24}" fill="${t==='senja'?'#ffe0a0':'#fff4cf'}" opacity=".95"/>`);
  if(t!=='malam'&&sc.latar!=='surga')parts.push(`<g class="dr" style="animation-duration:90s">${[0,400].map(o=>`<ellipse cx="${o+70}" cy="${Math.min(34,gy-60)}" rx="42" ry="9" fill="#fff" opacity=".55"/><ellipse cx="${o+250}" cy="${Math.min(22,gy-70)}" rx="56" ry="10" fill="#fff" opacity=".45"/>`).join('')}</g>`)}
 if(sc.efek.includes('kilat')||sc.efek.includes('hujan'))parts.push(`<rect width="400" height="${H}" fill="#2b3445" opacity="${t==='malam'?.3:.55}"/><g class="dr" style="animation-duration:30s">${[0,400].map(o=>`<ellipse cx="${o+80}" cy="20" rx="110" ry="26" fill="#3c4556" opacity=".8"/><ellipse cx="${o+280}" cy="16" rx="130" ry="28" fill="#363f50" opacity=".8"/>`).join('')}</g>`);
 const base=indoorK?L_indoor(sc.latar,H,t,o):L_outdoor(sc.latar,H,t,o);parts.push(base.s);const an=base.an;
 /* properti */
 let gi=0;const nextG=()=>an.g[(gi++)%an.g.length];
 const OUTD=new Set(['piramida','unta','gandum','domba','tenda','kemah','pohon','tembok','menara','sungai','kebun','jalan','kurma']);
 for(const p of sc.props){const fn=P[p];if(!fn)continue;if(base.indoor&&OUTD.has(p))continue;let x,y,s=1,out;
  if(SKYPROP.has(p)){[x,y]=p==='tiangawan'||p==='tiangapi'?[p==='tiangapi'&&o.belah?200:200,an.g[0][1]]:p==='tangga'?[200,H-30]:p==='kain'?[200,H*.5]:p==='merpati'?[200,Math.max(40,gy-40)]:p==='kereta'?[150,Math.max(50,gy-30)]:[p==='matahari'?300:250,Math.max(36,gy-60)];out=fn(x,y,1,H)}
  else if(WATERP.has(p)&&an.w){[x,y]=an.w;if(p==='ikan'){y=an.w[1]+30}out=fn(x+(p==='perahu'?30:0),y,p==='bahtera'?1:1)}
  else if(TABLE.has(p)&&an.table){x=an.table[0]+(gi%2?28:-20);y=an.table[1];gi++;out=fn(x,y,1)}
  else if(p==='takhta'&&an.center){out=fn(an.center[0],an.center[1],1.1)}
  else if(p==='gerbang'&&an.gate){out=fn(an.gate[0],an.gate[1],.9)}
  else if(p==='gua'&&!base.indoor){out=fn(300,an.g[1][1],1)}
  else if(p==='bait'&&an.peak){out=fn(an.peak[0],an.peak[1]+20,.4)}
  else if(p==='salib'&&sc.latar==='bukit'){out=fn(200,an.g[0][1])}
  else if(p==='menara'){out=fn(200,H-14,1.35)}
  else if(p==='sungai'){out=fn(0,H-22,1,H)}
  else{[x,y]=nextG();if(p==='mezbah')an.fire=[x,y-12];s=['tembok','menara','piramida','kemah','bahtera'].includes(p)?.9:1;out=fn(x,y,s,H)}
  (GLOW.has(p)?glow:parts).push(out)}
 if(sc.efek.includes('api')&&!an.fire)an.fire=sc.latar==='laut'?[120,H-14]:an.g[0];
 /* orang-orang kecil supaya adegan terasa hidup */
 const CROWD={padang:2,gurun:2,jalan:3,kota:3,bait:3,sungai:2,danau:2,perang:0,bukit:3,reruntuhan:1,kebun:2,gunung:1};
 if(CROWD[sc.latar]&&!opt.noPeople){const n=CROWD[sc.latar],sp=sc.latar==='bukit'?[[150,H-22],[175,H-18],[240,H-20]]:sc.latar==='danau'||sc.latar==='sungai'?[[110,H-10],[126,H-8],[300,H-6]]:[[250,H-34],[264,H-30],[120,H-20],[146,H-16]];
  parts.push(`<g class="wk">${sp.slice(0,n).map(([x,y],i)=>P.orang(x,y,sc.latar==='bukit'?.9:1,i+book_seed(sc))).join('')}</g>`)}
 /* lapisan waktu */
 const tint=TINT[t];if(tint)parts.push(`<rect width="400" height="${H}" fill="${tint[0]}" opacity="${indoorK?tint[1]*.7:tint[1]}"/>`);
 if(sc.efek.includes('gelap'))parts.push(E.gelap(H));
 parts.push(...glow);

 for(const e of sc.efek){if(E[e]&&e!=='gelap')parts.push(E[e](H,an))}
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 ${H}" preserveAspectRatio="xMidYMid slice" class="adg${opt.still?' still':''}">${parts.join('')}</svg>`}
const CSS=`.adg .sw{animation:adg-sw 5s ease-in-out infinite}.adg .bb{animation:adg-bb 4s ease-in-out infinite}.adg .rk{animation:adg-rk 2.6s ease-in-out infinite}
.adg .w{animation:adg-w 5s ease-in-out infinite}.adg .dr{animation:adg-dr linear infinite}.adg .tw{animation:adg-tw 3s infinite}.adg .gl{animation:adg-gl 3s ease-in-out infinite}
.adg .fl{animation:adg-fl 1.1s ease-in-out infinite}.adg .rn{animation:adg-rn .7s linear infinite}.adg .fx{animation:adg-fx 7s infinite}.adg .fy{animation:adg-fy linear infinite}
.adg .sm{animation:adg-sm 5s ease-out infinite}.adg .sp{animation:adg-sp 2s ease-out infinite}.adg .fa{animation:adg-fa linear infinite}.adg .ry{animation:adg-ry 5s ease-in-out infinite}
.adg .win{animation:adg-tw 6s infinite}.adg .glo{animation:adg-gl 4s ease-in-out infinite}.adg .drift2{animation:adg-d2 8s ease-in-out infinite}.adg .wk{animation:adg-wk 14s ease-in-out infinite}
.adg *{transform-box:fill-box}.adg .sw,.adg .fl,.adg .gl{transform-box:view-box}
.adg.paused *,.adg.still *{animation-play-state:paused!important}
@keyframes adg-sw{0%,100%{transform:rotate(-1.5deg)}50%{transform:rotate(1.5deg)}}@keyframes adg-bb{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
@keyframes adg-rk{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}@keyframes adg-w{0%,100%{transform:translateX(0)}50%{transform:translateX(-22px)}}
@keyframes adg-dr{from{transform:translateX(0)}to{transform:translateX(-400px)}}@keyframes adg-tw{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes adg-gl{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}@keyframes adg-fl{0%,100%{transform:scale(1,1)}33%{transform:scale(.95,1.06)}66%{transform:scale(1.05,.95)}}
@keyframes adg-rn{from{transform:translate(0,-60px)}to{transform:translate(-40px,760px)}}@keyframes adg-fx{0%,92%,100%{opacity:0}93%,95%{opacity:.8}94%{opacity:.2}}
@keyframes adg-fy{from{transform:translateX(-60px)}to{transform:translateX(460px)}}@keyframes adg-sm{from{transform:translateY(0) scale(.8);opacity:.55}to{transform:translateY(-40px) scale(1.3);opacity:0}}
@keyframes adg-sp{from{transform:translateY(0);opacity:1}to{transform:translateY(-30px);opacity:0}}@keyframes adg-fa{from{transform:translateY(-30px)}to{transform:translateY(760px)}}
@keyframes adg-wk{0%,100%{transform:translateX(0)}50%{transform:translateX(-18px)}}@keyframes adg-ry{0%,100%{opacity:.7}50%{opacity:1}}@keyframes adg-d2{0%,100%{transform:translate(0,0)}50%{transform:translate(12px,-6px)}}
@media (prefers-reduced-motion:reduce){.adg *{animation:none!important}.adg rect.fx{opacity:0}}`;
return{render,CSS,timeAuto,classify}})();
