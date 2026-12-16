(() => {
  'use strict';
  // Ana sayfanın adresi eklendiğinde finalde "Sahneye gir" bağlantısı gösterilir.
  const SITE_URL = '';
  const TURN = 6.02, BURST = 7.05, END = 10.9, DURATION = 14.8;
  const el = id => document.getElementById(id);
  const stage = el('stage'), raven = el('raven'), forest = el('forest');
  const score = el('score'), bill = el('bill'), sound = el('sound'), full = el('full');
  const play = el('play'), pause = el('pause'), skip = el('skip'), replay = el('replay');
  const meter = document.querySelector('.track');
  const sky = el('sky').getContext('2d'), c = el('action').getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const {PI, sin, cos, pow, abs, min, max, sqrt} = Math, TAU = 2 * PI;
  const clamp = n => max(0, min(1, n));
  const mix = (x, y, u) => x + (y - x) * u;
  function ramp(start, end, time) {
    const u = clamp((time - start) / (end - start));
    return u * u * (3 - 2 * u);
  }
  let seed = 126;
  function random() {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const rand = (a,b) => mix(a,b,random());
  const series = (n,fn) => Array.from({length:n},(_,i) => fn(i));
  let w, h, unit, ratio;
  const ink = '#060609';
  function shape(ctx, coords, paint, edge, width = 1) {
    ctx.beginPath();
    ctx.moveTo(...coords[0]);
    for (let i=1; i<coords.length; i++) ctx.lineTo(...coords[i]);
    if (paint) {
      ctx.closePath();
      ctx.fillStyle = paint;
      ctx.fill();
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function oval(ctx, x,y,rx,ry,paint,angle=0) {
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,angle,0,TAU);
    ctx.fill();
  }
  function glow(ctx, x,y,r, color) {
    const light = ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);
    light.addColorStop(1,'transparent');
    ctx.fillStyle = light;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function gradient(ctx, x,y,dx,dy, stops) {
    const g = ctx.createLinearGradient(x,y,dx,dy);
    for (const [t,color] of stops) g.addColorStop(t,color);
    return g;
  }

  // Shoulder, wrist and primaries lead one another through a wingbeat.
  function wing(ctx, stroke, lag, side, detail, lean) {
    ctx.save();
    ctx.scale(side*(1+lean*side*.1),1);
    const a = -.09 + stroke*.83 + side*lean*.12;
    const b = -.11 + lag*.87 + stroke*.23;
    const X = 53 + 210*cos(a), Y = -32 + 210*sin(a);
    const tipX = X + 235*cos(b), tipY = Y + 235*sin(b);
    const at = u => [53 + (X-53)*u, -32 + (Y+32)*u - 17*sin(u*PI)];
    const span = abs(lag-stroke);
    const edge = [[28,0],at(0),at(.18),at(.54),at(.8),[X,Y],[mix(X,tipX,.65),mix(Y,tipY,.65)+9]];
    const ends = [];
    for (let i=0; i<11; i++) {
      const u = i/10, length = 219 + 28*sin(PI*u*2.1) - 106*u*u;
      const angle = b + .91*u - .15 + span*.12;
      ends.push([X+length*cos(angle)-u*41, Y+length*sin(angle)+47*u+u*30*(1-abs(lag))]);
    }
    const base = [...edge, ...ends.slice(1).map(([x,y])=>[mix(x,X,.67),mix(y,Y,.67)+15]),[X-37,Y+66],[104,70],[28,64]];
    const feather = (px,py,qx,qy,half,curve,color) => {
      const dx=qx-px, dy=qy-py, inv=1/max(1,Math.hypot(dx,dy)), nx=-dy*inv, ny=dx*inv;
      const point = (t,d) => [px+dx*t+nx*d, py+dy*t+ny*d];
      ctx.beginPath();
      ctx.moveTo(px,py);
      ctx.bezierCurveTo(...point(.35,-half+curve),...point(.86,-half*.44+curve),...point(.99,-half*.095));
      ctx.quadraticCurveTo(...point(1.018,0),...point(.98,half*.14));
      ctx.bezierCurveTo(...point(.77,half*.78+curve),...point(.44,half*1.22+curve),px,py);
      ctx.fillStyle=detail?gradient(ctx,...point(.5,curve-half*.75),...point(.5,curve+half*.54),
        [[0,'#29262d'],[.28,color],[.72,'#08080b'],[1,'#1d1e24']]):color;
      ctx.fill();
      if (detail) {
        ctx.lineWidth=.85;
        ctx.strokeStyle='#6463702b';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px,py);
        ctx.quadraticCurveTo(...point(.5,curve*1.4),...point(.94,curve*.24));
        ctx.strokeStyle='#d7d1ce19';
        ctx.stroke();
      }
    };
    shape(ctx,base,ink);
    for (let i=0; i<11; i++) {
      const [tx,ty]=ends[i];
      feather(X-70*cos(a),Y-63*sin(a)+11,tx,ty,30+i*.66,15-i*1.2,detail && i%2 ? '#0f0f15':ink);
    }
    for (let i=10;i>=0;i--) {
      const u=i/11, [px,py]=at(u);
      feather(px-17,py+5,px+35+u*33-(py+35)*.14,py+126+24*sin(u*PI)-19*abs(stroke),33,-6,detail && i%2 ? '#101017':ink);
    }
    shape(ctx,[...edge.slice(0,-1),[X+42*cos(b),Y+42*sin(b)+24],[X-10,Y+55], [127,at(.41)[1]+70],[36,58]],ink);
    if (detail) {
      for (let layer=0; layer<3; layer++) {
        for(let i=19; i>=0; i--) {
          const u=i/20, [px,py]=at(u);
          const shade = 12 + (i*13%7) + layer*2;
          feather(px-7,py+4,px+34+u*47,py+93-26*layer+sin(i*3.1)*4,18,2,
            'rgb('+shade+','+shade+','+(shade+5)+')');
        }
      }
      shape(ctx,edge.slice(1,-1),null,'#fa3a32a8',1.6);
    }
    ctx.restore();
  }

  function bird(ctx,x,y,width,bank,stroke,lag,lean=0,detail=false) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(bank);
    ctx.scale(width/1000,width/1000);
    for (let i=-6; i<=6; i++) {
      const a = i*.102 - lean*.49;
      const tx=-sin(a)*93;
      const shade=detail?gradient(ctx,tx-18,80,tx+18,79,[[0,'#28242d'],[.38,ink],[1,'#16161c']]):ink;
      oval(ctx,tx,37+cos(a)*69,17,89,shade,a);
    }
    wing(ctx,stroke,lag,-1,detail,lean);
    wing(ctx,stroke,lag,1,detail,lean);
    oval(ctx,0,24,69,99,ink,lean*.24);
    if(detail && raven.naturalWidth) {
      // Texture only on the rigid breast and head. The articulated wings move independently.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-81,-8);
      ctx.quadraticCurveTo(-82,-87,-8,-87);
      ctx.quadraticCurveTo(65,-88,73,-20);
      ctx.bezierCurveTo(70,38,51,102,0,136);
      ctx.bezierCurveTo(-48,104,-67,57,-81,-8);
      ctx.clip();
      ctx.drawImage(raven,-500,-196,1000,417);
      ctx.restore();
    } else {
      oval(ctx,14*lean,-40,51,51,ink);
      shape(ctx,[[-29,-65],[34,-47],[lean*86-33,-97]],ink);
    }
    ctx.restore();
  }

  // Cache the smaller silhouettes. Close flybys use the full feather geometry.
  const frames=36;
  const sprites=series(frames,i=>{
    const cell=document.createElement('canvas');
    const dim=innerWidth<600?224:320;
    cell.width=cell.height=dim;
    const phase=i/frames*TAU;
    bird(cell.getContext('2d'),dim/2,dim/2,dim*.96,0,sin(phase),sin(phase-.64),.32);
    return cell;
  });
  function flying(ctx,x,y,size,bank,phase,lean) {
    const frame=Math.round(phase/TAU*frames);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(bank);
    ctx.scale(lean<0?-1:1,.83+abs(lean)*.26);
    ctx.drawImage(sprites[(frame%frames+frames)%frames],-size/2,-size/2,size,size);
    ctx.restore();
  }

  const motes=series(124,()=>[random(),rand(.16,1.06),rand(.4,1.8),rand(0,TAU),rand(.2,.88)]);
  const wisps=series(17,()=>[random(),rand(.39,.96),rand(.07,.25),rand(.017,.066),rand(0,TAU)]);
  const birds=series(21,i=>[i%2?1:-1,rand(.11,.46),rand(.065,.55),rand(.018,.073),rand(0,TAU),rand(-.8,.8)]);
  const flakes=series(12,i=>[i%2?1:-1,rand(.23,.54),rand(.05,1),rand(.011,.06),rand(0,TAU)]);
  const fragments=series(135,()=>[rand(-1,1),rand(-1,1),rand(.005,.05),rand(.58,1.31),rand(0,TAU)]);
  const flock=series(148,i=>{
    const a = i*2.4 + rand(-.27,.27);
    return {a,delay: i<40?i*.007:rand(.15,2.07), life:rand(.98,1.79),
      size:rand(.23,.76),pace:rand(11,20),phase:rand(0,TAU),drift:rand(-.39,.39),bank:rand(-.78,.78)};
  });
  function feather(ctx,x,y,len,angle,roll) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(len/100,(.28+.72*abs(cos(roll)))*len/100);
    ctx.beginPath();
    ctx.moveTo(-47,10);
    ctx.bezierCurveTo(-39,-7,-14,-12,3,-10);
    ctx.lineTo(-1,-7);
    ctx.bezierCurveTo(14,-12,38,-6,51,2);
    ctx.quadraticCurveTo(31,9,18,8);
    ctx.lineTo(22,5);
    ctx.quadraticCurveTo(14,10,-6,11);
    ctx.lineTo(1,6);
    ctx.quadraticCurveTo(-18,14,-47,10);
    ctx.fillStyle=ink;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-62,17);
    ctx.quadraticCurveTo(-15,-4,42,1);
    ctx.strokeStyle='#423c40';
    ctx.lineWidth=1.3;
    ctx.stroke();
    ctx.restore();
  }
  function atmosphere(t,live) {
    sky.clearRect(0,0,w,h);
    const intensity = live?1-ramp(3.1,4.2,t)+ramp(9.9,11.9,t):1;
    if (intensity>0) {
      for(const [s,x,y,size,p,bank] of birds) {
        sky.globalAlpha=(.42+size*7)*intensity;
        const dx = x+sin(p+t*.36)*.052;
        const settle=live?ramp(12.9,14.8,t):ramp(3.6,5,t);
        const phase=p+t*6;
        const glide=TAU*Math.round((p+(live?DURATION:5)*6+1)/TAU)-.84+bank*.69;
        flying(sky,w*(.5+s*dx),h*(y+.046+.043*cos(t*.5+p)),unit*size,
          s*bank*.78+sin(p+t*.4)*.16,mix(phase,glide,settle),s);
      }
    }
    for (const [x,y,r,d,p] of wisps) {
      sky.save();
      sky.translate(w*(x+.09*sin(p+t*.13)),h*(y+.009*sin(t*.5+p)));
      sky.scale(w*r,h*d);
      sky.globalAlpha=.05+.028*sin(t*.67+p);
      glow(sky,0,0,1.3,'#cfcbd3');
      sky.restore();
    }
    sky.globalAlpha=1;
  }
  function particles(t,kick) {
    for(const [x,y,r,p,a] of motes) {
      const px=w*x+unit*(.026*sin(p+t*.41)+kick*(x-.5)*.2);
      const py=h*((y+1.25-t*(.007+r*.004)-kick*.023)%1.05);
      const alpha=(.66+.34*sin(2.1*t+p))*a;
      c.globalAlpha=alpha;
      if (r>1.15) glow(c,px,py,r*4,'#f9252385');
      oval(c,px,py,r*.67,r*1.25,r>1?'#ff4434':'#ffb28b',p+sin(t+p)*.6);
    }
    for (const [s,x,y,size,p] of flakes) {
      c.globalAlpha=.86;
      feather(c,w*(.5+s*(x+.03*sin(p+t*.56))),h*((y+t*.041)%1.14-.08),unit*size,p+t*.68+sin(t+p)*.4,t*2+p);
    }
    c.globalAlpha=1;
  }

  // Y is measured down from the crown. The head leads the shoulders and hips.
  // Each ring contains height, half-width, depth, forward offset and nose relief.
  const face = [
    [3,9,16,-6],[8,24,30,-6],[16,32,40,-4],[27,36,45,-3],[36,37,46,-2],
    [43,36,45,-2,1],[48,35,44,-2,3],[51,35,43,-2,2],[54,35,42,-2,3],
    [61,34,41,-1,6],[66,32,39,0,10],[68,31,39,0,10],[70,30,38,1,7],
    [72,29,37,2,3],[75,27,36,4,2],[77,26,35,5,4],[79,25,34,5,3],
    [81,24,33,6,4],[83,23,31,7,3],[86,21,29,8,2],[90,18,26,12,2],
    [94,14,20,17,2],[97,9,13,21,1],[98,4,7,23]
  ];
  const torso=[
    [75,24,23,-5],[94,22,23,-4],[114,24,23,-4],[121,28,25,-4],
    [127,46,31,-4],[133,69,34,-4],[139,79,37,-4],[147,85,41,-4],
    [162,84,43,0],[178,79,52,5],[189,75,54,6],[210,64,45,2],
    [235,56,40,0],[253,55,40,-1],[267,58,44,-2],[306,78,53,-5],[337,85,59,-6],
    [384,92,62,-8],[468,121,85,-9],[553,150,94,-9],[666,215,132,-10],[764,302,182,-17]
  ];
  function outline(rings,angle,paint,edge) {
    const left=[], right=[];
    for (const [y,rx,rz,off,nose] of rings) {
      const a=angle(y), s=sin(a), k=cos(a);
      const mid=off*s, radius=Math.hypot(rx*k,rz*s);
      let r=mid+radius;
      if (nose) r=max(r,(rz+off+nose)*s);
      left.push([mid-radius,y]);
      right.push([r,y]);
    }
    shape(c,[...left,...right.reverse()],paint);
    shape(c,left,null,edge,.72);
    shape(c,right,null,edge,.97);
  }
  const hair=series(134,i=>({
    theta: (i%2?1:-1)*rand(1.03,PI), length:rand(147,271), phase:rand(0,TAU),
    gap:rand(.93,1.12), width:rand(2,6.9), lift:rand(.3,1.36)
  }));
  function locks(t,head,spin,front) {
    for (const lock of hair) {
      const {theta,length,phase,gap,width,lift}=lock;
      const z=cos(theta+head);
      if ((z>.08)!==front) continue;
      const pts=[];
      for(let i=0;i<=35;i++) {
        const u=i/35, d=pow(u,1.6), q=sqrt(1-pow(1-min(1,u*length/49),2));
        const a=theta+head+sin(u*11+phase+t*1.2)*.06*u;
        const rad=(43+u*7)*gap*q;
        const wind = (15+12*sin(phase+d*7-t*2.1)+9*sin(t*3+u*14))*d*lift;
        const x=sin(a)*rad+wind+spin*d*99*lift*cos(head*1.67)
          +4*sin(u*17+phase-t)*u-12*sin(head)*q;
        const y=-3+length*u+u*6*cos(phase+t)-spin*24*d*lift;
        pts.push([x,y]);
      }
      const ribbon=pts.map(([x,y],i)=>[x+width*(1-pow(i/35,2)),y]);
      const tint=lock.lift>1.16?'#110f14':lock.lift>.88?'#0c0b0f':'#07070a';
      shape(c,[...pts,...ribbon.reverse()],tint);
      if (lock.gap>1.025 || lock.lift>1.23) {
        shape(c,pts,null,lock.gap>1.105?'#d3332da3':'#77535670',.35);
      }
    }
  }
  function arms(t,body,open,front) {
    for(const side of [-1,1]) {
      const z = -side*sin(body);
      if ((z>.08)!==front) continue;
      const shoulder = side*70*cos(body);
      const elbow = shoulder+side*(11+open*63)*cos(body)+sin(body)*2;
      const hand = elbow+side*(13+open*52)*cos(body)+23*sin(body);
      const elbowY=239-22*open, handY=322-61*open;
      const dir=side*cos(body);
      const stroke=gradient(c,shoulder-18,160,shoulder+19,160,[[0,'#1b1014'],[.38,ink],[.93,'#100c10'],[1,'#221117']]);
      c.beginPath();
      c.moveTo(shoulder,156);
      c.quadraticCurveTo(shoulder+dir*9,186,elbow,elbowY);
      c.quadraticCurveTo(elbow+dir*7,elbowY+22,hand,handY);
      c.lineCap='round';
      c.strokeStyle=stroke;
      c.lineWidth=24;
      c.stroke();
      c.beginPath();
      c.moveTo(shoulder-15,158);
      c.quadraticCurveTo(shoulder,124,shoulder+15,158);
      c.bezierCurveTo(shoulder+19,174,elbow+12,elbowY-7,elbow+12,elbowY);
      c.quadraticCurveTo(hand+17,handY-44,hand+11,handY);
      c.lineTo(hand-9,handY);
      c.quadraticCurveTo(hand-17,handY-44,elbow-12,elbowY);
      c.bezierCurveTo(elbow-15,elbowY-20,shoulder-20,176,shoulder-15,158);
      c.fillStyle=stroke;
      c.fill();
      for(let i=0;i<22;i++) {
        const l=randFixed(i)*64+35, x=mix(elbow,hand,i/22), y=mix(elbowY,handY,i/22);
        const end=x+sin(i+t)*9+dir*open*l*.58;
        c.beginPath();
        c.moveTo(x-7,y-5);
        c.quadraticCurveTo(x-14,y+25,end,handY+l);
        c.quadraticCurveTo(x+14,y+25,x+5,y);
        c.fillStyle=i%4?ink:'#100d12';
        c.fill();
      }
    }
    c.lineCap='butt';
  }
  const randFixed = i => .5+.5*sin(i*137.72);
  function woman(t) {
    const look = .51*ramp(TURN,6.59,t)+.49*ramp(6.59,7.04,t);
    const head = PI*(1-look), body=PI*(1-ramp(TURN+.18,7.18,t));
    const spin = sin(PI*ramp(6.12,7.7,t));
    const open = ramp(BURST-.09,7.69,t);
    const zoom=ramp(4.28,7.17,t);
    const rise=ramp(3.74,4.84,t);
    const unitY=min(h*(.00096+zoom*.00187),w*(.00234+zoom*.00232));
    const y=h*mix(.355,.174,rise) - h*zoom*.084 + sin(t*3.2)*h*.002;
    c.save();
    c.translate(w*.5,y);
    c.scale(unitY,unitY);
    const angle=y=>mix(body,PI*(1-ramp(6.29,7.38,t)),ramp(159,310,y));
    const gown=gradient(c,-97,0,99,0,[[0,'#24151b'],[.17,'#100e14'],[.44,ink],[.73,'#0a090d'],[.91,'#170f12'],[1,'#2c141a']]);
    const skin=gradient(c,-80,0,84,0,[[0,'#85282a'],[.16,'#422126'],[.38,'#1b1115'],[.78,'#100b0f'],[1,'#6c2426']]);
    arms(t,body,open,false);
    outline(torso,angle,gown,'#d63231b5');
    outline(torso.slice(0,9),angle,skin,'#f44437bb');
    const waist=angle(255);
    for(let i=-19;i<=19;i++) {
      const k=i/19, a=k*1.45;
      const x=sin(a)*Math.hypot(54*cos(waist),41*sin(waist));
      const shift=spin*83*randFixed(i)+sin(t*3+i)*12;
      const hem=k*289+shift;
      c.beginPath();
      c.moveTo(x,252);
      c.bezierCurveTo(x*1.5,321,x*1.32+shift*.29,461,hem,756);
      c.lineTo(hem+12+randFixed(i)*20,769);
      c.bezierCurveTo(x*1.31+18+shift*.32,502,x*1.65,372,x+1,245);
      c.fillStyle=i%3?'#07060a':'#0e0d12';
      c.fill();
    }
    // High feathered collar, with individual pointed, windblown barbs.
    for(const side of [-1,1]) {
      for(let i=0;i<42;i++) {
        const u=i/42, f=randFixed(i+side);
        const x=side*(19+u*58)*cos(body)-sin(body)*(u*28-11);
        const y=178+u*12+f*10;
        const len=30+f*24;
        const tx=x+side*cos(body)*(len*u*.96+spin*12+open*28);
        const ty=y-len+u*12+sin(t*3+f*7)*1.61;
        c.beginPath();
        c.moveTo(x-6,y+12);
        c.quadraticCurveTo(x-10,y-13,tx,ty);
        c.quadraticCurveTo(x+13,y-8,x+6,y+9);
        c.fillStyle=i%2?'#09080c':'#100e13';
        c.fill();
        if(i%3===0)shape(c,[[tx,ty],[x,y+4]],null,'#ac464044',.67);
      }
    }
    arms(t,body,open,true);
    c.translate(0,sin(t*3)*.48);
    locks(t,head,spin,false);
    const facePaint=gradient(c,-37,0,42,0,[[0,'#31151b'],[.12,'#100b0e'],[.36,'#08070a'],[.73,'#0a080b'],[.95,'#321519'],[1,'#772529']]);
    outline(face,()=>head,facePaint,'rgba(228,70,55,'+(.18+.82*sin(head))+')');
    const profile=pow(sin(head),4);
    if (profile>.02) {
      c.globalAlpha*=profile;
      shape(c,[[39,44],[42,51],[52,66],[45,67],[39,63],[37,49]],'#81282587');
      shape(c,[[43,55],[49,52],[41,57]],ink);
      c.globalAlpha/=profile;
    }
    const eyes=ramp(6.87,7.11,t);
    if(eyes>0) {
      for (const s of [-1,1]) {
        c.save();
        c.translate(33*sin(head)+15*s*cos(head),54);
        c.scale(s,1);
        c.globalAlpha*=eyes;
        glow(c,0,0,14,'#ff1b0d9c');
        shape(c,[[-6,.6],[.5,-1.1],[7,-2.3],[3,.9],[-1,1.6]],'#fe3c27');
        oval(c,0,0,.91,1.23,'#ffdbba');
        c.restore();
      }
    }
    oval(c,-6*sin(head),17,36,19,ink);
    locks(t,head,spin,true);
    c.restore();
  }


  function arrival(t) {
    const u=clamp(t/4.04);
    const drift=sin(u*TAU-.42)*(1-ramp(.48,1,u));
    const bank=-.52*cos(u*TAU-.1)*(1-ramp(.49,.99,u));
    const lift=ramp(1.91,2.23,t)+1-ramp(.95,1.36,t);
    const flapTime=(t-.41)*TAU*2.02;
    const pulse=phase=>mix(-.18,-.82*cos(phase),lift*(1-ramp(3.75,4.01,t)));
    const x=w*(.5+drift*.236);
    const y=h*(.23+.102*sin(u*PI*2-.65)+.214*u+.013*lift*cos(flapTime));
    const span=unit*(.08+.3*u+.49*pow(u,3)+.71*pow(u,8));
    const unfold=ramp(3.77,4.62,t);
    const f=mix(pulse(flapTime),.77,unfold);
    const tip=mix(pulse(flapTime-.81),1,unfold);
    c.save();
    c.globalAlpha=ramp(0,.37,t)*(1-ramp(3.92,4.46,t));
    bird(c,x,mix(y,h*.34,unfold),span*(1-.76*unfold),bank,f,tip,drift,span>=145);
    c.restore();
  }
  function scatter(t) {
    const fromWing=t<6;
    for (const [x,y,d,s,p] of fragments) {
      const u=(t-(fromWing?3.66:BURST-.07)-.23*abs(x))/(s*1.52);
      if (u<0 || u>=1) continue;
      const dx=fromWing ? x*(.72-.65*ramp(.04,.72,u))+.127*sin(p+6*u)*sin(u*PI):x*(.11+u*u*1.47);
      const dy=fromWing ? (.36+y*.09-.1*abs(x))*(1-u)+u*(.69+y*.39)+.09*sin(p+u*7)*sin(u*PI):.42+y*(.08+u*u*.87);
      c.globalAlpha=ramp(0,.1,u)*(1-ramp(.6,1,u));
      feather(c,w*.5+unit*dx,h*dy,d*unit*(fromWing?1.6-u:1+u*3),p+u*6,u*7+p);
    }
    c.globalAlpha=1;
  }
  function attack(t) {
    const dt=t-BURST;
    for(const b of flock) {
      const u=(dt-b.delay)/b.life;
      if(u<0 || u>=1) continue;
      const z = (.25*u+.19*u*u)/(1.19-u);
      const angle=b.a+b.drift*sin(u*PI);
      const x=w*(.5+cos(angle)*(.037+z)+.104*sin(7*u+b.phase)*u);
      const y=h*(.427+sin(angle)*(.056+z*1.12)-sin(PI*u)*(.12+.26*b.drift));
      const s=unit*(.049+b.size*z*1.77);
      if (x<-s || x>w+s || y<-s || y>h+s)continue;
      c.globalAlpha=ramp(0,.094,u);
      flying(c,x,y,s,b.bank+sin(b.phase+u*7)*.26,dt*b.pace+b.phase,cos(angle));
    }
    c.globalAlpha=1;
    for (const [at,direction] of [[.45,1],[.95,-1],[1.62,1],[2.46,-1],[2.97,1]]) {
      const u=clamp((dt-at)/.8);
      if (u===0 || u===1) continue;
      const z=pow(u,3);
      const x=w*(.5+direction*(z*2.2-.28));
      const y=h*(.34+u*.19+.24*direction*sin(PI*u+at));
      const size=unit*(.12+z*4.1);
      c.globalAlpha=ramp(0,.12,u)*(1-ramp(.83,1,u));
      c.save();
      c.translate(x,y);
      c.scale(-direction,1);
      bird(c,0,0,size,-.36-u*.24,cos(10*u+at),cos(10*u+at-.64),-.7,true);
      c.restore();
    }
    c.globalAlpha=1;
  }
  function paint(t,live,poster=0) {
    const impact=live?Math.exp(-max(0,t-BURST)*3.6)*ramp(BURST-.06,BURST+.05,t):0;
    const camera=live?
      1+.13*ramp(0,3.8,t)+.65*ramp(4.2,7.2,t)-.78*ramp(7.35,11.4,t):1;
    const j=impact*unit*.012;
    forest.style.transform='translate(-50%,-29%) translate('+j*sin(46*t)+'px,'+j*cos(58*t)+'px) scale('+camera+')';
    const alpha=live?1-ramp(0,.31,t)+ramp(END-.21,END+1,t):1;
    raven.style.opacity=alpha;
    const glide = live ? (.1*clamp(t*3)-.1*ramp(END,END+1,t)) : -.19*pow(1-clamp(poster/2.55),3);
    raven.style.transform='translate(-50%,-42%) rotate('+(glide*14)+'deg) scale('+(1+glide)+')';
    atmosphere(t,live);
    c.clearRect(0,0,w,h);
    if(live) {
      if(t<4.47) arrival(t);
      if(t>3.7 && t<9.58) {
        c.save();
        c.globalAlpha=ramp(3.72,4.26,t)*(1-ramp(7.65,9.54,t));
        woman(t);
        c.restore();
      }
      if(t>3.6 && t<10.4) {
        c.globalAlpha=ramp(3.6,4.6,t)*(1-ramp(8,10.4,t));
        c.fillStyle=gradient(c,0,h*.5,0,h,[[0,'#06060a00'],[.62,'#07070a59'],[1,'#07070ade']]);
        c.fillRect(0,h*.5,w,h*.5);
        c.globalAlpha=1;
      }
      if (t>3.65 && t<9.5) scatter(t);
      if (t>=BURST && t<END) attack(t);
      if(impact>.002) {
        c.fillStyle='rgba(166,13,19,'+(impact*.2)+')';
        c.fillRect(0,0,w,h);
      }
      meter.firstElementChild.style.transform='scaleX('+clamp(t/END)+')';
    }
    particles(t,impact);
  }

  let mode='gate', paused=false, soundOn=true, fallback=false;
  let frameId, anchor=performance.now(), elapsed=0, sequence=0, awaitingAudio=false;
  function resize() {
    w=stage.clientWidth;
    h=stage.clientHeight;
    unit=min(w,h);
    ratio=min(2,window.devicePixelRatio||1,2100/max(w,h));
    for (const ctx of [c,sky]) {
      ctx.canvas.width=Math.round(w*ratio);
      ctx.canvas.height=Math.round(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
    requestDraw();
  }
  function requestDraw() {
    cancelAnimationFrame(frameId);
    frameId=requestAnimationFrame(tick);
  }
  function tick(now) {
    const live=mode==='playing' || mode==='outro';
    if (live) {
      if (!paused && !awaitingAudio) {
        elapsed=fallback ? (now-anchor)/1000 : score.currentTime;
      }
      if(elapsed>=END && mode==='playing') showEnd(true);
      paint(elapsed,true);
      if(elapsed>=DURATION-.025 || (!fallback && score.ended)) {
        mode='final';
        stage.classList.remove('audible');
      } else if(!paused && !awaitingAudio) requestDraw();
    } else {
      const time=reduce.matches?5:clamp((now-anchor)/4900)*5;
      paint(time,false,time);
      if(time<5 && !reduce.matches)requestDraw();
    }
  }
  function setMode(next) {
    mode=next;
    const playing=mode==='playing';
    const final=mode==='outro'||mode==='final';
    stage.dataset.state=final?'final':mode;
    pause.hidden=meter.hidden=!playing;
    skip.hidden=final;
    el('tip').hidden=playing;
    play.hidden=final;
    replay.hidden=!final;
    el('enter').hidden=!final||!SITE_URL;
    bill.inert=playing;
    if (playing || final) (playing?pause:SITE_URL?el('enter'):replay).focus({preventScroll:true});
  }
  function refreshPause() {
    pause.querySelector('span').textContent=paused?'DEVAM ET':'DURAKLAT';
    pause.querySelector('path').setAttribute('d',paused?'M6 3L16 10 6 17Z':'M6 3v14m8-14v14');
    stage.classList.toggle('audible',!paused&&!fallback&&mode!=='final');
  }
  function refreshSound() {
    score.muted=!soundOn;
    sound.setAttribute('aria-pressed',String(soundOn));
    el('soundText').textContent=soundOn?'SES AÇIK':'SES KAPALI';
    sound.title=soundOn?'Sesi kapat':'Sesi aç';
  }
  function noAudio(id) {
    if(id!==sequence || fallback || mode==='final')return;
    awaitingAudio=false;
    fallback=true;
    score.pause();
    soundOn=false;
    refreshSound();
    sound.disabled=true;
    el('soundText').textContent='SES YOK';
    el('notice').textContent='Ses yüklenemedi. Gösterim sessiz sürüyor.';
    anchor=performance.now()-elapsed*1000;
    refreshPause();
    requestDraw();
  }
  function resumeScore() {
    anchor=performance.now()-elapsed*1000;
    if(fallback)return;
    const id=++sequence;
    awaitingAudio=true;
    score.play().then(()=>{
      if(id===sequence) {
        awaitingAudio=false;
        requestDraw();
      }
    }).catch(()=>noAudio(id));
    setTimeout(()=>{if(awaitingAudio)noAudio(id)},3000);
  }
  function start() {
    if(mode==='playing')return;
    sequence++;
    score.pause();
    score.currentTime=0;
    paused=fallback=awaitingAudio=false;
    sound.disabled=false;
    refreshSound();
    elapsed=0;
    setMode('playing');
    refreshPause();
    el('notice').textContent='Gösterim başladı.';
    resumeScore();
    requestDraw();
  }
  function showEnd(fade) {
    setMode(fade?'outro':'final');
    if(!fade) {
      ++sequence;
      score.pause();
      stage.classList.remove('audible');
      anchor=performance.now()-4900;
      requestDraw();
    }
    el('notice').textContent='Karga Tiyatro. Gösterim sona erdi.';
  }
  function togglePause() {
    if(mode!=='playing') return;
    paused=!paused;
    if (paused) {
      ++sequence;
      awaitingAudio=false;
      score.pause();
    } else resumeScore();
    refreshPause();
    requestDraw();
  }
  if(SITE_URL) el('enter').href=SITE_URL;
  play.addEventListener('click',start);
  replay.addEventListener('click',start);
  sound.addEventListener('click',()=>{
    soundOn=!soundOn;
    refreshSound();
  });
  pause.addEventListener('click',togglePause);
  skip.addEventListener('click',()=>showEnd(false));
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && mode==='playing' && !document.fullscreenElement) showEnd(false);
    if (e.code==='Space' && mode==='playing' && e.target===document.body) {
      e.preventDefault();
      togglePause();
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return;
    if(mode==='playing'&&!paused)togglePause();
    else if(mode==='outro')showEnd(false);
  });
  full.hidden=!document.fullscreenEnabled;
  full.addEventListener('click',async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      el('notice').textContent='Bu tarayıcıda tam ekran kullanılamıyor.';
      full.hidden=true;
    }
  });
  document.addEventListener('fullscreenchange',()=>{
    const on=!!document.fullscreenElement;
    full.setAttribute('aria-pressed',String(on));
    full.title=on?'Tam ekrandan çık':'Tam ekran';
    full.querySelector('path').setAttribute('d',on?'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
  });
  window.addEventListener('resize',resize);
  reduce.addEventListener('change',()=>{if(reduce.matches)showEnd(false)});
  resize();
  if(reduce.matches)showEnd(false);
})();

