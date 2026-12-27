(function(){var ov=document.getElementById('dlgOverlay'),btn=document.getElementById('dlgClose');if(!ov)return;
 function closeDlg(){ov.style.display='none';}
 function openDlg(){ov.style.display='flex';if(btn)btn.focus();}
 if(btn)btn.addEventListener('click',closeDlg);
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ov.style.display!=='none')closeDlg();});
 var sd=document.getElementById('showDisclaimer');if(sd)sd.addEventListener('click',function(e){e.preventDefault();openDlg();});
 if(btn)btn.focus();
})();
