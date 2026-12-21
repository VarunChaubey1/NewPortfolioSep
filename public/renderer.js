// Orthographic scene. Each panel has a local front plane and an extrusion
// along its normal. The same projection is used on the worker and main thread.
export function createRenderer(canvas) {
  const c = canvas.getContext("2d");
  const {sin,cos,PI}=Math, tau=2*PI;
  function stops(g,colors) {
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  const linear=(x,y,x1,y1,...colors)=>stops(c.createLinearGradient(x,y,x1,y1),colors);
  function paint(fill,stroke,width=1) {
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  function box(x,y,w,h,r,fill,stroke,width) {
    c.beginPath(); c.roundRect(x,y,w,h,r); paint(fill,stroke,width);
  }
  function oval(x,y,w,h,fill,stroke,width) {
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(fill,stroke,width);
  }
  function path(points,color,width=2,fill=null) {
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    paint(fill,color,width);
  }
  function text(label,x,y,size,color,weight=600) {
    c.font=weight+" "+size+"px Arial, sans-serif";c.fillStyle=color;c.fillText(label,x,y);
  }
  function glow(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,"#ff712000");
    oval(x,y,r,r,g);
  }
  function spark(x,y,r) {
    glow(x,y,r*4,"#ff7718bb");
    oval(x,y,r,r,"#ffda85");oval(x,y,r*.46,r*.46,"#fffce6");
  }
  function cable(nodes,phase) {
    path(nodes,"#301a13",9);path(nodes,"#9e4626",4);path(nodes,"#fd9347",1.3);
    const lengths=nodes.slice(1).map(([x,y],i)=>Math.hypot(x-nodes[i][0],y-nodes[i][1]));
    let s=(phase%1)*lengths.reduce((a,b)=>a+b);
    for (let i=0;i<lengths.length;i++) {
      if(s<=lengths[i]){
        const [x,y]=nodes[i], [u,v]=nodes[i+1],k=s/lengths[i];
        spark(x+(u-x)*k,y+(v-y)*k,4.5);
        break;
      }
      s-=lengths[i];
    }
  }
  function panel(x,y,w,h,angle,pitch,depth,r,draw) {
    const a=cos(angle),b=-sin(angle)*sin(pitch),d=cos(pitch);
    // Stepped bevel and a narrow highlight along the metal edge.
    c.save();c.translate(x,y);
    c.transform(a,b,0,d,0,0);
    const nx=sin(angle)/a, ny=(cos(angle)*sin(pitch)-b*nx)/d;
    for(let z=depth;z>=1;z--){
      box(-w/2-z*nx,-h/2-z*ny,w,h,r,
        z===depth?"#ffbb80":z===3?"#ffa36b":linear(0,-h/2,0,h/2,"#ffc391","#784025","#c86834","#6f341d","#301918"));
    }
    box(-w/2,-h/2,w,h,r,linear(-w/2,-h/2,w/2,h/2,"#503129","#211d20","#131317"),
      linear(-w/2,-h/2,w/2,h/2,"#ffe2b5","#f1864b","#994324","#ffc185"),2);
    c.save();c.clip();
    draw(nx,ny);
    c.restore();c.restore();
  }
  function database(x,y,pitch,t) {
    c.save();c.translate(x,y);
    const rx=83, ry=rx*sin(pitch), h=50*cos(pitch);
    const body=linear(-rx,0,rx,0,"#3a1c16","#cd693c","#ffd19b","#ac5031","#612f22","#301c19","#67321f","#e48955","#6b321d");
    const band=linear(-rx,0,rx,0,"#1f1413","#533024","#191516","#2b1c18","#130f10");
    function cylinder(top,base,material,cap) {
      c.beginPath();c.ellipse(0,top,rx,ry,0,PI,tau);
      c.lineTo(rx,base);c.ellipse(0,base,rx,ry,0,0,PI);c.closePath();
      paint(material,"#ffac6c",1.2);
      oval(0,top,rx,ry,cap,"#ffc398",1.6);
    }
    cylinder(0,h*3.44,band,"#7d3d22");
    for(let k=2;k>=0;k--){
      const top=k*h*1.17;
      cylinder(top,top+h,k===1?band:body,linear(-65,top-ry,65,top+ry,"#ffd5ab","#fb965b","#9b4525"));
      c.beginPath();c.ellipse(0,top+h-3,rx,ry,0,0,PI);paint(null,"#ff9c53",2);
      for(let j=0;j<3;j++) {
        const u=49+j*10,v=top+h*.53+ry*Math.sqrt(1-u*u/(rx*rx));
        oval(u,v,3,3,"#351916");
        if((Math.floor(t*3)+k+j)%3!==0)spark(u,v,2.3);
      }
    }
    oval(0,0,rx-10,ry*.84,linear(-50,-ry,50,ry,"#642a1a","#ee8040","#ffd596"),"#ffcb91",1.5);
    oval(0,1,rx-17,ry*.71,linear(-60,0,50,5,"#ffae75","#f28a49","#cb5c28"));
    text("SQL",-37,h*1.7+ry+6,32,"#fff1d3",700);
    c.restore();
  }
  function model(title,field,x,y,yaw,pitch) {
    panel(x,y,193,129,yaw,pitch,13,14,()=>{
      box(-96,-64,192,44,0,linear(-94,-58,91,-27,"#fe9754","#d65829","#aa3e1c"));
      box(-80,-53,22,21,2,null,"#fff3d9",2);
      path([[-80,-45],[-58,-45]],"#fff3d9");path([[-72,-44],[-72,-33]],"#fff3d9");
      text(title,-47,-34,24,"#fff9ee",700);
      path([[-78,21],[78,21]],"#674435",1);
      oval(-72,1,5,5,null,"#ffc758",2.6);
      path([[-67,1],[-56,1],[-56,6]],"#ffc758",2.5);
      text("ProductID",-44,9,19,"#ffeacc");
      text(title==="Sales"?"Σ":"≡",-79,50,23,"#ff9153");
      text(field,-44,49,19,"#ede3da",500);
    });
  }
  function dashboard(x,y,yaw,pitch,t) {
    panel(x,y,464,274,yaw,pitch,19,24,(nx,ny)=>{
      box(-222,-127,444,254,17,linear(-210,-127,212,120,"#2e2422","#171619","#101114"),"#ffbd843b");
      for(let j=0;j<3;j++) {
        const h=16+j*10;
        box(-201+13*j,-78-h,12,h,2,linear(0,-115,0,-78,"#ffed83","#ffb608","#f59405"));
      }
      text("Power BI",-149,-80,32,"#fff5e4",700);
      text(String(1200+Math.floor(t*13)%800)+" rows",71,-83,23,"#ffbf83");
      path([[-200,-63],[201,-63]],"#ffffff26",1);
      for(let i=0;i<4;i++)path([[-196,-39+32*i],[13,-39+32*i]],"#ffffff1a",1);
      // Bars are prisms. Top and side faces project towards the rear of the panel.
      const heights=[46,64,39,82,57,99,78];
      heights.forEach((v,i)=>{
        const l=-189+29*i, w=17, base=57, h=v*(.87+.13*sin(1.6*t+i*1.36));
        const f=base-h, dx=nx*12,dy=ny*12;
        const gold=i===5;
        path([[l,f],[l-dx,f-dy],[l+w-dx,f-dy],[l+w,f]],null,1,gold?"#fff3a9":"#ffd69b");
        path([[l,base],[l-dx,base-dy],[l-dx,f-dy],[l,f]],null,1,gold?"#c58609":"#9c4022");
        box(l,f,w,h,1,linear(l,f,l,base,gold?"#ffe16b":"#ffae68",gold?"#ffaf00":"#ef592d"));
      });
      const arc=(a,b,z,color)=>{
        c.beginPath();c.arc(117-z*nx,4-z*ny,47,a,b);paint(null,color,21);
      };
      c.lineCap="butt";
      const a=t*.36,b=a+3.1+.25*sin(t),d=a+5.1;
      for(let z=11;z>=0;z--){
        arc(a,b-.05,z,z?"#90371c":"#ff7945");
        arc(b,d-.05,z,z?"#c97a17":"#ffcc42");
        arc(d,a+tau-.05,z,z?"#875842":"#ffe2b5");
      }
      c.lineCap="round";
      const points=[0,12,7,19,10,20,16,28,21,25,15,24,21,32,22,30,28,40]
        .map((v,i)=>[-196+i*23,108-v*.83-4*sin(t*1.8+i)]);
      path([...points,[195,115],[-196,115]],null,1,linear(0,73,0,116,"#ff942c75","#ff622300"));
      path(points,"#ffae55",3);
      const idx=t*2.6%17,i=Math.floor(idx),q=idx-i;
      spark(points[i][0]+23*q,points[i][1]*(1-q)+points[i+1][1]*q,4);
    });
  }
  return ({width,height,t,mx,my,p})=>{
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,width,height);
    const scale=Math.min(width/720,height/570);
    c.setTransform(scale,0,0,scale,width/2-360*scale,height/2-285*scale);
    c.lineJoin=c.lineCap="round";
    const yaw=.43+.082*sin(.65*t)+mx*.19+p*.16;
    const pitch=.37+.03*cos(.78*t)+my*.079;
    const bx=440-16*mx, by=Math.max(198+7*sin(1.1*t)-6*my,
      137*cos(pitch)+232*sin(yaw)*sin(pitch)+24);
    const sx=116+14*mx, sy=203+9*cos(t*1.21)+4*my;
    const a=298+14*mx,b=407+11*sin(1.21*t)+10*my;
    const u=536+22*mx,v=447+8*cos(1.35*t)+12*my;
    glow(405,262,324,"#fa732731");
    const grid=linear(0,260,0,555,"#ff803800","#ff803833","#ff803800");
    for(let i=-8;i<=8;i++) {
      path([[355+i*52,254],[775+i*52,552]],grid,1);
      path([[355+i*52,254],[-65+i*52,552]],grid,1);
    }
    for(let i=0;i<35;i++) {
      const px=355+327*cos(7.64*i+.05*t),py=280+211*sin(i*2.35+t*.13);
      oval(px,py,1.8,1.8,"#ffb6788c");
    }
    // Illuminated traces carry the data from the source to the semantic model and report.
    cable([[sx,sy+130],[sx,408],[186,437],[a,b+9]],t*.42);
    cable([[u+30,v],[655+mx*12,397],[655+mx*12,330],[bx+134,by+27]],t*.48+.12);
    dashboard(bx,by,yaw,pitch,t);
    database(sx,sy,pitch+.035,t);
    cable([[a,b+9],[a+113,b+9],[a+113,v+9],[u,v+9]],t*.64);
    model("Sales","Amount",a,b,-.28+mx*.16+.08*sin(t),pitch*.84);
    model("Products","Category",u,v,.34+mx*.15+.08*cos(t),pitch*.84);
    spark(a+93,b+9,4);spark(u-91,v+9,4);
    const steps=["SQL","Python ETL","Fabric","Model","Power BI"];
    const cursor=t*.68%5;
    c.save();
    c.textAlign="center";
    for (let i=0;i<steps.length;i++) {
      const x=62+148*i, active=i===Math.floor(cursor);
      if(i<4) {
        path([[x+18,541],[x+130,541]],"#8e5139",2);
        if(active) spark(x+18+(cursor-i)*112,541,4);
      }
      oval(x,541,6,6,active?"#ffe099":"#b86940");
      text(steps[i],x,565,20,active?"#fff4da":"#f4b486",600);
    }
    c.restore();
  };
}
