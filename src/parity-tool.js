(function(){
 if(typeof F==='undefined')return;
 function pspec(f){return specType(f);}
 var pList=[];
 F.forEach(function(f,i){var st=pspec(f);if((st&&st.parities&&st.parities.length)||(st&&st.c1000))pList.push({f:f,i:i});});
 var sel=document.getElementById('fpx_fmt');
 sel.innerHTML=pList.map(function(x){return '<option value="'+x.i+'">('+x.f.b+') '+x.f.n+'</option>';}).join('');
 var def=pList.find(function(x){return /Standard 26bit/.test(x.f.n);});
 if(def)sel.value=def.i;
 function cur(){return F[+sel.value];}
 function val(id){var el=document.getElementById(id);return el?el.value.trim():'';}
 function fmtName(f){return '('+f.b+') '+f.n;}
 function bytesHex(big,nbits){var by=Math.ceil(nbits/8);var s=big.toString(16);while(s.length<by*2)s='0'+s;return s.toUpperCase().replace(/(..)(?=.)/g,'$1 ');}
 function binToBits(s,w){s=(s||'').replace(/[^01]/g,'');if(s.length>w)s=s.slice(-w);while(s.length<w)s='0'+s;return s.split('').map(Number);}
 function ppos(st){return st.parities.map(function(p){return p.pos;});}
 function computeParities(st,f){applyFixed(st,f);(st.parities||[]).forEach(function(p){f[p.pos]=parityExpect(p,f);});return f;}
 function fieldLines(st,bits){return st.fields.map(function(fd){return '  '+lbl(fd.name)+': '+readField(bits,fd);});}
 function renderFields(){
   var f=cur(),st=pspec(f),html='';
   if(st&&st.c1000){html='<div class="fpxrow"><label>Facility / Site Number</label><input id="fpx_fc" class="mono" spellcheck="false"></div><div class="fpxrow"><label>Card Number</label><input id="fpx_cn" class="mono" spellcheck="false"></div>';}
   else{st.fields.forEach(function(fd){html+='<div class="fpxrow"><label>'+lbl(fd.name)+'</label><input id="fpx_fld_'+fd.name+'" class="mono" spellcheck="false"></div>';});}
   document.getElementById('fpx_fields').innerHTML=html;
   var _cr2=document.getElementById('fpx_cmdrow');if(_cr2)_cr2.style.display='none';
   var _sr2=document.getElementById('fpx_savebrow');if(_sr2)_sr2.style.display='none';
 }
 sel.addEventListener('change',renderFields); renderFields();
 function wcode(n){var m=n.match(/\(([A-Za-z0-9]+)\)/);return m?m[1]:'';}
 function famTool(n){n=n.toLowerCase();if(/indala/.test(n))return 'indala';if(/awid/.test(n))return 'awid';if(/pyramid/.test(n))return 'pyramid';if(/keri/.test(n))return 'keri';if(/paradox/.test(n))return 'paradox';if(/gallagher/.test(n))return 'gallagher';if(/viking/.test(n))return 'viking';return 'hid';}
 function rawHex(b){var h=bitsToBig(b).toString(16).toUpperCase();while(h.length<Math.ceil(b.length/4))h='0'+h;return h;}
 /* lf hid clone packs at most 48 Wiegand bits (Proxmark cmdlfhid.c). Wider formats get no command. */
 var HID_CLONE_MAX=48;
 /* Would Proxmark build this exact frame from the field values? Unnamed bits and fixed rules can make it differ. */
 function sameFrame(f,fbits){var st=specType(f),d=decode(st,fbits),v={};st.fields.forEach(function(fd){v[fd.name]=d[fd.name];});if(!st.fields.every(function(fd){return /^[0-9]+$/.test(v[fd.name]);}))return false;var c=constrainVals(f,v);return !c.error&&encode(st,c.vals).join('')===fbits.join('');}
 function longNote(b){return b.length===48?'48-bit cards need a Proxmark client from 22 December 2026 or later. Older clients leave out the long-frame header, and readers ignore the card.':'';}
 function cloneCmd(f,fbits,fac,card,iss,oem){var code=PM3[f.n],raw='';if(code&&!sameFrame(f,fbits)){code='';raw='These bits do not match what Proxmark builds from the field values, so the command sends the raw frame instead.';}if(fbits.length>HID_CLONE_MAX)return {cmd:'',note:'No clone command: Proxmark lf hid clone accepts at most '+HID_CLONE_MAX+' Wiegand bits, and this format is '+fbits.length+' bits.'};if(code){var s='lf hid clone -w '+code+' --fc '+fac+' --cn '+card;if(iss&&(+iss)>0)s+=' -i '+iss;if(oem!==undefined&&oem!==''&&(+oem)>0)s+=' --oem '+(+oem);return {cmd:s,note:longNote(fbits)};}var tool=famTool(f.n);if(raw||tool==='hid'){return {cmd:'lf hid clone --bin '+fbits.join(''),note:[raw,longNote(fbits)].filter(Boolean).join(' ')};}if(f.n==='AWID RS2 34bit'){return {cmd:'lf awid clone --fmt 34 --fc '+fac+' --cn '+card,note:''};}return {cmd:'',note:'No clone command: Proxmark lf '+tool+' clone does not take a Wiegand frame for this format.'};}
 function showCmd(c,note){var i=document.getElementById('fpx_cmd');var all=[c.note,note].filter(Boolean).join(' ');if(i){i.value=c.cmd;if(i.parentNode)i.parentNode.style.display=c.cmd?'flex':'none';document.getElementById('fpx_cmdrow').style.display='';}var n=document.getElementById('fpx_cmdnote');if(n)n.textContent=all;}
 function slugify(x){return x.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');}
 var _sflip={name:'',text:''};
 /* Flipper LF RFID export: only formats whose Key type string AND Data byte layout have been
    verified against the Flipper Zero firmware (lib/lfrfid/protocols/*.c) are exportable.
    H10301: protocol name "H10301", data_size 3 -> FC(8) || CN(16), i.e. the 24 Wiegand data bits.
    Deliberately NOT mapped:
      - Indala26  : firmware stores a 4-byte scrambled structure (FC/CN bits at non-contiguous
                    positions + checksum/parity) and uses 8-bit FC / 16-bit CN, not this 12/12 frame.
      - Pyramid   : firmware supports only the 26-bit Pyramid variant (FC 8 / CN 16), not 39-bit.
      - Other HID : firmware reads and writes them as raw frames (HIDProx, HIDExt), which this page does not build.
    Non-HID formats without a protocol of their own would not load. */
 var FLIPPER_EXPORT={'Standard 26bit - (H10301)':{key:'H10301',bytes:3}};
 function showSave(f,pbits,failed){
  var r=document.getElementById('fpx_savebrow'),nm=document.getElementById('fpx_savename'),
      btn=document.getElementById('fpx_saveflip'),note=document.getElementById('fpx_savenote');
  var m=FLIPPER_EXPORT[f.n];
  if(m&&failed){
   _sflip.text='';_sflip.name='';
   if(btn)btn.style.display='none'; if(nm)nm.textContent='';
   if(note)note.textContent='Parity failed, so no .rfid file is offered. Check the frame and the selected format, then try again.';
   if(r)r.style.display='';return;
  }
  if(!m||pbits.length!==m.bytes*8){
   _sflip.text='';_sflip.name='';
   if(btn)btn.style.display='none'; if(nm)nm.textContent='';
   if(note)note.textContent='This page only writes .rfid files for H10301. Flipper has no protocol of its own for this format; for HID cards, its generic HIDProx and HIDExt types store the raw frame instead. Use the Proxmark command above.';
   if(r)r.style.display='';return;
  }
  if(btn)btn.style.display='';
  _sflip.text='Filetype: Flipper RFID key\nVersion: 1\nKey type: '+m.key+'\nData: '+bytesHex(bitsToBig(pbits),pbits.length)+'\n';
  _sflip.name=slugify(f.n)+'.rfid';
  if(nm)nm.textContent=_sflip.name;
  if(note)note.textContent='Key type and data layout verified against the Flipper Zero firmware (lfrfid protocol \u201c'+m.key+'\u201d, '+m.bytes+'-byte data).';
  if(r)r.style.display='';
 }
 var _sf=document.getElementById('fpx_saveflip');if(_sf)_sf.addEventListener('click',function(){if(!_sflip.text)return;var b=new Blob([_sflip.text],{type:'text/plain'});var u=URL.createObjectURL(b);var a=document.createElement('a');a.href=u;a.download=_sflip.name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},1000);});
 var _cc=document.getElementById('fpx_cmdcopy');if(_cc)_cc.addEventListener('click',function(){var i=document.getElementById('fpx_cmd');if(i)copyText(i.value,_cc);});

document.getElementById('fpx_add').addEventListener('click',function(){
  var o=document.getElementById('fpx_addout');
  var _cr=document.getElementById('fpx_cmdrow');if(_cr)_cr.style.display='none';
  var noteEl=document.getElementById('fpx_cmdnote');if(noteEl)noteEl.textContent='';
  try{
   var f=cur(),st=pspec(f);
   if(st&&st.c1000){
     var fcRaw=val('fpx_fc'), cnRaw=val('fpx_cn');
     if(fcRaw&&!/^[0-9]+$/.test(fcRaw)){o.textContent='Facility / Site Number: enter digits 0-9 only.';return;}
     if(cnRaw&&!/^[0-9]+$/.test(cnRaw)){o.textContent='Card Number: enter digits 0-9 only.';return;}
     var fc=fcRaw===''?0n:BigInt(fcRaw), cn=cnRaw===''?0n:BigInt(cnRaw);
     if(fc>=(1n<<12n)){o.textContent='Facility / Site Number exceeds 12-bit max (4095). No frame was emitted.';return;}
     if(cn>=(1n<<20n)){o.textContent='Card Number exceeds 20-bit max (1048575). No frame was emitted.';return;}
     var full=encC1000(Number(fc),Number(cn)),payload=full.slice(1,33);
     o.textContent='FLIPPER\n  Format: '+fmtName(f)+'\n  Facility / Site Number: '+fc+'\n  Card Number: '+cn+'\n  Payload hex: '+bytesHex(bitsToBig(payload),payload.length)+'\n  Payload bin: '+payload.join('')+'\nPROXMARK  (with checksum, '+full.length+' bits)\n  Facility / Site Number: '+fc+'\n  Card Number: '+cn+'\n  Raw hex: '+bytesHex(bitsToBig(full),full.length)+'\n  Binary: '+full.join('');
     showCmd(cloneCmd(f,full,String(fc),String(cn),0,0));
     return;
   }
   var payLen=st.total-(st.parities?st.parities.length:0), pbits=null, notes=[];
   var payb=val('fpx_paybin'), pay=val('fpx_pay');
   if(payb){
     var vb=vBin(payb);if(!vb.ok){o.textContent='Payload binary: '+vb.e+'.';return;}
     if(vb.v.length!==payLen){o.textContent='Payload binary is '+vb.v.length+' bits; this format\'s data payload is '+payLen+' bits. It was not '+(vb.v.length>payLen?'truncated':'padded')+'.';return;}
     pbits=binToBits(vb.v,payLen);
   }else if(pay){
     var vh=vHex(pay);if(!vh.ok){o.textContent='Payload hex: '+vh.e+'.';return;}
     if(!fitsBits(BigInt('0x'+vh.v),payLen)){o.textContent='Payload hex does not fit in '+payLen+' data bits. It was not truncated.';return;}
     pbits=hexToBits(vh.v,payLen);
   }else{
     var vals={},any=false,bad=null;
     st.fields.forEach(function(fd){
       var raw=val('fpx_fld_'+fd.name);
       if(raw!=='')any=true;
       if(raw===''){vals[fd.name]='0';return;}
       if(!/^[0-9]+$/.test(raw)){if(!bad)bad=lbl(fd.name)+': enter digits 0-9 only.';return;}
       if(!fitsField(fd,raw)){if(!bad)bad=tooBig(fd);return;}
       vals[fd.name]=raw;
     });
     if(bad){o.textContent=bad;return;}
     if(!any){o.textContent='Enter field values, a payload hex, or a payload binary.';return;}
     var adj=constrainVals(f,vals);
     if(adj.error){o.textContent=adj.error;return;}
     notes=adj.notes;vals=adj.vals;
     var enc=encode(st,vals),pp0=ppos(st);pbits=[];
     for(var j=0;j<st.total;j++)if(pp0.indexOf(j)<0)pbits.push(enc[j]);
   }
   var pp=ppos(st),fbits=new Array(st.total).fill(0),pi=0;
   for(var i=0;i<st.total;i++){if(pp.indexOf(i)<0)fbits[i]=pbits[pi++]||0;}
   var badFix=(st.fixed||[]).filter(function(fx){return bitsToBig(fbits.slice(fx.start,fx.start+fx.len))!==BigInt(fx.val);})[0];
   if(badFix){o.textContent='The fixed bits of this format are wrong in the payload: frame '+(badFix.len>1?'bits '+(badFix.start+1)+'\u2013'+(badFix.start+badFix.len):'bit '+(badFix.start+1))+' must be '+toBits(badFix.val,badFix.len).join('')+'. No frame was emitted.';return;}
   computeParities(st,fbits);
   var _d=decode(st,fbits);
   var extra=notes.length?('\n  Note: '+notes.join(' ')):'';
   o.textContent='FLIPPER\n  Format: '+fmtName(f)+'\n'+fieldLines(st,fbits).join('\n')+'\n  Payload hex: '+bytesHex(bitsToBig(pbits),payLen)+'\n  Payload bin: '+pbits.join('')+'\nPROXMARK  (with parity, '+st.total+' bits)\n'+fieldLines(st,fbits).join('\n')+'\n  Raw hex: '+bytesHex(bitsToBig(fbits),st.total)+'\n  Wiegand binary: '+fbits.join('')+extra;
   showCmd(cloneCmd(f,fbits,String(_d.fc||_d.site||_d.co||'0'),String(_d.cn||_d.card||_d.csn||'0'),_d.issue,_d.oem), notes.join(' '));
  }catch(err){o.textContent='Error: '+(err&&err.message?err.message:err);}
 });

 document.getElementById('fpx_strip').addEventListener('click',function(){
   var o=document.getElementById('fpx_stripout');
   var _sr=document.getElementById('fpx_savebrow');if(_sr)_sr.style.display='none';
   try{
   var f=cur(),st=pspec(f);
   var hx=val('fpx_full'), fb=val('fpx_fullbin');
   if(!hx&&!fb){o.textContent='Enter the full frame as hex or Wiegand binary (with parity).';return;}
   var total=(st&&st.c1000)?35:st.total;
   var bits;
   if(fb){var vb=vBin(fb);if(!vb.ok){o.textContent='Full frame binary: '+vb.e+'.';return;}if(vb.v.length!==total){o.textContent='Full frame binary is '+vb.v.length+' bits; this format is '+total+' bits. It was not '+(vb.v.length>total?'truncated':'padded')+'.';return;}bits=binToBits(vb.v,total);}
   else{var vh=vHex(hx);if(!vh.ok){o.textContent='Full frame hex: '+vh.e+'.';return;}if(!fitsBits(BigInt('0x'+vh.v),total)){o.textContent='Full frame hex does not fit in '+total+' bits. It was not truncated.';return;}bits=hexToBits(vh.v,total);}
   if(st&&st.c1000){
     var fc=bitsToBig(bits.slice(1,13)),cn=bitsToBig(bits.slice(13,33)),pl=bits.slice(1,33);
     o.textContent='PROXMARK  (input, 35 bits)\n  Facility / Site Number: '+fc+'\n  Card Number: '+cn+'\n  Wiegand binary: '+bits.join('')+'\nFLIPPER\n  Format: '+fmtName(f)+'\n  Facility / Site Number: '+fc+'\n  Card Number: '+cn+'\n  Payload hex: '+bytesHex(bitsToBig(pl),32)+'\n  Payload bin: '+pl.join('')+'\n  (Corporate 1000 uses an XOR checksum, not simple parity.)';
     showSave(f,pl);
     return;
   }
   var pp=ppos(st),payload=[];
   for(var i=0;i<st.total;i++)if(pp.indexOf(i)<0)payload.push(bits[i]);
   var checks=st.parities.map(function(p){return parityExpect(p,bits)===bits[p.pos];});
   var fixOk=decode(st,bits).__fixed.every(Boolean);
   var payLen=st.total-st.parities.length;
   var pchk=checks.map(function(x,k){return 'P'+(k+1)+' '+(x?'<span class=ok>OK</span>':'<span class=bad>FAIL</span>');}).join(', ')+((st.fixed||[]).length?'\n  Fixed bits: '+(fixOk?'<span class=ok>OK</span>':'<span class=bad>FAIL</span>'):'');
   o.innerHTML='PROXMARK  (input, '+st.total+' bits)\n'+fieldLines(st,bits).join('\n')+'\n  Wiegand binary: '+bits.join('')+'\n  Parity: '+pchk+'\nFLIPPER\n  Format: '+fmtName(f)+'\n'+fieldLines(st,bits).join('\n')+'\n  Payload hex: '+bytesHex(bitsToBig(payload),payLen)+'\n  Payload bin: '+payload.join('');
   showSave(f,payload,!checks.every(Boolean)||!fixOk);
   }catch(err){o.textContent='Error: '+(err&&err.message?err.message:err);}
 });
})();
