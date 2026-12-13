"use strict";
/* Public order form. Sends one order through the borang_hantar database function; it cannot read anything back. */
(function(){
var C=window.WME_CONFIG;
var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
function norm(p){var d=String(p||'').replace(/\D/g,'');if(d.indexOf('60')===0)d='0'+d.slice(2);else if(/^1\d{8,9}$/.test(d))d='0'+d;return d}
var ERR={nama:'Sila isi nama penerima.',telefon:'No telefon tak sah. Contoh: 012-345 6789.',alamat:'Sila isi alamat penuh berserta poskod (5 digit).',botol:'Jumlah botol mesti antara 1 hingga 20.',oleh:'Sila pilih / isi nama leader atau agent.',link:'Link borang ini dah tamat. Minta link baru daripada kami.',kerap:'Order dengan no telefon ni baru sahaja dihantar. Cuba lagi selepas 10 minit.',sibuk:'Sistem sibuk sekejap. Cuba lagi dalam 1 minit.',penuh:'Borang ditutup sementara. Sila WhatsApp kami.'};
var KEY=String(location.hash||'').replace(/^#/,'').replace(/[^A-Za-z0-9]/g,'').slice(0,64),JENIS='loading';
var F={via:'customer',by:'',name:'',phone:'',addr:'',qty:1},LEADERS=[],BIZ={name:'Warisan Maktok Empire',logo:''},busy=false,err='',done=null;
function rpc(fn,body){return fetch(C.supabaseUrl+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'apikey':C.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify(body||{})}).then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.json()})}
function seg(v,l){return '<button type="button" class="sg'+(F.via===v?' on':'')+'" data-via="'+v+'" aria-pressed="'+(F.via===v)+'">'+l+'</button>'}
function render(){
 var lg=/^data:image\/(png|jpeg|webp);base64,/.test(BIZ.logo||'')?'<img src="'+BIZ.logo+'" alt="">':'';
 var h='<header class="top"><div class="in"><div class="brandrow">'+lg+'<div class="biz">'+esc(BIZ.name)+'</div></div><h1>Borang Order</h1><p>Isi maklumat penghantaran. Order akan terus sampai kepada kami.</p></div></header><div class="col">';
 if(JENIS==='loading'){h+='<div class="card search empty"><b>Memuatkan borang…</b></div>';$('#app').innerHTML=h+'</div>';return}
 if(JENIS==='none'){h+='<div class="card search empty"><div class="big">🔒</div><b>Link borang dah tamat</b><span class="small muted">Link ini tak sah atau dah tamat tempoh. Minta link baru daripada kami.</span><p class="small muted" style="margin:10px 0 0">Nak semak order? <a href="../">Semak Tracking</a></p></div>';$('#app').innerHTML=h+'</div>';return}
 if(done){h+='<div class="card search empty ok"><div class="big">✅</div><b>Order diterima, terima kasih!</b><span class="small muted">'+esc(done.name)+' · '+done.qty+' botol</span><p class="small muted" style="margin:10px 0 0">Kami akan proses dan pos secepat mungkin. Semak status order di <a href="../">Semak Tracking</a> guna no telefon '+esc(done.phone)+'.</p><button class="btn pri" type="button" data-act="again" style="margin-top:14px">Hantar order lain</button></div>';}
 else{
 h+='<form class="card search bf" id="f" novalidate>';
 if(JENIS==='leader')h+='<div class="fl"><span class="lb">Order ini dari</span><div class="sgs two">'+seg('leader','Leader')+seg('agent','Agent')+'</div></div>';
 if(F.via==='leader')h+='<div class="fl"><label for="by">Nama leader</label><select id="by" data-k="by"><option value="">Pilih leader…</option>'+LEADERS.map(function(n){return '<option'+(F.by===n?' selected':'')+'>'+esc(n)+'</option>'}).join('')+'</select></div>';
 if(F.via==='agent')h+='<div class="fl"><label for="by">Nama agent</label><input id="by" data-k="by" autocomplete="off" maxlength="60" value="'+esc(F.by)+'"></div>';
 h+='<div class="fl"><label for="nm">Nama penerima</label><input id="nm" data-k="name" autocomplete="name" maxlength="80" value="'+esc(F.name)+'"></div>';
 h+='<div class="fl"><label for="ph">No telefon penerima</label><input id="ph" data-k="phone" inputmode="tel" autocomplete="tel" placeholder="cth: 012-345 6789" maxlength="20" value="'+esc(F.phone)+'"></div>';
 h+='<div class="fl"><label for="ad">Alamat penuh (dengan poskod)</label><textarea id="ad" data-k="addr" rows="3" autocomplete="street-address" maxlength="300" placeholder="No rumah, jalan, taman, poskod, bandar, negeri">'+esc(F.addr)+'</textarea></div>';
 h+='<div class="fl"><label for="q">Total botol</label><div class="qs"><button type="button" class="btn" data-q="-1" aria-label="Kurang satu">−</button><input id="q" data-k="qty" inputmode="numeric" value="'+esc(F.qty)+'" aria-label="Total botol"><button type="button" class="btn" data-q="1" aria-label="Tambah satu">+</button></div></div>';
 h+='<input class="hp" id="hp" tabindex="-1" autocomplete="off" aria-hidden="true">';
 if(err)h+='<div class="er" role="alert">'+esc(err)+'</div>';
 h+='<button class="btn pri wide" type="submit" '+(busy?'disabled':'')+'>'+(busy?'Menghantar…':'Hantar order')+'</button></form>';
 h+='<p class="foot">Maklumat anda hanya digunakan untuk penghantaran.</p>';}
 $('#app').innerHTML=h+'</div>';
}
function check(){var ph=norm(F.phone),q=parseInt(F.qty,10);
 if(F.via!=='customer'&&String(F.by).trim().length<2)return 'oleh';
 if(String(F.name).trim().length<2)return 'nama';
 if(!/^01\d{8,9}$/.test(ph))return 'telefon';
 if(String(F.addr).trim().length<15||!/\d{5}/.test(F.addr))return 'alamat';
 if(!(q>=1&&q<=20))return 'botol';return ''}
document.addEventListener('input',function(e){var k=e.target.dataset&&e.target.dataset.k;if(k)F[k]=e.target.value});
document.addEventListener('change',function(e){var k=e.target.dataset&&e.target.dataset.k;if(k)F[k]=e.target.value});
document.addEventListener('click',function(e){var t=e.target.closest('[data-via],[data-q],[data-act]');if(!t)return;
 if(t.dataset.via){F.via=t.dataset.via;F.by='';err='';render();return}
 if(t.dataset.q){var q=(parseInt(F.qty,10)||0)+ +t.dataset.q;F.qty=Math.max(1,Math.min(20,q));var i=$('#q');if(i)i.value=F.qty;return}
 if(t.dataset.act==='again'){done=null;err='';F={via:F.via,by:F.by,name:'',phone:'',addr:'',qty:1};render();scrollTo(0,0)}});
document.addEventListener('submit',function(e){e.preventDefault();if(busy)return;
 if($('#hp')&&$('#hp').value){done={name:F.name,qty:F.qty,phone:norm(F.phone)};render();return}
 var c=check();if(c){err=ERR[c];render();return}
 busy=true;err='';render();
 rpc('borang_hantar',{p_name:F.name,p_phone:F.phone,p_addr:F.addr,p_qty:parseInt(F.qty,10),p_key:KEY,p_via:F.via,p_by:F.by})
  .then(function(r){if(r&&r.ok){done={name:F.name.trim(),qty:parseInt(F.qty,10),phone:norm(F.phone)};scrollTo(0,0)}else{if(r&&r.e==='link')JENIS='none';err=ERR[r&&r.e]||'Tak dapat hantar. Cuba lagi.'}})
  .catch(function(){err='Tak dapat hantar. Semak sambungan internet dan cuba lagi.'})
  .then(function(){busy=false;render()})});
render();
if(!KEY){JENIS='none';render()}
else rpc('borang_info',{p_key:KEY}).then(function(b){JENIS=b&&(b.jenis==='leader'||b.jenis==='customer')?b.jenis:'none';F.via=JENIS==='leader'?'leader':'customer';LEADERS=(b&&Array.isArray(b.leaders)?b.leaders:[]).map(String);render()}).catch(function(){JENIS='customer';err='Tak dapat sambung. Semak internet.';render()});
rpc('semak_info').then(function(b){if(b&&typeof b==='object'){BIZ.name=b.name||BIZ.name;BIZ.logo=b.logo||'';render()}}).catch(function(){});
})();
addEventListener('hashchange',function(){location.reload()});
