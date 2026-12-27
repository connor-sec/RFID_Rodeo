(function(){var goBtn=document.getElementById('id_go');if(!goBtn)return;
 function c01(s){return (s||'').replace(/[^01]/g,'');}
 function hexBits(h,L){h=(h||'').replace(/[^0-9a-fA-F]/g,'');if(!h)return null;var v=BigInt('0x'+h),b=v.toString(2);while(b.length<L)b='0'+b;return b.slice(-L).split('').map(Number);}
 function identify(){var o=document.getElementById('id_out');var bitsRaw=(document.getElementById('id_bits').value||'').trim(),bstr='';var hexRaw=(document.getElementById('id_hex').value||'').trim();var lenRaw=(document.getElementById('id_len').value||'').trim();
  function report(bits){var L=bits.length,res=[];F.forEach(function(f){var st=specType(f);if(!st||st.csn||st.c1000||!st.fields)return;if(st.total!==L)return;var d=decode(st,bits);var pp=d.__p||[],fx=d.__fixed||[],cx=d.__computed||[];var tags=[];if(pp.length)tags.push(pp.every(Boolean)?'parity OK':'parity FAIL');if(fx.length)tags.push(fx.every(Boolean)?'fixed bits OK':'fixed bits FAIL');if(cx.length)tags.push(cx.every(Boolean)?'XOR OK':'XOR FAIL');var n=pp.length+fx.length+cx.length;var allok=n?pp.concat(fx,cx).every(Boolean):null;res.push({f:f,fields:st.fields.map(function(fd){return lbl(fd.name)+' '+d[fd.name];}),tag:tags.length?tags.join(', '):'no parity',ok:allok});});res.sort(function(a,b){var av=(a.ok===true)?2:(a.ok===null?1:0),bv=(b.ok===true)?2:(b.ok===null?1:0);return bv-av;});var lines=[L+'-bit frame'];if(!res.length)lines.push('No format with a computed layout matches this length.');else{lines[0]+=' \u2014 '+res.length+' candidate'+(res.length>1?'s':'')+' (parity-valid first):';res.forEach(function(r){lines.push('\n'+r.f.n+'  ['+r.tag+']\n  '+r.fields.join(', '));});}return lines.join('\n');}
  if(bitsRaw&&hexRaw){o.textContent='Both Bits and Hex are filled in. Clear one of them.';return;}
  if(bitsRaw){var vb=vBin(bitsRaw);if(!vb.ok){o.textContent='Bits: '+vb.e+'. For hex, use the Hex field.';return;}bstr=vb.v;o.textContent=report(bstr.split('').map(Number));return;}
  if(!hexRaw){o.textContent='Paste Wiegand bits (0/1), or hex. Add a bit length when the hex could be more than one width.';return;}
  var cleaned=hexRaw.replace(/^0[xX]/,'').replace(/[\s:_-]/g,'');
  if(!/^[0-9a-fA-F]+$/.test(cleaned)){o.textContent='Hex input: enter hex digits 0-9 A-F only.';return;}
  var value=BigInt('0x'+cleaned);
  if(lenRaw){if(!/^[0-9]+$/.test(lenRaw)){o.textContent='Bit length: enter digits 0-9 only.';return;}var lenv=parseInt(lenRaw,10);if(!(lenv>0)||lenv>256){o.textContent='Bit length must be from 1 to 256.';return;}if(!fitsBits(value,lenv)){o.textContent='Hex value does not fit in '+lenv+' bits. It was not truncated.';return;}o.textContent=report(hexBits(cleaned,lenv));return;}
  var minL=value===0n?1:value.toString(2).length, maxL=cleaned.length*4, widths={};
  F.forEach(function(f){var st=specType(f);if(!st||st.csn||st.c1000||!st.fields)return;if(st.total>=minL&&st.total<=maxL)widths[st.total]=1;});
  var ws=Object.keys(widths).map(Number).sort(function(a,b){return a-b;});
  if(!ws.length){o.textContent='No bit length given. '+cleaned.toUpperCase()+' spans '+minL+'\u2013'+maxL+' bits, and no computed format falls in that range. Enter a bit length.';return;}
  var chunks=['No bit length given. '+cleaned.toUpperCase()+' can be '+minL+'\u2013'+maxL+' bits (from its highest 1 bit through the hex width). Each matching width is tried separately:'];
  ws.forEach(function(w){chunks.push('\n'+report(hexBits(cleaned,w)));});
  o.textContent=chunks.join('\n');}
 goBtn.addEventListener('click',identify);})();
