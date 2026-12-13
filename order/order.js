"use strict";
/* Public order form, made easy for older customers: big text, plain words, address in parts, a check screen before sending.
   Sends one order through the borang_hantar database function; it cannot read anything back. */
(function(){
var C=window.WME_CONFIG;
var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
function norm(p){var d=String(p||'').replace(/\D/g,'');if(d.indexOf('60')===0)d='0'+d.slice(2);else if(/^1\d{8,9}$/.test(d))d='0'+d;return d}
function nice(p){var d=norm(p);return d.length>=10?d.slice(0,3)+'-'+d.slice(3,d.length-4)+' '+d.slice(-4):d}
var STATES=[[1000,2999,'Perlis'],[5000,9999,'Kedah'],[10000,14999,'Pulau Pinang'],[15000,18999,'Kelantan'],[20000,24999,'Terengganu'],[25000,28999,'Pahang'],[30000,36999,'Perak'],[39000,39999,'Pahang'],[40000,48999,'Selangor'],[49000,49999,'Pahang'],[50000,60999,'Kuala Lumpur'],[62000,62999,'Putrajaya'],[63000,68999,'Selangor'],[69000,69999,'Pahang'],[70000,73999,'Negeri Sembilan'],[75000,78999,'Melaka'],[79000,86999,'Johor'],[87000,87999,'Labuan'],[88000,91999,'Sabah'],[93000,98999,'Sarawak']];
function negeri(pc){if(!/^\d{5}$/.test(pc))return '';var n=+pc;for(var i=0;i<STATES.length;i++)if(n>=STATES[i][0]&&n<=STATES[i][1])return STATES[i][2];return ''}
var ERR={oleh:['by','Sila pilih atau tulis nama leader / agent.'],nama:['nm','Sila tulis nama.'],telefon:['ph','No telefon tak lengkap. Contoh: 012-345 6789'],alamat:['a1','Sila tulis no rumah dan nama jalan / taman.'],poskod:['pc','Poskod mesti 5 nombor. Contoh: 43000'],bandar:['bd','Sila tulis nama bandar.'],botol:['q','Jumlah botol antara 1 hingga 20.'],
 link:['','Link borang ini dah tamat. Minta link baru daripada kami.'],kerap:['','Order dengan no telefon ni baru sahaja dihantar. Cuba lagi selepas 10 minit.'],sibuk:['','Sistem sibuk sekejap. Cuba lagi dalam 1 minit.'],penuh:['','Borang ditutup sementara. Sila WhatsApp kami.']};
var KEY=String(location.hash||'').replace(/^#/,'').replace(/[^A-Za-z0-9]/g,'').slice(0,64),JENIS='loading';
var F={via:'customer',by:'',name:'',phone:'',a1:'',pc:'',bd:'',qty:1},LEADERS=[],BIZ={name:'Warisan Maktok Empire',logo:'',wa:''},busy=false,err=null,step='isi',done=null;
function rpc(fn,body){return fetch(C.supabaseUrl+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'apikey':C.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify(body||{})}).then(function(r){if(!r.ok)throw new Error('http '+r.status);return r.json()})}
var OLEH='',LWA='',cust=function(){return JENIS==='customer'||JENIS==='orang'};
function addr(){var ng=negeri(F.pc);return [String(F.a1).trim().replace(/[,\s]+$/,''),(F.pc+' '+String(F.bd).trim()).trim()+(ng?', '+ng:'')].filter(Boolean).join(', ')}
function waBtn(){var n=LWA||BIZ.wa;if(!n)return '';return '<a class="btn wa wide" href="https://wa.me/'+esc(n)+'?text='+encodeURIComponent('Assalamualaikum, saya perlukan bantuan untuk mengisi borang tempahan.')+'" target="_blank" rel="noopener noreferrer">💬 Hubungi '+(LWA?esc(OLEH):'kami')+' di WhatsApp</a>'}
function seg(v,l){return '<button type="button" class="sg'+(F.via===v?' on':'')+'" data-via="'+v+'" aria-pressed="'+(F.via===v)+'">'+l+'</button>'}
function field(id,k,label,hint,attrs){var bad=err&&err[0]===id;
 return '<div class="fl'+(bad?' bad':'')+'"><label for="'+id+'">'+label+'</label>'+(hint?'<span class="ht">'+hint+'</span>':'')+'<input id="'+id+'" data-k="'+k+'" value="'+esc(F[k])+'" '+attrs+'>'+(bad?'<span class="fe" role="alert">'+esc(err[1])+'</span>':'')+'</div>'}
function render(){
 var lg=/^data:image\/(png|jpeg|webp);base64,/.test(BIZ.logo||'')?'<img src="'+BIZ.logo+'" alt="">':'';
 var h='<header class="top"><div class="in"><div class="brandrow">'+lg+'<div class="biz">'+esc(BIZ.name)+'</div></div><h1>Borang Tempahan Pelanggan</h1>'+(OLEH&&!done&&JENIS==='orang'?'<p class="via">Tempahan melalui: <b>'+esc(OLEH)+'</b></p>':'')+'<p>'+(step==='semak'&&!done?'Sila semak maklumat di bawah sebelum dihantar.':'Terima kasih atas kepercayaan tuan dan puan terhadap produk kami. Sila lengkapkan maklumat di bawah bagi memudahkan urusan tempahan dan penghantaran.')+'</p></div></header><div class="col ez">';
 if(JENIS==='loading'){h+='<div class="card search empty"><b>Memuatkan borang…</b></div>'}
 else if(JENIS==='none'){h+='<div class="card search empty"><div class="big">🔒</div><b>Link borang dah tamat</b><span class="muted">Link ini tak sah atau dah tamat tempoh. Minta link baru daripada kami.</span>'+(BIZ.wa?'<div style="margin-top:14px">'+waBtn()+'</div>':'')+'<p class="muted" style="margin:12px 0 0">Nak semak order? <a href="../">Semak Tracking</a></p></div>'}
 else if(done){h+='<div class="card search empty ok"><div class="big">✅</div><b>Order diterima, terima kasih!</b><span class="muted">'+esc(done.name)+' · '+done.qty+' botol</span><p class="muted" style="margin:10px 0 0">Kami akan proses dan pos secepat mungkin. Semak status order di <a href="../">Semak Tracking</a> guna no telefon '+esc(nice(done.phone))+'.</p><button class="btn pri wide" type="button" data-act="again" style="margin-top:16px">Hantar order lain</button></div>'}
 else if(step==='semak'){var ng=negeri(F.pc);
  h+='<div class="card search sm-ck"><h2>Betul ke maklumat ni?</h2><dl>'+
   (F.via!=='customer'?'<dt>'+(F.via==='agent'?'Agent':'Leader')+'</dt><dd>'+esc(F.by)+'</dd>':'')+
   '<dt>Nama</dt><dd>'+esc(F.name)+'</dd><dt>No telefon</dt><dd class="mono">'+esc(nice(F.phone))+'</dd><dt>Alamat</dt><dd>'+esc(addr())+'</dd><dt>Botol</dt><dd><b class="qbig">'+parseInt(F.qty,10)+'</b> botol</dd></dl>'+
   (ng?'':'<p class="warn">Poskod '+esc(F.pc)+' tak dikenali. Pastikan betul.</p>')+
   (err&&!err[0]?'<div class="er" role="alert">'+esc(err[1])+'</div>':'')+
   '<button class="btn pri wide go" type="button" data-act="send" '+(busy?'disabled':'')+'>'+(busy?'Sedang hantar…':'✅ Betul, hantar order')+'</button>'+
   '<button class="btn wide" type="button" data-act="edit" '+(busy?'disabled':'')+'>✏️ Ubah</button></div>'}
 else{
  var who=cust()?'anda':'penerima';
  h+='<div class="card safe" role="note"><b>🔒 Makluman Penting</b><p>Ini merupakan borang tempahan rasmi Warisan Maktok Empire.</p><p>Maklumat tuan dan puan hanya digunakan untuk tujuan pengurusan tempahan dan penghantaran produk.</p><p>Tiada bayaran diperlukan semasa mengisi borang ini. Kami juga tidak meminta maklumat perbankan, nombor kad bank atau kod OTP melalui borang ini.</p></div>';
  h+='<form class="card search bf" id="f" novalidate>';
  if(JENIS==='leader'){h+='<div class="fl"><span class="lb">Saya ni</span><div class="sgs two">'+seg('leader','Leader')+seg('agent','Agent')+'</div></div>';
   var bb=err&&err[0]==='by';
   if(F.via==='leader')h+='<div class="fl'+(bb?' bad':'')+'"><label for="by">Nama leader</label><select id="by" data-k="by"><option value="">Pilih nama…</option>'+LEADERS.map(function(n){return '<option'+(F.by===n?' selected':'')+'>'+esc(n)+'</option>'}).join('')+'</select>'+(bb?'<span class="fe" role="alert">'+esc(err[1])+'</span>':'')+'</div>';
   else h+=field('by','by','Nama agent','','autocomplete="off" maxlength="60"');}
  h+=field('nm','name','<span class="no">1</span>Nama Penerima','Sila masukkan nama penerima produk.','autocomplete="name" maxlength="80"');
  h+=field('ph','phone','<span class="no">2</span>Nombor Telefon','Sila masukkan nombor telefon yang boleh dihubungi.<br>Contoh: 012-345 6789','inputmode="tel" autocomplete="tel" maxlength="20"');
  h+=field('a1','a1','<span class="no">3</span>Alamat Penghantaran','Sila masukkan alamat yang lengkap bagi memastikan produk selamat sampai ke destinasi.<br>Contoh: No 12, Jalan Melati 3, Taman Mawar','autocomplete="address-line1" maxlength="200"');
  h+='<div class="g2">'+field('pc','pc','Poskod','','inputmode="numeric" autocomplete="postal-code" maxlength="5"')+field('bd','bd','Bandar','','autocomplete="address-level2" maxlength="60"')+'</div>';
  h+='<div class="ng" id="ng">'+ngTxt()+'</div>';
  h+='<div class="fl'+(err&&err[0]==='q'?' bad':'')+'"><label for="q"><span class="no">4</span>Berapa botol?</label><div class="qs"><button type="button" class="btn" data-q="-1" aria-label="Kurang satu botol">−</button><input id="q" data-k="qty" inputmode="numeric" value="'+esc(F.qty)+'" aria-label="Jumlah botol"><button type="button" class="btn" data-q="1" aria-label="Tambah satu botol">+</button></div>'+(err&&err[0]==='q'?'<span class="fe" role="alert">'+esc(err[1])+'</span>':'')+'</div>';
  h+='<input class="hp" id="hp" tabindex="-1" autocomplete="off" aria-hidden="true">';
  h+='<button class="btn pri wide go" type="submit">Seterusnya →</button></form>';
  h+='<div class="card help"><p>Sekiranya tuan atau puan mengalami kesukaran untuk mengisi borang ini, sila hubungi wakil jualan kami. Kami sedia membantu.</p>'+waBtn()+'<p class="ty">Terima kasih kerana memilih Warisan Maktok Empire.</p></div>';}
 $('#app').innerHTML=h+'</div>';
 if(err&&err[0]&&step==='isi'){var el=document.getElementById(err[0]);if(el){el.focus();el.scrollIntoView({block:'center'})}}
}
function ngTxt(){var n=negeri(F.pc);return n?'📍 Negeri: <b>'+n+'</b>':(F.pc.length===5?'⚠️ Poskod tak dikenali, semak semula':'')}
function check(){var q=parseInt(F.qty,10);
 if(F.via!=='customer'&&String(F.by).trim().length<2)return 'oleh';
 if(String(F.name).trim().length<2)return 'nama';
 if(!/^01\d{8,9}$/.test(norm(F.phone)))return 'telefon';
 if(String(F.a1).trim().length<5)return 'alamat';
 if(!/^\d{5}$/.test(F.pc))return 'poskod';
 if(String(F.bd).trim().length<2)return 'bandar';
 if(!(q>=1&&q<=20))return 'botol';return ''}
document.addEventListener('input',function(e){var k=e.target.dataset&&e.target.dataset.k;if(!k)return;
 if(k==='pc'){e.target.value=e.target.value.replace(/\D/g,'').slice(0,5)}F[k]=e.target.value;
 if(k==='pc'){var g=$('#ng');if(g)g.innerHTML=ngTxt()}});
document.addEventListener('change',function(e){var k=e.target.dataset&&e.target.dataset.k;if(k)F[k]=e.target.value});
function send(){if(busy)return;busy=true;err=null;render();
 rpc('borang_hantar',{p_key:KEY,p_name:F.name,p_phone:F.phone,p_addr:addr(),p_qty:parseInt(F.qty,10),p_via:F.via,p_by:F.by})
  .then(function(r){if(r&&r.ok){done={name:String(F.name).trim(),qty:parseInt(F.qty,10),phone:norm(F.phone)};scrollTo(0,0)}
   else{var e=r&&r.e;if(e==='link')JENIS='none';if(e==='nama'||e==='telefon'||e==='alamat'||e==='botol'||e==='oleh'){step='isi';err=ERR[e]}else err=ERR[e]||['','Tak dapat hantar. Cuba lagi.']}})
  .catch(function(){err=['','Tak dapat hantar. Semak internet dan cuba lagi.']})
  .then(function(){busy=false;render()})}
document.addEventListener('click',function(e){var t=e.target.closest('[data-via],[data-q],[data-act]');if(!t)return;
 if(t.dataset.via){F.via=t.dataset.via;F.by='';err=null;render();return}
 if(t.dataset.q){var q=(parseInt(F.qty,10)||0)+ +t.dataset.q;F.qty=Math.max(1,Math.min(20,q));var i=$('#q');if(i)i.value=F.qty;return}
 var a=t.dataset.act;
 if(a==='send'){send();return}
 if(a==='edit'){step='isi';err=null;render();scrollTo(0,0);return}
 if(a==='again'){done=null;err=null;step='isi';F={via:F.via,by:F.by,name:'',phone:'',a1:'',pc:'',bd:'',qty:1};render();scrollTo(0,0)}});
document.addEventListener('submit',function(e){e.preventDefault();
 if($('#hp')&&$('#hp').value){done={name:F.name,qty:F.qty,phone:norm(F.phone)};render();return}
 var c=check();if(c){err=ERR[c];render();return}
 err=null;step='semak';render();scrollTo(0,0)});
render();
if(!KEY){JENIS='none';render()}
else rpc('borang_info',{p_key:KEY}).then(function(b){JENIS=b&&(b.jenis==='leader'||b.jenis==='customer'||b.jenis==='orang')?b.jenis:'none';OLEH=b&&b.oleh?String(b.oleh):'';LWA=b&&/^\d{9,15}$/.test(b.wa||'')?b.wa:'';F.via=JENIS==='leader'?'leader':'customer';LEADERS=(b&&Array.isArray(b.leaders)?b.leaders:[]).map(String);render()}).catch(function(){JENIS='customer';err=['','Tak dapat sambung. Semak internet.'];render()});
rpc('semak_info').then(function(b){if(b&&typeof b==='object'){BIZ.name=b.name||BIZ.name;BIZ.logo=b.logo||'';BIZ.wa=/^\d{9,15}$/.test(b.wa||'')?b.wa:'';render()}}).catch(function(){});
})();
addEventListener('hashchange',function(){location.reload()});
