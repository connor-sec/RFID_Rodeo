function toBits(n,w){n=BigInt(n);var o=[];for(var i=w-1;i>=0;i--)o.push(Number((n>>BigInt(i))&1n));return o;}
function bitsToBig(b){var v=0n;for(var i=0;i<b.length;i++)v=(v<<1n)|BigInt(b[i]&1);return v;}
function fitsBits(n,w){try{n=BigInt(n);}catch(e){return false;}return n>=0n&&w>=0&&n<(1n<<BigInt(w));}
function hexToBits(h,w){h=String(h).replace(/[^0-9a-fA-F]/g,'');var v=BigInt('0x'+(h||'0'));var s=v.toString(2);while(s.length<w)s='0'+s;if(s.length>w)s=s.slice(-w);return s.split('').map(Number);}
function fieldWidth(fd){return fd.bits?fd.bits.length:fd.len;}
/* Largest value a field holds, and the message when a value is too big. */
function fieldMax(fd){return fd.bcd?10n**BigInt(fd.len/4)-1n:(1n<<BigInt(fieldWidth(fd)))-1n;}
function fitsField(fd,n){try{n=BigInt(n);}catch(e){return false;}return n>=0n&&n<=fieldMax(fd);}
function tooBig(fd){return lbl(fd.name)+' exceeds '+(fd.bcd?(fd.len/4)+'-digit':fieldWidth(fd)+'-bit')+' max ('+fieldMax(fd)+'). No frame was emitted.';}
function hexOf(b){return bitsToBig(b).toString(16).toUpperCase().padStart(Math.ceil(b.length/4),'0');}
function writeField(f,fd,n){if(fd.bcd)n=BigInt('0x'+BigInt(n||0).toString());var w=fieldWidth(fd),b=toBits(n||0,w);if(fd.bits){for(var i=0;i<fd.bits.length;i++)f[fd.bits[i]]=b[i];}else{for(var i=0;i<w;i++)f[fd.start+i]=b[i];}}
function readField(frame,fd){if(fd.bits){var b=[];for(var i=0;i<fd.bits.length;i++)b.push(frame[fd.bits[i]]||0);return bitsToBig(b).toString();}var v=bitsToBig(frame.slice(fd.start,fd.start+fd.len));if(fd.bcd){var h=v.toString(16);return /^[0-9]+$/.test(h)?BigInt(h).toString():'not valid BCD (hex '+h.toUpperCase()+')';}return v.toString();}
function applyFixed(s,f){(s.fixed||[]).forEach(function(fx){var b=toBits(fx.val,fx.len);for(var i=0;i<fx.len;i++)f[fx.start+i]=b[i];});}
function applyComputed(s,f){(s.computed||[]).forEach(function(c){var x=0n;(c.xorRanges||[]).forEach(function(r){x^=bitsToBig(f.slice(r[0],r[0]+r[1]));});var b=toBits(x,c.len);for(var i=0;i<c.len;i++)f[c.start+i]=b[i];});}
/* One parity implementation for the calculator and the Flipper tool. Cover lists and from/to ranges both count. */
function parityExpect(p,f){var c=0,cov=p.cover;if(cov){for(var k=0;k<cov.length;k++){if(cov[k]!==p.pos)c+=(f[cov[k]]||0);}}else{for(var i=p.from;i<p.to;i++)if(i!==p.pos)c+=(f[i]||0);}return (p.type==='even')?(c%2===0?0:1):(c%2===0?1:0);}
function encode(s,v){var f=new Array(s.total).fill(0);(s.fields||[]).forEach(function(fd){writeField(f,fd,v[fd.name]||0);});applyFixed(s,f);applyComputed(s,f);(s.parities||[]).forEach(function(p){f[p.pos]=parityExpect(p,f);});return f;}
function decode(s,f){var o={};(s.fields||[]).forEach(function(fd){o[fd.name]=readField(f,fd);});o.__p=(s.parities||[]).map(function(p){return parityExpect(p,f)===f[p.pos];});o.__fixed=(s.fixed||[]).map(function(fx){return bitsToBig(f.slice(fx.start,fx.start+fx.len))===BigInt(fx.val);});o.__computed=(s.computed||[]).map(function(c){var x=0n;(c.xorRanges||[]).forEach(function(r){x^=bitsToBig(f.slice(r[0],r[0]+r[1]));});return bitsToBig(f.slice(c.start,c.start+c.len))===x;});return o;}
/* Proxmark constraints that are part of the format, not the bit layout. */
function constrainVals(f,vals){var v={},notes=[];Object.keys(vals||{}).forEach(function(k){v[k]=vals[k];});if(/Grinnell/.test(f.n)&&BigInt(v.fc||0)!==217n)return {error:'HID Simplex Grinnell (S12906b) only encodes facility code 217. Proxmark rejects any other facility code.'};if(/Keyscan/.test(f.n)&&BigInt(v.oem||0)===0n){v.oem='900';notes.push('OEM 0 is stored as 900 (Proxmark C15001 default).');}return {vals:v,notes:notes};}
function encC1000(fc,cn){var f=new Array(35).fill(0),a=toBits(fc,12),c=toBits(cn,20),i;for(i=0;i<12;i++)f[1+i]=a[i];for(i=0;i<20;i++)f[13+i]=c[i];function xm(p){var x=0;for(var k=0;k<p.length;k++)x^=f[p[k]];return x;}f[0]=xm([2,3,4,6,7,8,10,11,12,14,15,16,18,19,20,22,23,24,26,27,28,30,31,32,34]);f[33]=xm([1,2,3,4,6,7,8,10,11,12,14,15,16,18,19,20,22,23,24,26,27,28,30,31,32])^1;f[34]=xm([1,3,5,7,9,11,13,15,17,19,21,23,25,27,29,31,33]);return f;}
var FL={fc:'Facility / Site Number',cn:'Card Number',site:'Site Code',card:'Card Number',oem:'OEM Code',issue:'Issue Level',one:'Fixed / One',xor:'XOR Byte',co:'Company ID',csn:'CSN',E:'Even Parity',O:'Odd Parity',E2:'Even Parity 2',O2:'Odd Parity 2','?':'Undocumented'};
function lbl(n){return FL[n]||n;}
var COL={E:'#f39c12',E2:'#e0a020',O:'#e74c3c',O2:'#c0392b',site:'#3498db',fc:'#3498db',card:'#2ecc71',cn:'#2ecc71',issue:'#9b59b6',oem:'#1abc9c',one:'#7f8c8d',xor:'#d35400',co:'#2980b9',csn:'#16a085',exp:'#e67e22',status:'#34495e','?':'#c8ccd4'};
