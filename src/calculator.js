var secWrap=document.getElementById('sections'), toc=document.getElementById('toc');
function sid(i){return 'f'+i;}

/* render a bit grid from layout segments */
function renderGrid(lay,total){
 if(!lay)return '<span style="color:#8a93a8;font-size:12px">Layout not documented.</span>';
 var pos=0, cells='';
 lay.forEach(function(seg){var label=seg[0],len=seg[1];for(var k=0;k<len;k++){pos++;var c=COL[label]||'#95a5a6';var t=(label==='E'||label==='O'||label==='E2'||label==='O2')?label:(pos);cells+='<td style="background:'+c+'" title="'+lbl(label)+'">'+t+'</td>';}});
 return '<table><tr>'+cells+'</tr></table>';
}
function badgeTip(s){return {verified:'Field layout and parity verified against the Proxmark3 (Iceman) reference implementation.',documented:'Published layout. Parity, where present, uses the standard leading-even / trailing-odd convention. Some of these are also checked against Proxmark frames; the format note says so where that applies.',approximate:'Inferred layout or a non-standard parity scheme that is not computed. Treat output with caution.',reference:'Shown for reference only; not computed here.'}[s]||'';}
function statusBadge(f){var s=f.status||'documented';var t={verified:'Verified',documented:'Documented',approximate:'Approximate',reference:'Reference'}[s]||s;return '<span class="vb '+s+'" title="'+badgeTip(s)+'">'+t+'</span>';}
function compoText(f){
 var st=specType(f);
 if(st&&st.csn)return 'Raw '+st.csn+'-bit card serial number (CSN). No facility code or parity.';
 if(st&&st.c1000)return '12-bit facility code, 20-bit card number, HID reference parity masks.';
 if(!st)return (f.note?(f.note+' '):'')+'Proprietary / multi-field layout \u2014 shown as a bit map for reference; not computed here.';
 var parts=st.fields.map(function(fd){return (fd.bcd?(fd.len/4)+'-digit BCD ':fd.len+'-bit ')+lbl(fd.name).toLowerCase();});
 var np=st.parities.length; if(np)parts.push(np+' parity bit'+(np>1?'s':'')+(f.status==='verified'?' (per the Proxmark reference)':' (standard convention)'));
 var tail=st.extraParity?' Parity bits are present but use a non-standard scheme — shown but not verified here.':'';
 return parts.join(', ')+'. Total frame '+st.total+' bits.'+tail+(f.note?(' '+f.note):'');
}

/* legend */
var legendItems=[['site','Site/Facility'],['card','Card No.'],['issue','Issue'],['oem','OEM'],['E','Even parity'],['E2','Even parity 2'],['O','Odd parity'],['O2','Odd parity 2'],['one','Fixed'],['csn','CSN'],['co','Company ID'],['xor','XOR'],['exp','Expiration'],['status','Status'],['?','Undocumented']];
document.getElementById('legend').innerHTML=legendItems.map(function(x){return '<span><i style="background:'+COL[x[0]]+'"></i>'+x[1]+'</span>';}).join('');
var _l2=document.getElementById('legend2');if(_l2)_l2.innerHTML='<span class="lgh">Colour key</span>'+document.getElementById('legend').innerHTML;

/* build sections + toc (assemble strings once, then assign) */
var tocHtml='<div class="hdr">Formats</div>', secHtml='';
function calcBtns(i){return '<button data-i="'+i+'" class="go">Convert</button> <button data-out="'+sid(i)+'_out" class="copy" type="button">Copy</button>';}
F.forEach(function(f,i){
 tocHtml+='<a href="#'+sid(i)+'" data-i="'+i+'" data-name="'+((f.b+' '+f.n).toLowerCase().replace(/"/g,''))+'">('+f.b+') '+f.n+'</a>';
 var st=specType(f), body='';
 var gridHtml='<div class="layout">'+renderGrid(f.lay,f.b)+'</div>';
 if(st&&st.csn){body='<div class="calc"><div class="fld"><label>CSN (hex)</label><input id="'+sid(i)+'_hex"></div><br>'+calcBtns(i)+'<div class="out" id="'+sid(i)+'_out">&nbsp;</div></div>';}
 else if(st&&st.c1000){body='<div class="calc"><div class="fld"><label>Facility / Site Code</label><input id="'+sid(i)+'_fc"></div><div class="fld"><label>Card Number</label><input id="'+sid(i)+'_cn"></div><div class="fld"><label>or Raw Hex</label><input id="'+sid(i)+'_hex"></div><br>'+calcBtns(i)+'<div class="out" id="'+sid(i)+'_out">&nbsp;</div></div>';}
 else if(st){var fl='';st.fields.forEach(function(fd){fl+='<div class="fld"><label>'+lbl(fd.name)+'</label><input id="'+sid(i)+'_'+fd.name+'"></div>';});fl+='<div class="fld"><label>or Raw Hex</label><input id="'+sid(i)+'_hex"></div>';body='<div class="calc">'+fl+'<br>'+calcBtns(i)+'<div class="out" id="'+sid(i)+'_out">&nbsp;</div></div>';}
 else{body='<div class="na">This format is shown as a bit-layout map for reference. Its exact encode/decode logic is not publicly documented, so it is not computed here.</div>';}
 secHtml+='<section class="fmt" id="'+sid(i)+'"><h2>'+f.n+statusBadge(f)+'</h2><div class="bits">'+f.b+'-bit format</div><div class="compo">'+compoText(f)+'</div>'+gridHtml+detailTbl(f)+body+'</section>';
});
secWrap.innerHTML=secHtml;
toc.innerHTML=tocHtml;
var tf=document.getElementById('tocfilter');
if(tf)tf.addEventListener('input',function(){var qq=tf.value.toLowerCase();Array.prototype.forEach.call(toc.querySelectorAll('a'),function(a){a.style.display=(a.getAttribute('data-name')||'').indexOf(qq)>=0?'':'none';});});

function vDec(s){s=(s||'').trim();if(s==='')return{ok:true,v:'0'};if(!/^[0-9]+$/.test(s))return{ok:false,e:'enter digits 0-9 only'};return{ok:true,v:s};}
function vHex(s){s=(s||'').replace(/^0[xX]/,'').replace(/[\s:_-]/g,'');if(s==='')return{ok:false,e:'enter hex digits'};if(!/^[0-9a-fA-F]+$/.test(s))return{ok:false,e:'enter hex digits 0-9 A-F only'};return{ok:true,v:s};}
function vBin(s){s=(s||'').replace(/[\s_]/g,'');if(s==='')return{ok:false,e:'enter binary bits'};if(!/^[01]+$/.test(s))return{ok:false,e:'enter bits 0 and 1 only'};return{ok:true,v:s};}
function run(i){
 var f=F[i], st=specType(f), o=document.getElementById(sid(i)+'_out'); var he=document.getElementById(sid(i)+'_hex'); var hexRaw=he?he.value.trim():'';
 try{
 if(st&&st.csn){if(!hexRaw){o.textContent='Enter a CSN in hex.';return;}var vh=vHex(hexRaw);if(!vh.ok){o.textContent='Hex input: '+vh.e+'.';return;}if(!fitsBits(BigInt('0x'+vh.v),st.csn)){o.textContent='Hex input does not fit in '+st.csn+' bits. It was not truncated.';return;}var b=hexToBits(vh.v,st.csn);o.textContent='CSN hex: '+bitsToBig(b).toString(16).toUpperCase()+'\nDecimal: '+bitsToBig(b).toString();return;}
 if(st&&st.c1000){if(hexRaw){var vh=vHex(hexRaw);if(!vh.ok){o.textContent='Hex input: '+vh.e+'.';return;}if(!fitsBits(BigInt('0x'+vh.v),35)){o.textContent='Hex input does not fit in 35 bits. It was not truncated.';return;}var b=hexToBits(vh.v,35);o.textContent='Facility / Site Code: '+bitsToBig(b.slice(1,13))+'\nCard Number: '+bitsToBig(b.slice(13,33));return;}var fcv=vDec(document.getElementById(sid(i)+'_fc').value),cnv=vDec(document.getElementById(sid(i)+'_cn').value);if(!fcv.ok){o.textContent='Facility / Site Code: '+fcv.e+'.';return;}if(!cnv.ok){o.textContent='Card Number: '+cnv.e+'.';return;}if(!fitsBits(fcv.v,12)){o.textContent='Facility / Site Code exceeds 12-bit max (4095). No frame was emitted.';return;}if(!fitsBits(cnv.v,20)){o.textContent='Card Number exceeds 20-bit max (1048575). No frame was emitted.';return;}var e=encC1000(+fcv.v||0,+cnv.v||0);o.textContent='Hex: '+bitsToBig(e).toString(16).toUpperCase()+'\nBinary: '+e.join('');return;}
 if(!st)return;
 if(hexRaw){var vh=vHex(hexRaw);if(!vh.ok){o.textContent='Hex input: '+vh.e+'.';return;}if(!fitsBits(BigInt('0x'+vh.v),st.total)){o.textContent='Hex input does not fit in '+st.total+' bits. It was not truncated.';return;}var b=hexToBits(vh.v,st.total),d=decode(st,b);var lines=st.fields.map(function(fd){return lbl(fd.name)+': '+d[fd.name];});var pl=(d.__p||[]).map(function(x,k){return 'Parity '+(k+1)+' '+(x?'<span class=ok>PASS</span>':'<span class=bad>FAIL</span>');});if(d.__fixed&&d.__fixed.length)pl.push('Fixed bits '+(d.__fixed.every(Boolean)?'<span class=ok>PASS</span>':'<span class=bad>FAIL</span>'));if(d.__computed&&d.__computed.length)pl.push('XOR '+(d.__computed.every(Boolean)?'<span class=ok>PASS</span>':'<span class=bad>FAIL</span>'));if(st.extraParity)pl.push('(non-standard parity — not verified)');o.innerHTML=lines.concat(pl).join('\n')+'\nBinary: '+b.join('');return;}
 var vals={},bad=null;st.fields.forEach(function(fd){var el=document.getElementById(sid(i)+'_'+fd.name);var vv=vDec(el?el.value:'');if(!vv.ok){if(!bad)bad=lbl(fd.name)+': '+vv.e+'.';return;}if(!fitsField(fd,vv.v)){if(!bad)bad=tooBig(fd);return;}vals[fd.name]=vv.v;});
 if(bad){o.textContent=bad;return;}
 var adj=constrainVals(f,vals);if(adj.error){o.textContent=adj.error;return;}
 var enc=encode(st,adj.vals);var pnote=st.extraParity?'\n(parity bits left 0 — scheme not documented)':'';var nnote=adj.notes.length?('\n'+adj.notes.join('\n')):'';o.textContent='Hex: '+hexOf(enc)+'\nBinary: '+enc.join('')+'\nDecimal: '+bitsToBig(enc).toString()+pnote+nnote;
 }catch(err){o.textContent='Error: '+(err&&err.message?err.message:err);}
}
/* Copy, and say what happened. Some browsers have no clipboard API for a local file, so fall back to a selection. */
function copyText(s,btn){function done(ok){btn.textContent=ok?'Copied':'Copy failed';setTimeout(function(){btn.textContent='Copy';},1200);}
 function old(){var a=document.createElement('textarea');a.value=s;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();var ok=false;try{ok=document.execCommand('copy');}catch(e){}a.remove();done(ok);}
 if(navigator.clipboard)navigator.clipboard.writeText(s).then(function(){done(true);},old);else old();}
document.addEventListener('click',function(ev){var t=ev.target;if(!t.classList)return;
 if(t.classList.contains('go'))run(+t.getAttribute('data-i'));
 else if(t.classList.contains('copy')){var el=document.getElementById(t.getAttribute('data-out'));if(el)copyText(el.innerText||el.textContent||'',t);}
});

/* Enter runs the calculator or tool that the field belongs to. */
document.addEventListener('keydown',function(ev){var t=ev.target;if(ev.key!=='Enter'||!t||t.tagName!=='INPUT')return;var c=t.closest('.calc'),b=c?c.querySelector('button.go'):/^id_/.test(t.id)?document.getElementById('id_go'):/^fpx_full/.test(t.id)?document.getElementById('fpx_strip'):/^fpx_(fld_|pay)/.test(t.id)?document.getElementById('fpx_add'):null;if(b){ev.preventDefault();b.click();}});

/* comparison tool */
var selA=document.getElementById('cmpA'), selB=document.getElementById('cmpB');
var optsHtml=F.map(function(f,i){return '<option value="'+i+'">('+f.b+') '+f.n+'</option>';}).join('');
selA.innerHTML=optsHtml; selB.innerHTML=optsHtml;
function defIdx(name){return F.findIndex(function(f){return f.n===name;});}
selA.value=defIdx('Standard 26bit - (H10301)');
var _oth=[];for(var _i=0;_i<F.length;_i++)if(_i!==+selA.value)_oth.push(_i);
selB.value=_oth[Math.floor(Math.random()*_oth.length)];
function drawCompare(){
 var a=F[+selA.value], b=F[+selB.value];
 function rowFor(f){return '<div class="cmprow"><div class="nm">('+f.b+') '+f.n+'</div><div class="layout">'+renderGrid(f.lay,f.b)+'</div>'+detailTbl(f)+'</div>';}
 document.getElementById('cmpgrid').innerHTML=rowFor(a)+rowFor(b);
}
selA.onchange=drawCompare; selB.onchange=drawCompare; drawCompare();

/* scroll-spy */
var links=Array.from(toc.querySelectorAll('a'));
if(typeof IntersectionObserver==='function'){var obs=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){var id=e.target.id;links.forEach(function(a){a.classList.toggle('active',a.getAttribute('href')==='#'+id);});}});},{rootMargin:'-8% 0px -85% 0px'});
F.forEach(function(f,i){obs.observe(document.getElementById(sid(i)));});}
