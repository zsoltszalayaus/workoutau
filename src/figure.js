// Draws the stick figures used in the guides.
// Two-bone joint: keeps limb lengths true, b chooses which way it bends.
function joint(a,c,l1,l2,b,auto){const dx=c[0]-a[0],dy=c[1]-a[1],D=Math.hypot(dx,dy)||1;if(auto&&D>.86*(l1+l2))return[a[0]+dx/2,a[1]+dy/2];const d=Math.min(D,l1+l2-.01),x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x))*(b||1);if(D>=l1+l2)return[a[0]+dx*l1/(l1+l2),a[1]+dy*l1/(l1+l2)];return[a[0]+dx*x/D-dy*h/D,a[1]+dy*x/D+dx*h/D];}
function figure(p,o={}){
  const L=(...q)=>'M'+q.map(v=>v.map(n=>n.toFixed(1)).join(' ')).join('L');
  let back='',s='',w='';
  const db=q=>`<rect class="kg" x="${q[0]-6}" y="${q[1]-3}" width="12" height="6" rx="2"/>`;
  if(o.wall)back+=`<rect class="prop" x="${o.wall}" y="-14" width="${116-o.wall}" height="116"/>`;
  if(o.box)back+=`<rect class="prop" x="${o.box[0]}" y="${o.box[1]}" width="${o.box[2]}" height="${102-o.box[1]}"/>`;
  if(o.pad)back+=`<rect class="pad" x="${o.pad[0]}" y="${o.pad[1]}" width="${o.pad[2]}" height="${102-o.pad[1]}" rx="1"/>`;
  if(o.posts)back+=o.posts.map(x=>`<rect class="prop" x="${x}" y="-6" width="5" height="108"/>`).join('');
  if(o.rope)w+=`<path class="rail" d="${L(...o.rope)}"/>`;
  if(o.roll)back+=`<circle class="pad" cx="${o.roll[0]}" cy="${o.roll[1]}" r="6"/>`;
  if(o.bar!=null)w+=`<circle class="barr" cx="56" cy="${o.bar}" r="4"/>`;
  if(o.rail)back+=`<path class="rail" d="M14 ${o.rail+3}H96"/>`;
  if(!o.air)back+='<path class="floor" d="M0 102.5H116"/>';
  if(p.raw)return svg(back+p.raw.map((l,i)=>`<path class="bone${i?'':' torso'}" d="${L(...l)}"/>`).join('')+`<circle class="head" cx="${p.hd[0]}" cy="${p.hd[1]}" r="7"/>`);
  if(p.front){
    const sy=p.bent?52:29,hy=p.bent?60:57;
    for(const [k,x,f] of[['l',46,42],['r',64,68]]){const sh=[x,sy],e=joint(sh,p[k],15,15,k==='l'?1:-1),hp=[55+(x<55?-5:5),hy];s+=`<path class="bone" d="${L([55,sy],sh,e,p[k])}"/><path class="bone" d="${L([55,hy],hp,[(hp[0]+f)/2+(p.bent?(x<55?-2:2):0),(hy+100)/2],[f,100])}"/>`;if(p.db)w+=db(p[k]);}
    s+=`<path class="bone torso" d="${L([55,sy],[55,hy])}"/>`;
    return svg(back+s+`<circle class="head" cx="55" cy="${p.bent?48:17}" r="7"/>`+w);
  }
  const e=joint(p.sh,p.h,15,14,p.eb||1,!p.eb),k=joint(p.hip,p.ft,22,22,p.kb||-1,!p.kb),toe=p.toe||[p.ft[0]+8,p.ft[1]+1];
  if(p.h2)back+=`<path class="bone far" d="${L(p.sh,joint(p.sh,p.h2,15,14,1,1),p.h2)}"/>`;
  if(p.ft2)back+=`<path class="bone far" d="${L(p.hip,joint(p.hip,p.ft2,22,22,p.kb2||1,!p.kb2),p.ft2)}"/>`;
  s=`<path class="bone" d="${L(p.hip,k,p.ft,toe)}"/><path class="bone torso" d="${L(p.sh,p.hip)}"/><circle class="head" cx="${p.hd[0]}" cy="${p.hd[1]}" r="7"/><path class="bone arm" d="${L(p.sh,e,p.h)}"/>`;
  return svg(back+s+w+(p.db?db(p.h):''));
  function svg(x){return `<svg viewBox="0 -14 116 118" aria-hidden="true">${x}</svg>`}
}
