// The college emblem, drawn here line by line: a ring with the name, crescent and star, a torch between two wings.
// draw(g, x, y, r, {disc, line, pale}) : one-colour print as on the board and flag at the college
export function emblem(g,x,y,r,o={}){const k=r/548,disc=o.disc||'#1f3a72',w=o.line||'#eef1f2',p=o.pale||'#cfdadd';g.save();g.translate(x,y);g.scale(k,k);
  const C=(cx,cy,q,f)=>{g.fillStyle=f;g.beginPath();g.arc(cx,cy,q,0,7);g.fill()},P=(a,f)=>{g.fillStyle=f;g.beginPath();for(const[u,v]of a)g.lineTo(u,v);g.closePath();g.fill()};
  C(0,0,548,disc);
  const arc=(t,q,a0,a1,s,up)=>{g.font=`700 ${s}px "Liberation Sans",Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=w;const L=[...t].map(c=>g.measureText(c).width),T=L.reduce((a,b)=>a+b);let u=0;[...t].forEach((c,i)=>{const a=(a0+(a1-a0)*(u+L[i]/2)/T)*Math.PI/180;u+=L[i];g.save();g.rotate(a);g.translate(0,-q);if(!up)g.rotate(Math.PI);g.fillText(c,0,0);g.restore()})};
  arc('FAUJI FOUNDATION',450,-82,82,112,true);arc('COLLEGE NAUSHERA',450,262,98,104,false);
  // crescent open at the top, with the star between its tips
  g.fillStyle=w;g.beginPath();g.arc(0,30,322,-1.02,Math.PI+1.02);g.arc(0,-28,274,Math.PI+.86,-.86,true);g.closePath();g.fill();
  P([...Array(10)].map((_,i)=>{const q=i&1?33:84,a=i*Math.PI/5;return[Math.sin(a)*q,-262-Math.cos(a)*q]}),w);
  for(const s of[-1,1])for(const[a,b,c,d]of[[196,-92,40,0],[212,-46,34,.12],[188,2,32,.32],[150,48,30,.58],[100,88,28,.9]]){g.save();g.scale(s,1);g.translate(26,b*.35-30);g.rotate(d-.12);g.fillStyle=p;g.beginPath();g.moveTo(0,-c*.5);g.quadraticCurveTo(a*.55,-c*1.25,a,-c*.25);g.quadraticCurveTo(a*.6,c*.75,0,c*.6);g.fill();g.strokeStyle=disc;g.lineWidth=7;g.stroke();g.restore()}
  P([[-38,-80],[38,-80],[50,138],[-50,138]],w);P([[0,-172],[36,-118],[26,-84],[-26,-84],[-36,-118]],p);g.fillStyle=disc;g.fillRect(-24,-28,48,48);
  arc('LEARN TO RISE',196,238,122,40,false);g.restore()}
