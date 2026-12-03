function getShopZpSettings(){
  return JSON.parse(localStorage.getItem('iz_shop_zp_settings')||'{}');
}
function getShopRentSettings(){
  return JSON.parse(localStorage.getItem('iz_shop_rent')||'{}');
}
function rentDailyRate(rentCfg){
  if(!rentCfg || !rentCfg.amount) return 0;
  return rentCfg.mode==='month' ? (rentCfg.amount/30) : rentCfg.amount;
}
var _rentEditState = {}; // {shop: {mode, amount, workedDaysOnly, overrides:{'YYYY-MM':amount}}}
var RENT_MONTH_NAMES = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
function renderRentSettings(){
  var c = document.getElementById('rentSettingsList'); if(!c) return;
  var shops = getShopNames();
  var settings = getShopRentSettings();
  updateSettingsSectionCount('rent', shops.length);
  if(!shops.length){ c.innerHTML='<div style="font-size:12px;color:#8888aa;padding:8px">Сначала добавьте магазины в разделе выше</div>'; return; }
  shops.forEach(function(shop){
    if(!_rentEditState[shop]){
      var r = settings[shop] || {mode:'month', amount:0, workedDaysOnly:false, overrides:{}};
      _rentEditState[shop] = {mode:r.mode||'month', amount:r.amount||0, workedDaysOnly:!!r.workedDaysOnly, overrides:Object.assign({},r.overrides||{})};
    }
  });
  c.innerHTML = shops.map(function(shop){ return _renderRentShopCard(shop); }).join('');
}
function _renderRentShopCard(shop){
  var sid = encodeURIComponent(shop).replace(/%/g,'_');
  var r = _rentEditState[shop];
  var isMonth = r.mode!=='day';
  var overrideKeys = Object.keys(r.overrides).sort();
  var overridesHtml = overrideKeys.length ? overrideKeys.map(function(k){
    var parts = k.split('-'), mLabel = RENT_MONTH_NAMES[parseInt(parts[1])-1]+' '+parts[0];
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #2e2e3e;font-size:12px">'+
      '<span>'+mLabel+': <b style="color:#c8f060">'+fmt(r.overrides[k])+'</b></span>'+
      '<button type="button" onclick="removeRentOverride(\''+shop.replace(/'/g,"\\'")+'\',\''+k+'\')" style="background:none;border:1px solid #f06060;border-radius:6px;padding:3px 8px;color:#f06060;font-size:11px;cursor:pointer">✕</button>'+
    '</div>';
  }).join('') : '<div style="font-size:11px;color:#555568;padding:4px 0">Помесячных сумм пока нет — используется базовая ставка ниже</div>';
  var now = new Date();
  var monthOpts = RENT_MONTH_NAMES.map(function(n,i){return {i:i,n:n};});
  return '<div style="border:1px solid #2e2e3e;border-radius:12px;margin-bottom:8px;padding:12px">'+
    '<div style="font-size:13px;font-weight:700;margin-bottom:8px">🏪 '+shop+'</div>'+
    '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">'+
      '<input type="checkbox" id="rent_worked_'+sid+'" '+(r.workedDaysOnly?'checked':'')+' onchange="setRentWorkedDaysOnly(\''+shop.replace(/'/g,"\\'")+'\',this.checked)" style="width:18px;height:18px;cursor:pointer">'+
      '<label for="rent_worked_'+sid+'" style="font-size:12px;color:#8888aa;cursor:pointer">Платим только за фактически отработанные дни (не за все дни месяца)</label>'+
    '</div>'+
    '<div style="font-size:11px;color:#8888aa;margin-bottom:4px">Базовая ставка (для месяцев без своей суммы ниже)</div>'+
    '<div style="display:flex;gap:8px;margin-bottom:8px">'+
      '<button type="button" id="rent_mode_month_'+sid+'" onclick="setRentMode(\''+sid+'\',\'month\')" style="flex:1;padding:7px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;border:'+(isMonth?'2px solid #c8f060':'1px solid #2e2e3e')+';background:'+(isMonth?'#1e2a14':'#22222e')+';color:'+(isMonth?'#c8f060':'#8888aa')+'">в месяц</button>'+
      '<button type="button" id="rent_mode_day_'+sid+'" onclick="setRentMode(\''+sid+'\',\'day\')" style="flex:1;padding:7px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;border:'+(!isMonth?'2px solid #c8f060':'1px solid #2e2e3e')+';background:'+(!isMonth?'#1e2a14':'#22222e')+';color:'+(!isMonth?'#c8f060':'#8888aa')+'">в день</button>'+
    '</div>'+
    '<div class="fg" style="margin-bottom:0"><label class="fl">Сумма (₽)</label>'+
      '<input class="fi" type="text" id="rent_amt_'+sid+'" data-mode="'+(isMonth?'month':'day')+'" value="'+(r.amount||'')+'" inputmode="numeric" placeholder="0" oninput="setRentAmount(\''+shop.replace(/'/g,"\\'")+'\',this.value)"></div>'+
    '<div style="font-size:10px;color:#8888aa;margin:4px 0 12px">≈ '+fmt(rentDailyRate(r))+' в день</div>'+
    '<div style="border-top:1px solid #2e2e3e;padding-top:10px">'+
      '<div style="font-size:11px;color:#8888aa;margin-bottom:6px">Своя сумма аренды за конкретный месяц (перекрывает базовую ставку)</div>'+
      overridesHtml+
      '<div style="display:flex;gap:6px;margin-top:8px">'+
        '<select class="fs" id="rent_ovr_month_'+sid+'" style="flex:1;padding:7px;font-size:11px">'+monthOpts.map(function(o){return '<option value="'+o.i+'"'+(o.i===now.getMonth()?' selected':'')+'>'+o.n.charAt(0).toUpperCase()+o.n.slice(1)+'</option>';}).join('')+'</select>'+
        '<select class="fs" id="rent_ovr_year_'+sid+'" style="flex:0 0 80px;padding:7px;font-size:11px">'+[now.getFullYear(),now.getFullYear()+1,now.getFullYear()-1].sort().map(function(y){return '<option value="'+y+'"'+(y===now.getFullYear()?' selected':'')+'>'+y+'</option>';}).join('')+'</select>'+
      '</div>'+
      '<div style="display:flex;gap:6px;margin-top:6px">'+
        '<input class="fi" type="text" id="rent_ovr_amt_'+sid+'" inputmode="numeric" placeholder="Сумма за этот месяц" style="flex:1;padding:7px;font-size:11px;margin:0">'+
        '<button type="button" onclick="addRentOverride(\''+shop.replace(/'/g,"\\'")+'\',\''+sid+'\')" style="flex-shrink:0;padding:7px 14px;background:#1e2a14;border:1px solid #c8f060;border-radius:8px;color:#c8f060;font-size:11px;font-weight:700;cursor:pointer">+ Добавить</button>'+
      '</div>'+
    '</div>'+
  '</div>';
}
function setRentMode(shop, mode){
  if(!_rentEditState[shop]) return;
  _rentEditState[shop].mode = mode;
  _rerenderRentShop(shop);
}
function setRentAmount(shop, val){
  if(!_rentEditState[shop]) return;
  _rentEditState[shop].amount = parseFloat(val)||0;
}
function setRentWorkedDaysOnly(shop, checked){
  if(!_rentEditState[shop]) return;
  _rentEditState[shop].workedDaysOnly = checked;
}
function addRentOverride(shop, sid){
  if(!_rentEditState[shop]) return;
  var mIdx = parseInt((document.getElementById('rent_ovr_month_'+sid)||{}).value)||0;
  var year = parseInt((document.getElementById('rent_ovr_year_'+sid)||{}).value)||new Date().getFullYear();
  var amt = parseFloat((document.getElementById('rent_ovr_amt_'+sid)||{}).value)||0;
  if(!amt){ showToast('Укажите сумму'); return; }
  var key = year+'-'+String(mIdx+1).padStart(2,'0');
  _rentEditState[shop].overrides[key] = amt;
  _rerenderRentShop(shop);
}
function removeRentOverride(shop, key){
  if(!_rentEditState[shop]) return;
  delete _rentEditState[shop].overrides[key];
  _rerenderRentShop(shop);
}
function _rerenderRentShop(shop){
  var shops = getShopNames();
  var idx = shops.indexOf(shop);
  var cards = document.querySelectorAll('#rentSettingsList > div');
  if(cards[idx]) cards[idx].outerHTML = _renderRentShopCard(shop);
}
function saveRentSettings(){
  var shops = getShopNames();
  var settings = {};
  shops.forEach(function(shop){
    if(_rentEditState[shop]) settings[shop] = _rentEditState[shop];
  });
  localStorage.setItem('iz_shop_rent', JSON.stringify(settings));
  syncSave('iz_shop_rent', settings);
  showToast('✅ Аренда сохранена');
}
function numDef(val, def){
  return (val===undefined || val===null || val==='' || isNaN(val)) ? def : val;
}
function saveShopZpSettingsData(d){
  syncSave('iz_shop_zp_settings', d);
}
function renderShopsManage(){
  var c=document.getElementById('shopsManageList'); if(!c) return;
  var shops=getShops();
  updateSettingsSectionCount('shops', shops.length);
  if(!shops.length){ c.innerHTML='<div style="font-size:12px;color:#8888aa;padding:4px">Нет магазинов — добавьте ниже</div>'; return; }
  c.innerHTML=shops.map(function(s,i){
    var typeLabel={shop:'Магазин',online:'Онлайн',offline:'Офлайн/Опт'}[s.type]||s.type||'';
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:9px;background:#1a1a22;border:1px solid #2e2e3e;border-radius:10px;margin-bottom:6px">'+
      '<div><div class="u-fs13-bold">🏪 '+(s.name||s)+'</div>'+
      '<div class="u-fs11-gray">'+typeLabel+'</div></div>'+
      '<div class="u-flex-g6">'+
        '<button onclick="renameShopAdmin('+i+')" style="background:none;border:1px solid #c8f060;border-radius:8px;padding:4px 8px;font-size:11px;color:#c8f060;cursor:pointer">✏️</button>'+
        '<button onclick="deleteShopAdmin('+i+')" style="background:none;border:1px solid #2e2e3e;border-radius:8px;padding:4px 8px;font-size:11px;color:#f06060;cursor:pointer">✕</button>'+
      '</div>'+
    '</div>';
  }).join('');
}
function addShopAdmin(){
  var name=((document.getElementById('newShopName')||{}).value||'').trim();
  var type=(document.getElementById('newShopType')||{}).value||'shop';
  if(!name){showToast('Введите название магазина');return;}
  var shops=getShops();
  if(shops.some(function(s){return (s.name||s)===name;})){showToast('Такой магазин уже есть');return;}
  shops.push({id:uid(), name:name, type:type, createdAt:new Date().toISOString()});
  saveShops(shops);
  document.getElementById('newShopName').value='';
  renderShopsManage(); renderShopSettings();
  showToast('✅ Магазин добавлен');
}
function deleteShopAdmin(idx){
  if(!confirm('Удалить магазин?')) return;
  var shops=getShops(); shops.splice(idx,1);
  saveShops(shops);
  renderShopsManage(); renderShopSettings();
  showToast('🗑 Магазин удалён');
}
function renameShopAdmin(idx){
  var shops=getShops();
  var shop=shops[idx]; if(!shop) return;
  var oldName=shop.name||shop;
  var newName=prompt('Новое название магазина «'+oldName+'»:', oldName);
  if(newName==null) return;
  newName=newName.trim();
  if(!newName || newName===oldName) return;
  if(shops.some(function(s,i){ return i!==idx && (s.name||s)===newName; })){ showToast('Магазин с таким названием уже есть'); return; }
  if(!confirm('Переименовать «'+oldName+'» → «'+newName+'»?\n\nЭто обновит название во всех уже закрытых сменах, корзине, тревогах, настройках ЗП и привязках сотрудников.')) return;
  shops[idx] = Object.assign({}, shop, {name:newName});
  saveShops(shops);
  var renamed = 0;
  try{
    var shifts = getShifts();
    shifts.forEach(function(s){ if(s.shopName===oldName){ s.shopName=newName; renamed++; } });
    saveShifts(shifts);
    shifts.forEach(function(s){ if(s.shopName===newName){ try{ db.collection('iz_shifts').doc(s.id).set(s); }catch(e){} } });
  }catch(e){}
  try{
    var trash = getTrash();
    trash.forEach(function(t){ if(t.shopName===oldName) t.shopName=newName; });
    saveTrash(trash);
    syncTrashToCloud(trash);
  }catch(e){}
  try{
    var alerts = JSON.parse(localStorage.getItem('iz_admin_alerts')||'[]');
    var touchedAlerts = [];
    alerts.forEach(function(a){ if(a.shopName===oldName){ a.shopName=newName; touchedAlerts.push(a); } });
    localStorage.setItem('iz_admin_alerts', JSON.stringify(alerts));
    touchedAlerts.forEach(function(a){ if(a.id){ try{ db.collection('iz_admin_alerts').doc(a.id).set(a); }catch(e){} } });
  }catch(e){}
  try{
    var zpSettings = JSON.parse(localStorage.getItem('iz_shop_zp_settings')||'{}');
    if(zpSettings[oldName]!==undefined){ zpSettings[newName]=zpSettings[oldName]; delete zpSettings[oldName]; }
    localStorage.setItem('iz_shop_zp_settings', JSON.stringify(zpSettings));
  }catch(e){}
  try{
    var staff = getStaff();
    var staffChanged = false;
    staff.forEach(function(st){
      if(Array.isArray(st.shops)){
        var i2 = st.shops.indexOf(oldName);
        if(i2>=0){ st.shops[i2]=newName; staffChanged=true; }
      }
    });
    if(staffChanged) saveStaffShop(staff);
  }catch(e){}
  renderShopsManage(); renderShopSettings();
  showToast('✅ Переименовано: «'+oldName+'» → «'+newName+'» (затронуто записей: '+renamed+')');
}
function renderAccountsList(){
  var c=document.getElementById('accountsList'); if(!c) return;
  var accounts=sortByTypeThenName(JSON.parse(localStorage.getItem('iz_accounts')||'[]'), ACCOUNT_TYPE_ORDER);
  updateSettingsSectionCount('accounts', accounts.length);
  if(!accounts.length){c.innerHTML='<div style="font-size:12px;color:#8888aa;padding:4px">Нет реквизитов</div>';return;}
  c.innerHTML=accounts.map(function(a,i){
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:9px;background:#1a1a22;border:1px solid #2e2e3e;border-radius:10px;margin-bottom:6px">'+
      '<div><div class="u-fs13-bold">'+(a.type==='rs'?'🏦':'💳')+' '+a.name+'</div>'+
      '<div class="u-fs11-gray">'+(a.type==='rs'?'РС счёт':'Карта')+'</div></div>'+
      '<button onclick="deleteAccountAdmin('+i+')" style="background:none;border:1px solid #2e2e3e;border-radius:8px;padding:4px 8px;font-size:11px;color:#f06060;cursor:pointer">✕</button>'+
    '</div>';
  }).join('');
}
function addAccountAdmin(){
  var name=((document.getElementById('newAccName')||{}).value||'').trim();
  var type=(document.getElementById('newAccType')||{}).value||'card';
  if(!name){showToast('Введите название');return;}
  var accounts=JSON.parse(localStorage.getItem('iz_accounts')||'[]');
  accounts.push({name:name,type:type});
  syncSave('iz_accounts', sortByTypeThenName(accounts, ACCOUNT_TYPE_ORDER));
  document.getElementById('newAccName').value='';
  renderAccountsList(); showToast('✅ Реквизит добавлен');
}
function deleteAccountAdmin(idx){
  var accounts=JSON.parse(localStorage.getItem('iz_accounts')||'[]');
  var sorted=sortByTypeThenName(accounts, ACCOUNT_TYPE_ORDER);
  var target=sorted[idx];
  if(!target) return;
  var rawIdx=accounts.indexOf(target);
  if(rawIdx<0){
    rawIdx=accounts.findIndex(function(a){return a.name===target.name && a.type===target.type;});
  }
  if(rawIdx>=0) accounts.splice(rawIdx,1);
  syncSave('iz_accounts', sortByTypeThenName(accounts, ACCOUNT_TYPE_ORDER));
  renderAccountsList(); showToast('🗑 Реквизит удалён');
}
var SHOP_REFBOOKS = [
  {id:'payments',    icon:'💳', name:'Способы оплаты',          key:'iz_payment_methods'},
  {id:'suppliers',   icon:'🚚', name:'База поставщиков',         key:'iz_suppliers'},
  {id:'goods',       icon:'🌳', name:'База товаров — Дерево',    key:'iz_goods_derevo'},
  {id:'goods_dr',    icon:'🛍', name:'База товаров — ДР Товар',  key:'iz_goods_dr'},
  {id:'materials',   icon:'💎', name:'Породы дерева',            key:'iz_materials'},
  {id:'dr_species',  icon:'🍬', name:'Вкус / Состав (ДР Товар)', key:'iz_dr_species'},
  {id:'schedules',   icon:'⏰', name:'Графики работы',           key:'iz_work_schedules'},
  {id:'multi_species', icon:'🧩', name:'Несколько пород в одной позиции', key:'iz_multi_species'}
];
// Справочник, которого ещё нет ни на устройстве, ни в облаке, — начальное содержимое. Правки админа
// сохраняют уже полный список (getRefBook отдаёт эти значения, пока своего списка нет).
var REFBOOK_DEFAULTS = {
  iz_multi_species: ['Бусы','Браслет','Чётки','Брелок','Заколка']
};
function getRefBook(key){
  try{
    var raw = localStorage.getItem(key);
    if(raw==null && REFBOOK_DEFAULTS[key]) return REFBOOK_DEFAULTS[key].map(function(n, i){ return {id:'def_'+i, name:n}; });
    return JSON.parse(raw||'[]');
  } catch(e){ return []; }
}
function saveRefBookShop(key, data){
  localStorage.setItem(key, JSON.stringify(data));
  syncSave(key, data);
  var book = SHOP_REFBOOKS.find(function(b){ return b.key===key; });
  if(book){
    try{ renderRefbookItemsShop(book.id, book.key); updateRefbookCountShop(book.id, book.key); }catch(e){}
  }
}
function renderRefbookSections(){
  var c = document.getElementById('refbookSections'); if(!c) return;
  c.innerHTML = SHOP_REFBOOKS.map(function(book){
    var items = getRefBook(book.key);
    return '<div style="background:#1a1a22;border:1px solid #2e2e3e;border-radius:10px;margin-bottom:8px;overflow:hidden">'+
      '<div onclick="toggleRefbookShop(\''+book.id+'\',\''+book.key+'\')" style="display:flex;align-items:center;justify-content:space-between;padding:11px;cursor:pointer">'+
        '<div style="display:flex;align-items:center;gap:9px">'+
          '<span style="font-size:18px">'+book.icon+'</span>'+
          '<div><div class="u-fs13-bold">'+book.name+'</div>'+
          '<div id="rbCount_'+book.id+'" class="u-fs11-gray">'+items.length+' записей</div></div>'+
        '</div>'+
        '<div id="rbArr_'+book.id+'" style="color:#c8f060">▶</div>'+
      '</div>'+
      '<div id="rbBody_'+book.id+'" style="display:none;padding:10px;border-top:1px solid #2e2e3e">'+
        '<div id="rbItems_'+book.id+'"></div>'+
        (book.key==='iz_goods_dr'
          ? '<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;padding:8px;background:#13131a;border-radius:8px">'+
              '<div style="font-size:10px;color:#8888aa">Новая позиция (наименование + цена + артикул — так у одинаковых названий с разной ценой будет отдельный номер)</div>'+
              '<input class="fi" id="rbDrName_'+book.id+'" placeholder="Наименование" autocomplete="off" style="margin:0">'+
              '<div style="display:flex;gap:8px">'+
                '<input class="fi" id="rbDrPrice_'+book.id+'" type="number" placeholder="Цена" style="flex:1;margin:0">'+
                '<input class="fi" id="rbDrArticle_'+book.id+'" placeholder="Артикул" autocomplete="off" style="flex:1;margin:0">'+
              '</div>'+
              '<button onclick="addDrGoodsVariant(\''+book.id+'\',\''+book.key+'\')" style="padding:9px;background:#c8f060;border:none;border-radius:8px;color:#0f0f13;font-weight:700;font-size:13px;cursor:pointer">＋ Добавить позицию</button>'+
            '</div>'
          : book.key==='iz_goods_derevo'
          ? '<div style="display:flex;flex-direction:column;gap:10px;margin-top:8px">'+
              '<div style="display:flex;flex-direction:column;gap:6px;padding:8px;background:#13131a;border-radius:8px">'+
                '<div style="font-size:10px;color:#8888aa">📋 Просто наименование — без породы, цены и артикула. Артикул присвоится системой при приёмке на магазине, либо изделие уже с артикулом из мастерской</div>'+
                '<div style="display:flex;gap:8px">'+
                  '<input class="fi" id="rbNew_'+book.id+'" placeholder="Новое наименование" autocomplete="off" style="flex:1;margin:0">'+
                  '<button onclick="addRefbookItemShop(\''+book.id+'\',\''+book.key+'\')" style="flex-shrink:0;padding:0 16px;background:#c8f060;border:none;border-radius:8px;color:#0f0f13;font-weight:700;font-size:16px;cursor:pointer">＋</button>'+
                '</div>'+
              '</div>'+
              '<div style="display:flex;flex-direction:column;gap:6px;padding:8px;background:#13131a;border-radius:8px">'+
                '<div style="font-size:10px;color:#8888aa">🔢 Позиция с артикулом вручную — для переноса старых записей (аудит наименований)</div>'+
                ['Name','Species'].map(function(f){
                  var ev = '\''+book.id+'\',\''+book.key+'\',\''+f+'\'';
                  return '<div>'+
                    '<input class="fi" id="rbWd'+f+'_'+book.id+'" placeholder="'+(f==='Name'?'Наименование':'Порода')+' — выберите из списка" autocomplete="off" style="margin:0" onfocus="_rbWdSugg('+ev+')" oninput="_rbWdSugg('+ev+')" onblur="_rbWdHideSugg(\''+book.id+'\',\''+f+'\')">'+
                    '<div id="rbWd'+f+'_'+book.id+'_sugg" style="display:none;max-height:240px;overflow-y:auto;background:#1c1c26;border:1px solid #3a3a4e;border-radius:8px;margin-top:4px"></div>'+
                  '</div>';
                }).join('')+
                '<div style="display:flex;gap:8px">'+
                  '<input class="fi" id="rbWdArticle_'+book.id+'" placeholder="Артикул" autocomplete="off" style="flex:1;margin:0">'+
                  '<input class="fi" id="rbWdPrice_'+book.id+'" type="number" placeholder="Цена" style="flex:1;margin:0">'+
                '</div>'+
                '<button onclick="addWoodGoodsVariant(\''+book.id+'\',\''+book.key+'\')" style="padding:9px;background:#c8f060;border:none;border-radius:8px;color:#0f0f13;font-weight:700;font-size:13px;cursor:pointer">＋ Добавить позицию</button>'+
              '</div>'+
            '</div>'
          : (book.key==='iz_multi_species' ? '<div style="font-size:10.5px;color:#8888aa;margin-top:8px;line-height:1.4">Изделия, у которых продавец может указать несколько пород/материалов в одной позиции (через «неск. материалов»). Совпадение — по началу слова в наименовании: «Браслет» подходит и к «Браслеты детские». Для остальных изделий несколько пород вносит только администратор.</div>' : '')+
            '<div style="display:flex;gap:8px;margin-top:8px">'+
              '<input class="fi" id="rbNew_'+book.id+'" placeholder="'+(book.key==='iz_multi_species'?'Наименование изделия':'Новая запись')+'" autocomplete="off" style="flex:1;margin:0">'+
              '<button onclick="addRefbookItemShop(\''+book.id+'\',\''+book.key+'\')" style="flex-shrink:0;padding:0 16px;background:#c8f060;border:none;border-radius:8px;color:#0f0f13;font-weight:700;font-size:16px;cursor:pointer">＋</button>'+
            '</div>')+
      '</div>'+
    '</div>';
  }).join('');
  SHOP_REFBOOKS.forEach(function(book){ renderRefbookItemsShop(book.id, book.key); });
}
// Каталог товаров (iz_goods_derevo/iz_goods_dr) в «Настройках» раньше рендерился только из
// localStorage — на устройстве, которое давно не получало обновлений (слушатель не успел/не
// смог достучаться, офлайн и т.п.), список молча оставался старым: не показывал только что
// добавленные позиции с другого устройства. Теперь при раскрытии именно этих двух разделов
// сначала подтягиваем свежие данные прямо с сервера (как в «Применить артикулы задним числом»),
// а не полагаемся на то, что локальный кэш когда-нибудь сам досинхронизируется.
function toggleRefbookShop(id, key){
  var body=document.getElementById('rbBody_'+id), arr=document.getElementById('rbArr_'+id);
  if(!body) return;
  var open = body.style.display!=='none';
  body.style.display = open?'none':'block';
  if(arr) arr.style.transform = open?'':'rotate(90deg)';
  if(!open && (key==='iz_goods_derevo' || key==='iz_goods_dr')){
    _refreshGoodsCatalogFromServer(key, function(){ renderRefbookItemsShop(id, key); _reconcileRefbookTombstones(key); });
  }
}
// Наименование, которое есть в базе, но числится и в списке удалённых, — живое: админ видит его
// в базе. Убираем такие имена из облачного списка удалённых (только админ), чтобы список не
// противоречил базе — по нему, например, не даётся заново автоматически завести «удалённое» имя.
function _reconcileRefbookTombstones(key){
  if(!(session && session.role==='shopadmin')) return;
  var tombKey = key+'_deleted';
  var tombs = JSON.parse(localStorage.getItem(tombKey)||'[]');
  if(!tombs.length) return;
  var alive = {};
  getRefBook(key).forEach(function(c){ var n = String((c&&c.name)||c||'').toLowerCase().trim(); if(n) alive[n]=true; });
  var cleaned = tombs.filter(function(n){ return !alive[n]; });
  if(cleaned.length===tombs.length) return;
  localStorage.setItem(tombKey, JSON.stringify(cleaned));
  var tombDocKey = key==='iz_goods_derevo'?'goods_derevo_deleted':(key==='iz_goods_dr'?'goods_dr_deleted':'refbook_deleted_'+key);
  try{ db.collection('iz_settings').doc(tombDocKey).set({deleted:cleaned, updatedAt:new Date().toISOString()}, {merge:true}); }catch(e){}
  try{ logAction('REFBOOK_TOMBSTONES_CLEANED', {key:key, restored:tombs.filter(function(n){ return alive[n]; })}); }catch(e){}
}
// Обобщила с двух жёстко зашитых ключей (goods_derevo/goods_dr) — понадобилось и для iz_materials
// (проверка породы при продаже читает getSpecies(), который читает как раз iz_materials, и должен
// быть таким же свежим, как сам каталог товаров).
var _REFRESH_DOC_BY_KEY = {iz_goods_derevo:'goods_derevo', iz_goods_dr:'goods_dr', iz_materials:'materials'};
function _refreshGoodsCatalogFromServer(key, cb){
  var docName = _REFRESH_DOC_BY_KEY[key] || key.replace(/^iz_/,'');
  db.collection('iz_settings').doc(docName).get({source:'server'}).then(function(snap){
    if(snap.exists && snap.data().data!==undefined){
      localStorage.setItem(key, JSON.stringify(snap.data().data));
    }
    if(cb) cb();
  }).catch(function(){ if(cb) cb(); });
}
var _nfAutoSyncedOnce = false;
function toggleSettingsSection(id){
  var body=document.getElementById('ssBody_'+id), arr=document.getElementById('ssArr_'+id);
  if(!body) return;
  var open = body.style.display!=='none';
  body.style.display = open?'none':'block';
  if(arr) arr.style.transform = open?'':'rotate(90deg)';
  if(id==='namefix' && !open && !_nfAutoSyncedOnce){
    _nfAutoSyncedOnce = true;
    try{ nfSyncFromServer(); }catch(e){}
  }
  if(id==='actionlog' && !open && !_alRawLog.length){
    try{ setAlPeriod('week', document.getElementById('alPeriod_week')); }catch(e){}
  }
  if(id==='tovaraudit' && !open){
    try{ _renderTaShopChips(); }catch(e){}
  }
  if(id==='invhistory' && !open){
    try{ _renderIhShopChips(); }catch(e){}
  }
}
function updateSettingsSectionCount(id, count){
  var el=document.getElementById('ssCount_'+id);
  if(el) el.textContent = count+' записей';
}
function renderRefbookItemsShop(bookId, key){
  if(key==='iz_goods_derevo' || key==='iz_goods_dr'){ renderGoodsCatalogGrouped(bookId, key); return; }
  var c = document.getElementById('rbItems_'+bookId); if(!c) return;
  var items = getRefBook(key);
  if(!items.length){ c.innerHTML='<div style="font-size:11px;color:#555568;padding:6px 0">Нет записей</div>'; return; }
  var sorted = items.slice().sort(function(a,b){
    var na=(a.name||a).toLowerCase(), nb=(b.name||b).toLowerCase();
    return na.localeCompare(nb,'ru');
  });
  c.innerHTML = sorted.map(function(item, sortedIdx){
    var name = item.name||item;
    var realIdx = items.indexOf(item);
    if(realIdx<0) realIdx = items.findIndex(function(it){ return (it.name||it)===(item.name||item); });
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px;background:#13131a;border-radius:8px;margin-bottom:6px">'+
      '<div style="font-size:12px">'+name+'</div>'+
      '<button onclick="deleteRefbookItemShop(\''+bookId+'\','+realIdx+',\''+key+'\')" style="background:none;border:none;color:#f06060;font-size:14px;cursor:pointer;padding:4px">✕</button>'+
    '</div>';
  }).join('');
}
function renderGoodsCatalogGrouped(bookId, key){
  var c = document.getElementById('rbItems_'+bookId); if(!c) return;
  var items = getRefBook(key);
  if(!items.length){ c.innerHTML='<div style="font-size:11px;color:#555568;padding:6px 0">Нет записей</div>'; return; }
  var isDr = key==='iz_goods_dr';
  var isWood = key==='iz_goods_derevo';
  var datalistId = 'rbCatList_'+bookId;
  window._rbCatOpen = window._rbCatOpen || {};
  var allCatsForList = [];
  items.forEach(function(it){ var cat=(it.category||'').trim(); if(cat && allCatsForList.indexOf(cat)<0) allCatsForList.push(cat); });
  function renderGroup(subItems, richTemplate, sectionKey){
    var groups = {};
    subItems.forEach(function(it){
      var cat = (it.category||'').trim() || 'Без категории';
      if(!groups[cat]) groups[cat] = [];
      groups[cat].push(it);
    });
    var catNames = Object.keys(groups).sort(function(a,b){
      if(a==='Без категории') return 1;
      if(b==='Без категории') return -1;
      return a.localeCompare(b,'ru');
    });
    var out = '';
    catNames.forEach(function(cat){
      var list = groups[cat].slice().sort(function(a,b){
        if(richTemplate){
          if(isDr){
            var pa=a.price||0, pb=b.price||0;
            if(pa!==pb) return pa-pb;
            return (a.name||a).toLowerCase().localeCompare((b.name||b).toLowerCase(),'ru');
          }
          var na=(a.name||a).toLowerCase(), nb=(b.name||b).toLowerCase();
          if(na!==nb) return na.localeCompare(nb,'ru');
          return (a.species||'').toLowerCase().localeCompare((b.species||'').toLowerCase(),'ru');
        }
        return (a.name||a).toLowerCase().localeCompare((b.name||b).toLowerCase(),'ru');
      });
      var gid = bookId+'__'+sectionKey+'__'+cat;
      var open = window._rbCatOpen[gid]===true;
      out += '<div onclick="toggleGoodsCategoryGroup(this)" data-book="'+bookId+'" data-key="'+key+'" data-cat="'+cat.replace(/"/g,'&quot;')+'" data-section="'+sectionKey+'" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;padding:8px 6px;margin:10px 0 4px;background:#1a1a22;border-radius:8px">'+
        '<span style="font-size:11px;color:'+(cat==='Без категории'?'#8888aa':'#c8f060')+';font-weight:700;text-transform:uppercase;letter-spacing:.5px">'+cat+' ('+list.length+')</span>'+
        '<span style="color:#8888aa;font-size:11px">'+(open?'▾':'▸')+'</span>'+
      '</div>';
      if(open){
        list.forEach(function(item){
          var realIdx = items.indexOf(item);
          var name = item.name||item;
          if(richTemplate){
            out += '<div style="padding:8px;background:#13131a;border-radius:8px;margin-bottom:6px">'+
              '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">'+
                '<input type="text" value="'+name.replace(/"/g,'&quot;')+'" placeholder="Наименование" onchange="setRefbookItemName(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="flex:1;min-width:0;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:12px;padding:6px 7px">'+
                '<button onclick="deleteRefbookItemShop(\''+bookId+'\','+realIdx+',\''+key+'\')" style="background:none;border:none;color:#f06060;font-size:14px;cursor:pointer;padding:4px;flex-shrink:0">✕</button>'+
              '</div>'+
              (isWood ? '<input type="text" value="'+(item.species||'').replace(/"/g,'&quot;')+'" placeholder="Порода" onchange="setRefbookItemSpecies(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="width:100%;margin-bottom:6px;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:12px;padding:6px 7px;box-sizing:border-box">' : '')+
              '<div style="display:flex;gap:6px">'+
                '<input type="number" value="'+(item.price!=null?item.price:'')+'" placeholder="Цена" onchange="setRefbookItemPrice(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="width:80px;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 6px;flex-shrink:0">'+
                '<input type="text" value="'+(item.article||'').replace(/"/g,'&quot;')+'" placeholder="Артикул" onchange="setRefbookItemArticle(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="width:90px;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 6px;flex-shrink:0">'+
                '<input type="text" list="'+datalistId+'" value="'+(item.category||'').replace(/"/g,'&quot;')+'" placeholder="Категория" onchange="setRefbookItemCategory(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="flex:1;min-width:0;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 6px">'+
              '</div>'+
            '</div>';
          } else {
            out += '<div style="display:flex;align-items:center;gap:6px;padding:8px;background:#13131a;border-radius:8px;margin-bottom:6px">'+
              '<div style="flex:1;font-size:12px;min-width:0;word-break:break-word">'+name+'</div>'+
              '<input type="text" list="'+datalistId+'" value="'+(item.category||'').replace(/"/g,'&quot;')+'" placeholder="Категория" onchange="setRefbookItemCategory(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="width:110px;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 6px;flex-shrink:0">'+
              '<button onclick="deleteRefbookItemShop(\''+bookId+'\','+realIdx+',\''+key+'\')" style="background:none;border:none;color:#f06060;font-size:14px;cursor:pointer;padding:4px;flex-shrink:0">✕</button>'+
            '</div>';
          }
        });
      }
    });
    return out;
  }
  var html = '<datalist id="'+datalistId+'">'+allCatsForList.map(function(c){ return '<option value="'+c.replace(/"/g,'&quot;')+'">'; }).join('')+'</datalist>';
  if(isWood){
    // Два раздела: просто названия (артикул присвоит система при приёмке, или он уже с изделия
    // из мастерской) — и позиции с артикулом, который она вносит сама вручную (перенос старых
    // записей через аудит наименований). У «с артикулом» группировка не по категории (Категория
    // тут вообще не используется — раньше туда вписывали название вручную, чтобы хоть как-то
    // сгруппировать), а по названию, и внутри названия — по породе: так у одного «Лопатка» сразу
    // видно все породы и их варианты цены/артикула, без ручной подмены категории.
    var simple = items.filter(function(it){ return !it.article; });
    var rich = items.filter(function(it){ return !!it.article; });
    html += '<div style="font-size:12px;font-weight:700;color:#f0f0f8;margin:6px 0 2px;padding:6px 4px;border-bottom:1px solid #2e2e3e">📋 Просто наименования ('+simple.length+')</div>'+
      '<div style="font-size:10px;color:#8888aa;padding:0 4px 8px">Без артикула — присвоится системой при приёмке на магазине, либо изделие уже с артикулом из мастерской</div>'+
      renderGroup(simple, false, 'simple')+
      '<div style="font-size:12px;font-weight:700;color:#f0f0f8;margin:16px 0 2px;padding:6px 4px;border-bottom:1px solid #2e2e3e">🔢 С артикулом вручную ('+rich.length+')</div>'+
      _rbRichWoodGroup(rich, items, bookId, key);
  } else {
    html += renderGroup(items, isDr, 'main');
  }
  c.innerHTML = html;
}
function _rbRichWoodGroup(rich, allItems, bookId, key){
  var byName = {};
  rich.forEach(function(it){
    var nm = (it.name||'').trim() || '—';
    if(!byName[nm]) byName[nm] = [];
    byName[nm].push(it);
  });
  var names = Object.keys(byName).sort(function(a,b){ return a.toLowerCase().localeCompare(b.toLowerCase(),'ru'); });
  window._rbRichNameOpen = window._rbRichNameOpen || {};
  return names.map(function(nm){
    var group = byName[nm];
    var gid = bookId+'__richname__'+nm;
    var open = window._rbRichNameOpen[gid]===true;
    var esc = nm.replace(/'/g,"\\'");
    var head = '<div onclick="toggleRichNameGroup(\''+bookId+'\',\''+key+'\',\''+esc+'\')" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;padding:8px 6px;margin:10px 0 4px;background:#1a1a22;border-radius:8px">'+
      '<span style="font-size:11px;color:#c8f060;font-weight:700;text-transform:uppercase;letter-spacing:.5px">'+nm+' ('+group.length+')</span>'+
      '<span style="color:#8888aa;font-size:11px">'+(open?'▾':'▸')+'</span>'+
    '</div>';
    if(!open) return head;
    var bySpecies = {};
    group.forEach(function(it){
      var sp = (it.species||'').trim() || '—';
      if(!bySpecies[sp]) bySpecies[sp] = [];
      bySpecies[sp].push(it);
    });
    var species = Object.keys(bySpecies).sort(function(a,b){
      if(a==='—') return 1; if(b==='—') return -1;
      return a.toLowerCase().localeCompare(b.toLowerCase(),'ru');
    });
    window._rbRichSpeciesOpen = window._rbRichSpeciesOpen || {};
    var body = species.map(function(sp){
      var rows = bySpecies[sp].slice().sort(function(a,b){ return (a.price||0)-(b.price||0); });
      var spGid = bookId+'__richspecies__'+nm+'__'+sp;
      var spOpen = window._rbRichSpeciesOpen[spGid]===true;
      var spEsc = sp.replace(/'/g,"\\'");
      var spHead = '<div onclick="toggleRichSpeciesGroup(\''+bookId+'\',\''+key+'\',\''+esc+'\',\''+spEsc+'\')" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;padding:7px 10px 7px 18px">'+
        '<span style="font-size:10.5px;font-weight:700;color:'+(sp==='—'?'#8888aa':'#f0c060')+'">'+(sp==='—'?'❓ Без породы':'🪵 '+sp)+' ('+rows.length+')</span>'+
        '<span style="display:flex;align-items:center;gap:8px">'+
          (spOpen?'<button onclick="event.stopPropagation();renumberRichSpecies(\''+bookId+'\',\''+key+'\',\''+esc+'\',\''+spEsc+'\')" style="background:none;border:1px solid #60c8f0;border-radius:6px;padding:2px 6px;font-size:10px;color:#60c8f0;cursor:pointer">🔢 Перенумеровать по цене</button>':'')+
          '<span style="color:#8888aa;font-size:10px">'+(spOpen?'▾':'▸')+'</span>'+
        '</span>'+
      '</div>';
      if(!spOpen) return spHead;
      var rowHtml = function(item){
        var realIdx = allItems.indexOf(item);
        return '<div style="display:flex;align-items:center;gap:4px;padding:4px 10px 4px 18px">'+
          '<input type="text" value="'+(item.article||'').replace(/"/g,'&quot;')+'" placeholder="№" onchange="setRefbookItemArticle(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="width:100px;flex-shrink:0;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 5px">'+
          '<input type="text" value="'+(item.name||'').replace(/"/g,'&quot;')+'" placeholder="Наименование" onchange="setRefbookItemName(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="flex:1;min-width:36px;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 6px">'+
          '<input type="number" value="'+(item.price!=null?item.price:'')+'" placeholder="Цена" onchange="setRefbookItemPrice(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="width:48px;flex-shrink:0;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 5px">'+
          '<input type="text" value="'+(item.species||'').replace(/"/g,'&quot;')+'" placeholder="Порода" onchange="setRefbookItemSpecies(\''+bookId+'\','+realIdx+',\''+key+'\',this.value)" style="width:56px;flex-shrink:0;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 5px">'+
          '<button onclick="deleteRefbookItemShop(\''+bookId+'\','+realIdx+',\''+key+'\')" style="background:none;border:none;color:#f06060;font-size:13px;cursor:pointer;padding:2px;flex-shrink:0">✕</button>'+
        '</div>';
      };
      // Внутри породы — ценовые подгруппы (0–1000, 1100–2000, свыше 2000), свёрнуты; одна — без заголовка
      var bands = _priceBands(rows, function(it){ return it.price; });
      if(bands.length<=1) return spHead + rows.map(rowHtml).join('');
      window._rbRichBandOpen = window._rbRichBandOpen || {};
      return spHead + bands.map(function(b){
        var bGid = spGid+'__'+b.idx;
        var bOpen = window._rbRichBandOpen[bGid]===true;
        return '<div onclick="toggleRichBandGroup(\''+bookId+'\',\''+key+'\',\''+bGid.replace(/\\/g,'\\\\').replace(/'/g,"\\'")+'\')" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;padding:6px 10px 6px 30px">'+
            '<span style="font-size:10.5px;font-weight:700;color:#60c8f0">💰 '+b.label+' ('+b.rows.length+')</span>'+
            '<span style="color:#8888aa;font-size:10px">'+(bOpen?'▾':'▸')+'</span>'+
          '</div>'+(bOpen ? b.rows.map(rowHtml).join('') : '');
      }).join('');
    }).join('');
    return head + '<div style="background:#13131a;border-radius:8px;margin-bottom:6px">'+body+'</div>';
  }).join('');
}
function toggleRichNameGroup(bookId, key, name){
  window._rbRichNameOpen = window._rbRichNameOpen || {};
  var gid = bookId+'__richname__'+name;
  window._rbRichNameOpen[gid] = !(window._rbRichNameOpen[gid]===true);
  renderGoodsCatalogGrouped(bookId, key);
}
function toggleRichBandGroup(bookId, key, gid){
  window._rbRichBandOpen = window._rbRichBandOpen || {};
  window._rbRichBandOpen[gid] = !(window._rbRichBandOpen[gid]===true);
  renderGoodsCatalogGrouped(bookId, key);
}
function toggleRichSpeciesGroup(bookId, key, name, species){
  window._rbRichSpeciesOpen = window._rbRichSpeciesOpen || {};
  var gid = bookId+'__richspecies__'+name+'__'+species;
  window._rbRichSpeciesOpen[gid] = !(window._rbRichSpeciesOpen[gid]===true);
  renderGoodsCatalogGrouped(bookId, key);
}
function _drArticleTaken(key, article, excludeIdx){
  var norm = (article||'').trim().toLowerCase();
  if(!norm) return null;
  var items = getRefBook(key);
  for(var i=0;i<items.length;i++){
    if(i===excludeIdx) continue;
    if((items[i].article||'').trim().toLowerCase()===norm) return items[i];
  }
  return null;
}
function setRefbookItemName(bookId, idx, key, value){
  var items = getRefBook(key);
  var it = items[idx]; if(!it) return;
  value = (value||'').trim();
  if(!value){ showToast('Наименование не может быть пустым'); renderRefbookItemsShop(bookId,key); return; }
  it.name = value;
  saveRefBookShop(key, items);
  _clearRefbookTombstone(key, value);
  showToast('✅ Наименование: '+value);
}
function setRefbookItemPrice(bookId, idx, key, value){
  var items = getRefBook(key);
  var it = items[idx]; if(!it) return;
  var price = parseFloat(value);
  it.price = isNaN(price) ? 0 : price;
  saveRefBookShop(key, items);
  showToast('✅ Цена обновлена');
}
function setRefbookItemArticle(bookId, idx, key, value){
  var items = getRefBook(key);
  var it = items[idx]; if(!it) return;
  value = (value||'').trim();
  if(value){
    var taken = _drArticleTaken(key, value, idx);
    if(taken){ showToast('⚠️ Артикул «'+value+'» уже занят: «'+taken.name+'» ('+(taken.price||0)+'₽)'); renderRefbookItemsShop(bookId,key); return; }
  }
  var oldArt = String(it.article||'').trim();
  if(oldArt && oldArt!==value && !confirm('Ручная смена артикула меняет только справочник: приёмки, продажи и остатки останутся с «'+oldArt+'» и будут указывать не на ту позицию.\n\nЧтобы упорядочить номера породы, лучше нажмите «🔢 Перенумеровать по цене» — она меняет и записи.\n\nВсё равно сменить только в справочнике?')){ renderRefbookItemsShop(bookId,key); return; }
  it.article = value;
  saveRefBookShop(key, items);
  showToast(value?'✅ Артикул: '+value:'✅ Артикул снят');
}
// «🔢 Перенумеровать по цене» — порода в справочнике «С артикулом вручную» нумеруется заново
// (ПрефиксNN по возрастанию цены), и одним проходом тот же артикул меняется во всех записях:
// накладные (items/acceptedItems), журналы смен, подсчёты инвентаризаций и остатки магазинов.
// Раньше артикул правили руками по одной строке — справочник менялся, а старые записи оставались
// со старым номером и начинали указывать на соседнюю позицию (НожОльха01 по 400 ₽ после того,
// как 01 стал 350 ₽). Поштучно так и не сделать: 01→02 при живом 02 слило бы две позиции.
function _artPrefixOf(rows){
  var cnt = {};
  rows.forEach(function(it){ var m = String(it.article||'').trim().match(/^(.*?\D)\d+$/); if(m) cnt[m[1]] = (cnt[m[1]]||0)+1; });
  return Object.keys(cnt).sort(function(a,b){ return cnt[b]-cnt[a]; })[0] || '';
}
function renumberRichSpecies(bookId, key, name, species){
  var items = getRefBook(key);
  var sp = species==='—' ? '' : species;
  var rows = items.filter(function(it){ return (String(it.name||'').trim()||'—')===name && String(it.species||'').trim()===sp && !/^\d+$/.test(String(it.article||'').trim()); });
  if(!rows.length) return;
  var prefix = _artPrefixOf(rows);
  prefix = (prompt('Начало артикула для «'+name+(sp?' · '+sp:' · без породы')+'» (номер допишется 01, 02, … по возрастанию цены):', prefix)||'').trim();
  if(!prefix) return;
  rows.sort(function(a,b){ return (parseFloat(a.price)||0)-(parseFloat(b.price)||0) || String(a.article||'').localeCompare(String(b.article||'')); });
  var width = Math.max(2, String(rows.length).length);
  var map = {}, plan = [];
  rows.forEach(function(it, i){
    var n = String(i+1); while(n.length<width) n = '0'+n;
    var na = prefix+n, oa = String(it.article||'').trim();
    plan.push({it:it, na:na});
    if(oa && oa!==na) map[oa] = na;
  });
  // новый артикул не должен совпасть с позицией другой группы
  var mine = rows.map(function(it){ return it; });
  var clash = items.filter(function(it){ return mine.indexOf(it)<0 && plan.some(function(p){ return String(it.article||'').trim().toLowerCase()===p.na.toLowerCase(); }); });
  if(clash.length){ alert('Артикул «'+clash[0].article+'» уже занят другой позицией: «'+clash[0].name+(clash[0].species?' · '+clash[0].species:'')+'». Выберите другое начало артикула.'); return; }
  if(!plan.some(function(p){ return String(p.it.article||'').trim()!==p.na; })){ showToast('Нумерация уже по порядку'); return; }
  var preview = plan.map(function(p){ var oa = String(p.it.article||'').trim(); return (oa||'(пусто)')+(oa!==p.na?' → '+p.na:' — без изменений')+' · '+(p.it.price||0)+'₽'; }).join('\n');
  if(!confirm('Перенумеровать «'+name+(sp?' · '+sp:'')+'»:\n\n'+preview+'\n\nАртикулы поменяются и во всех приёмках, продажах, списаниях, инвентаризациях и остатках магазинов. Во время замены не правьте справочник и не закрывайте приложение.')) return;
  // Статус на экране не исчезает, пока замена не закончится (тост гаснет через 3 с — и было непонятно, идёт ли что-то).
  var st = document.createElement('div');
  st.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:99999;background:#1a2e1a;border:2px solid #60f090;color:#60f090;border-radius:14px;padding:16px 20px;font-size:14px;font-weight:700;max-width:86vw;text-align:center;box-shadow:0 6px 30px rgba(0,0,0,.6)';
  document.body.appendChild(st);
  var stage = function(t){ st.textContent = '⏳ Перенумеровываю «'+name+(sp?' · '+sp:'')+'»… '+t; };
  stage('');
  _artRenameEverywhere(map, stage).then(function(r){
    if(st.parentNode) st.parentNode.removeChild(st);
    if(!r.ok){
      try{ logAction('ARTICLE_RENUMBER_FAIL', {name:name, species:sp, map:map, error:r.error}); }catch(e){}
      alert('❌ Перенумеровать не удалось: '+r.error+'.\nНичего не изменено — ни справочник, ни записи. Попробуйте ещё раз.'); return;
    }
    var fresh = getRefBook(key);
    plan.forEach(function(p){ var t = fresh.find(function(x){ return x.id && x.id===p.it.id; }) || fresh[items.indexOf(p.it)]; if(t) t.article = p.na; });
    saveRefBookShop(key, fresh);
    try{ logAction('ARTICLE_RENUMBER', {name:name, species:sp, map:map, shifts:r.shifts, invoices:r.invoices, counts:r.counts, stock:r.stock}); }catch(e){}
    renderRefbookItemsShop(bookId, key);
    alert('✅ Перенумеровано «'+name+(sp?' · '+sp:'')+'».\nИзменено записей: в сменах — '+r.shifts+', в накладных — '+r.invoices+', в инвентаризациях — '+r.counts+', позиций на складе — '+r.stock+'.');
  }).catch(function(e){
    if(st.parentNode) st.parentNode.removeChild(st);
    alert('⚠️ Ошибка после замены: '+((e&&e.message)||e)+'. Записи могли уже поменяться — сообщите администратору, справочник проверьте вручную.');
  });
}
// map {старый артикул: новый} — меняет артикулы во всех записях по свежим копиям из облака.
// Каждое значение ищется по исходному тексту ровно один раз, поэтому цепочки 01→02, 02→03 не сливаются.
// Чтение и запись — напрямую через REST API Firestore, а не через SDK: первое нажатие 04.11 на
// iPad «молча» зависло на чтении всех смен через SDK (ни ошибки, ни результата). Запись — один
// documents:commit (всё или ничего) с проверкой «документ не менялся с момента чтения»; повтор безопасен.
// onStage(text) — что сейчас происходит (для статуса на экране).
var _FS_REST = 'https://firestore.googleapis.com/v1/projects/izhitsa-6327c/databases/(default)/documents';
function _fsRestKey(){ try{ return firebase.app().options.apiKey; }catch(e){ return 'AIzaSyD0hKs-O5hmIFNb1cFLp0_73-tiylQx6Jw'; } }
function _fsRestFetch(url, opts){
  var ctl = (typeof AbortController!=='undefined') ? new AbortController() : null;
  var timer = setTimeout(function(){ if(ctl) ctl.abort(); }, 60000);
  opts = opts||{}; if(ctl) opts.signal = ctl.signal;
  return fetch(url, opts).then(function(r){
    clearTimeout(timer);
    return r.json().then(function(j){
      if(!r.ok){ var m = (j && j.error && (j.error.status+': '+j.error.message)) || ('HTTP '+r.status); throw new Error(m); }
      return j;
    });
  }, function(e){ clearTimeout(timer); throw new Error(e && e.name==='AbortError' ? 'сервер не ответил за 60 с' : 'нет сети ('+((e&&e.message)||e)+')'); });
}
function _fsRestList(col){
  var out = [];
  function page(tok){
    return _fsRestFetch(_FS_REST+'/'+col+'?pageSize=300&key='+_fsRestKey()+(tok?'&pageToken='+encodeURIComponent(tok):'')).then(function(j){
      out = out.concat(j.documents||[]);
      return j.nextPageToken ? page(j.nextPageToken) : out;
    });
  }
  return page('');
}
function _fsVal(v){
  if(!v) return null;
  if('stringValue' in v) return v.stringValue;
  if('integerValue' in v) return parseInt(v.integerValue,10);
  if('doubleValue' in v) return v.doubleValue;
  if('booleanValue' in v) return v.booleanValue;
  if('nullValue' in v) return null;
  if('timestampValue' in v) return v.timestampValue;
  if('mapValue' in v){ var o = {}, f = v.mapValue.fields||{}; Object.keys(f).forEach(function(k){ o[k] = _fsVal(f[k]); }); return o; }
  if('arrayValue' in v) return (v.arrayValue.values||[]).map(_fsVal);
  return null;
}
function _fsNum(v){ return v ? (parseFloat(v.integerValue!=null?v.integerValue:v.doubleValue)||0) : 0; }
var _diffAuditRows = [];
function initDiffAuditShops(){
  var select = document.getElementById('diffAuditShop');
  if(!select || select.options.length) return;
  select.innerHTML = getShopNames().map(function(shop){ return '<option value="'+_iaEsc(shop)+'">'+_iaEsc(shop)+'</option>'; }).join('')+
    '<option value="">Все магазины</option>';
}
function _diffAuditCollect(shifts,shop,from,to){
  var out = [];
  shifts.forEach(function(sh){
    var shiftId = sh.id||sh._id;
    if(!shiftId || sh._deleted || (shop && sh.shopName!==shop) || (from && sh.date<from) || (to && sh.date>to)) return;
    (sh.journal||[]).forEach(function(e,entryIndex){
      if(e.type!=='sale' && e.type!=='writeoff') return;
      var base = {shiftId:shiftId,shop:sh.shopName,date:sh.date,closed:sh.status!=='open'&&!!sh.closedAt,
        entryIndex:entryIndex,entryId:e.id,kind:e.type,time:e.ts};
      var items = (e.items||[]).flatMap(function(item,index){
        return item.hasDiff?[Object.assign({},base,{itemIndex:index,itemId:item.id,value:item})]:[];
      });
      if(items.length) out.push.apply(out,items);
      else if(e.hasDiff) out.push(Object.assign({},base,{itemIndex:-1,value:e}));
    });
  });
  return out.sort(function(a,b){ return String(b.date||'').localeCompare(String(a.date||'')); });
}
async function loadDiffAudit(button){
  if(!session || session.role!=='shopadmin') return;
  initDiffAuditShops();
  var shop = gv('diffAuditShop'), from = gv('diffAuditFrom'), to = gv('diffAuditTo');
  var status = document.getElementById('diffAuditStatus');
  if(from && to && from>to){ status.textContent = 'Проверьте даты'; return; }
  button.disabled = true;
  _diffAuditRows = [];
  document.getElementById('diffAuditResults').textContent = '';
  status.textContent = 'Ищу отметки в сменах…';
  try{
    var filters = [];
    function add(field,op,value){
      if(value) filters.push({fieldFilter:{field:{fieldPath:field},op:op,value:{stringValue:value}}});
    }
    // Диапазон дат ограничивает чтение на сервере. Фильтр магазина применяется после запроса
    // по одному полю, чтобы не зависеть от наличия составного индекса Firestore.
    if(from || to){ add('date','GREATER_THAN_OR_EQUAL',from); add('date','LESS_THAN_OR_EQUAL',to); }
    else add('shopName','EQUAL',shop);
    var docs;
    if(!filters.length){
      docs = await _fsRestList('iz_shifts');
    }else{
      var q = {from:[{collectionId:'iz_shifts'}],where:filters.length===1 ? filters[0] :
        {compositeFilter:{op:'AND',filters:filters}}};
      var response = await _fsRestFetch(_FS_REST+':runQuery?key='+encodeURIComponent(_fsRestKey()), {
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:q})
      });
      docs = response.filter(function(x){ return x.document; }).map(function(x){ return x.document; });
    }
    var shifts = docs.map(function(doc){
      return Object.assign(_fsVal({mapValue:{fields:doc.fields}}),{id:doc.name.split('/').pop()});
    });
    _diffAuditRows = _diffAuditCollect(shifts,shop,from,to);
    _renderDiffAudit();
  }catch(err){
    var message = /429|RESOURCE_EXHAUSTED/i.test(err.message) ?
      'Лимит чтения Firestore исчерпан.' : 'Сервер не отдал смены: '+err.message+'.';
    _diffAuditRows = _diffAuditCollect(getShifts(),shop,from,to);
    _renderDiffAudit(message);
  }
  finally{ button.disabled = false; }
}
function _renderDiffAudit(cacheMessage){
  var pending = _diffAuditRows.filter(function(row){ return !row.reviewed; }).length;
  document.getElementById('diffAuditStatus').textContent = cacheMessage ?
    cacheMessage+' Показаны только сохранённые на устройстве смены. Найдено отметок: '+pending+'. Для подтверждения повторите поиск, когда сервер будет доступен.' :
    (pending ? 'На проверку: '+pending : 'Красных отметок для проверки нет');
  document.getElementById('diffAuditResults').innerHTML = _diffAuditRows.map(function(row,i){
    var x = row.value, label = row.kind==='sale'?'Продажа':'Списание';
    var title = [x.num||x.article||x.artNum, x.name||x.label, x.species].filter(Boolean).join(' · ');
    var time = row.time ? new Date(row.time).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}) : '';
    return '<div class="card" style="border-color:'+(row.reviewed?'#60f090':'#f06060')+'">'+
      '<div style="font-size:11px;color:#8888aa">'+_iaEsc([row.shop,row.date,time,label].filter(Boolean).join(' · '))+'</div>'+
      '<b>'+_iaEsc(title||label)+'</b><div style="font-size:11px;color:#8888aa">'+
      _iaEsc(x.price!=null?fmt(x.price)+' × '+(x.qty||1):fmt(x.amount||0))+'</div>'+
      '<p style="margin:5px 0;color:#f0a060">'+_iaEsc(x.diffNote||'Запись отмечена как расхождение')+'</p>'+
      '<button type="button" class="btn sec" onclick="openShiftView(this.dataset.shift)" data-shift="'+_iaEsc(row.shiftId)+'">Открыть смену</button>'+
      (cacheMessage?'':row.reviewed?'<p style="color:#60f090">✓ Проверено</p>':row.closed?
        '<button type="button" class="btn" onclick="approveDiffAudit('+i+',this)">Подтвердить и снять отметку</button>':
        '<p style="color:#8888aa">Подтверждение после закрытия смены</p>')+
      '<p data-diff-status role="status"></p></div>';
  }).join('');
}
function _diffAuditUpdate(doc,row,who,at){
  var sh = _fsVal({mapValue:{fields:doc.fields}});
  if(sh._deleted || sh.status==='open' || !sh.closedAt) throw new Error('Смена не закрыта или удалена');
  var entries = doc.fields.journal.arrayValue.values;
  var current = sh.journal||[];
  var ei = row.entryId ? current.findIndex(function(e){return e.id===row.entryId;}) : row.entryIndex;
  var entry = current[ei];
  if(!entry || entry.type!==row.kind) throw new Error('Запись изменилась. Обновите результаты.');
  var eFields = entries[ei].mapValue.fields;
  var target = eFields;
  var value = entry;
  if(row.itemIndex>=0){
    var items = entry.items||[];
    var ii = row.itemId ? items.findIndex(function(it){return it.id===row.itemId;}) : row.itemIndex;
    value = items[ii];
    if(!value) throw new Error('Позиция изменилась. Обновите результаты.');
    target = eFields.items.arrayValue.values[ii].mapValue.fields;
  }
  if(!value.hasDiff || !_invOpeningEqual(value,row.value)) throw new Error('Данные изменились. Обновите результаты.');
  target.diffReviewed = {mapValue:{fields:{
    at:{stringValue:at},by:{stringValue:who},note:{stringValue:value.diffNote||''}
  }}};
  target.hasDiff = {booleanValue:false};
  delete target.diffNote;
  if(row.itemIndex>=0){
    value.hasDiff = false;
    eFields.hasDiff = {booleanValue:entry.items.some(function(it){return !!it.hasDiff;})};
  }
  eFields.editedAt = {stringValue:at};
  return {journal:doc.fields.journal,editedAt:{stringValue:at}};
}
async function approveDiffAudit(index,button){
  var row = _diffAuditRows[index];
  if(!row || row.reviewed || !row.closed || !session || session.role!=='shopadmin') return;
  var status = button.parentElement.querySelector('[data-diff-status]');
  var secret = '?key='+encodeURIComponent(_fsRestKey());
  button.disabled = true;
  status.textContent = 'Сохраняю подтверждение…';
  try{
    var doc = await _fsRestFetch(_FS_REST+'/iz_shifts/'+encodeURIComponent(row.shiftId)+secret);
    var at = new Date().toISOString();
    var changed = _diffAuditUpdate(doc,row,session.name||session.sellerName||'Администратор',at);
    await _fsRestFetch(_FS_REST+':commit'+secret,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({writes:[{update:{name:doc.name,fields:changed},
        updateMask:{fieldPaths:Object.keys(changed)},currentDocument:{updateTime:doc.updateTime}}]})});
    row.reviewed = true;
    var fresh = _fsVal({mapValue:{fields:Object.assign({},doc.fields,changed)}});
    fresh.id = row.shiftId;
    try{ _applyServerShiftCopies([fresh],true); }catch(err){ console.warn(err); }
    _renderDiffAudit();
  }catch(err){ status.textContent = 'Не удалось подтвердить: '+err.message; }
  finally{ button.disabled = false; }
}
function _artRenameEverywhere(map, onStage){
  var res = {shifts:0, invoices:0, counts:0, stock:0, ok:false, error:''};
  if(!Object.keys(map).length){ res.ok = true; return Promise.resolve(res); }
  onStage = onStage || function(){};
  var now = new Date().toISOString(), writes = [], after = [];
  // поля артикула у позиции (в «сыром» виде REST: {num:{stringValue:…}})
  function fixRawItem(f){
    if(!f) return 0; var n = 0;
    ['num','article','artNum'].forEach(function(k){ var v = f[k] && f[k].stringValue!=null ? String(f[k].stringValue).trim() : ''; if(v && map.hasOwnProperty(v)){ f[k] = {stringValue:map[v]}; n++; } });
    return n ? 1 : 0;
  }
  function rawList(v){ return (v && v.arrayValue && v.arrayValue.values) || []; }
  function fixRawList(v){ return rawList(v).reduce(function(s,x){ return s+(x.mapValue ? fixRawItem(x.mapValue.fields) : 0); },0); }
  function fixItem(it){
    if(!it) return 0; var n = 0;
    ['num','article','artNum'].forEach(function(f){ var v = String(it[f]==null?'':it[f]).trim(); if(v && map.hasOwnProperty(v)){ it[f] = map[v]; n++; } });
    return n ? 1 : 0;
  }
  function fixList(list){ return (list||[]).reduce(function(s,it){ return s+fixItem(it); },0); }
  function addWrite(doc, mask){
    var fields = {}; mask.forEach(function(k){ if(doc.fields[k]) fields[k] = doc.fields[k]; });
    writes.push({update:{name:doc.name, fields:fields}, updateMask:{fieldPaths:Object.keys(fields)}, currentDocument:{updateTime:doc.updateTime}});
  }
  function idOf(doc){ return doc.name.split('/').pop(); }
  onStage('Читаю смены (1 из 5)…');
  return _fsRestList('iz_shifts').then(function(docs){
    docs.forEach(function(doc){
      var f = doc.fields||{};
      var n = rawList(f.journal).reduce(function(s,e){ return s+(e.mapValue ? fixRawList((e.mapValue.fields||{}).items) : 0); },0);
      if(!n) return;
      res.shifts += n; f.updatedAt = {stringValue:now}; doc.fields = f;
      addWrite(doc, ['journal','updatedAt']);
      var id = idOf(doc);
      after.push(function(){
        var shifts = getShifts(), sh = shifts.find(function(x){ return (x.id||x._id)===id; });
        if(sh){ (sh.journal||[]).forEach(function(e){ fixList(e.items); }); saveShifts(shifts); }
        if(typeof _currentShiftView!=='undefined' && _currentShiftView && (_currentShiftView.id||_currentShiftView._id)===id) (_currentShiftView.journal||[]).forEach(function(e){ fixList(e.items); });
      });
    });
    onStage('Читаю накладные (2 из 5)…');
    return Promise.all(['iz_manual_invoices','iz_invoices'].map(function(col){
      return _fsRestList(col).then(function(docs){
        docs.forEach(function(doc){
          var f = doc.fields||{};
          var n = fixRawList(f.items) + fixRawList(f.acceptedItems);
          if(!n) return;
          res.invoices += n;
          addWrite(doc, ['items','acceptedItems']);
          var id = idOf(doc);
          after.push(function(){
            var all = JSON.parse(localStorage.getItem(col)||'[]');
            var li = all.find(function(i){ return String(i.id||i._id)===String(id); });
            if(li){ fixList(li.items); fixList(li.acceptedItems); localStorage.setItem(col, JSON.stringify(all)); }
          });
        });
      });
    }));
  }).then(function(){
    onStage('Читаю инвентаризации (3 из 5)…');
    return _fsRestList('iz_inventory_counts').then(function(docs){
      docs.forEach(function(doc){
        var f = doc.fields||{}, mask = [];
        ['num','itemKey'].forEach(function(k){ var v = f[k] && f[k].stringValue!=null ? String(f[k].stringValue).trim() : ''; if(v && map.hasOwnProperty(v)){ f[k] = {stringValue:map[v]}; mask.push(k); } });
        if(!mask.length) return;
        res.counts++; addWrite(doc, mask);
      });
    });
  }).then(function(){
    onStage('Читаю остатки магазинов (4 из 5)…');
    // Остатки: ключ позиции = артикул. Новый словарь собирается целиком из старого, так что
    // перестановка номеров внутри породы не сливает позиции; совпадение с «чужим» ключом — складываем.
    return Promise.all(Object.keys(getStock()||{}).map(function(shopName){
      var docId = 'stock_'+shopName.replace(/\s+/g,'_');
      return _fsRestFetch(_FS_REST+'/iz_settings/'+encodeURIComponent(docId)+'?key='+_fsRestKey()).then(function(doc){
        var f = doc.fields||{}, items = (f.items && f.items.mapValue && f.items.mapValue.fields) || {}, out = {}, n = 0;
        Object.keys(items).forEach(function(k){
          var e = items[k], nk = map.hasOwnProperty(k) ? map[k] : k;
          if(nk!==k){ e = JSON.parse(JSON.stringify(e)); e.mapValue = e.mapValue||{fields:{}}; e.mapValue.fields = e.mapValue.fields||{}; e.mapValue.fields.num = {stringValue:nk}; n++; }
          if(out[nk]){
            var t = out[nk].mapValue.fields, s2 = (e.mapValue||{}).fields||{};
            t.qty = {integerValue:String(Math.round(_fsNum(t.qty)+_fsNum(s2.qty)))};
            ['lastReceived','lastSold'].forEach(function(d){ var a1 = (t[d]&&t[d].stringValue)||'', b1 = (s2[d]&&s2[d].stringValue)||''; if(b1>a1) t[d] = {stringValue:b1}; });
          } else out[nk] = e;
        });
        if(!n) return;
        res.stock += n;
        f.items = {mapValue:{fields:out}}; f.updatedAt = {stringValue:now}; doc.fields = f;
        addWrite(doc, ['items','updatedAt']);
        after.push(function(){ var local = getStock(); local[shopName] = _fsVal(f.items); (typeof _safeLocalSet==='function'?_safeLocalSet:localStorage.setItem.bind(localStorage))('iz_stock', JSON.stringify(local)); });
      }).catch(function(e){ if(/NOT_FOUND/.test(e.message)) return; throw e; });
    }));
  }).then(function(){
    if(!writes.length){ res.ok = true; return res; }
    if(writes.length>450){ res.error = 'слишком много документов ('+writes.length+')'; return res; }
    onStage('Записываю '+writes.length+' док. (5 из 5)…');
    return _fsRestFetch(_FS_REST+':commit?key='+_fsRestKey(), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({writes:writes})}).then(function(){
      res.ok = true;
      after.forEach(function(f){ try{ f(); }catch(e){} });
      return res;
    });
  }).catch(function(e){
    var m = (e && e.message) || String(e);
    if(/FAILED_PRECONDITION/.test(m)) m = 'пока шло чтение, кто-то изменил смену или склад';
    res.ok = false; res.error = m; return res;
  });
}
function setRefbookItemSpecies(bookId, idx, key, value){
  var items = getRefBook(key);
  var it = items[idx]; if(!it) return;
  it.species = (value||'').trim();
  saveRefBookShop(key, items);
  showToast('✅ Порода обновлена');
}
// Раздел «с артикулом вручную» — для переноса старых записей (аудит наименований): артикул
// известен заранее и вводится вручную, как у ДР Товара, плюс порода (у дерева она обязательна).
// При вводе подряд нескольких экземпляров одной породы/названия по разным ценам (как «ЛопаткаОрех01
// … 08») не нужно каждый раз перепечатывать название и породу — форма после добавления держит их,
// сбрасывает только цену и предлагает следующий номер артикула (если он оканчивается на цифры).
function _incrementArticle(article){
  var m = String(article||'').match(/^(.*?)(\d+)$/);
  if(!m) return '';
  var prefix = m[1], digits = m[2];
  var next = String(parseInt(digits,10)+1);
  while(next.length < digits.length) next = '0'+next;
  return prefix + next;
}
// Подсказки для «Позиция с артикулом вручную»: наименование — из справочника Дерева, порода — из
// справочника пород. Список виден сразу при касании поля (выбрать из того, что есть), при вводе —
// фильтруется по словам. Своё значение вписать по-прежнему можно.
function _rbWdSugg(bookId, key, f){
  var input = document.getElementById('rbWd'+f+'_'+bookId), box = document.getElementById('rbWd'+f+'_'+bookId+'_sugg');
  if(!input || !box) return;
  var seen = {}, list = [];
  var src = f==='Name' ? getRefBook(key).map(function(c){ return c && (c.name||(typeof c==='string'?c:'')); }) : getSpecies();
  src.forEach(function(n){ n = String(n||'').trim(); var k = n.toLowerCase(); if(n && !seen[k]){ seen[k] = true; list.push(n); } });
  var words = (input.value||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
  var m = list.filter(function(n){ var l = n.toLowerCase(); return words.every(function(w){ return l.indexOf(w)>=0; }); });
  m.sort(function(a,b){
    var ai = words.length ? a.toLowerCase().indexOf(words[0]) : 0, bi = words.length ? b.toLowerCase().indexOf(words[0]) : 0;
    return ai!==bi ? ai-bi : a.localeCompare(b,'ru');
  });
  if(!m.length || (m.length===1 && m[0].toLowerCase()===(input.value||'').trim().toLowerCase())){ box.style.display='none'; box.innerHTML=''; return; }
  box.innerHTML = m.map(function(n){
    return '<div onclick="_rbWdPick(\''+bookId+'\',\''+key+'\',\''+f+'\',\''+n.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;')+'\')" style="padding:9px 12px;font-size:13px;color:#f0f0f8;border-bottom:1px solid #2e2e3e;cursor:pointer">'+n.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</div>';
  }).join('');
  box.style.display = 'block';
}
function _rbWdHideSugg(bookId, f){
  setTimeout(function(){ var box = document.getElementById('rbWd'+f+'_'+bookId+'_sugg'); if(box) box.style.display='none'; }, 200);
}
function _rbWdPick(bookId, key, f, val){
  var input = document.getElementById('rbWd'+f+'_'+bookId); if(input) input.value = val;
  var box = document.getElementById('rbWd'+f+'_'+bookId+'_sugg'); if(box) box.style.display='none';
  // Наименование и порода выбраны, артикул пуст — подставляем следующий после последнего такого же
  // (Ложка · Каштан: ЛожКаш13 → ЛожКаш14).
  var nm = ((document.getElementById('rbWdName_'+bookId)||{}).value||'').trim().toLowerCase();
  var sp = ((document.getElementById('rbWdSpecies_'+bookId)||{}).value||'').trim().toLowerCase();
  var artEl = document.getElementById('rbWdArticle_'+bookId);
  if(nm && sp && artEl && !artEl.value.trim()){
    var last = null, lastN = -1;
    getRefBook(key).forEach(function(c){
      if(!c || !c.article || (c.name||'').trim().toLowerCase()!==nm || (c.species||'').trim().toLowerCase()!==sp) return;
      var mm = String(c.article).match(/(\d+)$/); var n = mm ? parseInt(mm[1],10) : -1;
      if(n>lastN){ lastN = n; last = c.article; }
    });
    if(last) artEl.value = _incrementArticle(last);
  }
  var next = f==='Name' ? document.getElementById('rbWdSpecies_'+bookId) : document.getElementById('rbWdPrice_'+bookId);
  if(next && !next.value) try{ next.focus(); }catch(e){}
}
function addWoodGoodsVariant(bookId, key){
  var nameEl = document.getElementById('rbWdName_'+bookId);
  var speciesEl = document.getElementById('rbWdSpecies_'+bookId);
  var artEl = document.getElementById('rbWdArticle_'+bookId);
  var priceEl = document.getElementById('rbWdPrice_'+bookId);
  var name = (nameEl&&nameEl.value||'').trim();
  var species = (speciesEl&&speciesEl.value||'').trim();
  var article = (artEl&&artEl.value||'').trim();
  var price = parseFloat(priceEl&&priceEl.value);
  if(!name){ showToast('Введите наименование'); return; }
  if(!article){ showToast('Введите артикул'); return; }
  if(!price || price<=0){ showToast('Введите цену'); return; }
  // Без породы — переходный артикул для старых приёмок/продаж, где порода не указана (аудит
  // «Применить артикулы задним числом» сопоставляет такие записи по наименованию+цене). Явно спрашиваем:
  // раньше порода была обязательной, и привязать к артикулу 1291 шт. «без породы» было нечем.
  if(!species && !confirm('Добавить «'+name+' · '+price+'₽» БЕЗ породы (артикул '+article+')?\n\nТакой артикул привяжется к старым приёмкам и продажам «'+name+'» по '+price+'₽, где порода не указана.')) return;
  var taken = _drArticleTaken(key, article, -1);
  if(taken){ showToast('⚠️ Артикул «'+article+'» уже занят: «'+taken.name+'» ('+(taken.price||0)+'₽)'); return; }
  // Одно и то же название+порода — это не обязательно одна и та же вещь: разные физические
  // экземпляры (доски одной породы, например) законно стоят по-разному и у каждого свой
  // артикул, точно как у ДР Товара несколько цен под одним названием. Блокируем только точное
  // совпадение название+порода+цена — это уже похоже на случайный повтор, а не на новый экземпляр.
  var existing = getRefBook(key);
  var norm = name.toLowerCase().trim(), normSp = species.toLowerCase().trim();
  var exactDup = existing.find(function(c){ return (c.name||'').toLowerCase().trim()===norm && (c.species||'').toLowerCase().trim()===normSp && (c.price||0)===price; });
  if(exactDup){ showToast('Уже есть «'+name+' · '+(species||'без породы')+'» по цене '+price+'₽ — артикул '+(exactDup.article||'—')); return; }
  var items2 = getRefBook(key);
  items2.push({id:uid(), name:name, species:species, price:price, article:article});
  items2.sort(function(a,b){ return (a.name||'').toLowerCase().localeCompare((b.name||'').toLowerCase(),'ru'); });
  saveRefBookShop(key, items2);
  _clearRefbookTombstone(key, name);
  if(artEl) artEl.value=_incrementArticle(article);
  if(priceEl){ priceEl.value=''; priceEl.focus(); }
  renderRefbookItemsShop(bookId,key);
  updateRefbookCountShop(bookId,key);
  showToast('✅ Добавлено: '+name+' · '+(species||'без породы')+' · '+price+'₽ · арт. '+article);
}
function addDrGoodsVariant(bookId, key){
  var nameEl = document.getElementById('rbDrName_'+bookId);
  var priceEl = document.getElementById('rbDrPrice_'+bookId);
  var artEl = document.getElementById('rbDrArticle_'+bookId);
  var name = (nameEl&&nameEl.value||'').trim();
  var price = parseFloat(priceEl&&priceEl.value);
  var article = (artEl&&artEl.value||'').trim();
  if(!name){ showToast('Введите наименование'); return; }
  if(!price || price<=0){ showToast('Введите цену'); return; }
  if(!article){ showToast('Введите артикул'); return; }
  var taken = _drArticleTaken(key, article, -1);
  if(taken){ showToast('⚠️ Артикул «'+article+'» уже занят: «'+taken.name+'» ('+(taken.price||0)+'₽)'); return; }
  var existing = getRefBook(key);
  var norm = name.toLowerCase();
  var exactSamePrice = existing.find(function(c){ return (c.name||'').toLowerCase().trim()===norm && (c.price||0)===price; });
  if(exactSamePrice){ showToast('Уже есть «'+name+'» по цене '+price+'₽ (артикул '+(exactSamePrice.article||'—')+')'); return; }
  var hasExactName = existing.some(function(c){ return (c.name||'').toLowerCase().trim()===norm; });
  function doAdd(finalName){
    var items2 = getRefBook(key);
    items2.push({id:uid(), name:finalName, price:price, article:article});
    items2.sort(function(a,b){ return (a.name||'').toLowerCase().localeCompare((b.name||'').toLowerCase(),'ru'); });
    saveRefBookShop(key, items2);
    _clearRefbookTombstone(key, finalName);
    if(artEl) artEl.value=_incrementArticle(article);
    if(priceEl){ priceEl.value=''; priceEl.focus(); }
    renderRefbookItemsShop(bookId,key);
    updateRefbookCountShop(bookId,key);
    showToast('✅ Добавлено: '+finalName+' · '+price+'₽ · арт. '+article);
  }
  if(!hasExactName){
    var closeMatch=null, bestScore=0;
    existing.forEach(function(c){
      var sc=nameSimilarity(norm,(c.name||'').toLowerCase().trim());
      if(sc>bestScore){ bestScore=sc; closeMatch=c; }
    });
    if(bestScore>=0.65 && closeMatch){
      showDupWarning(name, closeMatch.name, function(useExisting){
        doAdd(useExisting ? closeMatch.name : name);
      });
      return;
    }
  }
  doAdd(name);
}
function toggleGoodsCategoryGroup(headerEl){
  var bookId = headerEl.getAttribute('data-book');
  var key = headerEl.getAttribute('data-key');
  var cat = headerEl.getAttribute('data-cat');
  var section = headerEl.getAttribute('data-section') || 'main';
  var gid = bookId+'__'+section+'__'+cat;
  window._rbCatOpen = window._rbCatOpen || {};
  window._rbCatOpen[gid] = !(window._rbCatOpen[gid]===true);
  renderGoodsCatalogGrouped(bookId, key);
}
function setRefbookItemCategory(bookId, idx, key, value){
  var items = getRefBook(key);
  var it = items[idx]; if(!it) return;
  value = (value||'').trim();
  if(value) it.category = value; else delete it.category;
  saveRefBookShop(key, items);
  showToast(value?'✅ Категория: '+value:'✅ Категория снята');
}
function _clearRefbookTombstone(key, name){
  var norm = (name||'').toLowerCase().trim();
  if(!norm) return;
  var tombKey = key+'_deleted';
  var tombs = JSON.parse(localStorage.getItem(tombKey)||'[]');
  var idx = tombs.indexOf(norm);
  if(idx<0) return;
  tombs.splice(idx,1);
  localStorage.setItem(tombKey, JSON.stringify(tombs));
  var tombDocKey = key==='iz_goods_derevo'?'goods_derevo_deleted':(key==='iz_goods_dr'?'goods_dr_deleted':'refbook_deleted_'+key);
  try{ db.collection('iz_settings').doc(tombDocKey).set({deleted:tombs,updatedAt:new Date().toISOString()},{merge:true}); }catch(e){}
}
function addRefbookItemShop(bookId, key){
  var input = document.getElementById('rbNew_'+bookId);
  var value = (input.value||'').trim();
  if(!value){ showToast('Введите значение'); return; }
  var existing = getRefBook(key);
  var norm = value.toLowerCase().trim();
  var exact = existing.find(function(c){ return (c.name||c).toLowerCase().trim()===norm; });
  if(exact){ showToast('Уже есть: «'+(exact.name||exact)+'»'); input.value=''; return; }
  var closeMatch=null, bestScore=0;
  existing.forEach(function(c){
    var sc=nameSimilarity(norm,(c.name||c).toLowerCase().trim());
    if(sc>bestScore){ bestScore=sc; closeMatch=c; }
  });
  if(bestScore>=0.65 && closeMatch){
    showDupWarning(value, closeMatch.name||closeMatch, function(useExisting){
      if(!useExisting){
        var items2=getRefBook(key);
        items2.push({id:uid(),name:value});
        items2.sort(function(a,b){return (a.name||a).toLowerCase().localeCompare((b.name||b).toLowerCase(),'ru');});
        saveRefBookShop(key,items2);
        _clearRefbookTombstone(key,value);
        renderRefbookItemsShop(bookId,key);
        updateRefbookCountShop(bookId,key);
        showToast('✅ Сохранено');
      }
      input.value='';
    });
    return;
  }
  var items = getRefBook(key);
  items.push({id:uid(), name:value});
  items.sort(function(a,b){ return (a.name||a).toLowerCase().localeCompare((b.name||b).toLowerCase(),'ru'); });
  saveRefBookShop(key, items);
  _clearRefbookTombstone(key, value);
  input.value='';
  renderRefbookItemsShop(bookId, key);
  updateRefbookCountShop(bookId, key);
  showToast('✅ Сохранено');
}
function deleteRefbookItemShop(bookId, idx, key){
  var items = getRefBook(key);
  var deleted = items.splice(idx,1);
  var tombKey = key+'_deleted';
  var tombs = JSON.parse(localStorage.getItem(tombKey)||'[]');
  if(deleted.length){
    var dname = (deleted[0].name||deleted[0]||'').toLowerCase().trim();
    if(dname && tombs.indexOf(dname)<0) tombs.push(dname);
    localStorage.setItem(tombKey, JSON.stringify(tombs));
    var tombDocKey = key==='iz_goods_derevo'?'goods_derevo_deleted':(key==='iz_goods_dr'?'goods_dr_deleted':'refbook_deleted_'+key);
    try{ db.collection('iz_settings').doc(tombDocKey).set({deleted:tombs,updatedAt:new Date().toISOString()},{merge:true}); }catch(e){}
  }
  saveRefBookShop(key, items);
  renderRefbookItemsShop(bookId, key);
  updateRefbookCountShop(bookId, key);
  showToast('✅ Удалено и сохранено');
}
function _nfCollectMatches(predicate){
  var matches = {};
  function addMatch(name, qty, ref){
    if(!name || !predicate(name)) return;
    if(!matches[name]) matches[name] = {name:name, count:0, qty:0, refs:[]};
    matches[name].count++;
    matches[name].qty += (qty||0);
    matches[name].refs.push(ref);
  }
  getShifts().forEach(function(sh){
    (sh.journal||[]).forEach(function(e){
      if(e.type==='sale' || e.type==='writeoff'){
        (e.items||[]).forEach(function(it, idx){
          addMatch(it.name, it.qty||1, {kind:'shift', shiftId:(sh.id||sh._id), entryId:e.id, itemIdx:idx});
        });
      } else if(e.type==='staff' && e.item){
        addMatch(e.item, e.qty||1, {kind:'shift-staff', shiftId:(sh.id||sh._id), entryId:e.id});
      }
    });
  });
  JSON.parse(localStorage.getItem('iz_invoices')||'[]').forEach(function(inv){
    (inv.items||[]).forEach(function(it, idx){
      addMatch(it.name, it.qty||1, {kind:'invoice', invId:(inv.id||inv._id), itemIdx:idx});
    });
  });
  JSON.parse(localStorage.getItem('iz_manual_invoices')||'[]').forEach(function(inv){
    (inv.items||[]).forEach(function(it, idx){
      addMatch(it.name, it.qty||1, {kind:'manual_invoice', invId:(inv.id||inv._id), itemIdx:idx});
    });
  });
  ['iz_goods_derevo','iz_goods_dr','iz_goods'].forEach(function(key){
    getRefBook(key).forEach(function(it){
      addMatch(it.name||it, 0, {kind:'catalog', bookKey:key});
    });
  });
  return matches;
}
function nfSyncFromServer(){
  var btn = document.getElementById('nfSyncBtn');
  var status = document.getElementById('nfSyncStatus');
  if(typeof db==='undefined' || !db){ showToast('Нет подключения к базе'); return; }
  if(btn){ btn.disabled=true; btn.textContent='⏳ Обновляю...'; }
  if(status){ status.style.display='block'; status.textContent='⏳ Загружаю смены, накладные и справочники с сервера...'; }
  var tasks = [];
  tasks.push(new Promise(function(resolve){
    try{ if(typeof syncShiftsFromFirestore==='function'){ syncShiftsFromFirestore(); }
    }catch(e){}
    setTimeout(resolve, 1500);
  }));
  // Смены старше живого окна (14 дней) лежат в архивном кэше телефона и раньше этой кнопкой не
  // обновлялись — после замены названия на другом устройстве (или правки продавцом) здесь оставались
  // старые копии, и «исправленное» название продолжало находиться.
  tasks.push(db.collection('iz_shifts').where('date','<',_shiftsLiveSyncCutoff()).get({source:'server'}).then(function(snap){
    var tomb = {}; getShiftTombstones().forEach(function(id){ tomb[id]=true; });
    var localIds = {}; JSON.parse(localStorage.getItem('iz_shifts')||'[]').forEach(function(s){ localIds[s.id||s._id]=true; });
    window._extraArchiveShifts = snap.docs.map(function(d){ return Object.assign({_id:d.id, _archiveOnly:true}, d.data()); })
      .filter(function(s){ return !tomb[s._id] && !localIds[s._id]; });
    if(typeof _persistExtraArchiveShifts==='function') _persistExtraArchiveShifts();
  }).catch(function(){}));
  ['iz_invoices','iz_manual_invoices'].forEach(function(col){
    tasks.push(db.collection(col).get({source:'server'}).then(function(snap){
      var arr = snap.docs.map(function(d){ var v=d.data(); v.id=d.id; return v; });
      localStorage.setItem(col, JSON.stringify(arr));
    }).catch(function(){}));
  });
  [['iz_goods_derevo','goods_derevo'],['iz_goods_dr','goods_dr'],['iz_goods','goods']].forEach(function(pair){
    tasks.push(db.collection('iz_settings').doc(pair[1]).get({source:'server'}).then(function(snap){
      if(snap.exists && snap.data().data) localStorage.setItem(pair[0], JSON.stringify(snap.data().data));
    }).catch(function(){}));
  });
  tasks.push(db.collection('iz_settings').doc('nf_reviewed_names').get({source:'server'}).then(function(snap){
    if(snap.exists && snap.data().names){
      var remote = snap.data().names;
      var local = getNfReviewedNames();
      var merged = local.slice();
      remote.forEach(function(n){ if(merged.indexOf(n)<0) merged.push(n); });
      localStorage.setItem('iz_nf_reviewed_names', JSON.stringify(merged));
    }
  }).catch(function(){}));
  var _nfSyncTimeout = new Promise(function(resolve){ setTimeout(function(){ resolve('timeout'); }, 15000); });
  Promise.race([Promise.all(tasks), _nfSyncTimeout]).then(function(result){
    if(btn){ btn.disabled=false; btn.textContent='🔄 Обновить данные с сервера перед поиском'; }
    if(status){ status.textContent = result==='timeout' ? '⚠️ Сервер отвечает слишком долго — часть данных могла не обновиться, попробуйте ещё раз' : '✅ Данные обновлены с сервера'; }
    try{ renderRefbookSections(); }catch(e){} // иначе видимый список "Наименование товаров" остаётся со старой картиной
    searchItemNameOccurrences();
  });
}
var _nfSearchDebounceTimer = null;
function _nfSearchDebounced(){
  clearTimeout(_nfSearchDebounceTimer);
  _nfSearchDebounceTimer = setTimeout(searchItemNameOccurrences, 350);
}
var _nfSort = 'count';
function _nfSetSort(mode){
  _nfSort = mode;
  ['count','alpha'].forEach(function(m){
    var btn = document.getElementById('nfSort_'+m);
    if(!btn) return;
    var active = m===mode;
    btn.style.borderWidth = active?'2px':'1px';
    btn.style.background = active?'#1e2a14':'#22222e';
    btn.style.color = active?'#c8f060':'#8888aa';
    btn.style.borderColor = active?'#c8f060':'#2e2e3e';
    btn.style.fontWeight = active?'700':'400';
  });
  searchItemNameOccurrences();
}
function getNfReviewedNames(){
  try{ return JSON.parse(localStorage.getItem('iz_nf_reviewed_names')||'[]'); }catch(e){ return []; }
}
function markNameReviewed(btn){
  var name = btn.getAttribute('data-name');
  var norm = name.toLowerCase().trim();
  var list = getNfReviewedNames();
  if(list.indexOf(norm)<0){
    list.push(norm);
    localStorage.setItem('iz_nf_reviewed_names', JSON.stringify(list));
    try{ db.collection('iz_settings').doc('nf_reviewed_names').set({names:list,updatedAt:new Date().toISOString()}); }catch(e){}
  }
  showToast('✅ Отмечено проверенным: '+name);
  searchItemNameOccurrences();
}
function unmarkNameReviewed(btn){
  var name = btn.getAttribute('data-name');
  var norm = name.toLowerCase().trim();
  var list = getNfReviewedNames().filter(function(n){ return n!==norm; });
  localStorage.setItem('iz_nf_reviewed_names', JSON.stringify(list));
  try{ db.collection('iz_settings').doc('nf_reviewed_names').set({names:list,updatedAt:new Date().toISOString()}); }catch(e){}
  searchItemNameOccurrences();
}
function searchItemNameOccurrences(){
  var input = document.getElementById('nfSearchInput');
  var c = document.getElementById('nfResults');
  if(!input || !c) return;
  var q = (input.value||'').trim().toLowerCase();
  var matches = _nfCollectMatches(function(name){ return !q || name.toLowerCase().indexOf(q)>=0; });
  var showReviewed = (document.getElementById('nfShowReviewed')||{}).checked;
  var reviewed = getNfReviewedNames();
  var allNames = Object.keys(matches);
  var names = showReviewed ? allNames : allNames.filter(function(n){ return reviewed.indexOf(n.toLowerCase().trim())<0; });
  var hiddenCount = allNames.length - names.length;
  if(!names.length){ c.innerHTML='<div style="font-size:12px;color:#8888aa;padding:8px 0">'+(hiddenCount?'Все найденные названия уже проверены':'Ничего не найдено')+'</div>'; return; }
  if(_nfSort==='alpha') names.sort(function(a,b){ return a.toLowerCase().localeCompare(b.toLowerCase(),'ru'); });
  else names.sort(function(a,b){ return matches[b].count-matches[a].count; });
  var header = !q ? '<div style="font-size:11px;color:#8888aa;margin-bottom:8px">Все наименования, встречающиеся в продажах, списаниях и накладных ('+names.length+(hiddenCount?', проверено и скрыто: '+hiddenCount:'')+')</div>' : '';
  c.innerHTML = header + names.map(function(n){
    var m = matches[n];
    var usageRefs = m.refs.filter(function(r){ return r.kind!=='catalog'; });
    var catalogRefs = m.refs.filter(function(r){ return r.kind==='catalog'; });
    var catalogKeysFound = catalogRefs.reduce(function(acc,r){ if(acc.indexOf(r.bookKey)<0) acc.push(r.bookKey); return acc; },[]);
    var inSellerCatalog = catalogKeysFound.indexOf('iz_goods_derevo')>=0 || catalogKeysFound.indexOf('iz_goods_dr')>=0;
    var inGeneralIndexOnly = !inSellerCatalog && catalogKeysFound.indexOf('iz_goods')>=0;
    var word = usageRefs.length===1?'запись':(usageRefs.length>=2&&usageRefs.length<=4?'записи':'записей');
    var usageLine = usageRefs.length ? (usageRefs.length+' '+word+' · '+m.qty+' шт.') : 'нигде не используется';
    var catalogTag = '';
    if(inSellerCatalog){
      var lbls = catalogKeysFound.map(_nfCatalogLabel).join(', ');
      catalogTag = ' <span style="font-size:10px;color:#60c8f0;font-weight:600">📚 в справочнике ('+lbls+')</span>';
    } else if(inGeneralIndexOnly){
      catalogTag = ' <span style="font-size:10px;color:#f0a060;font-weight:600">📇 только в общем индексе — нет в справочнике товаров</span>';
    }
    var esc = n.replace(/"/g,'&quot;');
    var addBtn = !inSellerCatalog ? '<button onclick="addNameToCatalog(this)" data-name="'+esc+'" style="background:none;border:1px solid #60c8f0;border-radius:8px;padding:5px 10px;color:#60c8f0;font-size:11px;cursor:pointer;white-space:nowrap;flex-shrink:0">➕ В справочник</button>' : '';
    var whoBtn = usageRefs.length ? '<button onclick="showNameSellerBreakdown(this)" data-name="'+esc+'" title="Кто вносил" style="background:none;border:1px solid #a060f0;border-radius:8px;padding:5px 8px;color:#a060f0;font-size:11px;cursor:pointer;white-space:nowrap;flex-shrink:0">👤</button>' : '';
    var isReviewed = reviewed.indexOf(n.toLowerCase().trim())>=0;
    var reviewBtn = isReviewed
      ? '<button onclick="unmarkNameReviewed(this)" data-name="'+esc+'" style="background:none;border:1px solid #8888aa;border-radius:8px;padding:5px 10px;color:#8888aa;font-size:11px;cursor:pointer;white-space:nowrap">↩️ Вернуть в список</button>'
      : '<button onclick="markNameReviewed(this)" data-name="'+esc+'" style="background:none;border:1px solid #60f090;border-radius:8px;padding:5px 10px;color:#60f090;font-size:11px;cursor:pointer;white-space:nowrap">✅ Верно</button>';
    return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px;background:#1a1a22;border:1px solid #2e2e3e;border-radius:10px;margin-bottom:6px;flex-wrap:wrap">'+
      '<div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:700;word-break:break-word">'+n+catalogTag+'</div>'+
      '<div style="font-size:11px;color:#8888aa">'+usageLine+'</div></div>'+
      '<div style="display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap">'+whoBtn+addBtn+reviewBtn+
      '<button onclick="startRenameItemName(this)" data-name="'+esc+'" style="background:none;border:1px solid #c8f060;border-radius:8px;padding:5px 10px;color:#c8f060;font-size:11px;cursor:pointer;white-space:nowrap">✏️ Заменить</button>'+
      '</div>'+
    '</div>';
  }).join('');
}
function _nfCatalogLabel(key){
  return key==='iz_goods_derevo' ? 'Дерево' : key==='iz_goods_dr' ? 'ДР Товар' : 'общий индекс';
}
function toggleNfSellerGroup(headerEl){
  var s = headerEl.getAttribute('data-seller');
  window._nfSellerOpen = window._nfSellerOpen || {};
  window._nfSellerOpen[s] = !(window._nfSellerOpen[s]===true);
  showNameSellerBreakdown({getAttribute:function(){ return window._nfSellerCurrentName; }});
}
function closeNfSellerOverlay(){
  var overlay = document.getElementById('nfSellerOverlay');
  if(overlay) overlay.classList.remove('open');
}
function showNfInvoiceDetail(invId, isManual, preloaded){
  var key = isManual ? 'iz_manual_invoices' : 'iz_invoices';
  var inv = preloaded;
  if(!inv){
    var list = JSON.parse(localStorage.getItem(key)||'[]');
    inv = list.find(function(i){ return (i.id||i._id)===invId; });
  }
  var overlay = document.getElementById('nfSellerOverlay');
  // Раньше этот оверлей заводила только showNameSellerBreakdown — вызов отсюда напрямую (без
  // захода через неё в этой сессии) тихо ничего не показывал. Заводим сами, если его ещё нет.
  if(!overlay){
    overlay = document.createElement('div');
    overlay.id = 'nfSellerOverlay';
    overlay.className = 'mo';
    overlay.onclick = function(e){ if(e.target===overlay) overlay.classList.remove('open'); };
    document.body.appendChild(overlay);
  }
  if(!inv){
    // Локально не нашлось (например, эту накладную ни разу не открывали на этом устройстве) —
    // прежде чем сдаться, спрашиваем сервер напрямую: без этого кнопка «Открыть» из инструментов,
    // которые сканируют облако целиком (аудит задвоений, применение артикулов задним числом),
    // молча ничего бы не показывала для чужих накладных.
    overlay.innerHTML = '<div class="md"><div style="text-align:center;padding:20px;color:#8888aa">⏳ Ищу на сервере...</div></div>';
    overlay.classList.add('open');
    try{
      db.collection(key).doc(invId).get({source:'server'}).then(function(snap){
        if(snap.exists) showNfInvoiceDetail.call(null, invId, isManual, snap.data());
        else {
          overlay.innerHTML = '<div class="md"><div style="display:flex;justify-content:space-between;align-items:center">'+
            '<div style="font-size:15px;font-weight:700">Накладная не найдена</div>'+
            '<button onclick="document.getElementById(\'nfSellerOverlay\').classList.remove(\'open\')" style="background:#22222e;border:1px solid #2e2e3e;border-radius:8px;width:30px;height:30px;color:#8888aa;font-size:16px;cursor:pointer">✕</button>'+
          '</div></div>';
        }
      }).catch(function(){
        overlay.innerHTML = '<div class="md"><div style="text-align:center;padding:20px;color:#f06060">❌ Не удалось загрузить</div></div>';
      });
    }catch(e){}
    return;
  }
  var f2 = function(n){ return Math.round(n||0).toLocaleString('ru-RU')+'₽'; };
  var items = (inv.items||[]).map(function(it){
    var amt = it.amt!=null ? it.amt : (it.price||0)*(it.qty||1);
    return '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #2e2e3e;font-size:12px">'+
      '<span>'+(it.name||'')+(it.qty&&it.qty!==1?' × '+it.qty:'')+'</span><span style="font-weight:700;color:#c8f060">'+f2(amt)+'</span></div>';
  }).join('');
  overlay.innerHTML = '<div class="md">'+
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">'+
      '<div style="font-size:15px;font-weight:700">Накладная '+(inv.num||'')+'</div>'+
      '<button onclick="document.getElementById(\'nfSellerOverlay\').classList.remove(\'open\')" style="background:#22222e;border:1px solid #2e2e3e;border-radius:8px;width:30px;height:30px;color:#8888aa;font-size:16px;cursor:pointer;flex-shrink:0">✕</button>'+
    '</div>'+
    '<div style="font-size:11px;color:#8888aa;margin-bottom:10px">'+(inv.date||inv.acceptedDate||'—')+' · '+(inv.shopName||inv.destName||'—')+(inv.from?' · от '+inv.from:'')+'</div>'+
    (items || '<div style="font-size:12px;color:#8888aa">Нет позиций</div>')+
  '</div>';
  overlay.classList.add('open');
}
function showNameSellerBreakdown(btn){
  var name = btn.getAttribute('data-name');
  window._nfSellerCurrentName = name;
  var matches = _nfCollectMatches(function(n){ return n===name; });
  var m = matches[name];
  var records = [];
  if(m){
    var shifts = getShifts();
    var manInv = JSON.parse(localStorage.getItem('iz_manual_invoices')||'[]');
    var inv = JSON.parse(localStorage.getItem('iz_invoices')||'[]');
    m.refs.forEach(function(r){
      if(r.kind==='catalog') return;
      if(r.kind==='shift' || r.kind==='shift-staff'){
        var sh = shifts.find(function(s){ return (s.id||s._id)===r.shiftId; });
        // Запись в смене мог внести не продавец смены, а администратор (перемещение, закрытие магазина,
        // пропущенная продажа) — раньше её автором всегда показывался продавец смены.
        var se = sh && (sh.journal||[]).find(function(e){ return e.id===r.entryId; });
        var shSeller = ((sh&&sh.sellerName)||'').trim();
        var author = ((se&&(se.addedByAdmin||se.addedBy))||'').trim();
        var notes = [];
        if(author && author!==shSeller) notes.push('в смене '+(shSeller||'—'));
        if(se && se.editedBy && se.editedBy!==(author||shSeller)) notes.push('правил(а) '+se.editedBy);
        records.push({
          who: author||shSeller||'Неизвестно',
          date: (sh&&sh.date)||'',
          shop: (sh&&sh.shopName)||'',
          type: (r.kind==='shift-staff' ? 'Покупка сотрудника (смена)' : (se&&se.type==='sale' ? 'Продажа (смена)' : (se&&se.type==='writeoff' ? (se.transferTo?'Перемещение → '+se.transferTo:'Списание')+' (смена)' : 'Продажа/списание (смена)')))+(notes.length?' · '+notes.join(', '):''),
          openFn: sh ? "closeNfSellerOverlay();openShiftView('"+r.shiftId+"')" : null
        });
      } else if(r.kind==='manual_invoice'){
        var iv = manInv.find(function(i){ return (i.id||i._id)===r.invId; });
        records.push({
          who: ((iv&&(iv.createdBy||iv.acceptedBy))||'').trim()||'Неизвестно',
          date: (iv&&(iv.date||iv.acceptedDate))||'',
          shop: (iv&&(iv.destName||iv.shopName))||'',
          type: 'Накладная'+(iv&&iv.num?' '+iv.num:''),
          openFn: iv ? "showNfInvoiceDetail('"+r.invId+"',true)" : null
        });
      } else if(r.kind==='invoice'){
        var iv2 = inv.find(function(i){ return (i.id||i._id)===r.invId; });
        // Названия в накладной пишет тот, кто её составил; принявший только подтверждает приход
        var ivAuthor = ((iv2&&(iv2.createdBy||iv2.acceptedBy))||'').trim();
        var ivAcc = ((iv2&&iv2.acceptedBy)||'').trim();
        records.push({
          who: ivAuthor||'Неизвестно',
          date: (iv2&&(iv2.date||iv2.acceptedDate))||'',
          shop: (iv2&&(iv2.destName||iv2.shopName))||'',
          type: 'Накладная'+(iv2&&iv2.num?' '+iv2.num:'')+(ivAcc&&ivAcc!==ivAuthor?' · принял(а) '+ivAcc:''),
          openFn: iv2 ? "showNfInvoiceDetail('"+r.invId+"',false)" : null
        });
      }
    });
  }
  var bySeller = {};
  records.forEach(function(rec){ if(!bySeller[rec.who]) bySeller[rec.who]=[]; bySeller[rec.who].push(rec); });
  var sellers = Object.keys(bySeller).sort(function(a,b){ return bySeller[b].length-bySeller[a].length; });
  window._nfSellerOpen = window._nfSellerOpen || {};
  var rows = sellers.map(function(s){
    var recs = bySeller[s].slice().sort(function(a,b){ return (b.date||'').localeCompare(a.date||''); });
    var open = window._nfSellerOpen[s]===true;
    var html = '<div onclick="toggleNfSellerGroup(this)" data-seller="'+s.replace(/"/g,'&quot;')+'" style="display:flex;justify-content:space-between;align-items:center;padding:8px 4px;border-bottom:1px solid #2e2e3e;font-size:13px;cursor:pointer">'+
      '<span>👤 '+s+'</span><span style="display:flex;align-items:center;gap:6px"><span style="font-weight:700;color:#c8f060">'+recs.length+' зап.</span><span style="color:#8888aa;font-size:11px">'+(open?'▾':'▸')+'</span></span></div>';
    if(open){
      html += recs.map(function(rec){
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 8px;margin:4px 0 4px 10px;background:#1a1a22;border-radius:8px;font-size:12px">'+
          '<div style="min-width:0"><div>'+(rec.date||'—')+' · '+(rec.shop||'—')+'</div><div style="color:#8888aa;font-size:11px">'+rec.type+'</div></div>'+
          (rec.openFn ? '<button onclick="'+rec.openFn+'" style="background:none;border:1px solid #60c8f0;border-radius:6px;padding:4px 8px;color:#60c8f0;font-size:11px;cursor:pointer;flex-shrink:0;white-space:nowrap">Открыть →</button>' : '')+
        '</div>';
      }).join('');
    }
    return html;
  }).join('');
  var overlay = document.getElementById('nfSellerOverlay');
  if(!overlay){
    overlay = document.createElement('div');
    overlay.id = 'nfSellerOverlay';
    overlay.className = 'mo';
    overlay.onclick = function(e){ if(e.target===overlay) overlay.classList.remove('open'); };
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = '<div class="md">'+
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">'+
      '<div style="font-size:15px;font-weight:700;word-break:break-word;padding-right:10px">Кто вносил: «'+name+'»</div>'+
      '<button onclick="document.getElementById(\'nfSellerOverlay\').classList.remove(\'open\')" style="background:#22222e;border:1px solid #2e2e3e;border-radius:8px;width:30px;height:30px;color:#8888aa;font-size:16px;cursor:pointer;flex-shrink:0">✕</button>'+
    '</div>'+
    '<div style="font-size:11px;color:#8888aa;margin-bottom:8px">Кто фактически внёс запись (в т.ч. администратор в чужую смену). Нажмите на имя, чтобы увидеть записи и открыть их</div>'+
    (rows || '<div style="font-size:12px;color:#8888aa">Нет данных</div>')+
  '</div>';
  overlay.classList.add('open');
}
function _nfInferGoodsType(name){
  var found = null;
  getShifts().some(function(sh){
    return (sh.journal||[]).some(function(e){
      if(e.type!=='sale' && e.type!=='writeoff') return false;
      return (e.items||[]).some(function(it){ if(it.name===name){ found=it.goodsType; return true; } return false; });
    });
  });
  if(found) return found;
  ['iz_invoices','iz_manual_invoices'].some(function(col){
    return JSON.parse(localStorage.getItem(col)||'[]').some(function(inv){
      return (inv.items||[]).some(function(it){ if(it.name===name){ found=it.goodsType||inv.goodsType; return true; } return false; });
    });
  });
  return found||'derevo';
}
function addNameToCatalog(btn){
  var name = btn.getAttribute('data-name');
  var gt = _nfInferGoodsType(name);
  var key = gt==='dr' ? 'iz_goods_dr' : 'iz_goods_derevo';
  var list = getRefBook(key);
  if(list.some(function(it){ return (it.name||it).toLowerCase().trim()===name.toLowerCase().trim(); })){
    showToast('Уже есть в справочнике'); searchItemNameOccurrences(); return;
  }
  list.push({id:uid(), name:name});
  saveRefBookShop(key, list);
  _clearRefbookTombstone(key, name);
  showToast('✅ Добавлено в справочник ('+(gt==='dr'?'ДР Товар':'Дерево')+'): '+name);
  searchItemNameOccurrences();
}
// Замена — выбором из справочника, а не свободным текстом в prompt(): иначе при исправлении одной
// отсебятины легко завести другую. Похожие на исходное название позиции — вверху списка; своё
// название ввести можно, но с явным предупреждением, что его нет в справочнике.
var _nfRen = null;
function startRenameItemName(btn){
  var oldName = btn.getAttribute('data-name');
  var gt = (typeof _nfInferGoodsType==='function') ? _nfInferGoodsType(oldName) : 'derevo';
  var seen = {}, opts = [];
  [[gt==='dr'?'iz_goods_dr':'iz_goods_derevo', gt==='dr'?'ДР':'Дерево'], [gt==='dr'?'iz_goods_derevo':'iz_goods_dr', gt==='dr'?'Дерево':'ДР']].forEach(function(p){
    getRefBook(p[0]).forEach(function(g){
      var n = String((g&&g.name)||g||'').trim(), k = n.toLowerCase();
      if(!n || seen[k] || n===oldName) return; seen[k] = true;
      opts.push({name:n, book:p[1], main:p[1]===(gt==='dr'?'ДР':'Дерево'), cat:(g&&g.category)||''});
    });
  });
  var o = oldName.toLowerCase();
  // + совпадение по словам (первые 4 буквы): «Доска подача» ближе к «Доска д/подачи», чем к «Доска»
  var toks = function(v){ return v.toLowerCase().split(/[^a-zа-яё0-9]+/i).filter(function(t){ return t.length>=3; }).map(function(t){ return t.slice(0,4); }); };
  var oT = toks(oldName);
  opts.forEach(function(x){
    var xT = toks(x.name), hit = oT.filter(function(t){ return xT.indexOf(t)>=0; }).length;
    x.score = (typeof nameSimilarity==='function' ? nameSimilarity(o, x.name.toLowerCase()) : 0) + hit*0.3 + (x.main?0.05:0);
  });
  opts.sort(function(a,b){ return b.score-a.score || a.name.localeCompare(b.name,'ru'); });
  _nfRen = {oldName:oldName, opts:opts, pick:''};
  var ov = document.getElementById('nfRenameOverlay');
  if(!ov){
    ov = document.createElement('div'); ov.id = 'nfRenameOverlay'; ov.className = 'mo';
    ov.onclick = function(e){ if(e.target===ov) ov.classList.remove('open'); };
    document.body.appendChild(ov);
  }
  var esc = function(v){ return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); };
  ov.innerHTML = '<div class="md">'+
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">'+
      '<div style="font-size:15px;font-weight:700;word-break:break-word;padding-right:10px">Заменить «'+esc(oldName)+'» на:</div>'+
      '<button onclick="document.getElementById(\'nfRenameOverlay\').classList.remove(\'open\')" style="background:#22222e;border:1px solid #2e2e3e;border-radius:8px;width:30px;height:30px;color:#8888aa;font-size:16px;cursor:pointer;flex-shrink:0">✕</button>'+
    '</div>'+
    '<div style="font-size:11px;color:#8888aa;margin-bottom:8px">Выберите название из справочника — похожие вверху</div>'+
    '<input class="fi" id="nfRenQ" placeholder="🔍 Поиск по справочнику" autocomplete="off" oninput="_nfRenList()" style="margin-bottom:6px">'+
    '<div id="nfRenList" style="max-height:45dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;border:1px solid #2e2e3e;border-radius:10px;padding:2px 6px;margin-bottom:8px"></div>'+
    '<div id="nfRenPicked" style="font-size:12px;margin-bottom:8px;min-height:16px"></div>'+
    '<button class="btn" id="nfRenGo" onclick="_nfRenGo()" disabled style="opacity:.5">Заменить</button>'+
  '</div>';
  ov.classList.add('open');
  _nfRenList();
}
function _nfRenList(){
  if(!_nfRen) return;
  var q = String((document.getElementById('nfRenQ')||{}).value||'').trim().toLowerCase();
  var esc = function(v){ return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); };
  var list = _nfRen.opts.filter(function(x){ return !q || x.name.toLowerCase().indexOf(q)>=0; }).slice(0, 60);
  var exact = q && _nfRen.opts.some(function(x){ return x.name.toLowerCase()===q; });
  var html = list.map(function(x, i){
    var idx = _nfRen.opts.indexOf(x);
    return '<div onclick="_nfRenPick('+idx+')" style="display:flex;justify-content:space-between;gap:8px;padding:8px 4px;border-bottom:1px solid #22222e;cursor:pointer;font-size:13px'+(_nfRen.pick===x.name?';background:#2a3a14;border-radius:6px':'')+'">'+
      '<span>'+esc(x.name)+'</span><span style="font-size:10px;color:#8888aa;flex-shrink:0">'+esc(x.book)+(x.cat?' · '+esc(x.cat):'')+'</span></div>';
  }).join('');
  if(q && !exact){
    var raw = String((document.getElementById('nfRenQ')||{}).value||'').trim();
    html += '<div onclick="_nfRenPickCustom()" style="padding:8px 4px;cursor:pointer;font-size:12px;color:#f0a060">✍️ Своё название «'+esc(raw)+'» — его нет в справочнике</div>';
  }
  var el = document.getElementById('nfRenList'); if(el) el.innerHTML = html || '<div style="padding:10px;font-size:12px;color:#8888aa">Ничего не найдено</div>';
}
function _nfRenSetPick(name, custom){
  _nfRen.pick = name; _nfRen.custom = !!custom;
  var p = document.getElementById('nfRenPicked');
  if(p) p.innerHTML = custom ? '<span style="color:#f0a060">⚠️ «'+name.replace(/</g,'&lt;')+'» нет в справочнике — оно будет туда добавлено</span>' : '✅ Заменить на <b>«'+name.replace(/</g,'&lt;')+'»</b>';
  var b = document.getElementById('nfRenGo'); if(b){ b.disabled = false; b.style.opacity = 1; }
  _nfRenList();
}
function _nfRenPick(idx){ var x = _nfRen && _nfRen.opts[idx]; if(x) _nfRenSetPick(x.name, false); }
function _nfRenPickCustom(){ var v = String((document.getElementById('nfRenQ')||{}).value||'').trim(); if(v) _nfRenSetPick(v, true); }
function _nfRenGo(){
  if(!_nfRen || !_nfRen.pick) return;
  var oldName = _nfRen.oldName, newName = _nfRen.pick;
  if(newName===oldName) return;
  if(_nfRen.custom && !confirm('Названия «'+newName+'» нет в справочнике. Заменить на него и добавить его в справочник?')) return;
  var ov = document.getElementById('nfRenameOverlay'); if(ov) ov.classList.remove('open');
  _nfRenameConfirmed(oldName, newName);
}
function _nfRenameConfirmed(oldName, newName){
  var matches = _nfCollectMatches(function(name){ return name===oldName; });
  var m = matches[oldName];
  if(!m || !m.count){ showToast('Не найдено записей для замены'); return; }
  var usageCount = m.refs.filter(function(r){ return r.kind!=='catalog'; }).length;
  var inCatalog = m.refs.some(function(r){ return r.kind==='catalog'; });
  var word = usageCount===1?'записи':(usageCount>=2&&usageCount<=4?'записях':'записях');
  var msg = usageCount
    ? 'Заменить «'+oldName+'» → «'+newName+'» в '+usageCount+' '+word+' ('+m.qty+' шт.)'+(inCatalog?' и в справочнике':'')+'?'
    : 'Переименовать «'+oldName+'» → «'+newName+'» в справочнике товаров (в продажах не встречается)?';
  if(!confirm(msg+'\n\nИзменения применятся локально и в облаке. Отменить массово будет нельзя.')) return;
  _nfExecuteRename(m.refs, oldName, newName);
}
// Замена идёт по свежим копиям из облака, а не по копии в памяти телефона: раньше смена/накладная
// записывались целиком из локального кэша и могли затереть чужие свежие правки, а «принятые позиции»
// накладной (acceptedItems) и склад магазинов не трогались — старое название оставалось на складе и
// при следующей продаже/перемещении по номеру возвращалось в новые записи.
function _nfRenameItems(list, oldName, newName){
  var n = 0;
  (list||[]).forEach(function(it){ if(it && it.name===oldName){ it.name = newName; n++; } });
  return n;
}
function _nfExecuteRename(refs, oldName, newName){
  showToast('⏳ Заменяю...');
  var shiftIds = {}, invIds = {}, manInvIds = {}, catalogKeys = {};
  refs.forEach(function(r){
    if(r.kind==='shift' || r.kind==='shift-staff') shiftIds[r.shiftId]=true;
    else if(r.kind==='invoice') invIds[r.invId]=true;
    else if(r.kind==='manual_invoice') manInvIds[r.invId]=true;
    else if(r.kind==='catalog') catalogKeys[r.bookKey]=true;
  });
  var renamedGt = null, fails = 0;
  var renameJournal = function(jnl){
    var n = 0;
    (jnl||[]).forEach(function(e){
      if(e.type==='sale' || e.type==='writeoff'){
        (e.items||[]).forEach(function(it){ if(it.name===oldName){ it.name=newName; n++; if(!renamedGt) renamedGt = it.goodsType||e.goodsType||null; } });
      } else if(e.type==='staff' && e.item===oldName){ e.item = newName; n++; }
    });
    return n;
  };
  var shiftJobs = Object.keys(shiftIds).map(function(id){
    return db.collection('iz_shifts').doc(id).get({source:'server'}).then(function(snap){
      if(!snap.exists) return 0;
      var jnl = snap.data().journal||[];
      if(!renameJournal(jnl)) return 0;
      return db.collection('iz_shifts').doc(id).set({journal:jnl, updatedAt:new Date().toISOString()}, {merge:true}).then(function(){
        // локальная копия (живое окно или архив) — та же правка
        var shifts = getShifts(), sh = shifts.find(function(x){ return (x.id||x._id)===id; });
        if(sh){ renameJournal(sh.journal); saveShifts(shifts); }
        if(typeof _currentShiftView!=='undefined' && _currentShiftView && (_currentShiftView.id||_currentShiftView._id)===id) renameJournal(_currentShiftView.journal);
        return 1;
      });
    }).catch(function(){ fails++; return 0; });
  });
  var invJobs = [['iz_invoices', invIds], ['iz_manual_invoices', manInvIds]].reduce(function(acc, pair){
    var col = pair[0];
    return acc.concat(Object.keys(pair[1]).map(function(id){
      return db.collection(col).doc(id).get({source:'server'}).then(function(snap){
        if(!snap.exists) return 0;
        var inv = snap.data(), items = inv.items||[], acc2 = inv.acceptedItems||null;
        var n = _nfRenameItems(items, oldName, newName) + (acc2 ? _nfRenameItems(acc2, oldName, newName) : 0);
        if(!n) return 0;
        if(!renamedGt) renamedGt = inv.goodsType||null;
        var patch = {items:items}; if(acc2) patch.acceptedItems = acc2;
        return db.collection(col).doc(id).set(patch, {merge:true}).then(function(){
          var all = JSON.parse(localStorage.getItem(col)||'[]');
          var li = all.find(function(i){ return String(i.id||i._id)===String(id); });
          if(li){ _nfRenameItems(li.items, oldName, newName); _nfRenameItems(li.acceptedItems, oldName, newName); localStorage.setItem(col, JSON.stringify(all)); }
          return 1;
        });
      }).catch(function(){ fails++; return 0; });
    }));
  }, []);
  Promise.all(shiftJobs.concat([Promise.resolve('-')]).concat(invJobs)).then(function(res){
    var cut = shiftJobs.length;
    var nSh = res.slice(0, cut).reduce(function(a,b){ return a+(b||0); },0);
    var nInv = res.slice(cut+1).reduce(function(a,b){ return a+(b||0); },0);
    // склад всех магазинов: иначе по номеру изделия старое название вернётся в следующую продажу
    var stockN = 0;
    try{
      var stock = getStock();
      Object.keys(stock).forEach(function(sn){ Object.keys(stock[sn]||{}).forEach(function(k){ var it = stock[sn][k]; if(it && it.name===oldName){ it.name = newName; stockN++; } }); });
      if(stockN) saveStock(stock);
    }catch(e){}
    var catalogsTouched = 0;
    var catalogKeyList = Object.keys(catalogKeys);
    if(!catalogKeyList.length && renamedGt) catalogKeyList = [renamedGt==='dr'?'iz_goods_dr':'iz_goods_derevo'];
    catalogKeyList.forEach(function(key){
      var list = getRefBook(key);
      var changed = false;
      var normNew = newName.toLowerCase().trim();
      var hadNew = list.some(function(it){ return String(it.name||it).toLowerCase().trim()===normNew; });
      // новое название уже есть в справочнике — старую запись убираем, а не превращаем во второй дубль
      if(hadNew){ var n0 = list.length; list = list.filter(function(it){ return (it.name||it)!==oldName; }); changed = list.length!==n0; }
      else list.forEach(function(it){ if((it.name||it)===oldName){ it.name=newName; changed=true; } });
      var hasNew = list.some(function(it){ return String(it.name||it).toLowerCase().trim()===normNew; });
      if(!hasNew && key!=='iz_goods'){ list.push({id:uid(), name:newName}); changed=true; }
      if(changed){ saveRefBookShop(key, list); _clearRefbookTombstone(key, newName); catalogsTouched++; }
    });
    var itemsBase = JSON.parse(localStorage.getItem('iz_items')||'[]');
    if(_nfRenameItems(itemsBase, oldName, newName)){
      localStorage.setItem('iz_items', JSON.stringify(itemsBase));
      try{ syncSave('iz_items', itemsBase); }catch(e){}
    }
    try{ logAction('ITEM_NAME_RENAME', {from:oldName, to:newName, shifts:nSh, invoices:nInv, stock:stockN, fails:fails}); }catch(e){}
    searchItemNameOccurrences();
    showToast((fails?'⚠️ ':'✅ ')+'Заменено: смен — '+nSh+', накладных — '+nInv+(stockN?', на складе — '+stockN:'')+(catalogsTouched?', справочник обновлён':'')+(fails?' · не получилось: '+fails+' (нет сети?) — повторите замену':''));
  });
}
function _artCollectOccurrences(){
  var occ = [];
  getShifts().forEach(function(sh){
    var shiftId = sh.id||sh._id;
    (sh.journal||[]).forEach(function(e){
      if(e.type!=='sale' && e.type!=='writeoff' && e.type!=='receive') return;
      var entryGt = e.goodsType;
      (e.items||[]).forEach(function(it, idx){
        var gt = it.goodsType||entryGt;
        if(gt!=='dr') return;
        if(it.article||it.num) return;
        if(!it.name || !it.price) return;
        occ.push({
          source: e.type==='sale'?'Продажа':(e.type==='writeoff'?'Списание':'Приход (в смене)'),
          name: it.name, price: it.price, qty: it.qty||1,
          date: sh.date||'', shop: sh.shopName||'', who: sh.sellerName||'',
          ref: {kind:'shift', shiftId:shiftId, entryId:e.id, itemIdx:idx}
        });
      });
    });
  });
  ['iz_manual_invoices','iz_invoices'].forEach(function(col){
    var kind = col==='iz_manual_invoices' ? 'manual_invoice' : 'invoice';
    JSON.parse(localStorage.getItem(col)||'[]').forEach(function(inv){
      var invId = inv.id||inv._id;
      var invGt = inv.goodsType || (inv.category==='dr'?'dr':'derevo');
      (inv.items||[]).forEach(function(it, idx){
        var gt = it.goodsType||invGt;
        if(gt!=='dr') return;
        if(it.article||it.num) return;
        if(!it.name || !it.price) return;
        occ.push({
          source: 'Приход',
          name: it.name, price: it.price, qty: it.qty||1,
          date: inv.date||inv.acceptedDate||'', shop: inv.destName||inv.shopName||'', who: inv.createdBy||inv.acceptedBy||'',
          ref: {kind:kind, invId:invId, itemIdx:idx}
        });
      });
    });
  });
  return occ;
}
function _artApplyArticle(ref, article, newName){
  if(ref.kind==='shift'){
    var shifts = getShifts();
    var sh = shifts.find(function(s){ return (s.id||s._id)===ref.shiftId; });
    if(!sh) return false;
    var e = (sh.journal||[]).find(function(je){ return je.id===ref.entryId; });
    if(!e || !e.items || !e.items[ref.itemIdx]) return false;
    e.items[ref.itemIdx].num = article;
    if(newName) e.items[ref.itemIdx].name = newName;
    saveShifts(shifts);
    try{ db.collection('iz_shifts').doc(ref.shiftId).set({journal: sh.journal}, {merge:true}); }catch(err){}
    return true;
  }
  var col = ref.kind==='manual_invoice' ? 'iz_manual_invoices' : 'iz_invoices';
  var invoices = JSON.parse(localStorage.getItem(col)||'[]');
  var inv = invoices.find(function(i){ return (i.id||i._id)===ref.invId; });
  if(!inv || !inv.items || !inv.items[ref.itemIdx]) return false;
  inv.items[ref.itemIdx].article = article;
  if(newName) inv.items[ref.itemIdx].name = newName;
  localStorage.setItem(col, JSON.stringify(invoices));
  try{ db.collection(col).doc(ref.invId).set(inv,{merge:true}); }catch(err){}
  return true;
}
var _artReviewGroups = []; // ambiguous groups awaiting manual pick
var _artNoCatalog = [];    // names with zero catalog variants
function runArticleAudit(){
  var btn = document.getElementById('artAuditScanBtn');
  var status = document.getElementById('artAuditStatus');
  if(btn){ btn.disabled=true; btn.textContent='⏳ Проверяю...'; }
  if(status){ status.style.display='block'; status.textContent='⏳ Сканирую продажи, приходы и списания...'; }
  setTimeout(function(){
    var occurrences = _artCollectOccurrences();
    var autoCount = 0;
    var ambiguousByKey = {}; // "name||price" -> {name,price,qty,count,refs:[],variants:[]}
    var noCatalogByName = {}; // name -> {count, prices:{price:{count,refs:[]}}}
    occurrences.forEach(function(o){
      var variants = _siGetDrVariants(o.name);
      if(!variants.length){
        if(!noCatalogByName[o.name]) noCatalogByName[o.name] = {count:0, prices:{}};
        noCatalogByName[o.name].count++;
        var pr = Math.round(o.price);
        if(!noCatalogByName[o.name].prices[pr]) noCatalogByName[o.name].prices[pr] = {count:0, refs:[]};
        noCatalogByName[o.name].prices[pr].count++;
        noCatalogByName[o.name].prices[pr].refs.push(o.ref);
        return;
      }
      var article = null;
      if(variants.length===1){
        article = variants[0].article;
      } else {
        var matched = variants.find(function(v){ return Math.round(v.price)===Math.round(o.price); });
        if(matched) article = matched.article;
      }
      if(article){
        if(_artApplyArticle(o.ref, article)) autoCount++;
        return;
      }
      var key = o.name+'||'+Math.round(o.price);
      if(!ambiguousByKey[key]) ambiguousByKey[key] = {name:o.name, price:o.price, count:0, refs:[], variants:variants};
      ambiguousByKey[key].count++;
      ambiguousByKey[key].refs.push(o.ref);
    });
    _artReviewGroups = Object.keys(ambiguousByKey).map(function(k){ return ambiguousByKey[k]; })
      .sort(function(a,b){ return b.count-a.count; });
    _artNoCatalog = Object.keys(noCatalogByName).map(function(n){
      var entry = noCatalogByName[n];
      var priceList = Object.keys(entry.prices).map(function(p){
        return {price:parseFloat(p), count:entry.prices[p].count, refs:entry.prices[p].refs};
      }).sort(function(a,b){ return b.count-a.count; });
      return {name:n, count:entry.count, prices:priceList};
    }).sort(function(a,b){ return b.count-a.count; });
    if(btn){ btn.disabled=false; btn.textContent='🔎 Запустить проверку'; }
    if(status){ status.style.display='none'; }
    showToast('✅ Проверено: '+occurrences.length+' записей · присвоено автоматически: '+autoCount+' · на проверку: '+_artReviewGroups.length+' групп');
    _renderArticleAuditResults();
  }, 30);
}
function _renderArticleAuditResults(){
  var c = document.getElementById('artAuditResults'); if(!c) return;
  if(!_artReviewGroups.length && !_artNoCatalog.length){ c.innerHTML=''; return; }
  var html = '';
  if(_artReviewGroups.length){
    html += '<div style="font-size:11px;color:#f0c060;font-weight:700;margin:6px 0">НА ПРОВЕРКУ ('+_artReviewGroups.length+') — цена не совпала ни с одним вариантом</div>';
    html += _artReviewGroups.map(function(g, gi){
      return '<div style="padding:9px;background:#13131a;border:1px solid #2e2e3e;border-radius:8px;margin-bottom:6px">'+
        '<div style="font-size:12px;font-weight:700">'+g.name+'</div>'+
        '<div style="font-size:11px;color:#8888aa;margin-bottom:6px">введённая цена: '+Math.round(g.price).toLocaleString('ru-RU')+'₽ · встречается '+g.count+' раз</div>'+
        '<div style="display:flex;flex-direction:column;gap:4px">'+
          g.variants.map(function(v){
            return '<button type="button" onclick="_artAssignGroup('+gi+',\''+(v.article||'').replace(/'/g,"\\'")+'\')" style="text-align:left;padding:7px 9px;background:#22222e;border:1px solid #f0c060;border-radius:6px;color:#f0f0f8;font-size:11px;cursor:pointer">Это №'+(v.article||'—')+' · '+Math.round(v.price).toLocaleString('ru-RU')+'₽</button>';
          }).join('')+
        '</div>'+
      '</div>';
    }).join('');
  }
  if(_artNoCatalog.length){
    html += '<div style="font-size:11px;color:#8888aa;font-weight:700;margin:10px 0 6px">НЕТ В СПРАВОЧНИКЕ ('+_artNoCatalog.length+') — если разные цены это на самом деле разные товары под одним названием, исправьте наименование прямо здесь; затем впишите артикул и нажмите «Присвоить»: применится ко всем таким записям</div>';
    html += _artNoCatalog.map(function(n, ni){
      return '<div style="padding:9px;background:#13131a;border-radius:8px;margin-bottom:6px">'+
        '<div style="display:flex;justify-content:space-between;margin-bottom:5px"><span style="font-size:12px;font-weight:700">'+n.name+'</span><span style="color:#8888aa;font-size:11px">'+n.count+' раз всего</span></div>'+
        '<div style="display:flex;flex-direction:column;gap:8px">'+
          n.prices.map(function(p, pi){
            return '<div style="padding:6px;background:#1a1a22;border-radius:6px">'+
              '<div style="font-size:11px;color:#f0c060;margin-bottom:4px">'+Math.round(p.price).toLocaleString('ru-RU')+'₽ ('+p.count+' раз)</div>'+
              '<input type="text" id="artNcName_'+ni+'_'+pi+'" value="'+n.name.replace(/"/g,'&quot;')+'" placeholder="Наименование" style="width:100%;box-sizing:border-box;margin-bottom:5px;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 6px">'+
              '<div style="display:flex;gap:6px">'+
                '<input type="text" id="artNcArt_'+ni+'_'+pi+'" placeholder="Артикул" style="flex:1;min-width:0;background:#22222e;border:1px solid #2e2e3e;border-radius:6px;color:#f0f0f8;font-size:11px;padding:5px 6px">'+
                '<button type="button" onclick="_artAssignNoCatalog('+ni+','+pi+')" style="flex-shrink:0;padding:5px 9px;background:#1e2a14;border:1px solid #c8f060;border-radius:6px;color:#c8f060;font-size:11px;font-weight:700;cursor:pointer">Присвоить</button>'+
              '</div>'+
            '</div>';
          }).join('')+
        '</div>'+
      '</div>';
    }).join('');
  }
  c.innerHTML = html;
}
function _artAssignNoCatalog(ni, pi){
  var n = _artNoCatalog[ni]; if(!n) return;
  var p = n.prices[pi]; if(!p) return;
  var nameInput = document.getElementById('artNcName_'+ni+'_'+pi);
  var finalName = (nameInput&&nameInput.value||'').trim() || n.name;
  var renamed = finalName!==n.name;
  var artInput = document.getElementById('artNcArt_'+ni+'_'+pi);
  var article = (artInput&&artInput.value||'').trim();
  if(!article){ showToast('Введите артикул'); return; }
  var taken = _drArticleTaken('iz_goods_dr', article, -1);
  if(taken && Math.round(taken.price||0)!==Math.round(p.price)){
    showToast('⚠️ Артикул «'+article+'» уже занят: «'+taken.name+'» ('+(taken.price||0)+'₽)');
    return;
  }
  if(taken){
    // артикул уже зарегистрирован именно на эту цену — значит позиция в справочнике уже есть,
    // просто раньше не применилась к самим записям. Используем её, а не создаём дубль.
    finalName = taken.name;
    renamed = finalName!==n.name;
  } else {
    var catalog = getRefBook('iz_goods_dr');
    catalog.push({id:uid(), name:finalName, price:p.price, article:article});
    saveRefBookShop('iz_goods_dr', catalog);
    _clearRefbookTombstone('iz_goods_dr', finalName);
  }
  var applied = 0;
  p.refs.forEach(function(ref){ if(_artApplyArticle(ref, article, renamed?finalName:null)) applied++; });
  n.prices.splice(pi,1);
  if(!n.prices.length) _artNoCatalog.splice(ni,1);
  var msg = taken
    ? '✅ Применена существующая позиция «'+finalName+'» №'+article+' — '+applied+' записей'
    : '✅ '+(renamed?'Переименовано в «'+finalName+'» и д':'Д')+'обавлено в справочник, присвоено №'+article+' — '+applied+' записей';
  showToast(msg);
  _renderArticleAuditResults();
}
function _artAssignGroup(gi, article){
  var g = _artReviewGroups[gi]; if(!g || !article) return;
  var applied = 0;
  g.refs.forEach(function(ref){ if(_artApplyArticle(ref, article)) applied++; });
  _artReviewGroups.splice(gi,1);
  showToast('✅ Присвоено №'+article+' — '+applied+' записей');
  _renderArticleAuditResults();
}
var _alPeriod = 'week';
var _alFrom = '', _alTo = '';
var _alShop = '';
var _alRawLog = [];
var _AL_LABELS = {
  SALE: '🛒 Продажа', WRITEOFF: '🗑 Списание', RECEIVE: '📥 Приход', RETURN: '↩️ Возврат', EXPENSE: '💸 Расход', SHIFT_OPEN: '📋 Открытие смены',
  JOURNAL_ENTRY_EDIT: '✏️ Правка записи', JOURNAL_ENTRY_DELETE: '❌ Удаление записи', ITEM_NAME_RENAME: '🔤 Замена наименования', JOURNAL_ENTRY_ADD_MISSED: '➕ Добавлена пропущенная запись',
  RECEIPT_DATE_MOVED: '📅 Перенос даты прихода', MORNING_ENTRY_SELF_FIX: '🔧 Продавец сам исправил остаток утра',
  GOODS_MORNING_EDIT: '📦 Админ поправил остаток товара', GOODS_CASCADE_RECALC: '🔄 Пересчёт остатков вперёд по датам',
  RESTORE_MODE_DUPLICATE_WARNING: '⚠️ Восстановление при уже существующей смене',
  REVALUATION: '🔄 ПЕРЕОЦЕНКА'
};
var _AL_ROUTINE = {SALE:1, WRITEOFF:1, RECEIVE:1, RETURN:1, EXPENSE:1, SHIFT_OPEN:1};
function setAlPeriod(period, el){
  _alPeriod = period;
  ['week','month','custom'].forEach(function(p){
    var btn = document.getElementById('alPeriod_'+p);
    if(!btn) return;
    var active = p===period;
    btn.style.borderWidth = active?'2px':'1px';
    btn.style.background = active?'#1e2a14':'#22222e';
    btn.style.color = active?'#c8f060':'#8888aa';
    btn.style.borderColor = active?'#c8f060':'#2e2e3e';
  });
  var cr = document.getElementById('alCustomRange');
  if(period==='custom'){ if(cr) cr.style.display='flex'; return; }
  if(cr) cr.style.display='none';
  var now = new Date();
  var todayStr = now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  var d = new Date(now);
  d.setDate(d.getDate() - (period==='month'?29:6));
  _alFrom = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  _alTo = todayStr;
  loadActionLog();
}
function _renderAlShopChips(){
  var c = document.getElementById('alShopChips'); if(!c) return;
  var shops = getShopNames();
  var allActive = !_alShop;
  c.innerHTML = '<div onclick="_alSetShop(\'\')" style="padding:5px 12px;border-radius:20px;border:'+(allActive?'2px solid #c8f060':'1px solid #2e2e3e')+';background:'+(allActive?'#1e2a14':'#22222e')+';color:'+(allActive?'#c8f060':'#8888aa')+';font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">Все магазины</div>'+
    shops.map(function(s){
      var active = _alShop===s;
      return '<div onclick="_alSetShop(\''+s.replace(/'/g,"\\'")+'\')" style="padding:5px 12px;border-radius:20px;border:'+(active?'2px solid #c8f060':'1px solid #2e2e3e')+';background:'+(active?'#1e2a14':'#22222e')+';color:'+(active?'#c8f060':'#8888aa')+';font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">'+s+'</div>';
    }).join('');
}
function _alSetShop(shop){
  _alShop = shop;
  _renderAlShopChips();
  renderActionLog();
}
function loadActionLog(){
  if(_alPeriod==='custom'){
    _alFrom = (document.getElementById('alDateFrom')||{}).value || _alFrom;
    _alTo = (document.getElementById('alDateTo')||{}).value || _alTo;
  }
  if(!_alFrom || !_alTo){ showToast('Выберите период'); return; }
  var status = document.getElementById('alStatus');
  if(status){ status.style.display='block'; status.textContent='⏳ Загружаю журнал действий...'; }
  var fromIso = _alFrom+'T00:00:00.000Z';
  var toIso = _alTo+'T23:59:59.999Z';
  var settled = false;
  var timeoutP = new Promise(function(resolve){ setTimeout(function(){ if(!settled){ settled=true; resolve('timeout'); } }, 15000); });
  var fetchP = db.collection('iz_audit_log').where('timestamp','>=',fromIso).where('timestamp','<=',toIso).get({source:'server'}).then(function(snap){
    if(settled) return 'ok';
    settled = true;
    _alRawLog = snap.docs.map(function(d){ return d.data(); });
    return 'ok';
  }).catch(function(){ if(!settled){ settled=true; } return 'error'; });
  Promise.race([fetchP, timeoutP]).then(function(result){
    if(status){
      status.style.display = result==='ok' ? 'none' : 'block';
      if(result==='timeout') status.textContent = '⚠️ Сервер не отвечает — попробуйте ещё раз';
      else if(result==='error') status.textContent = '❌ Не удалось загрузить журнал';
    }
    _renderAlShopChips();
    renderActionLog();
  });
}
function _alFmtVal(v){
  if(v==null) return '—';
  if(typeof v==='number') return Math.round(v).toLocaleString('ru-RU');
  if(Array.isArray(v)) return v.length+' поз.';
  if(typeof v==='object') return JSON.stringify(v);
  return String(v);
}
function _alDetailsHtml(entry){
  var d = entry.details||{};
  if(d.before && d.after && typeof d.before==='object' && typeof d.after==='object'){
    var keys = Object.keys(d.after);
    var rows = keys.filter(function(k){ return JSON.stringify(d.before[k])!==JSON.stringify(d.after[k]); })
      .map(function(k){ return '<div>'+k+': '+_alFmtVal(d.before[k])+' → <b>'+_alFmtVal(d.after[k])+'</b></div>'; }).join('');
    return rows || '<div style="color:#8888aa">без изменений значений</div>';
  }
  var otherKeys = Object.keys(d).filter(function(k){ return k!=='before' && k!=='after'; });
  if(!otherKeys.length) return '';
  return otherKeys.map(function(k){ return '<div>'+k+': '+_alFmtVal(d[k])+'</div>'; }).join('');
}
function renderActionLog(){
  var c = document.getElementById('alResults'); if(!c) return;
  var showRoutine = (document.getElementById('alShowRoutine')||{}).checked;
  var rows = _alRawLog.filter(function(e){
    if(_alShop && e.shopName!==_alShop) return false;
    if(!showRoutine && _AL_ROUTINE[e.action]) return false;
    return true;
  }).sort(function(a,b){ return (b.timestamp||'').localeCompare(a.timestamp||''); });
  if(!rows.length){ c.innerHTML='<div class="empty"><div class="ei">🕵️</div>Ничего не найдено за период'+(showRoutine?'':'<br><small>Попробуйте включить обычные продажи/приходы</small>')+'</div>'; return; }
  c.innerHTML = '<div class="u-fs11-gray" style="margin-bottom:8px">'+rows.length+' записей</div>'+
    rows.map(function(e){
      var isRoutine = !!_AL_ROUTINE[e.action];
      var label = _AL_LABELS[e.action] || e.action;
      var dt = e.timestamp ? new Date(e.timestamp) : null;
      var dtStr = dt ? dt.toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
      var details = _alDetailsHtml(e);
      return '<div style="padding:9px;background:'+(isRoutine?'#13131a':'#1a1610')+';border:1px solid '+(isRoutine?'#2e2e3e':'#f0c06055')+';border-radius:8px;margin-bottom:6px">'+
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:3px">'+
          '<div style="font-size:12px;font-weight:700">'+label+'</div>'+
          '<div style="font-size:10px;color:#8888aa;white-space:nowrap">'+dtStr+'</div>'+
        '</div>'+
        '<div style="font-size:11px;color:#8888aa;margin-bottom:4px">'+(e.user||'—')+' · '+(e.shopName||'—')+(e.details&&e.details.shiftDate?' · смена '+e.details.shiftDate:'')+(e.details&&e.details.fromDate?' · с '+e.details.fromDate:'')+'</div>'+
        (details?'<div style="font-size:11px;color:#f0f0f8">'+details+'</div>':'')+
      '</div>';
    }).join('');
}
var _taShop = '';
var _taMetric = 'goods_wood';
var _taRows = [];
var _taAuditByShift = {};
var _taExpanded = {};
var _TA_METRICS = {
  goods_wood: {label:'📦 Остаток товара — Дерево', morn:'goodsMorning', eve:'goodsEvening', mornAlt:null, eveAlt:null, unit:''},
  goods_dr:   {label:'📦 Остаток товара — ДР Товар', morn:'goodsDrMorning', eve:'drGoodsEvening', mornAlt:'drGoodsMorning', eveAlt:'goodsDrEvening', unit:''},
  cash_wood:  {label:'💵 Касса — Дерево', morn:'cashMorning', eve:'cashEvening', mornAlt:null, eveAlt:null, unit:'₽'},
  cash_dr:    {label:'💵 Касса — ДР Товар', morn:'cashDrMorning', eve:'drCashEvening', mornAlt:'drCashMorning', eveAlt:'cashDrEvening', unit:'₽'}
};
function _taVal(sh, field, alt){
  var v = sh[field];
  if(v==null && alt) v = sh[alt];
  return v;
}
function _renderTaShopChips(){
  var c = document.getElementById('taShopChips'); if(!c) return;
  var shops = getShopNames();
  c.innerHTML = shops.map(function(s){
    var active = _taShop===s;
    return '<div onclick="_taSetShop(\''+s.replace(/'/g,"\\'")+'\')" style="padding:5px 12px;border-radius:20px;border:'+(active?'2px solid #c8f060':'1px solid #2e2e3e')+';background:'+(active?'#1e2a14':'#22222e')+';color:'+(active?'#c8f060':'#8888aa')+';font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">'+s+'</div>';
  }).join('');
}
function _taSetShop(shop){
  _taShop = shop;
  _renderTaShopChips();
}
function setTaMetric(metric, el){
  _taMetric = metric;
  Object.keys(_TA_METRICS).forEach(function(m){
    var btn = document.getElementById('taMetric_'+m);
    if(!btn) return;
    var active = m===metric;
    btn.style.borderWidth = active?'2px':'1px';
    btn.style.background = active?'#1e2a14':'#22222e';
    btn.style.color = active?'#c8f060':'#8888aa';
    btn.style.borderColor = active?'#c8f060':'#2e2e3e';
  });
  if(_taRows.length) renderTovarAudit();
}
function loadTovarAudit(){
  if(!_taShop){ showToast('Выберите магазин'); return; }
  var status = document.getElementById('taStatus');
  var results = document.getElementById('taResults');
  if(status){ status.style.display='block'; status.textContent='⏳ Загружаю смены и журнал аудита...'; }
  if(results) results.innerHTML='';
  var settled = false;
  var timeoutP = new Promise(function(resolve){ setTimeout(function(){ if(!settled){ settled=true; resolve('timeout'); } }, 15000); });
  var fetchP = Promise.all([
    db.collection('iz_shifts').where('shopName','==',_taShop).get({source:'server'}),
    db.collection('iz_audit_log').where('shopName','==',_taShop).get({source:'server'}),
    db.collection('iz_shift_tombstones').get({source:'server'})
  ]).then(function(res){
    if(settled) return 'ok';
    settled = true;
    var shiftDocs = res[0].docs.map(function(d){ var x=d.data(); if(!x.id) x.id=d.id; return x; });
    var auditDocs = res[1].docs.map(function(d){ return d.data(); });
    // Удаление смены не всегда успевает полностью убрать сам документ из iz_shifts (например,
    // если серверная запись на удаление документа не подтвердилась) — но tombstone при этом
    // пишется надёжно. Без этой проверки уже удалённая (администратором) смена продолжает
    // фигурировать в цепочке остатков и ломает сверку с соседними сменами.
    var tombstoned = {}; res[2].docs.forEach(function(d){ tombstoned[d.id]=true; });
    _taRows = shiftDocs.filter(function(s){ return (s.status==='closed' || s.status==='open') && !tombstoned[s.id] && !s._deleted; })
      .sort(function(a,b){ return (a.openedAt||a.date||'').localeCompare(b.openedAt||b.date||''); });
    _taAuditByShift = {};
    auditDocs.forEach(function(e){
      var sid = e.shiftId; if(!sid) return;
      (_taAuditByShift[sid] = _taAuditByShift[sid]||[]).push(e);
    });
    Object.keys(_taAuditByShift).forEach(function(sid){
      _taAuditByShift[sid].sort(function(a,b){ return (a.timestamp||'').localeCompare(b.timestamp||''); });
    });
    return 'ok';
  }).catch(function(){ if(!settled){ settled=true; } return 'error'; });
  Promise.race([fetchP, timeoutP]).then(function(result){
    if(status){
      status.style.display = result==='ok' ? 'none' : 'block';
      if(result==='timeout') status.textContent = '⚠️ Сервер не отвечает — попробуйте ещё раз';
      else if(result==='error') status.textContent = '❌ Не удалось загрузить данные';
    }
    _taExpanded = {};
    renderTovarAudit();
  });
}
function _taToggle(sid){
  _taExpanded[sid] = !_taExpanded[sid];
  renderTovarAudit();
}
function renderTovarAudit(){
  var c = document.getElementById('taResults'); if(!c) return;
  if(!_taRows.length){ c.innerHTML = '<div class="empty"><div class="ei">📊</div>Нет данных — выберите магазин и нажмите «Показать историю»</div>'; return; }
  var cfg = _TA_METRICS[_taMetric];
  var rowsHtml = _taRows.map(function(sh, i){
    var morn = _taVal(sh, cfg.morn, cfg.mornAlt);
    var eve = _taVal(sh, cfg.eve, cfg.eveAlt);
    var prev = i>0 ? _taRows[i-1] : null;
    var prevEve = prev ? _taVal(prev, cfg.eve, cfg.eveAlt) : null;
    var mismatch = !!(prev && morn!=null && prevEve!=null && Math.round(morn)!==Math.round(prevEve));
    var delta = mismatch ? Math.round(morn - prevEve) : 0;
    var sid = sh.id || sh._id;
    var auditEntries = _taAuditByShift[sid] || [];
    var expanded = !!_taExpanded[sid];
    var dateStr = sh.date || (sh.openedAt ? sh.openedAt.slice(0,10) : '—');
    return '<div style="background:'+(mismatch?'#2e1414':'#13131a')+';border:1px solid '+(mismatch?'#f0606055':'#2e2e3e')+';border-radius:9px;padding:9px 10px;margin-bottom:6px">'+
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">'+
        '<div style="font-size:12px;font-weight:700">'+dateStr+(sh.status==='open'?' · открыта':'')+'</div>'+
        '<div style="font-size:10px;color:#8888aa">'+(sh.sellerName||sh.userName||'—')+'</div>'+
      '</div>'+
      '<div style="display:flex;gap:14px;font-size:12px;margin-bottom:4px">'+
        '<div>Утро: <b>'+(morn!=null?Math.round(morn).toLocaleString('ru-RU'):'—')+cfg.unit+'</b></div>'+
        '<div>Вечер: <b>'+(eve!=null?Math.round(eve).toLocaleString('ru-RU'):'—')+cfg.unit+'</b></div>'+
      '</div>'+
      (mismatch ? '<div style="font-size:11px;color:#f06060;font-weight:700;margin-bottom:4px">⚠️ Не совпадает с вечером предыдущей смены (Δ '+(delta>0?'+':'')+delta.toLocaleString('ru-RU')+cfg.unit+')</div>' : (prev?'<div style="font-size:11px;color:#60f090;margin-bottom:4px">✅ Совпадает с вечером предыдущей смены</div>':''))+
      (auditEntries.length ? '<div onclick="_taToggle(\''+sid+'\')" style="font-size:11px;color:#60c8f0;cursor:pointer;font-weight:700">'+(expanded?'▼':'▶')+' 📜 Журнал действий по этой смене ('+auditEntries.length+')</div>' : '<div style="font-size:11px;color:#8888aa">Нет записей аудита по этой смене</div>')+
      (expanded ? '<div style="margin-top:6px">'+auditEntries.map(_renderAuditEntry).join('')+'</div>' : '')+
    '</div>';
  }).join('');
  c.innerHTML = '<div class="u-fs11-gray" style="margin-bottom:8px">'+_taRows.length+' смен · '+cfg.label+'</div>'+rowsHtml;
}
var _baRows = [];
function loadBackupAudit(){
  var status = document.getElementById('baStatus');
  var results = document.getElementById('baResults');
  var fromInput = document.getElementById('baDateFrom');
  var fromDate = fromInput && fromInput.value;
  if(!fromDate){
    var d = new Date(); d.setDate(d.getDate()-30);
    fromDate = d.toISOString().slice(0,10);
    if(fromInput) fromInput.value = fromDate;
  }
  if(status){ status.style.display='block'; status.textContent='⏳ Сверяю все смены с подстраховкой...'; }
  if(results) results.innerHTML='';
  var settled = false;
  var timeoutP = new Promise(function(resolve){ setTimeout(function(){ if(!settled){ settled=true; resolve('timeout'); } }, 20000); });
  var fetchP = Promise.all([
    db.collection('iz_shifts').where('date','>=',fromDate).get({source:'server'}),
    db.collection('iz_sales').where('date','>=',fromDate).get({source:'server'}),
    db.collection('iz_journal_backup').where('date','>=',fromDate).get({source:'server'}),
    db.collection('iz_shift_tombstones').get({source:'server'}),
    db.collection('iz_settings').doc('shop_trash').get()
  ]).then(function(res){
    if(settled) return 'ok';
    settled = true;
    var shiftDocs = res[0].docs.map(function(d){ var x=d.data(); if(!x.id) x.id=d.id; return x; });
    var tombstoned = {}; res[3].docs.forEach(function(d){ tombstoned[d.id]=true; });
    // Записи, удалённые вручную (корзина), синхронизируются в один общий документ на все
    // устройства — без него уже удалённая продавцом/админом запись из подстраховки выглядела бы
    // как "потерянная" и предлагалась бы к восстановлению повторно.
    var deletedIds = {};
    try{
      var trashData = (res[4].exists && Array.isArray(res[4].data().data)) ? res[4].data().data : [];
      trashData.forEach(function(t){ if(t.entry && t.entry.id) deletedIds[t.entry.id]=true; });
    }catch(e){}
    var backupByKey = {};
    function addBackup(doc){
      var b = doc.data();
      var key = (b.shopName||'')+'|'+(b.date||'');
      (backupByKey[key] = backupByKey[key]||[]).push(b);
    }
    res[1].docs.forEach(addBackup);
    res[2].docs.forEach(addBackup);
    var shiftsByKey = {};
    shiftDocs.forEach(function(sh){
      var sid = sh.id||sh._id; if(!sid) return;
      var key = (sh.shopName||'')+'|'+(sh.date||'');
      (shiftsByKey[key] = shiftsByKey[key]||[]).push(sid);
    });
    var kindLabels = {sale:'продаж', expense:'расходов', receive:'приходов', writeoff:'списаний'};
    var rows = [];
    shiftDocs.forEach(function(sh){
      var sid = sh.id||sh._id;
      if(!sid || tombstoned[sid] || sh._deleted) return;
      if(sh.status!=='closed' && sh.status!=='open') return;
      var key = (sh.shopName||'')+'|'+(sh.date||'');
      var backupAll = backupByKey[key]||[];
      if(!backupAll.length) return;
      var jnl = sh.journal||[];
      var jnlIds = {}; jnl.forEach(function(e){ if(e.id) jnlIds[e.id]=true; });
      // Бэкап группируется по магазину+дате, но у каждой записи уже есть свой shiftId — если он
      // указывает на ДРУГУЮ смену (в т.ч. на смену, чей документ вообще не сохранился, и потому
      // не попал в dupCount ниже), запись сюда не подходит. Раньше это не проверялось, и продажи
      // чужой несохранившейся смены на ту же дату и магазин утекали не туда.
      var missing = backupAll.filter(function(b){
        if(!b.id || jnlIds[b.id] || deletedIds[b.id]) return false;
        if(b.shiftId && b.shiftId!==sid) return false;
        return true;
      });
      if(!missing.length) return;
      var total = missing.reduce(function(s,m){ return s+(m.amount||0); },0);
      var byKind = {}; missing.forEach(function(m){ byKind[m.type]=(byKind[m.type]||0)+1; });
      var breakdown = Object.keys(byKind).map(function(k){ return byKind[k]+' '+(kindLabels[k]||k); }).join(', ');
      var dupCount = (shiftsByKey[key]||[]).length - 1;
      rows.push({sh:sh, sid:sid, missing:missing, total:total, breakdown:breakdown, dupCount:dupCount});
    });
    rows.sort(function(a,b){ return (b.sh.date||'').localeCompare(a.sh.date||''); });
    _baRows = rows;
    return 'ok';
  }).catch(function(err){ if(!settled){ settled=true; } console.log('[loadBackupAudit] error', err); return 'error'; });
  Promise.race([fetchP, timeoutP]).then(function(result){
    if(status){
      status.style.display = result==='ok' ? 'none' : 'block';
      if(result==='timeout') status.textContent = '⚠️ Сервер не отвечает — попробуйте ещё раз';
      else if(result==='error') status.textContent = '❌ Не удалось загрузить данные';
    }
    renderBackupAudit();
  });
}
function renderBackupAudit(){
  var c = document.getElementById('baResults'); if(!c) return;
  if(!_baRows.length){ c.innerHTML = '<div class="empty"><div class="ei">🛟</div>Расхождений не найдено — если ждали смену не за последний месяц, расширьте период выше</div>'; return; }
  var rowsHtml = _baRows.map(function(row){
    var sh = row.sh;
    return '<div style="background:#2e2414;border:1px solid #f0c06055;border-radius:9px;padding:9px 10px;margin-bottom:6px">'+
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">'+
        '<div style="font-size:12px;font-weight:700">'+(sh.date||'—')+' · '+(sh.shopName||'—')+(sh.status==='open'?' · открыта':'')+'</div>'+
        '<div style="font-size:10px;color:#8888aa">'+(sh.sellerName||sh.userName||'—')+'</div>'+
      '</div>'+
      '<div style="font-size:11px;color:#f0c060;font-weight:700;margin-bottom:6px">🛟 В подстраховке есть, а в смене нет: '+row.breakdown+' (на сумму '+fmt(row.total)+')</div>'+
      (row.dupCount>0 ? '<div style="font-size:10px;color:#f06060;margin-bottom:6px">⚠️ На эту дату в этом магазине есть ещё '+row.dupCount+' смен(а/ы) — восстановление ищет по магазину и дате, а не по конкретной смене, проверьте перед подтверждением</div>' : '')+
      '<button type="button" onclick="baRestoreRow(\''+row.sid+'\')" style="width:100%;padding:8px;background:#f0c060;border:none;border-radius:8px;color:#0f0f13;font-size:11px;font-weight:700;cursor:pointer">✅ Восстановить в смену</button>'+
    '</div>';
  }).join('');
  c.innerHTML = '<div class="u-fs11-gray" style="margin-bottom:8px">Найдено смен с расхождением: '+_baRows.length+'</div>'+rowsHtml;
}
function baRestoreRow(sid){
  var row = _baRows.find(function(r){ return r.sid===sid; });
  if(!row){ showToast('Строка не найдена — обновите список'); return; }
  var sh = row.sh;
  if(!confirm('Добавить в смену от '+(sh.date||'—')+' ('+(sh.shopName||'—')+') записей: '+row.breakdown+' на сумму '+fmt(row.total)+'?')) return;
  var jnl = sh.journal||[];
  var merged = jnl.concat(row.missing.map(function(m){
    var clean = Object.assign({}, m);
    delete clean.shopName; delete clean.date; delete clean.shiftId; delete clean.recordedAt; delete clean.sellerName; delete clean.kind;
    return clean;
  }));
  merged.sort(function(a,b){ return (a.ts||'').localeCompare(b.ts||''); });
  sh.journal = merged;
  _shiftSetSafe(sid, sh, '✅ Восстановлено записей: '+row.missing.length+' из подстраховки');
  _baRows = _baRows.filter(function(r){ return r.sid!==sid; });
  renderBackupAudit();
  if(typeof _currentShiftView!=='undefined' && _currentShiftView && (_currentShiftView.id===sid||_currentShiftView._id===sid)){
    _currentShiftView = sh; _renderShiftView();
  }
}
var _ihShop = '';
var _ihSessions = [];
var _ihCountsCache = {}; // sessionId -> counts array
var _ihExpanded = {};
function _renderIhShopChips(){
  var c = document.getElementById('ihShopChips'); if(!c) return;
  var shops = getShopNames();
  c.innerHTML = '<div onclick="_ihSetShop(\'\')" style="padding:5px 12px;border-radius:20px;border:'+(!_ihShop?'2px solid #c8f060':'1px solid #2e2e3e')+';background:'+(!_ihShop?'#1e2a14':'#22222e')+';color:'+(!_ihShop?'#c8f060':'#8888aa')+';font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">Все магазины</div>'+
    shops.map(function(s){
      var active = _ihShop===s;
      return '<div onclick="_ihSetShop(\''+s.replace(/'/g,"\\'")+'\')" style="padding:5px 12px;border-radius:20px;border:'+(active?'2px solid #c8f060':'1px solid #2e2e3e')+';background:'+(active?'#1e2a14':'#22222e')+';color:'+(active?'#c8f060':'#8888aa')+';font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">'+s+'</div>';
    }).join('');
}
function _ihSetShop(shop){ _ihShop = shop; _renderIhShopChips(); }
function loadInventoryHistory(){
  var status = document.getElementById('ihStatus');
  var results = document.getElementById('ihResults');
  if(status){ status.style.display='block'; status.textContent='⏳ Загружаю...'; }
  if(results) results.innerHTML='';
  var settled = false;
  var timeoutP = new Promise(function(resolve){ setTimeout(function(){ if(!settled){ settled=true; resolve('timeout'); } }, 15000); });
  var q = db.collection('iz_inventory_sessions');
  if(_ihShop) q = q.where('shopName','==',_ihShop);
  var fetchP = q.get({source:'server'}).then(function(snap){
    if(settled) return 'ok';
    settled = true;
    _ihSessions = snap.docs.map(function(d){ var x=d.data(); if(!x.id) x.id=d.id; return x; })
      .sort(function(a,b){ return (b.startedAt||'').localeCompare(a.startedAt||''); });
    _ihExpanded = {};
    return 'ok';
  }).catch(function(){ if(!settled){ settled=true; } return 'error'; });
  Promise.race([fetchP, timeoutP]).then(function(result){
    if(status){
      status.style.display = result==='ok' ? 'none' : 'block';
      if(result==='timeout') status.textContent = '⚠️ Сервер не отвечает — попробуйте ещё раз';
      else if(result==='error') status.textContent = '❌ Не удалось загрузить данные';
    }
    renderInventoryHistory();
  });
}
function renderInventoryHistory(){
  var c = document.getElementById('ihResults'); if(!c) return;
  if(!_ihSessions.length){ c.innerHTML = '<div class="empty"><div class="ei">📋</div>Пока ни одной инвентаризации не проводили</div>'; return; }
  c.innerHTML = _ihSessions.map(function(s){
    var sid = s.id;
    var expanded = !!_ihExpanded[sid];
    var statusLabel = s.status==='completed' ? '✅ завершена' : '⏳ идёт пересчёт';
    return '<div style="background:#13131a;border:1px solid #2e2e3e;border-radius:9px;padding:9px 10px;margin-bottom:6px">'+
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">'+
        '<div style="font-size:12px;font-weight:700">'+(s.shopName||'—')+' · '+(s.goodsType==='dr'?'🛍 ДР Товар':'🌳 Дерево')+'</div>'+
        '<div style="font-size:10px;color:#8888aa">'+statusLabel+'</div>'+
      '</div>'+
      '<div style="font-size:11px;color:#8888aa;margin-bottom:6px">начато '+(s.startedAt||'').slice(0,16).replace('T',' ')+' · '+(s.startedBy||'—')+(s.completedAt?' · завершено '+(s.completedAt||'').slice(0,16).replace('T',' ')+' · '+(s.completedBy||'—'):'')+'</div>'+
      '<div onclick="_ihToggle(\''+sid+'\')" style="font-size:11px;color:#60c8f0;cursor:pointer;font-weight:700">'+(expanded?'▼':'▶')+' Посмотреть итог</div>'+
      (expanded ? '<div id="ihDetail_'+sid+'" style="margin-top:8px">⏳ Загружаю...</div>' : '')+
    '</div>';
  }).join('');
  Object.keys(_ihExpanded).forEach(function(sid){ if(_ihExpanded[sid]) _ihLoadDetail(sid); });
}
function _ihToggle(sid){
  _ihExpanded[sid] = !_ihExpanded[sid];
  renderInventoryHistory();
}
function _ihLoadDetail(sid){
  if(_ihCountsCache[sid]){ _ihRenderDetail(sid); return; }
  db.collection('iz_inventory_counts').where('sessionId','==',sid).get({source:'server'}).then(function(snap){
    _ihCountsCache[sid] = snap.docs.map(function(d){ return d.data(); });
    _ihRenderDetail(sid);
  }).catch(function(){
    var el = document.getElementById('ihDetail_'+sid);
    if(el) el.innerHTML = '<div style="font-size:11px;color:#f06060">Не удалось загрузить</div>';
  });
}
function _ihRenderDetail(sid){
  var el = document.getElementById('ihDetail_'+sid); if(!el) return;
  var s = _ihSessions.find(function(x){ return x.id===sid; }); if(!s) return;
  var counts = _ihCountsCache[sid]||[];
  var snap = s.snapshot||{};
  var shortages=[], surplus=[], matched=[];
  var countedByKey = {}; counts.forEach(function(c){ countedByKey[c.itemKey]=c; });
  Object.keys(snap).forEach(function(k){
    var c = countedByKey[k]; if(!c || c.isNew) return;
    var expected = snap[k].qty||0;
    var diff = c.countedQty - expected;
    var row = {name:snap[k].name, num:snap[k].num, expected:expected, counted:c.countedQty, diff:diff, applied:!!c.applied};
    if(diff<0) shortages.push(row); else if(diff>0) surplus.push(row); else matched.push(row);
  });
  counts.filter(function(c){ return c.isNew; }).forEach(function(c){
    surplus.push({name:c.name, num:c.num, expected:0, counted:c.countedQty, diff:c.countedQty, applied:!!c.applied, isNew:true});
  });
  var notCounted = Object.keys(snap).length - counts.filter(function(c){ return !c.isNew; }).length;
  var line = function(r){
    return '<div style="font-size:11px;padding:3px 0;display:flex;justify-content:space-between;gap:6px">'+
      '<span>'+(r.num?'№'+r.num+' ':'')+(r.name||'—')+(r.isNew?' <span style="color:#f0c060">(нов.)</span>':'')+'</span>'+
      '<span>'+(r.diff>0?'+':'')+r.diff+(r.applied?' ✅':'')+'</span></div>';
  };
  el.innerHTML = '<div style="font-size:11px;color:#8888aa;margin-bottom:6px">Посчитано '+counts.filter(function(c){return !c.isNew;}).length+' из '+Object.keys(snap).length+(notCounted>0?' (не досчитано '+notCounted+')':'')+'</div>'+
    (shortages.length ? '<div style="font-size:11px;font-weight:700;color:#f06060;margin-bottom:2px">🔻 Недостача ('+shortages.length+')</div>'+shortages.map(line).join('') : '')+
    (surplus.length ? '<div style="font-size:11px;font-weight:700;color:#f0c060;margin:6px 0 2px">🔺 Излишек/новое ('+surplus.length+')</div>'+surplus.map(line).join('') : '')+
    (!shortages.length && !surplus.length ? '<div style="font-size:11px;color:#60f090">Расхождений нет</div>' : '');
}
function updateRefbookCountShop(bookId, key){
  var items = getRefBook(key);
  var el = document.getElementById('rbCount_'+bookId);
  if(el) el.textContent = items.length+' записей';
}
function renderShopSettings(){
  var c = document.getElementById('shopSettingsList'); if(!c) return;
  renderShopsManage(); renderAccountsList(); renderRefbookSections();
  var shops = getShopNames();
  var settings = getShopZpSettings();
  updateSettingsSectionCount('zp', shops.length);
  if(!shops.length){ c.innerHTML='<div style="font-size:12px;color:#8888aa;padding:8px">Сначала добавьте магазины выше</div>'; return; }
  c.innerHTML = shops.map(function(shop){
    var sid = encodeURIComponent(shop).replace(/%/g,'_');
    var s = settings[shop] || {base:1500, pct:8, threshold:5000, travel:0};
    var base = numDef(s.base, 1500), pct = numDef(s.pct, 8), threshold = numDef(s.threshold, 5000), travel = numDef(s.travel, 0);
    var highThresh = numDef(s.highThreshold, 20000), highPct = numDef(s.highPct, 10);
    var highEnabled = (s.highEnabled !== undefined) ? s.highEnabled : !!s.highThreshold;
    var highThreshGross = (s.highThreshGross !== undefined) ? s.highThreshGross : true;
    return '<div style="border:1px solid #2e2e3e;border-radius:12px;margin-bottom:8px;overflow:hidden">'+
      '<div onclick="toggleZpAcc(\''+sid+'\')" style="display:flex;justify-content:space-between;align-items:center;padding:12px;cursor:pointer;background:#1a1a22">'+
        '<div class="u-fs13-bold">🏪 '+shop+'</div>'+
        '<div style="display:flex;align-items:center;gap:8px">'+
          '<div class="u-fs11-gray">база: '+base+'₽ · '+pct+'%</div>'+
          '<div id="zpAcc_arr_'+sid+'" style="color:#c8f060">▶</div>'+
        '</div>'+
      '</div>'+
      '<div id="zpAcc_'+sid+'" style="display:none;padding:12px;background:#0f0f13">'+
        '<div class="fg"><label class="fl">Базовая ставка за выход (₽)</label>'+
          '<input class="fi" type="text" id="zp_base_'+sid+'" value="'+base+'" inputmode="numeric"></div>'+
        '<div class="fg"><label class="fl">Порог выручки для % (₽)</label>'+
          '<input class="fi" type="text" id="zp_thresh_'+sid+'" value="'+threshold+'" inputmode="numeric">'+
          '<div style="font-size:11px;color:#8888aa;margin-top:4px">Ниже порога → только базовая. Оставь поле пустым или 0, если порога нет — процент будет начисляться всегда</div></div>'+
        '<div class="fg"><label class="fl">Процент от выручки (%)</label>'+
          '<input class="fi" type="text" id="zp_pct_'+sid+'" value="'+pct+'" inputmode="numeric" step="0.5"></div>'+
        '<div class="fg"><label class="fl">Проезд за смену (₽)</label>'+
          '<input class="fi" type="text" id="zp_travel_'+sid+'" value="'+travel+'" inputmode="numeric"></div>'+
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">'+
          '<input type="checkbox" id="zp_has_high_'+sid+'" '+(highEnabled?'checked':'')+
          ' onchange="toggleHighPct(\''+sid+'\',this.checked)" style="width:18px;height:18px;cursor:pointer">'+
          '<label for="zp_has_high_'+sid+'" style="font-size:12px;color:#8888aa;cursor:pointer">Повышенный % при высокой выручке</label>'+
        '</div>'+
        '<div id="zp_highpct_block_'+sid+'" style="'+(highEnabled?'':'display:none')+'">'+
          '<div class="fg"><label class="fl">Порог повышенного % (₽)</label>'+
            '<input class="fi" type="text" id="zp_highthresh_'+sid+'" value="'+highThresh+'" inputmode="numeric"></div>'+
          '<div class="fg"><label class="fl">Повышенный % (%)</label>'+
            '<input class="fi" type="text" id="zp_highpct_'+sid+'" value="'+highPct+'" inputmode="numeric" step="0.5"></div>'+
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">'+
            '<input type="checkbox" id="zp_highgross_'+sid+'" '+(highThreshGross?'checked':'')+' style="width:18px;height:18px;cursor:pointer">'+
            '<label for="zp_highgross_'+sid+'" style="font-size:12px;color:#8888aa;cursor:pointer">Порог считать с учётом скидки (по общей сумме продаж, скидка не вычитается)</label>'+
          '</div>'+
          '<div style="font-size:10px;color:#8888aa;margin:-4px 0 8px">Если снять галочку — порог будет сравниваться с суммой, которая реально пришла (продажи минус скидка)</div>'+
        '</div>'+
        '<button onclick="saveOneShopZp(\''+shop+'\',\''+sid+'\')" style="width:100%;padding:10px;border-radius:10px;border:none;background:#1e2a14;border:1px solid #c8f060;color:#c8f060;font-size:12px;font-weight:700;cursor:pointer;margin-top:4px">💾 Сохранить '+shop+'</button>'+
      '</div>'+
    '</div>';
  }).join('');
}
function toggleZpAcc(sid){
  var body=document.getElementById('zpAcc_'+sid);
  var arr=document.getElementById('zpAcc_arr_'+sid);
  if(!body) return;
  var open=body.style.display!=='none';
  body.style.display=open?'none':'block';
  if(arr) arr.textContent=open?'▶':'▼';
}
function toggleHighPct(sid, checked){
  var block=document.getElementById('zp_highpct_block_'+sid);
  if(block) block.style.display = checked?'block':'none';
}
function saveOneShopZp(shop, sid){
  var settings=getShopZpSettings();
  var hasHigh=(document.getElementById('zp_has_high_'+sid)||{}).checked;
  var highGrossEl=document.getElementById('zp_highgross_'+sid);
  var threshRaw = (document.getElementById('zp_thresh_'+sid)||{}).value;
  settings[shop]={
    base: numDef(parseFloat((document.getElementById('zp_base_'+sid)||{}).value), 1500),
    threshold: (threshRaw==null || threshRaw==='') ? 0 : (parseFloat(threshRaw)||0),
    pct: numDef(parseFloat((document.getElementById('zp_pct_'+sid)||{}).value), 8),
    travel: numDef(parseFloat((document.getElementById('zp_travel_'+sid)||{}).value), 0),
    highThreshold: hasHigh?numDef(parseFloat((document.getElementById('zp_highthresh_'+sid)||{}).value), 20000):null,
    highPct: hasHigh?numDef(parseFloat((document.getElementById('zp_highpct_'+sid)||{}).value), 10):null,
    highEnabled: !!hasHigh,
    highThreshGross: highGrossEl ? !!highGrossEl.checked : true,
  };
  saveShopZpSettingsData(settings);
  renderShopSettings();
  showToast('✅ ЗП для '+shop+' сохранена');
}
function saveShopSettings(){
  var shops=getShopNames();
  var settings=getShopZpSettings();
  shops.forEach(function(shop){
    var sid=encodeURIComponent(shop).replace(/%/g,'_');
    var hasHigh=(document.getElementById('zp_has_high_'+sid)||{}).checked;
    var highGrossEl2=document.getElementById('zp_highgross_'+sid);
    var baseEl=document.getElementById('zp_base_'+sid);
    if(!baseEl) return; // accordion not opened, skip
    var threshRaw2 = (document.getElementById('zp_thresh_'+sid)||{}).value;
    settings[shop]={
      base: numDef(parseFloat(baseEl.value), 1500),
      threshold: (threshRaw2==null || threshRaw2==='') ? 0 : (parseFloat(threshRaw2)||0),
      pct: numDef(parseFloat((document.getElementById('zp_pct_'+sid)||{}).value), 8),
      travel: numDef(parseFloat((document.getElementById('zp_travel_'+sid)||{}).value), 0),
      highThreshold: hasHigh?numDef(parseFloat((document.getElementById('zp_highthresh_'+sid)||{}).value), 20000):null,
      highPct: hasHigh?numDef(parseFloat((document.getElementById('zp_highpct_'+sid)||{}).value), 10):null,
      highEnabled: !!hasHigh,
      highThreshGross: highGrossEl2 ? !!highGrossEl2.checked : true,
    };
  });
  saveShopZpSettingsData(settings);
  showToast('✅ Настройки ЗП сохранены');
}
function renderSuppliersAdmin(){
  var c=document.getElementById('suppliersAdminList'); if(!c)return;
  var suppliers=getSupplierslist();
  if(!suppliers.length){c.innerHTML='<div style="font-size:12px;color:#8888aa;padding:6px">Нет поставщиков</div>';return;}
  c.innerHTML=suppliers.map(function(s,i){
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:9px;margin-bottom:6px;background:#1a1e2e;border:1px solid #60c8f0;border-radius:10px">'+
      '<div style="font-size:13px;font-weight:600">'+s+'</div>'+
      '<button onclick="deleteSupplierAdmin('+i+')" style="background:none;border:1px solid #2e2e3e;border-radius:8px;padding:4px 8px;font-size:11px;color:#f06060;cursor:pointer">✕</button>'+
    '</div>';
  }).join('');
}
function addSupplierAdmin(){
  var name=((document.getElementById('newSupplierName')||{}).value||'').trim();
  if(!name){showToast('Введите название');return;}
  var suppliers=getSupplierslist();
  if(!suppliers.includes(name)){suppliers.push(name);saveSupplierslist(suppliers);}
  document.getElementById('newSupplierName').value='';
  renderSuppliersAdmin(); showToast('✅ Поставщик добавлен');
}
function deleteSupplierAdmin(idx){
  var suppliers=getSupplierslist(); suppliers.splice(idx,1); saveSupplierslist(suppliers);
  renderSuppliersAdmin(); showToast('🗑 Поставщик удалён');
}
var STAFF_ROLE_LABELS = {
  admin:'🔐 Администратор', owner:'👑 Владелец', accountant:'📊 Бухгалтер',
  seller:'🏪 Продавец', inventory:'📋 Инвентаризация', 'мастер':'🔨 Мастер', 'заготовщик':'🪚 Заготовщик',
  'кладовщик':'📦 Кладовщик', 'управляющий':'👑 Управляющий'
};
var STAFF_ADMIN_ROLES = ['admin','owner','accountant'];
function renderSellersAdmin(){
  renderAdminsAdminList();
  const c=document.getElementById('sellersAdminList'); if(!c)return;
  const staff=getStaff();
  var noRoleStaff=staff.filter(function(s){ return s.archived!==true && (!s.roles||!s.roles.length); });
  var repairEl=document.getElementById('staffRepairBtn');
  if(!repairEl && noRoleStaff.length){
    var rb=document.createElement('div');
    rb.id='staffRepairBtn';
    rb.style='background:#2a1e14;border:1px solid #f0a060;border-radius:10px;padding:10px;margin-bottom:10px';
    rb.innerHTML='⚠️ Найдено '+noRoleStaff.length+' сотрудника без роли продавца: <b>'+noRoleStaff.map(function(s){return s.name;}).join(', ')+'</b>'+
      '<br><button onpointerdown="event.preventDefault();repairStaffRoles()" style="margin-top:8px;padding:6px 16px;background:#f0a060;border:none;border-radius:8px;font-weight:700;color:#0f0f13;cursor:pointer">🔧 Добавить роль Продавец</button>';
    c.parentNode.insertBefore(rb, c);
  } else if(repairEl && !noRoleStaff.length){
    repairEl.remove();
  }
  const sellers=staff.filter(function(s){
    if(s.archived===true) return false;
    if(s.roles && (s.roles.indexOf('seller')>=0 || s.roles.indexOf('inventory')>=0)) return true;
    if(!s.roles || !s.roles.length) return true;
    return false;
  });
  var adminRolesSet=STAFF_ADMIN_ROLES;
  var ghosts=staff.filter(function(s){
    if(s.archived===true) return false;
    if(sellers.indexOf(s)>=0) return false;
    if(s.roles && s.roles.some(function(r){return adminRolesSet.indexOf(r)>=0;})) return false;
    return true;
  });
  var ghostHtml='';
  if(ghosts.length){
    ghostHtml='<div style="background:#2a1e14;border:1px solid #f0a060;border-radius:10px;padding:10px;margin-bottom:10px">'+
      '⚠️ Найдено '+ghosts.length+' скрытых записей (не отображаются ни в одном списке из-за нестандартной роли):'+
      ghosts.map(function(s){
        var idx=staff.indexOf(s);
        var roleStr=(s.roles||[]).join(', ')||'(нет ролей)';
        return '<div style="margin-top:8px;padding:8px;background:#1a1a22;border-radius:8px">'+
          '<div class="u-fs13-bold">'+s.name+'</div>'+
          '<div class="u-fs11-gray">роли: '+roleStr+'</div>'+
          '<div style="display:flex;gap:6px;margin-top:6px">'+
            '<button onclick="editStaffShop('+idx+')" style="flex:1;background:none;border:1px solid #2e2e3e;border-radius:8px;padding:6px;font-size:12px;color:#60c8f0;cursor:pointer">✏️ Открыть и исправить роль</button>'+
            '<button onclick="openBlockSeller(\'delete\','+idx+',\''+s.name+'\')" style="flex:1;background:none;border:1px solid #2e2e3e;border-radius:8px;padding:6px;font-size:12px;color:#f06060;cursor:pointer">🗑 Удалить</button>'+
          '</div>'+
        '</div>';
      }).join('')+
    '</div>';
  }
  if(!sellers.length && !ghosts.length){c.innerHTML='<div class="empty"><div class="ei">🏪</div>Нет продавцов</div>';return;}
  c.innerHTML=ghostHtml+sellers.map(function(s){
    const idx=staff.indexOf(s);
    const roleStr=(s.roles||[]).map(function(r){return STAFF_ROLE_LABELS[r]||r;}).join(' · ');
    const shopStr=(s.shops||[]).length?(s.shops||[]).join(', '):'';
    const shopInvStr=(s.shopsInv||[]).length?(s.shopsInv||[]).join(', '):'';
    return `
    <div style="background:${s.blocked?'#2e1a1a':'#1a1a22'};border:1px solid ${s.blocked?'#f06060':'#2e2e3e'};border-radius:12px;padding:10px;margin-bottom:8px">
      <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:8px">
        <div style="font-size:22px">${s.blocked?'🚫':'🏪'}</div>
        <div style="flex:1">
          <div class="u-fs13-bold">${s.name}${s.blocked?' (заблокирован)':''}</div>
          <div style="font-size:11px;color:#8888aa;margin-top:2px">${roleStr}</div>
          ${shopStr?'<div style="font-size:11px;color:#60c8f0;margin-top:2px">📍 '+shopStr+'</div>':''}
          ${shopInvStr?'<div style="font-size:11px;color:#f0c060;margin-top:2px">📋 '+shopInvStr+'</div>':''}
          ${s.status?'<div style="font-size:11px;color:#ffb060;margin-top:2px">👤 '+s.status+'</div>':''}
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button onclick="editStaffShop(${idx})" style="flex:1;min-width:40px;background:none;border:1px solid #2e2e3e;border-radius:8px;padding:6px 8px;font-size:13px;color:#60c8f0;cursor:pointer">✏️</button>
        <button onclick="openBlockSeller('${s.blocked?'unblock':'block'}',${idx},'${s.name}')" style="flex:2;min-width:70px;background:${s.blocked?'#1a2e1e':'#2a1e14'};border:1px solid ${s.blocked?'#60f090':'#f0a060'};border-radius:8px;padding:6px 8px;font-size:11px;color:${s.blocked?'#60f090':'#f0a060'};cursor:pointer;white-space:nowrap">${s.blocked?'Разблок.':'Блок.'}</button>
        <button onclick="openBlockSeller('archive',${idx},'${s.name}')" style="flex:1;min-width:40px;background:none;border:1px solid #2e2e3e;border-radius:8px;padding:6px 8px;font-size:13px;color:#8888aa;cursor:pointer">📥</button>
        <button onclick="openBlockSeller('delete',${idx},'${s.name}')" style="flex:1;min-width:40px;background:none;border:1px solid #2e2e3e;border-radius:8px;padding:6px 8px;font-size:13px;color:#f06060;cursor:pointer">✕</button>
      </div>
    </div>`;
  }).join('');
}
function openBlockSeller(type,idx,name){
  blockSellerAction={type,idx,name};
  document.getElementById('blockSellerTitle').textContent={block:'Заблокировать '+name+'?',unblock:'Разблокировать '+name+'?',delete:'Удалить '+name+'?',archive:'Перенести в архив '+name+'?'}[type];
  document.getElementById('blockSellerBody').innerHTML={block:'<div style="font-size:13px;color:#8888aa">Сотрудник не сможет войти.</div>',unblock:'<div style="font-size:13px;color:#8888aa">Сотрудник снова сможет войти.</div>',delete:'<div style="font-size:13px;color:#f06060">⚠️ Удалится безвозвратно.</div>',archive:'<div style="font-size:13px;color:#8888aa">Сотрудник переместится в архив и пропадёт из общего списка. Доступ для входа не меняется.</div>'}[type];
  const btn=document.getElementById('blockSellerBtn');
  btn.textContent={block:'🚫 Заблокировать',unblock:'✅ Разблокировать',delete:'🗑 Удалить',archive:'📥 В архив'}[type];
  btn.className=type==='unblock'?'btn':(type==='archive'?'btn sec':'btn red');
  openMo('blockSellerMo');
}
function confirmBlockSeller(){
  if(!blockSellerAction)return;
  const {type,idx}=blockSellerAction;
  const staff=getStaff();
  if(!staff[idx]){closeMo('blockSellerMo');return;}
  if(type==='delete')staff.splice(idx,1);
  else if(type==='block'){staff[idx].blocked=true; staff[idx].blockedByStatus=false;}
  else if(type==='unblock'){staff[idx].blocked=false; staff[idx].blockedByStatus=false;}
  else if(type==='archive'){staff[idx].archived=true;}
  saveStaffShop(staff);
  closeMo('blockSellerMo'); renderSellersAdmin();
  showToast(type==='delete'?'🗑 Удалено':type==='block'?'🚫 Заблокировано':type==='archive'?'📥 Перенесено в архив':'✅ Разблокировано');
}
function renderAdminsAdminList(){
  const c=document.getElementById('adminsAdminList'); if(!c)return;
  const staff=getStaff();
  const admins=staff.filter(function(s){ return s.roles && s.roles.some(function(r){return STAFF_ADMIN_ROLES.indexOf(r)>=0;}) && !s.archived; });
  if(!admins.length){c.innerHTML='<div style="font-size:12px;color:#8888aa;padding:8px">Нет администраторов</div>';return;}
  c.innerHTML=admins.map(function(a){
    const idx=staff.indexOf(a);
    const roleStr=(a.roles||[]).map(function(r){return STAFF_ROLE_LABELS[r]||r;}).join(' · ');
    return `
    <div style="padding:10px;margin-bottom:8px;background:${a.blocked?'#2e1a1a':'#1e1a2e'};border:1px solid ${a.blocked?'#f06060':'#a060f0'};border-radius:12px">
      <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:8px">
        <div style="font-size:22px">${a.blocked?'🚫':'🔐'}</div>
        <div style="flex:1">
          <div class="u-fs13-bold">${a.name}${a.blocked?' (заблокирован)':''}</div>
          <div class="u-fs11-gray">${roleStr}</div>
          ${a.status?'<div style="font-size:11px;color:#ffb060;margin-top:2px">👤 '+a.status+'</div>':''}
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button onclick="editStaffShop(${idx})" style="flex:1;min-width:40px;background:none;border:1px solid #2e2e3e;border-radius:8px;padding:6px 8px;font-size:13px;color:#60c8f0;cursor:pointer">✏️</button>
        <button onclick="openBlockSeller('${a.blocked?'unblock':'block'}',${idx},'${a.name}')" style="flex:2;min-width:70px;background:${a.blocked?'#1a2e1e':'#2a1e14'};border:1px solid ${a.blocked?'#60f090':'#f0a060'};border-radius:8px;padding:6px 8px;font-size:11px;color:${a.blocked?'#60f090':'#f0a060'};cursor:pointer;white-space:nowrap">${a.blocked?'Разблок.':'Блок.'}</button>
        <button onclick="openBlockSeller('archive',${idx},'${a.name}')" style="flex:1;min-width:40px;background:none;border:1px solid #2e2e3e;border-radius:8px;padding:6px 8px;font-size:13px;color:#8888aa;cursor:pointer">📥</button>
        <button onclick="openBlockSeller('delete',${idx},'${a.name}')" style="flex:1;min-width:40px;background:none;border:1px solid #2e2e3e;border-radius:8px;padding:6px 8px;font-size:13px;color:#f06060;cursor:pointer">✕</button>
      </div>
    </div>`;
  }).join('');
}
function toggleStaffArchiveShop(){
  var body=document.getElementById('staffArchiveBodyShop');
  var arrow=document.getElementById('staffArchiveArrowShop');
  if(!body) return;
  var open = body.style.display!=='none';
  body.style.display = open?'none':'block';
  if(arrow) arrow.textContent = open?'▶':'▼';
  if(!open) renderStaffArchiveShop();
}
function renderStaffArchiveShop(){
  var body=document.getElementById('staffArchiveBodyShop'); if(!body) return;
  var staff=getStaff();
  var archived=staff.filter(function(s){ return s.archived; });
  var cnt=document.getElementById('staffArchiveCountShop');
  if(cnt) cnt.textContent = archived.length?'('+archived.length+')':'';
  if(!archived.length){
    body.innerHTML='<div style="font-size:12px;color:#8888aa;padding:8px">Архив пуст</div>';
    return;
  }
  body.innerHTML=archived.map(function(s){
    var idx=staff.indexOf(s);
    var roleStr=(s.roles||[]).map(function(r){return STAFF_ROLE_LABELS[r]||r;}).join(' · ');
    return `
    <div style="background:#0f0f13;border:1px solid #2e2e3e;border-radius:12px;padding:10px;margin-bottom:8px">
      <div style="display:flex;align-items:center;gap:10px">
        <div style="flex:1">
          <div style="font-size:13px;font-weight:700;color:#8888aa">${s.name}</div>
          <div style="font-size:11px;color:#8888aa;margin-top:2px">${roleStr}</div>
          ${s.status?'<div style="font-size:11px;color:#ffb060;margin-top:2px">👤 '+s.status+'</div>':''}
        </div>
        <div style="display:flex;gap:4px">
          <button onclick="unarchiveStaffShop(${idx})" style="background:none;border:1px solid #2e2e3e;border-radius:8px;padding:4px 8px;font-size:11px;color:#60c8f0;cursor:pointer">↩️ Вернуть</button>
          <button onclick="openBlockSeller('delete',${idx},'${s.name}')" style="background:none;border:1px solid #2e2e3e;border-radius:8px;padding:4px 8px;font-size:10px;color:#f06060;cursor:pointer">✕</button>
        </div>
      </div>
    </div>`;
  }).join('');
}
function repairStaffRoles(){
  var staff=getStaff();
  var fixed=0;
  staff.forEach(function(s){
    if(!s.roles || !s.roles.length){
      s.roles=['seller']; fixed++;
      console.log('[repair] Added seller to:', s.name);
    }
  });
  if(fixed){
    saveStaffShop(staff);
    renderSellersAdmin();
    showToast('✅ Исправлено '+fixed+' записей — добавлена роль Продавец');
  } else {
    showToast('Нет записей без ролей — сотрудник не найден');
  }
}
function unarchiveStaffShop(idx){
  var staff=getStaff();
  if(!staff[idx]) return;
  staff[idx].archived=false;
  saveStaffShop(staff);
  renderSellersAdmin();
  renderStaffArchiveShop();
}
var _selectedStatus2='';
function renderStaffStatusChips2(){
  var c=document.getElementById('staffStatusChips2'); if(!c) return;
  var statuses=getRefBook('iz_employee_statuses');
  var options=[''].concat(statuses);
  c.innerHTML=options.map(function(s){
    var name=s.name||s||'';
    var label=name||'— не указан —';
    var active=(_selectedStatus2===name);
    return '<button type="button" onclick="pickStaffStatus2(\''+name+'\')" style="padding:8px 14px;border-radius:10px;font-size:12px;cursor:pointer;border:1px solid '+(active?'#c8f060':'#2e2e3e')+';background:'+(active?'#1e2a14':'#1a1a22')+';color:'+(active?'#c8f060':'#f0f0f8')+'">'+label+'</button>';
  }).join('');
}
function pickStaffStatus2(name){
  _selectedStatus2=name;
  renderStaffStatusChips2();
}
function openAddStaffModalShop(){
  var shops=getShops();
  var container=document.getElementById('staffShopsList2');
  if(container){
    container.innerHTML=shops.map(function(sh){
      var name=sh.name||sh;
      return '<label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer">'+
        '<input type="checkbox" value="'+name+'" data-shopcheck="1" style="width:14px;height:14px"> '+name+'</label>';
    }).join('');
  }
  var containerInv=document.getElementById('staffShopsList2Inv');
  if(containerInv){
    containerInv.innerHTML=shops.map(function(sh){
      var name=sh.name||sh;
      return '<label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer">'+
        '<input type="checkbox" value="'+name+'" data-shopcheckinv="1" style="width:14px;height:14px"> '+name+'</label>';
    }).join('');
  }
  _selectedStatus2='';
  renderStaffStatusChips2();
  ['staffName2','staffPass2','staffWsRate2'].forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
  document.querySelectorAll('#staffRolesBlock2 input[type=checkbox]').forEach(function(cb){ cb.checked=false; });
  document.getElementById('staffMo2Title').textContent='👤 Добавить сотрудника';
  _editStaffIdx=-1;
  openMo('staffMo2');
}
var _editStaffIdx=-1;
function editStaffShop(idx){
  var staff=getStaff();
  var s=staff[idx]; if(!s) return;
  _editStaffIdx=idx;
  var shops=getShops();
  var container=document.getElementById('staffShopsList2');
  if(container){
    container.innerHTML=shops.map(function(sh){
      var name=sh.name||sh;
      var checked=s.shops && s.shops.indexOf(name)>=0?'checked':'';
      return '<label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer">'+
        '<input type="checkbox" value="'+name+'" data-shopcheck="1" '+checked+' style="width:14px;height:14px"> '+name+'</label>';
    }).join('');
  }
  var containerInv=document.getElementById('staffShopsList2Inv');
  if(containerInv){
    containerInv.innerHTML=shops.map(function(sh){
      var name=sh.name||sh;
      var checked=s.shopsInv && s.shopsInv.indexOf(name)>=0?'checked':'';
      return '<label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer">'+
        '<input type="checkbox" value="'+name+'" data-shopcheckinv="1" '+checked+' style="width:14px;height:14px"> '+name+'</label>';
    }).join('');
  }
  _selectedStatus2=s.status||'';
  renderStaffStatusChips2();
  document.getElementById('staffName2').value=s.name||'';
  document.getElementById('staffPass2').value=s.pass||'';
  document.getElementById('staffWsRate2').value=s.wsRate||'';
  // Магазинные чекбоксы (data-shopcheck/data-shopcheckinv) уже выставлены выше по shops/shopsInv —
  // без исключения их здесь эта же петля тут же перезатёрла бы их состояние сверкой с roles,
  // где названий магазинов быть не должно.
  document.querySelectorAll('#staffRolesBlock2 input[type=checkbox]:not([data-shopcheck]):not([data-shopcheckinv])').forEach(function(cb){
    cb.checked = s.roles && s.roles.indexOf(cb.value)>=0;
  });
  document.getElementById('staffMo2Title').textContent='✏️ Редактировать сотрудника';
  openMo('staffMo2');
}
function saveUnifiedStaffShop(){
  var name=gv('staffName2').trim();
  var pass=gv('staffPass2').trim();
  if(!name||!pass){showToast('Введите имя и пароль');return;}
  var roles=[];
  // Списки магазинов (staffShopsList2/staffShopsList2Inv) физически вложены внутрь этого же
  // блока #staffRolesBlock2 — без исключения по data-shopcheck/data-shopcheckinv название
  // отмеченного магазина само попадало бы в массив ролей.
  document.querySelectorAll('#staffRolesBlock2 input[type=checkbox]:checked:not([data-shopcheck]):not([data-shopcheckinv])').forEach(function(cb){ roles.push(cb.value); });
  var shops2=[];
  document.querySelectorAll('#staffShopsList2 input[type=checkbox]:checked').forEach(function(cb){ shops2.push(cb.value); });
  if(shops2.length && roles.indexOf('seller')<0){ roles.push('seller'); }
  var shopsInv=[];
  document.querySelectorAll('#staffShopsList2Inv input[type=checkbox]:checked').forEach(function(cb){ shopsInv.push(cb.value); });
  if(shopsInv.length && roles.indexOf('inventory')<0){ roles.push('inventory'); }
  if(!roles.length){showToast('Выберите хотя бы одну роль');return;}
  var shops=[];
  document.querySelectorAll('#staffShopsList2 input[type=checkbox]:checked').forEach(function(cb){ shops.push(cb.value); });
  var wsRate=parseFloat(gv('staffWsRate2'))||0;
  var status=_selectedStatus2||'';
  var staff=getStaff();
  var entryBase, prev=null;
  if(_editStaffIdx>=0 && staff[_editStaffIdx]){
    var existing=staff[_editStaffIdx];
    prev=existing;
    var collision=staff.findIndex(function(s,i){return i!==_editStaffIdx && (s.name||'').trim().toLowerCase()===name.toLowerCase();});
    if(collision>=0){showToast('Сотрудник с таким именем уже есть (см. блок ⚠️ в списке, если его не видно)');return;}
    entryBase=existing;
  } else {
    if(staff.some(function(s){return (s.name||'').trim().toLowerCase()===name.toLowerCase();})){showToast('Сотрудник с таким именем уже есть (см. блок ⚠️ в списке, если его не видно)');return;}
    entryBase={blocked:false,blockedByStatus:false,createdAt:new Date().toISOString()};
  }
  var blocked=entryBase.blocked||false;
  var blockedByStatus=entryBase.blockedByStatus||false;
  if(status==='Уволен'){
    if(!blocked){ blocked=true; blockedByStatus=true; }
  } else if(blockedByStatus && status!=='Уволен'){
    blocked=false; blockedByStatus=false;
  }
  var entry=Object.assign({}, entryBase, {
    id: entryBase.id||uid(), name:name, pass:pass, roles:roles, shops:shops, shopsInv:shopsInv, wsRate:wsRate, status:status,
    blocked:blocked, blockedByStatus:blockedByStatus,
    updatedAt:new Date().toISOString()
  });
  if(_editStaffIdx>=0 && staff[_editStaffIdx]) staff[_editStaffIdx]=entry; else staff.push(entry);
  saveStaffShop(staff);
  closeMo('staffMo2');
  renderSellersAdmin();
  var prevBlocked=prev?(prev.blocked||false):false;
  var msg='✅ Сотрудник сохранён';
  if(blocked && !prevBlocked) msg+=' · 🚫 доступ автоматически заблокирован (статус «Уволен»)';
  else if(!blocked && prevBlocked && prev && prev.blockedByStatus) msg+=' · ✅ доступ автоматически разблокирован';
  showToast(msg);
}
