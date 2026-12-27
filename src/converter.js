(function(){
 var MODHEX="cbdefghijklnrtuv";
 var hx=document.getElementById('cv_hex'),de=document.getElementById('cv_dec'),
     bi=document.getElementById('cv_bin'),as=document.getElementById('cv_ascii'),
     mo=document.getElementById('cv_mod'),pd=document.getElementById('cv_pad');
 function clearOut(src){
   if(src!=='hex')hx.value='';if(src!=='dec')de.value='';if(src!=='bin')bi.value='';
   as.value='';mo.value='';
 }
 function update(big,src,digits){
   if(big===null){clearOut(src);return;}
   var pad=pd.checked;
   var hex=big.toString(16);
   if(pad){hex=hex.padStart(digits||0,'0');if(hex.length%2)hex='0'+hex;}
   var evenHex=(hex.length%2)?('0'+hex):hex;
   var dec=big.toString(10);
   var bin=big.toString(2);
   if(pad)bin=bin.padStart(evenHex.length*4,'0');
   var ascii='';
   for(var i=0;i<evenHex.length;i+=2){var c=parseInt(evenHex.substr(i,2),16);ascii+=(c>=32&&c<=126)?String.fromCharCode(c):'.';}
   var mhex='';for(var j=0;j<evenHex.length;j++)mhex+=MODHEX[parseInt(evenHex[j],16)];
   if(src!=='hex')hx.value=hex.toUpperCase();
   if(src!=='dec')de.value=dec;
   if(src!=='bin')bi.value=bin;
   as.value=ascii;mo.value=mhex;
 }
 function fromHex(){if(hx.value.trim()===''){hx.classList.remove('invalid');update(null,'hex');return;}var r=vHex(hx.value);if(!r.ok){hx.classList.add('invalid');update(null,'hex');return;}hx.classList.remove('invalid');update(BigInt('0x'+r.v),'hex',r.v.length);}
 function fromDec(){if(de.value.trim()===''){de.classList.remove('invalid');update(null,'dec');return;}if(!/^[0-9]+$/.test(de.value.trim())){de.classList.add('invalid');update(null,'dec');return;}de.classList.remove('invalid');update(BigInt(de.value.trim()),'dec');}
 function fromBin(){if(bi.value.replace(/\s/g,'')===''){bi.classList.remove('invalid');update(null,'bin');return;}var r=vBin(bi.value);if(!r.ok){bi.classList.add('invalid');update(null,'bin');return;}bi.classList.remove('invalid');update(BigInt('0b'+r.v),'bin',Math.ceil(r.v.length/4));}
 hx.addEventListener('input',fromHex);
 de.addEventListener('input',fromDec);
 bi.addEventListener('input',fromBin);
 pd.addEventListener('change',function(){var s=hx.value.replace(/[^0-9a-fA-F]/g,'');update(s?BigInt('0x'+s):null,'',s.length);});
})();
