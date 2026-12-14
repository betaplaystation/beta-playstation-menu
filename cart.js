'use strict';
(() => {
 const $ = s => document.querySelector(s);
 const code = new URLSearchParams(location.search).get('loca');
 const labels = {'platinum':'PLATİNUM','gold-1':'GOLD 1','gold-2':'GOLD 2','gold-3':'GOLD 3','gold-4':'GOLD 4','alt-1':'GOLD 5','alt-2':'GOLD 6','alt-3':'GOLD 7','kasa':'Kasa'};
 const name = labels[code];
 const cartPanel = $('#cartPanel');
 if (cartPanel) cartPanel.classList.add('hidden');
 const banner = $('#locaBanner');
 if (banner && code === 'kasa') {
  banner.classList.remove('hidden');
  banner.textContent = 'Sipariş için personele başvurun';
 } else if (banner && name) {
  banner.classList.remove('hidden');
  banner.textContent = '📍 ' + name + ' · Sipariş için personele başvurun';
 }
})();
