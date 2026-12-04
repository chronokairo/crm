// Diagnóstico em tela para a casca nativa iOS (origem crm:// e outros
// esquemas não http/https). Inerte na web. Roda antes dos chunks do app para
// capturar console, erros e fetch desde o boot.
//
// Canais de saída (redundantes, o primeiro que funciona basta):
// 1. Box fixo no rodapé da tela (visível em screenshots);
// 2. localStorage (`__diaglog`) — sobrevive a restarts e valida a mesma
//    primitiva usada pela persistência de sessão da casca nativa;
// 3. Beacons `crm://app/__diag/...` — cada request vira uma linha
//    `payload: 404 ...` no log da casca (crm-diagnostics.log), legível pelo
//    bridge mesmo sem acesso à tela.
export const NATIVE_DIAG_SCRIPT = `(function(){try{
if(typeof window==='undefined')return;
var proto=window.location.protocol;
if(proto==='http:'||proto==='https:')return;
var box=null,btn=null,beacons=0,LOGKEY='__diaglog';
function ts(){var d=new Date();return d.toTimeString().slice(0,8)+'.'+('00'+d.getMilliseconds()).slice(-3);}
function beacon(m){try{
if(beacons>80)return;beacons++;
var img=new Image();img.src='crm://app/__diag/'+beacons+'-'+encodeURIComponent(String(m).replace(/\\s+/g,' ').slice(0,90));
}catch(e){}}
function important(m){try{
m=String(m);
if(m.indexOf('c.log')===0||m.indexOf('c.warn')===0)return m.indexOf('DIAG')>=0;
if(m.indexOf('fetch ')===0)return m.indexOf('ERR')>=0;
return true;
}catch(e){return false;}}
function persist(m){try{
var prev='';try{prev=localStorage.getItem(LOGKEY)||'';}catch(e){}
localStorage.setItem(LOGKEY,(prev+'\\n'+ts()+' '+m).slice(-1500));
}catch(e){}}
var buf=[];
function mkbox(){try{
if(box)return;
box=document.createElement('div');box.style.cssText='position:fixed;left:0;right:0;bottom:0;max-height:40vh;overflow-y:auto;z-index:2147483647;background:rgba(0,0,0,.88);color:#7c7;font:10px/1.4 monospace;padding:6px 8px;white-space:pre-wrap;word-break:break-all;';
(document.body||document.documentElement).appendChild(box);
btn=document.createElement('div');btn.textContent='diag';btn.style.cssText='position:fixed;right:6px;bottom:6px;z-index:2147483647;background:#000;color:#7c7;font:10px monospace;padding:3px 7px;border:1px solid #7c7;border-radius:4px;cursor:pointer;opacity:.85;';
btn.onclick=function(){if(box.style.display==='none'){box.style.display='block';}else{box.style.display='none';}};
(document.body||document.documentElement).appendChild(btn);
for(var bi=0;bi<buf.length;bi++){var br=document.createElement('div');br.textContent=buf[bi];box.appendChild(br);}
buf=[];}catch(e){}}
function line(m){persist(m);if(important(m))beacon(m);
if(!box){var bm=ts()+' '+m;buf.push(bm);if(buf.length>250)buf.shift();return;}
try{
var r=document.createElement('div');r.textContent=ts()+' '+m;box.appendChild(r);
if(box.childNodes.length>250)box.removeChild(box.firstChild);
box.scrollTop=box.scrollHeight;}catch(e){}}
window.__diag=line;
try{var pl=localStorage.getItem(LOGKEY)||'';var pls=pl.split('\\n');var last='';
for(var pi=pls.length-1;pi>=0;pi--){if(pls[pi]){last=pls[pi];break;}}
beacon('prev '+(last?last.slice(0,80):'none'));}catch(e){}
line('diag '+location.href+' secure='+window.isSecureContext);
try{localStorage.setItem('__d','1');var ls=localStorage.getItem('__d')==='1';localStorage.removeItem('__d');}catch(e){var ls=false;}
line('localStorage='+ls);
try{document.cookie='__d=1;path=/';var ck=document.cookie.indexOf('__d=1')>=0;}catch(e){var ck=false;}
line('cookie='+ck+' locks='+(typeof navigator.locks!=='undefined'));
try{var t0=Date.now();var req=indexedDB.open('__diag',1);var done=false;
req.onsuccess=function(){if(!done){done=true;line('indexedDB=open '+(Date.now()-t0)+'ms');}try{req.result.close();}catch(e){}};
req.onerror=function(){if(!done){done=true;line('indexedDB=error');}};
req.onblocked=function(){if(!done){done=true;line('indexedDB=blocked');}};
setTimeout(function(){if(!done){done=true;line('indexedDB=timeout '+(Date.now()-t0)+'ms');}},2000);
}catch(e){line('indexedDB=exception');}
['log','warn','error'].forEach(function(m){var o=console[m];console[m]=function(){var a=Array.prototype.slice.call(arguments);try{line('c.'+m+' '+a.map(function(x){try{return typeof x==='object'?JSON.stringify(x):String(x);}catch(e){return '[obj]';}}).join(' ').slice(0,400));}catch(e){}try{o.apply(console,a);}catch(e){}};});
window.onerror=function(m,s,l,c){line('JSERR '+m+' @'+(s||'')+':'+l+':'+c);};
window.addEventListener('unhandledrejection',function(e){var r=e&&e.reason;line('REJECT '+(r&&r.message?r.message:String(r)).slice(0,400));});
var of=window.fetch;
window.fetch=function(){var u=typeof arguments[0]==='string'?arguments[0]:(arguments[0]&&arguments[0].url)||'';var t=Date.now();
return of.apply(this,arguments).then(function(r){line('fetch '+r.status+' '+(Date.now()-t)+'ms '+u.replace('https://','').slice(0,120));return r;},function(e){line('fetch ERR '+(Date.now()-t)+'ms '+u.slice(0,120)+' '+(e&&e.message?e.message:e));throw e;});};
setTimeout(mkbox,2500);
setInterval(function(){try{
if(box&&!box.isConnected){(document.body||document.documentElement).appendChild(box);beacon('reassert box');}
if(btn&&!btn.isConnected){(document.body||document.documentElement).appendChild(btn);beacon('reassert btn');}
}catch(e){}},2000);
setTimeout(function(){try{
var st='chk b='+(box?(box.isConnected?1:0):'n')+' d='+(box?box.style.display:'x');
if(box){var rc=box.getBoundingClientRect();st+=' rect='+Math.round(rc.width)+'x'+Math.round(rc.height);var cs=getComputedStyle(box);st+=' pos='+cs.position+' z='+cs.zIndex+' v='+cs.visibility+' o='+cs.opacity;}
beacon(st);
}catch(e){}},3000);
var n=0;function probe(){n++;var c=window.__crmSupabase;
if(!c){if(n<24)setTimeout(probe,500);return;}
line('probe client');
var t1=Date.now();try{c.auth.getSession().then(function(r){line('probe getSession '+(Date.now()-t1)+'ms session='+(r&&r.data&&r.data.session?'yes':'no')+(r&&r.error?' err='+r.error.message:''));},function(e){line('probe getSession REJECT '+(Date.now()-t1)+'ms '+(e&&e.message?e.message:e));});
var t2=Date.now();c.auth.getUser().then(function(r){line('probe getUser '+(Date.now()-t2)+'ms user='+(r&&r.data&&r.data.user?r.data.user.id:'no')+(r&&r.error?' err='+r.error.message:''));},function(e){line('probe getUser REJECT '+(Date.now()-t2)+'ms '+(e&&e.message?e.message:e));});}catch(e){line('probe exception '+(e&&e.message?e.message:e));}}
setTimeout(probe,1500);
}catch(e){}})();`;
