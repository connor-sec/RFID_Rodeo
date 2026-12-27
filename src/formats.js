/* Turns FORMATS (src/formats.json) into F, the list the rest of the page uses. */
/* "1-3,7" -> [1,2,3,7] */
function bitList(s){var o=[];s.split(',').forEach(function(p){var r=p.split('-').map(Number);for(var i=r[0];i<=r[r.length-1];i++)o.push(i);});return o;}
/* Layout of a format whose field bits are scattered over the frame. */
function ownersLay(total, groups){var own=new Array(total).fill('?');groups.forEach(function(g){g.bits.forEach(function(i){own[i]=g.name;});});var lay=[],cur=null,n=0;for(var i=0;i<total;i++){if(own[i]===cur)n++;else{if(cur)lay.push([cur,n]);cur=own[i];n=1;}}if(cur)lay.push([cur,n]);return lay;}
/* normalize spec: string codes -> handled specially */
function specType(f){ if(f.spec==='csn32')return {csn:32}; if(f.spec==='csn56')return {csn:56}; if(f.spec==='csn64')return {csn:64}; if(f.spec==='csn80')return {csn:80}; if(f.spec==='c1000')return {c1000:true}; return f.spec; }

/* Derive the calculator spec straight from the drawn layout so the bit grid and
   the calculator can never disagree. Field + parity-bit POSITIONS come from lay[].
   Parity is only *computed* for the standard single leading-even / trailing-odd
   Wiegand case; other parity structures are shown and field-decoded but their
   parity is left unverified (extraParity). */
var FLDSET={fc:1,cn:1,site:1,card:1,oem:1,issue:1,one:1,xor:1,co:1,csn:1,exp:1,status:1};
function isPar(l){return l==='E'||l==='O'||l==='E2'||l==='O2';}
function specFromLay(lay){
 if(!lay)return null;
 var pos=0,fields=[],evens=[],odds=[];
 lay.forEach(function(seg){var l=seg[0],len=seg[1];
  for(var k=0;k<len;k++){var q=pos+k;if(l==='E'||l==='E2')evens.push(q);else if(l==='O'||l==='O2')odds.push(q);}
  if(!isPar(l)&&l!=='?'&&FLDSET[l])fields.push({name:l,start:pos,len:len});
  pos+=len;});
 var total=pos,parities=[],parityKnown=false;
 if(evens.length===1&&odds.length===1){
  var eP=evens[0],oP=odds[0],dStart=Math.min(eP,oP)+1,dEnd=Math.max(eP,oP),mid=dStart+Math.floor((dEnd-dStart)/2);
  parities=[{pos:eP,type:'even',from:dStart,to:mid},{pos:oP,type:'odd',from:mid,to:dEnd}];parityKnown=true;
 }
 return {total:total,fields:fields,parities:parities,parityKnown:parityKnown,extraParity:(evens.length+odds.length)>0&&!parityKnown};
}

var F=FORMATS.map(function(d){
 var f={b:d.bits,n:d.name,status:d.status,spec:null,lay:d.layout||null,table:d.table};
 if(d.note)f.note=d.note;
 if(d.csn)f.spec='csn'+d.csn;
 else if(d.fields){
  f.spec={total:d.bits,fields:d.fields,fixed:d.fixed||[],computed:d.computed||[],parityKnown:d.status==='verified',extraParity:false,
   parities:(d.parity||[]).map(function(p){return {pos:p.bit,type:p.type,cover:bitList(p.cover)};})};
  if(!f.lay)f.lay=ownersLay(d.bits,d.fields);
 }else if(f.lay)f.spec=specFromLay(f.lay);
 return f;
});
F.sort(function(a,b){return a.b-b.b;});
/* Proxmark's name for a format, used in clone commands. */
var PM3={};
FORMATS.forEach(function(d){if(d.proxmark)PM3[d.name]=d.proxmark;});

/* Bit table of a reference format. A cell run "2:1-14" puts 1 to 14 in the cells from bit 2 on; "1:*" marks a parity bit. */
function refTable(f){
 var head='',i;for(i=1;i<=f.b;i++)head+='<th>'+i+'</th>';
 var rows=f.table.map(function(r){
  var c=new Array(f.b).fill('<td class="e"></td>');
  r.cells.split(' ').forEach(function(run){
   var at=run.split(':'),pos=+at[0]-1;
   if(at[1]==='*'){c[pos]='<td class="p">*</td>';return;}
   var ends=at[1].split('-').map(Number),a=ends[0],b=ends[ends.length-1],step=b<a?-1:1;
   for(var k=0;k<=Math.abs(b-a);k++)c[pos+k]='<td>'+(a+k*step)+'</td>';
  });
  return '<tr class="sc-'+r.color+'"><th class="lbl">'+r.label+'</th>'+c.join('')+'</tr>';
 }).join('');
 return '<div class="scroll"><table class="tg"><tr><th class="lbl">Bits:</th>'+head+'</tr>'+rows+'</table></div>';
}
function detailTbl(f){
 var st=specType(f);
 if(!st){ return f.table?('<div class="detailwrap"><div class="detail-h">Bit layout table (reference)</div>'+refTable(f)+'</div>'):''; }
 if(!f.lay) return '';
 var pos=0,rows='';
 f.lay.forEach(function(seg){var label=seg[0],len=seg[1],start=pos+1,end=pos+len;pos+=len;var c=COL[label]||'#95a5a6';rows+='<tr><td class="fld" style="background:'+c+'">'+lbl(label)+'</td><td>'+(len>1?(start+'\u2013'+end):start)+'</td><td>'+len+'</td></tr>';});
 return '<div class="detailwrap"><div class="detail-h">Bit layout table (positions 1\u2013'+f.b+', generated from the verified definition)</div><table class="fldmap"><tr><th>Field</th><th>Bit(s)</th><th>Width</th></tr>'+rows+'</table></div>';
}
