"use strict";
/* Leader summary: shows only the orders this leader sent through their own link. Read-only.
   Uses the leader_orders database function with a private key taken from the link (#key). */
(function(){
var C = window.WME_CONFIG;
var $ = function(s){ return document.querySelector(s); };
var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
var LEADER_RM = 18; // leader price per bottle (RM), same as the app report
var KEY = String(location.hash || '').replace(/^#/, '').replace(/[^A-Za-z0-9]/g, '').slice(0, 64);

function show(title, sub, err){
  $('#title').textContent = title;
  $('#sub').textContent = sub;
  if (err) $('#list').innerHTML = '<div class="err">' + esc(err) + '</div>';
}

function fmt(ts){
  var d = new Date(Number(ts) + 8 * 3600e3); // Malaysia time
  var p = function(n){ return (n < 10 ? '0' : '') + n; };
  return p(d.getUTCDate()) + '/' + p(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear() + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
}

function nice(p){
  var d = String(p || '').replace(/\D/g, '');
  return d.length >= 10 ? d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + ' ' + d.slice(-4) : d;
}

function render(data){
  var list = Array.isArray(data.orders) ? data.orders : [];
  var botol = 0;
  var unpaid = 0;
  list.forEach(function(o){ botol += Number(o.qty) || 0; if (!o.paid) unpaid += Number(o.qty) || 0; });
  $('#title').textContent = 'Ringkasan ' + (data.by || 'leader');
  $('#sub').textContent = list.length ? 'Order yang anda hantar, terbaru di atas.' : 'Belum ada order dari link anda.';
  $('#metrics').hidden = false;
  $('#m-order').textContent = list.length;
  $('#m-botol').textContent = botol;
  $('#m-unpaid').textContent = unpaid + ' botol · RM' + (unpaid * LEADER_RM);
  $('#unpaid').hidden = !list.length;
  $('#list').innerHTML = '<div class="list">' + list.map(function(o){
    var isNew = o.status === 'Order baru';
    return '<div class="card"><div class="row"><span class="name">' + esc(o.name || '-') + '</span>' +
      '<span class="badge ' + (isNew ? 'new' : 'ok') + '">' + esc(o.status) + '</span></div>' +
      '<div class="pay"><span class="badge ' + (o.paid ? 'ok' : 'new') + '">' + (o.paid ? 'Dah bayar HQ' : 'Belum bayar HQ') + '</span></div>' +
      '<div class="phone">' + esc(nice(o.phone)) + '</div>' +
      '<div class="sub">' + esc(o.qty) + ' botol · ' + esc(fmt(o.ts)) + '</div></div>';
  }).join('') + '</div>';
}

if (!KEY || KEY.length < 16) {
  show('Ringkasan order', '', 'Link tak sah. Minta link baru daripada owner.');
} else {
  fetch(C.supabaseUrl + '/rest/v1/rpc/leader_orders', {
    method: 'POST',
    headers: { 'apikey': C.supabaseKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_key: KEY })
  }).then(function(r){ if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(function(d){
      if (!d || !d.ok) return show('Ringkasan order', '', 'Link tak sah atau dah ditutup. Minta link baru daripada owner.');
      render(d);
    })
    .catch(function(){ show('Ringkasan order', '', 'Tak dapat sambung. Semak internet, kemudian cuba lagi.'); });
}
})();
