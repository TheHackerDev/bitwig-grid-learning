/* Grid Lessons — mini patch diagram renderer.
   Renders every .mini-patch element from its data-chain / data-mod JSON attributes. */
(function(){
"use strict";
var CAT={osc:'#5fb3bf',fil:'#7e96c4',shp:'#c8503c',dly:'#c77b9b',mov:'#d97e3d',phs:'#ab90d9',pit:'#d4a44e',utl:'#8d8577'};
var CABLE={audio:'#5fb3bf',pitch:'#d4a44e',phase:'#ab90d9',gate:'#93ad62',mod:'#d97e3d'};
var W=120,HH=24,RH=14,PITCH=158,X0=24,Y0=24;

function boxH(rows){return HH+Math.max(rows,1)*RH+8;}
function portY(y,i){return y+HH+i*RH+7;}
function hexA(hx,a){var r=parseInt(hx.slice(1,3),16),g=parseInt(hx.slice(3,5),16),b=parseInt(hx.slice(5,7),16);
  return 'rgba('+r+','+g+','+b+','+a+')';}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');}

function box(x,y,name,cat,ins,outs){
  var H=boxH(Math.max(ins.length,outs.length)),col=CAT[cat]||CAT.utl,s='';
  s+='<rect x="'+x+'" y="'+y+'" width="'+W+'" height="'+H+'" rx="4" fill="#1d1a16" stroke="#3a3229"/>';
  s+='<rect x="'+x+'" y="'+y+'" width="'+W+'" height="'+HH+'" rx="4" fill="'+hexA(col,.16)+'"/>';
  s+='<rect x="'+x+'" y="'+(y+HH-1)+'" width="'+W+'" height="1" fill="'+hexA(col,.5)+'"/>';
  s+='<text x="'+(x+8)+'" y="'+(y+15.5)+'" font-family="ui-monospace,Menlo,monospace" font-size="9.6" font-weight="700" fill="'+col+'">'+esc(name)+'</text>';
  ins.forEach(function(p,i){var yy=portY(y,i);
    s+='<circle cx="'+x+'" cy="'+yy+'" r="2.4" fill="#131110" stroke="#8d8577" stroke-width="1.1"/>'+
       '<text x="'+(x+7)+'" y="'+(yy+2.8)+'" font-family="ui-monospace,Menlo,monospace" font-size="8" fill="#a49889">'+esc(p)+'</text>';});
  outs.forEach(function(p,i){var yy=portY(y,i);
    s+='<circle cx="'+(x+W)+'" cy="'+yy+'" r="2.4" fill="#131110" stroke="#8d8577" stroke-width="1.1"/>'+
       '<text x="'+(x+W-7)+'" y="'+(yy+2.8)+'" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="8" fill="#a49889">'+esc(p)+'</text>';});
  return s;
}
function cable(ox,oy,ix,iy,kind){
  var col=CABLE[kind]||CABLE.audio;
  var dx=Math.max(34,(ix-ox)*0.5);
  return '<path d="M'+ox+','+oy+' C'+(ox+dx)+','+oy+' '+(ix-dx)+','+iy+' '+ix+','+iy+
    '" fill="none" stroke="'+col+'" stroke-width="1.7" opacity="0.85"/>'+
    '<circle cx="'+ox+'" cy="'+oy+'" r="2.6" fill="'+col+'"/><circle cx="'+ix+'" cy="'+iy+'" r="2.6" fill="'+col+'"/>';
}
function chip(x,y,txt,col){
  var w=txt.length*5.7+12;
  return '<rect x="'+(x-w/2)+'" y="'+(y-7.5)+'" width="'+w+'" height="15" rx="3" fill="#0d0c0a" stroke="'+hexA(col,.55)+'"/>'+
    '<text x="'+x+'" y="'+(y+3.4)+'" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="8.6" fill="'+col+'">'+esc(txt)+'</text>';
}

function render(el,n){
  var chain,mod=null;
  try{
    chain=JSON.parse(el.getAttribute('data-chain')||'[]');
    var m=el.getAttribute('data-mod'); if(m) mod=JSON.parse(m);
  }catch(e){ return; }
  if(!chain.length) return;
  var modTo=mod?Math.min(Math.max(mod.to||0,0),chain.length-1):-1;
  var w=X0*2+ (chain.length-1)*PITCH + W;
  var h=mod? 196 : 108;
  var s='',cabs='',chips='';
  chain.forEach(function(c,i){
    var x=X0+i*PITCH, ins=[], outs=[];
    if(i>0) ins.push('in');
    if(i===modTo && mod) ins.push(mod.port||'mod');
    if(i<chain.length-1) outs.push('out');
    if(i>0){
      var k=c.k||'audio';
      cabs+=cable(X0+(i-1)*PITCH+W, portY(Y0,0), x, portY(Y0,0), k);
    }
    s+=box(x,Y0,c.n,c.c,ins,outs);
  });
  if(mod){
    var tx=X0+modTo*PITCH, mx=Math.max(X0, tx-PITCH-8), my=118;
    var oy=portY(my,0), iy=portY(Y0,1);
    var col=CABLE.mod;
    cabs+='<path d="M'+(mx+W)+','+oy+' C'+(mx+W+50)+','+oy+' '+tx+','+(iy+44)+' '+tx+','+iy+
      '" fill="none" stroke="'+col+'" stroke-width="1.7" opacity="0.85"/>'+
      '<circle cx="'+(mx+W)+'" cy="'+oy+'" r="2.6" fill="'+col+'"/><circle cx="'+tx+'" cy="'+iy+'" r="2.6" fill="'+col+'"/>';
    s+=box(mx,my,mod.n,mod.c||'mov',[],['out']);
    if(mod.label) chips+=chip(Math.max((mx+W+tx)/2, mx+W+40), 104, mod.label, col);
    w=Math.max(w, mx+W+X0);
  }
  var pid='mpdots'+n;
  el.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" aria-label="patch hookup diagram">'+
    '<defs><pattern id="'+pid+'" width="18" height="18" patternUnits="userSpaceOnUse">'+
    '<circle cx="2" cy="2" r="0.9" fill="rgba(234,226,211,0.05)"/></pattern></defs>'+
    '<rect width="'+w+'" height="'+h+'" fill="url(#'+pid+')"/>'+cabs+s+chips+'</svg>';
}

var els=document.querySelectorAll('.mini-patch');
for(var i=0;i<els.length;i++) render(els[i],i);
})();
