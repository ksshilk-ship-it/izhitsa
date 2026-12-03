let saleItems = [], payMethod = 'cash', staffPayMethod = 'cash', discType = 'pct', discCategory = 'derevo';
var _discCategoryChosen = false;
function siCalcAmt(){
  var price=parseFloat(gv('siPrice'))||0, qty=parseFloat(gv('siQty'))||1;
  var amtEl=document.getElementById('siAmt'); if(amtEl) amtEl.value = (price*qty)||'';
}
function siCalcFromAmt(){
  var amt=parseFloat(gv('siAmt'))||0, qty=parseFloat(gv('siQty'))||1;
  var priceEl=document.getElementById('siPrice'); if(priceEl && qty>0) priceEl.value = (amt/qty)||'';
}
function siCalcAmtM(){
  var price=parseFloat(gv('siPriceM'))||0, qty=parseFloat(gv('siQtyM'))||1;
  var amtEl=document.getElementById('siAmtM'); if(amtEl) amtEl.value = (price*qty)||'';
}
function siCalcFromAmtM(){
  var amt=parseFloat(gv('siAmtM'))||0, qty=parseFloat(gv('siQtyM'))||1;
  var priceEl=document.getElementById('siPriceM'); if(priceEl && qty>0) priceEl.value = (amt/qty)||'';
}
var _siItemGoodsType = 'derevo';
var _siTypeManualOverride = false;
// Продавец иногда случайно попадает не по той кнопке (Дерево/ДР Товар), а название/порода/цена
// уже введены — при этом сами поля не очищаются (setSiItemType вызывается с preserveName=true),
// но категория товара молча меняется, и введённое дальше будет проверяться/сохраняться уже под
// другим каталогом. Спрашиваем подтверждение, только если что-то уже введено — иначе обычный
// первый выбор категории (форма ещё пустая) не должен требовать лишнего клика.
function siManualSetType(type){
  if(type===_siItemGoodsType) return;
  if(_siHasTypeEntryData() && !confirm('Сменить категорию на '+(type==='dr'?'🛍 ДР Товар':'🌳 Дерево')+'? Уже введённые название/порода/цена относятся к текущей категории — проверьте, что не ошиблись.')) return;
  _siTypeManualOverride = true;
  setSiItemType(type, true);
}
function _siHasTypeEntryData(){
  var lr = document.getElementById('siLookupResult'), mb = document.getElementById('siManualBlock');
  if(lr && lr.style.display!=='none'){
    return !!((gv('siName')||'').trim() || (gv('siSpecies')||'').trim() || parseFloat(gv('siPrice')));
  }
  if(mb && mb.style.display!=='none'){
    return !!((gv('siNameM')||'').trim() || (gv('siSpeciesM')||'').trim() || parseFloat(gv('siPriceM')));
  }
  return false;
}
function autoDetectGoodsTypeByName(name){
  if(!name) return null;
  var n = name.toLowerCase().trim();
  var drItems = getRefBook('iz_goods_dr').map(function(g){return (g.name||g).toLowerCase();});
  if(drItems.indexOf(n)>=0) return 'dr';
  var woodItems = getRefBook('iz_goods_derevo').map(function(g){return (g.name||g).toLowerCase();});
  if(woodItems.indexOf(n)>=0) return 'derevo';
  return null; // unknown
}
function siAutoDetectAndSetType(name){
  if(_siTypeManualOverride) return; // don't fight the user's explicit type choice
  var detected = autoDetectGoodsTypeByName(name);
  if(detected && detected !== _siItemGoodsType){
    setSiItemType(detected, true);
  }
}
function getSiSpeciesList(){
  if(_siItemGoodsType!=='dr') return getSpecies();
  var names = getRefBook('iz_dr_species').map(function(g){return g.name||g;}).filter(Boolean);
  names.sort(function(a,b){ return a.toLowerCase().localeCompare(b.toLowerCase(),'ru'); });
  return names;
}
function siAddToSpecies(inputId){
  var el=document.getElementById(inputId); var val=(el&&el.value||'').trim();
  if(!val){ showToast('Введите значение'); return; }
  if(_siItemGoodsType==='dr'){
    var drSp = getRefBook('iz_dr_species');
    if(drSp.some(function(g){return (g.name||g)===val;})){ showToast('Уже есть'); return; }
    var newSp = {id:uid(),name:val};
    drSp.push(newSp);
    localStorage.setItem('iz_dr_species', JSON.stringify(drSp));
    syncArrayAdd('iz_dr_species', newSp);
    if(typeof _clearRefbookTombstone==='function') _clearRefbookTombstone('iz_dr_species', val);
    showToast('✅ Добавлено в Вкус/Состав: '+val);
  } else {
    var before=getSpecies().length; saveSpecies(val);
    if(getSpecies().length>before) showToast('✅ Добавлено в Породы дерева: '+val);
    else showToast('Уже есть в породах дерева');
  }
}
function setSiItemType(type, preserveName){
  _siItemGoodsType = type;
  if(!preserveName){ _siSelectedArticleM=''; var vp=document.getElementById('siVariantPicker'); if(vp) vp.style.display='none'; _siSetArticleHint(''); if(typeof _siResetSpeciesMulti==='function') _siResetSpeciesMulti(); }
  var lbl = document.getElementById('siSpeciesLabel');
  var inp = document.getElementById('siSpecies');
  var inpM = document.getElementById('siSpeciesM');
  var lblM = document.getElementById('siSpeciesLabelM');
  var isDr = type==='dr';
  if(lbl) lbl.textContent = isDr ? 'Вкус / Состав' : 'Порода дерева';
  if(inp){ inp.placeholder = isDr ? 'Вкус/Состав' : 'Порода'; if(!preserveName) inp.value=''; }
  if(lblM) lblM.textContent = isDr ? 'Вкус / Состав' : 'Порода дерева';
  if(inpM){ inpM.placeholder = isDr ? 'Вкус/Состав' : 'Порода'; if(!preserveName) inpM.value=''; }
  var nameEl = document.getElementById('siName');
  var nameMEl = document.getElementById('siNameM');
  if(nameEl){ if(!preserveName) nameEl.value=''; psjSuggest('siName',getItemNames(type),'siPickName'); }
  if(nameMEl){ if(!preserveName) nameMEl.value=''; }
  ['','M'].forEach(function(suf){
    var db=document.getElementById('siTypeDerevo'+suf), dr=document.getElementById('siTypeDr'+suf);
    if(type==='derevo'){
      if(db) db.style.cssText='flex:1;padding:7px;border-radius:8px;border:2px solid #c8f060;background:#1e2a14;color:#c8f060;font-size:11px;font-weight:700;cursor:pointer';
      if(dr) dr.style.cssText='flex:1;padding:7px;border-radius:8px;border:1px solid #2e2e3e;background:#22222e;color:#8888aa;font-size:11px;font-weight:600;cursor:pointer';
    } else {
      if(dr) dr.style.cssText='flex:1;padding:7px;border-radius:8px;border:2px solid #a060f0;background:#1e1a2e;color:#a060f0;font-size:11px;font-weight:700;cursor:pointer';
      if(db) db.style.cssText='flex:1;padding:7px;border-radius:8px;border:1px solid #2e2e3e;background:#22222e;color:#8888aa;font-size:11px;font-weight:600;cursor:pointer';
    }
  });
}
function getItemNames(goodsType){
  var type = goodsType || _siItemGoodsType || 'derevo';
  var key = type==='dr' ? 'iz_goods_dr' : 'iz_goods_derevo';
  var names = {};
  getRefBook(key).forEach(function(it){ if(it.name||it) names[it.name||it]=true; });
  getItemsBase().forEach(function(it){ if(it.name) names[it.name]=true; });
  return Object.keys(names);
}
function siPickName(val){ var el=document.getElementById('siName'); if(el){el.value=val;checkItemDiff();} var box=document.getElementById('siName_sugg'); if(box) box.style.display='none'; }
var _siSelectedArticleM = '';
function _siGetDrVariants(name){
  var norm = (name||'').toLowerCase().trim();
  if(!norm) return [];
  return getRefBook('iz_goods_dr').filter(function(g){ return (g.name||'').toLowerCase().trim()===norm && g.article; });
}
// Ценовые подгруппы внутри «наименование · порода»: у Лопатки · Орех грецкий 34 варианта цены подряд —
// список приходилось долго листать. Одна подгруппа (все цены в одном диапазоне) — без заголовка.
var PRICE_BANDS = [
  {max:1000,     label:'0 – 1 000 ₽'},
  {max:2000,     label:'1 100 – 2 000 ₽'},
  {max:Infinity, label:'свыше 2 000 ₽'}
];
function _priceBands(rows, priceOf){
  var out = PRICE_BANDS.map(function(b, i){ return {idx:i, label:b.label, rows:[]}; });
  rows.forEach(function(r){
    var p = parseFloat(priceOf(r))||0;
    for(var i=0;i<PRICE_BANDS.length;i++){ if(p<=PRICE_BANDS[i].max){ out[i].rows.push(r); break; } }
  });
  return out.filter(function(b){ return b.rows.length; });
}
// Заголовок ценовой подгруппы в выпадающих подсказках (onclick — как у строк, см. _siSuggRow)
function _priceBandHead(onclick, label, count, open, indentPx){
  return '<div onclick="'+onclick+'" style="padding:7px 10px 7px '+(indentPx||10)+'px;font-size:11px;color:#60c8f0;font-weight:700;border-bottom:1px solid #1e2e36;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:6px;background:#121c22">'+
    '<span>'+(open?'▾':'▸')+' '+label+'</span><span style="color:#5a9ab0;font-size:10.5px;font-weight:600">'+count+'</span></div>';
}
// Окна выбора из справочника Дерева (📋 в продаже и приёмке): позиции с артикулом — свёрнутыми
// группами «наименование · порода», внутри — ценовые подгруппы. Раньше все ~300 строк «С артикулом
// вручную» шли одним полотном в «Без категории». state — объект раскрытых групп окна, toggleFn — его
// функция раскрытия (принимает ключ группы).
function _catPickerWoodGroups(list, rowFn, state, toggleFn){
  var out = list.filter(function(it){ return !it.article; }).map(rowFn).join('');
  var groups = {}, order = [];
  list.filter(function(it){ return !!it.article; }).forEach(function(it){
    var k = (it.name||'—')+' · '+((it.species||'').trim()||'без породы');
    if(!groups[k]){ groups[k] = []; order.push(k); }
    groups[k].push(it);
  });
  order.sort(function(a,b){ return a.toLowerCase().localeCompare(b.toLowerCase(),'ru'); });
  var head = function(gk, label, count, open, indent, color){
    return '<div onclick="'+toggleFn+'(\''+gk.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;')+'\')" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;padding:8px 10px 8px '+indent+'px;margin-bottom:4px;background:#16161e;border-radius:8px">'+
      '<span style="font-size:12px;font-weight:700;color:'+color+'">'+(open?'▾':'▸')+' '+label+'</span><span style="color:#8888aa;font-size:11px">'+count+'</span></div>';
  };
  order.forEach(function(k){
    var g = groups[k].slice().sort(function(a,b){ return (a.price||0)-(b.price||0); });
    var gk = 'grp:'+k, open = state[gk]===true;
    out += head(gk, k, g.length, open, 10, '#f0c060');
    if(!open) return;
    var bands = _priceBands(g, function(it){ return it.price; });
    if(bands.length<=1){ out += g.map(rowFn).join(''); return; }
    bands.forEach(function(b){
      var bk = gk+'|band'+b.idx, bOpen = state[bk]===true;
      out += head(bk, b.label, b.rows.length, bOpen, 24, '#60c8f0');
      if(bOpen) out += b.rows.map(rowFn).join('');
    });
  });
  return out;
}
function _siGetGoodsVariants(name, goodsType){
  var norm = (name||'').toLowerCase().trim();
  if(!norm) return [];
  var key = goodsType==='dr' ? 'iz_goods_dr' : 'iz_goods_derevo';
  return getRefBook(key).filter(function(g){ return (g.name||'').toLowerCase().trim()===norm && g.article; });
}
// Обычный psjSuggest показывает только названия — а продавцу нужно видеть цену/артикул уже
// при вводе имени, а не только когда у товара 2+ варианта (см. _siCheckVariantsM ниже). Тут
// для каждого совпавшего названия подтягиваются реальные варианты из каталога (цена+артикул,
// у дерева ещё порода), и по клику подставляются сразу — как в 📋-списке (openSaleCatalogPicker).
function siSuggestNameM(inputId){ _siBuildSuggest(inputId, 'siSpeciesM', 'siPickVariantNameM', 'siSuggestNameM'); }
// Тот же список подсказок (с ценой/артикулом/породой), но для поля «Наименование» в блоке
// «ИЗ БАЗЫ — можно исправить» (siName/siPrice/siSpecies) — там продавец правит название и цену
// у товара, УЖЕ найденного по артикулу (siNum), и раньше это поле показывало голые названия без
// единой цифры: приходилось угадывать цену вслепую, хотя рядом с siNameM это давно подсказывалось.
function siSuggestName(inputId){ _siBuildSuggest(inputId, 'siSpecies', 'siPickVariantName', 'siSuggestName'); }
function _siBuildSuggest(inputId, speciesFieldId, pickFn, suggestFn){
  var box = document.getElementById(inputId+'_sugg');
  if(!box) return;
  var val = (document.getElementById(inputId)||{}).value||'';
  val = val.trim().toLowerCase();
  if(!val){ box.style.display='none'; box.innerHTML=''; return; }
  // Ищем по словам: «свеча соты» должно находить «свеча СТОЛБИК соты» — раньше требовалось
  // совпадение подряд всей введённой строки, и слово посередине ломало поиск.
  var words = val.split(/\s+/).filter(Boolean);
  var names = getItemNames(_siItemGoodsType).filter(function(s){
    var low = s.toLowerCase();
    return words.every(function(w){ return low.indexOf(w)>=0; });
  });
  names.sort(function(a,b){
    var la=a.toLowerCase(), lb=b.toLowerCase();
    var ai=la.indexOf(words[0]||''), bi=lb.indexOf(words[0]||'');
    if(ai!==bi) return ai-bi;
    return a.length-b.length;
  });
  if(!names.length){ box.style.display='none'; box.innerHTML=''; return; }
  var isWood = _siItemGoodsType!=='dr';
  // Порода уже вписана продавцом (и не режим «неск. материалов») — сразу фильтруем варианты по
  // ней, список короткий и плоский. Иначе, у дерева, группируем по породе и сворачиваем — иначе
  // список превращается в полотно из полусотни строк, которое приходится долго листать.
  var speciesVal = (isWood && !_siSpeciesMultiMode) ? ((document.getElementById(speciesFieldId)||{}).value||'').trim() : '';
  var html = '';
  names.forEach(function(nm){
    var variants = _siGetGoodsVariants(nm, _siItemGoodsType);
    var _htmlBefore = html.length;
    // Варианты одной породы — по ценовым подгруппам (свёрнуты; раскрываются тем же тапом, что и порода)
    var bandedRows = function(list, baseKey, level){
      var bands = _priceBands(list.slice().sort(function(a,b){ return (a.price||0)-(b.price||0); }), function(v){ return v.price; });
      if(bands.length<=1){ list.slice().sort(function(a,b){ return (a.price||0)-(b.price||0); }).forEach(function(v){ html += _siSuggRow(inputId, nm, v.price, v.article, v.species||null, level, pickFn); }); return; }
      bands.forEach(function(b){
        var bk = baseKey+'|band'+b.idx, bOpen = !!window._siSuggSpeciesOpen[bk];
        html += _priceBandHead('_siSuggToggleSpecies(\''+inputId+'\',\''+bk.replace(/'/g,"\\'")+'\',\''+suggestFn+'\')', b.label, b.rows.length, bOpen, 10+level*12);
        if(bOpen) b.rows.forEach(function(v){ html += _siSuggRow(inputId, nm, v.price, v.article, v.species||null, level+1, pickFn); });
      });
    };
    if(isWood && speciesVal){
      var norm = speciesVal.toLowerCase();
      bandedRows(variants.filter(function(v){ return (v.species||'').trim().toLowerCase()===norm; }), suggestFn+'|'+nm+'|sp:'+norm, 0);
    } else if(isWood && variants.length){
      var bySpecies = {}, order = [];
      variants.forEach(function(v){
        var sp = v.species || '—';
        if(!bySpecies[sp]){ bySpecies[sp]=[]; order.push(sp); }
        bySpecies[sp].push(v);
      });
      order.forEach(function(sp){
        var groupKey = suggestFn+'|'+nm+'|'+sp;
        var open = !!window._siSuggSpeciesOpen[groupKey];
        var list = bySpecies[sp];
        var ge = groupKey.replace(/'/g,"\\'");
        // Заголовок группы (порода) выделен цветом/фоном отдельно от строк с конкретными
        // вариантами внутри неё — иначе на глаз не отличить, где заголовок категории, а где уже
        // выбираемая позиция с ценой.
        html += '<div onclick="_siSuggToggleSpecies(\''+inputId+'\',\''+ge+'\',\''+suggestFn+'\')" '+
          'style="padding:8px 10px;font-size:12px;color:#f0c060;font-weight:700;border-bottom:1px solid #3a3020;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:6px;background:#221c10">'+
          '<span>'+(open?'▾':'▸')+' '+nm+' · '+sp+'</span><span style="color:#c8a868;font-size:11px;font-weight:600;white-space:nowrap;flex-shrink:0">'+list.length+' вариант'+(list.length===1?'':(list.length<5?'а':'ов'))+'</span></div>';
        if(open) bandedRows(list, groupKey, 1);
      });
    } else {
      variants.forEach(function(v){ html += _siSuggRow(inputId, nm, v.price, v.article, v.species||null, 0, pickFn); });
    }
    // Строка «просто название, без цены» — только если у названия в справочнике нет вариантов с ценой
    // (или ни один не подошёл по вписанной породе). Раньше она добавлялась всегда, рядом с вариантами
    // («Свеча травы - L · 450₽ · №СвечТр03» и тут же «Свеча травы - L» без цены), и через неё продавали
    // мимо справочника по любой цене. Нужной цены нет — её заводит администратор в справочнике.
    // В блоке «ИЗ БАЗЫ» (товар уже найден по номеру, siSuggestName) поправить название по-прежнему можно.
    if(pickFn!=='siPickVariantNameM' || html.length===_htmlBefore) html += _siSuggRow(inputId, nm, null, null, null, 0, pickFn);
  });
  box.innerHTML = html;
  box.style.display='block';
}
window._siSuggSpeciesOpen = window._siSuggSpeciesOpen || {};
function _siSuggRow(inputId, name, price, article, species, level, pickFn){
  pickFn = pickFn || 'siPickVariantNameM';
  var isWood = _siItemGoodsType!=='dr';
  var infoStr = price!=null
    ? ' · '+Math.round(price).toLocaleString('ru-RU')+'₽'+(article?' · №'+article:'')+(isWood&&species?' · '+species:'')
    : '';
  var priceArg = price!=null ? price : 'null';
  var artArg = article ? "'"+article.replace(/'/g,"\\'")+"'" : 'null';
  var spArg = species ? "'"+species.replace(/'/g,"\\'")+"'" : 'null';
  var pad = level ? '8px 10px 8px '+(10+level*12)+'px' : '8px 10px';
  // onclick (не onpointerdown) — список часто длиннее видимой области и его нужно листать пальцем;
  // pointerdown срабатывает раньше, чем браузер поймёт, что это скролл, а не тап, и подставлял
  // первую же строку под пальцем вместо прокрутки. onblur поля уже скрывает список с задержкой
  // (см. главный.html), так что клик успевает сработать раньше скрытия.
  return '<div onclick="'+pickFn+'(\''+inputId+'\',\''+name.replace(/'/g,"\\'")+'\','+priceArg+','+artArg+','+spArg+')" '+
    'style="padding:'+pad+';font-size:12px;color:#f0f0f8;border-bottom:1px solid #2e2e3e;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:6px">'+
    '<span>'+name+'</span><span style="color:#8888aa;font-size:11px;white-space:nowrap;flex-shrink:0">'+infoStr+'</span></div>';
}
function _siSuggToggleSpecies(inputId, groupKey, suggestFn){
  // Тап по заголовку группы сначала снимает фокус с поля (планирует скрытие списка через 150мс,
  // см. psjHideSugg), а только потом раскрывает группу — без отмены этого таймера список успевал
  // спрятаться сам, пока продавец ещё выбирал породу внутри него.
  if(typeof _psjCancelHideSugg==='function') _psjCancelHideSugg(inputId);
  window._siSuggSpeciesOpen[groupKey] = !window._siSuggSpeciesOpen[groupKey];
  (suggestFn==='siSuggestName' ? siSuggestName : siSuggestNameM)(inputId);
}
function siPickVariantNameM(inputId, name, price, article, species){
  var el = document.getElementById(inputId); if(el) el.value = name;
  var box = document.getElementById(inputId+'_sugg'); if(box) box.style.display='none';
  // price===null — выбрали «просто название» намеренно (см. siSuggestNameM); если до этого уже
  // стояла цена от другого варианта, её нужно сбросить, а не оставить как случайный остаток.
  var priceEl = document.getElementById('siPriceM'); if(priceEl){ priceEl.value = price!=null ? price : ''; siCalcAmtM(); }
  if(species){
    if(_siSpeciesMultiMode) siToggleMultiSpecies(false);
    var spEl = document.getElementById('siSpeciesM'); if(spEl) spEl.value = species;
  }
  _siSelectedArticleM = article || '';
  var vp = document.getElementById('siVariantPicker'); if(vp) vp.style.display='none';
  siAutoDetectAndSetType(name);
  _siUpdateArticleHintM();
}
// Сестра siPickVariantNameM для блока «ИЗ БАЗЫ — можно исправить» (siName/siPrice/siSpecies).
// Артикул (siNum) здесь НЕ трогаем: этот блок специально показывает то, что реально написано
// на изделии под уже найденным артикулом, а выбор из подсказки — это правка названия/цены,
// а не смена физического номера изделия (расхождение с исходным продолжает отслеживаться
// через checkItemDiff/currentLookupItem как и раньше).
function siPickVariantName(inputId, name, price, article, species){
  var el = document.getElementById(inputId); if(el) el.value = name;
  var box = document.getElementById(inputId+'_sugg'); if(box) box.style.display='none';
  var priceEl = document.getElementById('siPrice'); if(priceEl){ priceEl.value = price!=null ? price : ''; siCalcAmt(); }
  if(species){ var spEl = document.getElementById('siSpecies'); if(spEl) spEl.value = species; }
  checkItemDiff();
}
// Продавец выбирает наименование (подсказка при вводе, список 📋 или подбор варианта) — но сам
// артикул при этом нигде не виден до нажатия «Добавить в чек», поэтому непонятно, подтянулся ли
// он вообще. Этот бейдж явно показывает совпадение с каталогом, а логика ниже — та же, что
// реально сработает при добавлении в чек (см. addSaleItem): у ДР различают по цене, у Дерева —
// по породе, потому что так устроены сами каталоги (Дерево хранит породу, ДР — нет).
function _siSetArticleHint(article){
  var hint = document.getElementById('siArtHintM');
  if(!hint) return;
  if(article){ hint.style.display='block'; hint.textContent='✅ Артикул из базы: №'+article; }
  else { hint.style.display='none'; hint.textContent=''; }
}
function _siWoodCatalogMatch(name, species, price){
  var sp = String(species||'').toLowerCase().trim();
  if(!sp) return null;
  return _siGetGoodsVariants(name, 'derevo').find(function(v){
    return (v.species||'').toLowerCase().trim()===sp && Math.round(v.price||0)===Math.round(price||0);
  }) || null;
}
function _siUpdateArticleHintM(){
  var name = (document.getElementById('siNameM')||{}).value||'';
  var price = parseFloat((document.getElementById('siPriceM')||{}).value)||0;
  var variants = _siGetGoodsVariants(name, _siItemGoodsType);
  if(!variants.length){ _siSetArticleHint(''); return; }
  if(_siItemGoodsType==='dr'){
    if(variants.length===1){ _siSetArticleHint(variants[0].article); return; }
    var m = variants.find(function(v){ return Math.round(v.price)===Math.round(price); });
    _siSetArticleHint(m?m.article:'');
  } else {
    var m2 = _siWoodCatalogMatch(name, _siGetCombinedSpeciesM(), price);
    _siSetArticleHint(m2?m2.article:'');
  }
}
function _siCheckVariantsM(name){
  _siSelectedArticleM = '';
  var box = document.getElementById('siVariantPicker');
  var list = document.getElementById('siVariantPickerList');
  if(!box || !list) return;
  if(_siItemGoodsType!=='dr'){ box.style.display='none'; return; }
  var variants = _siGetDrVariants(name);
  if(variants.length<2){ box.style.display='none'; return; }
  list.innerHTML = variants.map(function(v){
    return '<button type="button" onclick="siPickVariantM('+v.price+',\''+(v.article||'').replace(/'/g,"\\'")+'\')" '+
      'style="text-align:left;padding:8px 10px;background:#22222e;border:1px solid #f0c060;border-radius:8px;color:#f0f0f8;font-size:12px;cursor:pointer">'+
      '№'+(v.article||'—')+' · '+Math.round(v.price).toLocaleString('ru-RU')+'₽</button>';
  }).join('');
  box.style.display='block';
}
function siPickVariantM(price, article){
  _siSelectedArticleM = article;
  var priceEl = document.getElementById('siPriceM'); if(priceEl){ priceEl.value = price; siCalcAmtM(); }
  var box = document.getElementById('siVariantPicker'); if(box) box.style.display='none';
  _siSetArticleHint(article);
}
function openSaleCatalogPicker(){
  var isDr = _siItemGoodsType==='dr';
  var key = isDr ? 'iz_goods_dr' : 'iz_goods_derevo';
  var items = getRefBook(key);
  var overlay = document.getElementById('saleCatalogOverlay');
  if(!overlay){
    overlay = document.createElement('div');
    overlay.id = 'saleCatalogOverlay';
    overlay.className = 'mo';
    overlay.onclick = function(e){ if(e.target===overlay) overlay.classList.remove('open'); };
    document.body.appendChild(overlay);
  }
  window._scpAllItems = items;
  window._scpQuery = '';
  window._scpCatOpen = {};
  _renderSaleCatalogPicker();
  overlay.classList.add('open');
  setTimeout(function(){ var inp=document.getElementById('scpSearch'); if(inp) inp.focus(); }, 50);
}
function _scpFilterInput(val){
  window._scpQuery = (val||'').toLowerCase().trim();
  _renderSaleCatalogPicker();
}
function _scpToggleCat(cat){
  window._scpCatOpen = window._scpCatOpen || {};
  window._scpCatOpen[cat] = !(window._scpCatOpen[cat]===true);
  _renderSaleCatalogPicker();
}
function _renderSaleCatalogPicker(){
  var overlay = document.getElementById('saleCatalogOverlay'); if(!overlay) return;
  var isDr = _siItemGoodsType==='dr';
  var items = window._scpAllItems||[];
  var q = window._scpQuery||'';
  if(q) items = items.filter(function(it){ return (it.name||'').toLowerCase().indexOf(q)>=0; });
  var groups = {};
  items.forEach(function(it){
    var cat = (it.category||'').trim() || 'Без категории';
    if(!groups[cat]) groups[cat] = [];
    groups[cat].push(it);
  });
  var catNames = Object.keys(groups).sort(function(a,b){
    if(a==='Без категории') return 1;
    if(b==='Без категории') return -1;
    return a.localeCompare(b,'ru');
  });
  window._scpCatOpen = window._scpCatOpen || {};
  var body = !catNames.length ? '<div style="font-size:12px;color:#8888aa;padding:10px 0">Ничего не найдено</div>' :
    catNames.map(function(cat){
      var list = groups[cat].slice().sort(function(a,b){
        if(isDr){
          var pa=a.price||0, pb=b.price||0;
          if(pa!==pb) return pa-pb;
          return (a.name||'').toLowerCase().localeCompare((b.name||'').toLowerCase(),'ru');
        }
        var na=(a.name||'').toLowerCase(), nb=(b.name||'').toLowerCase();
        if(na!==nb) return na.localeCompare(nb,'ru');
        return (a.price||0)-(b.price||0);
      });
      var open = !!q || window._scpCatOpen[cat]===true;
      var header = '<div onclick="_scpToggleCat(\''+cat.replace(/'/g,"\\'")+'\')" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;padding:9px 10px;margin:8px 0 4px;background:#1a1a22;border-radius:8px">'+
        '<span style="font-size:11px;color:#c8f060;font-weight:700;text-transform:uppercase;letter-spacing:.5px">'+cat+' ('+list.length+')</span>'+
        '<span style="color:#8888aa;font-size:11px">'+(open?'▾':'▸')+'</span>'+
      '</div>';
      if(!open) return header;
      var rowFn = function(it){
          var priceStr = (isDr || it.article) ? (' · '+Math.round(it.price||0).toLocaleString('ru-RU')+'₽'+(it.article?' · №'+it.article:'')) : '';
          var speciesStr = (!isDr && it.species) ? ' · '+it.species : '';
          return '<div onclick="_scpPick(\''+(it.name||'').replace(/'/g,"\\'")+'\','+(it.price||0)+',\''+(it.article||'').replace(/'/g,"\\'")+'\',\''+(it.species||'').replace(/'/g,"\\'")+'\')" '+
            'style="padding:9px 10px;background:#1a1a22;border:1px solid #2e2e3e;border-radius:8px;margin-bottom:5px;cursor:pointer;font-size:13px">'+
            (it.name||'')+'<span style="color:#8888aa;font-size:12px">'+speciesStr+priceStr+'</span>'+
          '</div>';
        };
      return header + (isDr ? list.map(rowFn).join('') : _catPickerWoodGroups(list, rowFn, window._scpCatOpen, '_scpToggleCat'));
    }).join('');
  overlay.innerHTML = '<div class="md">'+
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">'+
      '<div style="font-size:15px;font-weight:700">'+(isDr?'🛍 ДР Товар':'🌳 Дерево')+' — список</div>'+
      '<button onclick="document.getElementById(\'saleCatalogOverlay\').classList.remove(\'open\')" style="background:#22222e;border:1px solid #2e2e3e;border-radius:8px;width:30px;height:30px;color:#8888aa;font-size:16px;cursor:pointer">✕</button>'+
    '</div>'+
    '<input id="scpSearch" class="fi" placeholder="Поиск по названию..." autocomplete="off" oninput="_scpFilterInput(this.value)" style="margin-bottom:8px" value="'+(q||'').replace(/"/g,'&quot;')+'">'+
    '<div style="max-height:60vh;overflow-y:auto">'+body+'</div>'+
  '</div>';
}
function _scpPick(name, price, article, species){
  var mb = document.getElementById('siManualBlock');
  var nameEl, priceEl;
  if(mb && mb.style.display!=='none'){ nameEl=document.getElementById('siNameM'); priceEl=document.getElementById('siPriceM'); }
  else { nameEl=document.getElementById('siNameM'); priceEl=document.getElementById('siPriceM'); mb.style.display='block'; document.getElementById('siLookupResult').style.display='none'; }
  if(nameEl) nameEl.value = name;
  if(priceEl && price){ priceEl.value = price; siCalcAmtM(); }
  if(species){ if(_siSpeciesMultiMode) siToggleMultiSpecies(false); var spEl=document.getElementById('siSpeciesM'); if(spEl) spEl.value = species; }
  _siSelectedArticleM = article || '';
  document.getElementById('saleCatalogOverlay').classList.remove('open');
  _siUpdateArticleHintM();
}
// Продавец не может ни продать по имени, которого нет в базе, ни завести его сам (см.
// siAddToGoods — теперь только администратор). Вместо тупика — заявка: администратор получает
// её в 🔔 Тревогах (тот же механизм, что и расхождения кассы/конфликты смен, см. смены.js
// saveAdminAlert/alertCard/approveNameRequest) и решает, добавлять ли позицию в базу.
var _nameReqPending = null;
// Порода/материал, введённые продавцом, но не входящие в справочник (getSpecies()) — та же
// проверка, что и для названия, только по другому списку. В режиме «неск. материалов» проверяем
// каждую часть по отдельности (комбинированная строка «Орех + Дуб» всё равно не совпадёт ни с
// чем целиком), возвращаем первую же непризнанную часть.
function _siFindInvalidSpecies(speciesCombined){
  if(!speciesCombined) return null;
  var known = getSpecies().map(function(s){ return (s||'').toLowerCase().trim(); });
  var parts = (typeof _siSpeciesMultiMode!=='undefined' && _siSpeciesMultiMode) ? _siSpeciesParts : [speciesCombined];
  for(var i=0;i<parts.length;i++){
    var p = (parts[i]||'').trim();
    if(!p) continue;
    if(known.indexOf(p.toLowerCase())<0) return p;
  }
  return null;
}
function showNameRequestBanner(name, species, price, goodsType, reason){
  _nameReqPending = {name:name, species:species, price:price, goodsType:goodsType, reason:reason||'name'};
  var banner = document.getElementById('nameReqBanner');
  var entEl = document.getElementById('nameReqEntered');
  if(entEl) entEl.textContent = name+(species?' · '+species:'')+(price?' · '+Math.round(price).toLocaleString('ru-RU')+'₽':'');
  var titleEl = document.getElementById('nameReqTitle');
  if(titleEl) titleEl.textContent = reason==='species' ? 'Такой породы нет в базе' : 'Такого наименования нет в базе';
  var fixBtn = document.getElementById('nameReqFixBtn');
  if(fixBtn) fixBtn.textContent = reason==='species' ? 'Исправить породу' : 'Исправить название';
  if(banner) banner.style.display='flex';
}
function closeNameRequestBanner(){
  var banner = document.getElementById('nameReqBanner'); if(banner) banner.style.display='none';
  _nameReqPending = null;
}
function sendNameRequest(){
  if(!_nameReqPending || typeof saveAdminAlert!=='function') return;
  saveAdminAlert({
    type:'name_request',
    reason: _nameReqPending.reason||'name',
    date: new Date().toLocaleDateString('ru-RU'),
    name: _nameReqPending.name, species: _nameReqPending.species, price: _nameReqPending.price,
    goodsType: _nameReqPending.goodsType,
    shopName: (typeof session!=='undefined' && session && session.shopName) || '',
    sellerName: (typeof session!=='undefined' && session && (session.sellerName||session.name)) || ''
  });
  var banner = document.getElementById('nameReqBanner'); if(banner) banner.style.display='none';
  showToast('📨 Заявка отправлена администратору — провести можно будет после одобрения');
  _nameReqPending = null;
}
function siPickSpecies(val){ var el=document.getElementById('siSpecies'); if(el) el.value=val; var box=document.getElementById('siSpecies_sugg'); if(box) box.style.display='none'; }
function siPickSpeciesM(val){ if(_siSpeciesMultiMode) siToggleMultiSpecies(false); var el=document.getElementById('siSpeciesM'); if(el) el.value=val; var box=document.getElementById('siSpeciesM_sugg'); if(box) box.style.display='none'; }
// Браслеты/бусы/чётки часто сделаны не из одной породы — раньше это приходилось впихивать одной
// строкой («Орех американский яшма»), не разберёшь потом, где дерево, а где камень. Галочка
// «неск. материалов» превращает одно поле в список — каждая строка своя, с тем же автодополнением
// по общему списку материалов (getSpecies() и так уже смешивает породы дерева и камни). На выходе
// всё равно одна строка через « + » — species остаётся обычным текстовым полем везде в системе.
var _siSpeciesMultiMode = false;
var _siSpeciesParts = [''];
function siToggleMultiSpecies(checked){
  var _nmM = ((document.getElementById('siNameM')||{}).value||'').trim();
  if(checked && _nmM && typeof _multiSpeciesViolation==='function' && _multiSpeciesViolation(_nmM, 'x + y')){
    showToast('⛔ «'+_nmM+'»: '+_multiSpeciesDenyMsg());
    var _tg = document.getElementById('siSpeciesMultiToggle'); if(_tg) _tg.checked = false;
    return;
  }
  _siSpeciesMultiMode = checked;
  var singleWrap = document.getElementById('siSpeciesSingleWrap');
  var multiWrap = document.getElementById('siSpeciesMultiWrap');
  var toggle = document.getElementById('siSpeciesMultiToggle');
  if(toggle) toggle.checked = checked;
  if(checked){
    if(singleWrap) singleWrap.style.display='none';
    if(multiWrap) multiWrap.style.display='flex';
    var existing = (document.getElementById('siSpeciesM')||{}).value||'';
    if(!_siSpeciesParts.length) _siSpeciesParts = [''];
    if(existing && !_siSpeciesParts[0]) _siSpeciesParts[0] = existing;
    _siRenderSpeciesMulti();
  } else {
    if(singleWrap) singleWrap.style.display='flex';
    if(multiWrap) multiWrap.style.display='none';
    var combined = _siSpeciesParts.filter(function(p){return p&&p.trim();}).join(' + ');
    var el = document.getElementById('siSpeciesM'); if(el) el.value = combined;
    _siUpdateArticleHintM();
  }
}
function _siRenderSpeciesMulti(){
  var wrap = document.getElementById('siSpeciesMultiWrap'); if(!wrap) return;
  wrap.innerHTML = _siSpeciesParts.map(function(val, idx){
    var esc = (val||'').replace(/"/g,'&quot;');
    return '<div style="display:flex;gap:6px;position:relative">'+
      '<input class="fi" id="siSpeciesPart_'+idx+'" value="'+esc+'" placeholder="Материал '+(idx+1)+'" autocomplete="off" style="margin:0;flex:1" '+
        'oninput="siSpeciesPartInput('+idx+',this.value);psjSuggest(\'siSpeciesPart_'+idx+'\',getSiSpeciesList(),\'siPickSpeciesPart_'+idx+'\')" '+
        'onfocus="psjSuggest(\'siSpeciesPart_'+idx+'\',getSiSpeciesList(),\'siPickSpeciesPart_'+idx+'\')" '+
        'onblur="psjHideSugg(\'siSpeciesPart_'+idx+'\')">'+
      (_siSpeciesParts.length>1 ? '<button type="button" onpointerdown="event.preventDefault();siRemoveSpeciesPart('+idx+')" style="background:none;border:1px solid #3e2e2e;border-radius:8px;padding:0 10px;color:#f06060;cursor:pointer;flex-shrink:0">✕</button>' : '')+
      '<div id="siSpeciesPart_'+idx+'_sugg" style="display:none;position:absolute;top:100%;left:0;right:36px;z-index:20;background:#1a1a22;border:1px solid #2e2e3e;border-radius:8px;max-height:160px;overflow-y:auto;margin-top:2px"></div>'+
    '</div>';
  }).join('')+
  '<button type="button" onpointerdown="event.preventDefault();siAddSpeciesPart()" style="align-self:flex-start;background:#22222e;border:1px solid #f0c060;border-radius:8px;padding:6px 12px;color:#f0c060;font-size:11px;font-weight:700;cursor:pointer">＋ Добавить материал</button>';
}
function siSpeciesPartInput(idx, val){ _siSpeciesParts[idx] = val; _siUpdateArticleHintM(); }
function siAddSpeciesPart(){
  _siSpeciesParts.push('');
  _siRenderSpeciesMulti();
  var last = _siSpeciesParts.length-1;
  setTimeout(function(){ var el=document.getElementById('siSpeciesPart_'+last); if(el) el.focus(); }, 0);
}
function siRemoveSpeciesPart(idx){
  _siSpeciesParts.splice(idx,1);
  if(!_siSpeciesParts.length) _siSpeciesParts=[''];
  _siRenderSpeciesMulti();
}
function _siResetSpeciesMulti(){
  _siSpeciesMultiMode = false;
  _siSpeciesParts = [''];
  var singleWrap = document.getElementById('siSpeciesSingleWrap');
  var multiWrap = document.getElementById('siSpeciesMultiWrap');
  var toggle = document.getElementById('siSpeciesMultiToggle');
  if(singleWrap) singleWrap.style.display='flex';
  if(multiWrap){ multiWrap.style.display='none'; multiWrap.innerHTML=''; }
  if(toggle) toggle.checked = false;
}
function _siGetCombinedSpeciesM(){
  if(_siSpeciesMultiMode) return _siSpeciesParts.filter(function(p){return p&&p.trim();}).join(' + ');
  return (document.getElementById('siSpeciesM')||{}).value||'';
}
(function(){
  for(var _sp=0;_sp<30;_sp++){
    (function(idx){
      window['siPickSpeciesPart_'+idx] = function(val){
        _siSpeciesParts[idx] = val;
        var el = document.getElementById('siSpeciesPart_'+idx); if(el) el.value = val;
        var box = document.getElementById('siSpeciesPart_'+idx+'_sugg'); if(box) box.style.display='none';
        _siUpdateArticleHintM();
      };
    })(_sp);
  }
})();
function siAddToGoods(inputId){
  var el=document.getElementById(inputId); var val=(el&&el.value||'').trim();
  if(!val){ showToast('Введите наименование'); return; }
  // Раньше эта кнопка добавляла в базу что угодно без единой проверки — продавец мог набрать
  // отсебятину в «Наименование» и тут же легализовать её одним нажатием, обходя проверку в
  // addSaleItem(). Заводить новые наименования — решение администратора (порода/цена/категория
  // назначаются осознанно), поэтому с точки продажи это может сделать только он.
  if(!(session && session.role==='shopadmin')){
    showToast('⛔ Новые наименования заводит администратор — попросите добавить «'+val+'» в базу товаров (Настройки)');
    return;
  }
  var key = _siItemGoodsType==='dr' ? 'iz_goods_dr' : 'iz_goods_derevo';
  var goods = getRefBook(key);
  var exists = goods.some(function(g){ return ((g&&g.name)||g)===val; });
  if(!exists){
    var newItem = {id:uid(), name:val};
    goods.push(newItem);
    localStorage.setItem(key, JSON.stringify(goods));
    syncArrayAdd(key, newItem);
    if(typeof _clearRefbookTombstone==='function') _clearRefbookTombstone(key, val);
    var allGoods = getRefBook('iz_goods');
    if(!allGoods.some(function(g){return ((g&&g.name)||g)===val;})){
      var newItem2 = {id:uid(), name:val};
      allGoods.push(newItem2);
      localStorage.setItem('iz_goods', JSON.stringify(allGoods));
      syncArrayAdd('iz_goods', newItem2);
    }
    showToast('✅ Добавлено в базу товаров: '+val);
  } else {
    showToast('Уже есть в базе товаров');
  }
}
var _siNoArticleMode = false;
// Раньше «№ артикул» и «Без артикула» выглядели совершенно одинаково и до, и после выбора —
// непонятно было, какой из двух режимов сейчас реально активен. Подсвечиваем тот, что выбран
// (зелёная рамка/фон — как уже выбранная категория Дерево/ДР), второй — приглушённый.
function _siUpdateArticleModeUI(){
  var numEl = document.getElementById('siNum');
  var btn = document.getElementById('siNoArticleBtn');
  var numActive = !_siNoArticleMode && !!(numEl && numEl.value && numEl.value.trim());
  if(numEl){
    numEl.style.borderWidth = numActive ? '2px' : '1px';
    numEl.style.borderColor = numActive ? '#c8f060' : '#2e2e3e';
    numEl.style.color = numActive ? '#c8f060' : '';
  }
  if(btn){
    btn.style.borderWidth = _siNoArticleMode ? '2px' : '1px';
    btn.style.borderColor = _siNoArticleMode ? '#c8f060' : '#2e2e3e';
    btn.style.background = _siNoArticleMode ? '#1e2a14' : '#22222e';
    btn.style.color = _siNoArticleMode ? '#c8f060' : '#8888aa';
    btn.style.fontWeight = _siNoArticleMode ? '700' : '400';
  }
}
function openManualNoArticle(){
  var numEl=document.getElementById('siNum'); if(numEl) numEl.value='';
  currentLookupItem=null;
  var lr=document.getElementById('siLookupResult'), mb=document.getElementById('siManualBlock');
  if(lr) lr.style.display='none';
  if(mb) mb.style.display='block';
  var dw=document.getElementById('siDiffWarn'); if(dw) dw.style.display='none';
  _siNoArticleMode = true;
  _siUpdateArticleModeUI();
  var nameMEl=document.getElementById('siNameM'); if(nameMEl) nameMEl.focus();
}
function _lookupItemInInvoices(numStr, shopName){
  var manual = JSON.parse(localStorage.getItem('iz_manual_invoices')||'[]');
  var auto = JSON.parse(localStorage.getItem('iz_invoices')||'[]');
  // Магазин у накладных лежит в destName (ручной приход, перемещение, накладная мастерской) —
  // раньше сверялось только поле shopName, и этот поиск почти никогда ничего не находил.
  var all = manual.concat(auto).filter(function(inv){
    if(inv.status==='cancelled' || inv.isRevaluation) return false;
    return !shopName || (inv.destName||inv.shopName)===shopName;
  });
  all.sort(function(a,b){ return (b.acceptedDate||b.date||'').localeCompare(a.acceptedDate||a.date||''); });
  for(var i=0;i<all.length;i++){
    var inv = all[i];
    var items = inv.acceptedItems || inv.items || [];
    for(var j=0;j<items.length;j++){
      var it = items[j];
      var artNum = it.article||it.num||it.artNum;
      if(artNum!=null && String(artNum)===numStr){
        return {
          num:numStr, name:it.name||'', price:(it.factPrice!=null?it.factPrice:it.price)||0,
          species:it.species||'', goodsType:it.goodsType||inv.goodsType||'derevo',
          qty:null, fromStock:false, fromInvoiceOnly:true,
          invPending:(!inv.manual && inv.status==='pending'), invNum:inv.num||''
        };
      }
    }
  }
  return null;
}
var _siWhereT = null;
function lookupItem(num){
  if(_siWhereT){ clearTimeout(_siWhereT); _siWhereT = null; }
  _siNoArticleMode = false;
  _siUpdateArticleModeUI();
  var lr=document.getElementById('siLookupResult'), mb=document.getElementById('siManualBlock');
  if(!num.trim()){ lr.style.display='none'; mb.style.display='none'; currentLookupItem=null; return; }
  var numStr=num.trim();
  var shopNm=(typeof _currentShiftView!=='undefined' && _currentShiftView && _currentShiftView.shopName) || (session&&session.shopName);
  var stockEntry=stockGetByNum(shopNm,numStr);
  var items=JSON.parse(localStorage.getItem('iz_items')||'[]');
  var found=stockEntry ? {num:stockEntry.num,name:stockEntry.name,price:stockEntry.price,species:stockEntry.species,goodsType:stockEntry.goodsType,qty:stockEntry.qty,fromStock:true}
    : items.find(function(i){ return String(i.num)===numStr; });
  if(!found) found = _lookupItemInInvoices(numStr, shopNm);
  if(found){
    currentLookupItem=found;
    document.getElementById('siName').value=found.name||'';
    document.getElementById('siPrice').value=found.price||'';
    document.getElementById('siSpecies').value=found.species||'';
    var qEl=document.getElementById('siQty'); if(qEl) qEl.value=qEl.value||'1';
    lr.style.display='block'; mb.style.display='none';
    document.getElementById('siDiffWarn').style.display='none';
    if(found.fromStock){
      var hint=lr.querySelector('.stock-qty-hint');
      if(!hint){ hint=document.createElement('div'); hint.className='stock-qty-hint'; hint.style.cssText='font-size:11px;color:#60c8f0;margin-top:3px'; lr.appendChild(hint); }
      hint.textContent=found.qty>0?('В наличии: '+found.qty+' шт.'):'⚠️ Нет в наличии';
    } else if(found.fromInvoiceOnly){
      var hint2=lr.querySelector('.stock-qty-hint');
      if(!hint2){ hint2=document.createElement('div'); hint2.className='stock-qty-hint'; hint2.style.cssText='font-size:11px;color:#f0c060;margin-top:3px'; lr.appendChild(hint2); }
      hint2.textContent = found.invPending
        ? '⚠️ Найден в накладной '+(found.invNum||'')+', которую ещё не приняли — сначала примите её во вкладке «Приход»'
        : 'Найден в накладной'+(found.invNum?' №'+found.invNum:'')+' · проверьте данные';
    }
    siCalcAmt();
  } else {
    currentLookupItem=null; lr.style.display='none'; mb.style.display='block';
    var spM=document.getElementById('siSpeciesM'); if(spM) spM.value='';
    var qMEl=document.getElementById('siQtyM'); if(qMEl) qMEl.value=qMEl.value||'1';
    // Номера нет в этом магазине — подсказываем, где он числится, вместо пустой формы. Поиск
    // идёт на каждую цифру, поэтому подсказка — только когда продавец перестал печатать.
    if(numStr.length>=3) _siWhereT = setTimeout(function(){ _siWhereIsNum(numStr, shopNm); }, 1000);
  }
}
function _siWhereIsNum(numStr, shopNm){
  try{
    var all = (typeof getStock==='function') ? getStock() : {};
    var where = [];
    Object.keys(all).forEach(function(sn){
      var it = all[sn] && all[sn][numStr];
      if(sn!==shopNm && it && (it.qty||0)>0) where.push('«'+sn+'» ('+(it.name||'')+(it.qty>1?', '+it.qty+' шт.':'')+')');
    });
    if(where.length){ showToast('№'+numStr+' на «'+shopNm+'» не поступал — числится на '+where.join(', ')); return; }
    var inv = _lookupItemInInvoices(numStr, null);
    if(inv){ showToast('№'+numStr+' «'+inv.name+'» на «'+shopNm+'» не поступал — проверьте номер или приход'); return; }
    showToast('№'+numStr+' нет ни на одном складе — проверьте номер или вносите «Без артикула»');
  }catch(e){}
}
function _siDescribeItemDiff(name,price,base){
  if(!base) return [];
  var normalize = function(value){ return String(value||'').trim().replace(/\s+/g,' ').toLowerCase(); };
  var source = base.fromStock?'на складе':base.fromInvoiceOnly?
    'в накладной'+(base.invNum?' №'+base.invNum:''):'в базе';
  var parts = [];
  if(normalize(name) && normalize(name)!==normalize(base.name)){
    parts.push('Название: '+source+' «'+(String(base.name||'').trim()||'пусто')+'», в продаже «'+name+'»');
  }
  var basePrice = Number(base.price)||0;
  if(price && price!==basePrice) parts.push('Цена: '+source+' '+fmt(basePrice)+', в продаже '+fmt(price));
  return parts;
}
function checkItemDiff(){
  const warn=document.getElementById('siDiffWarn'); if(!warn) return;
  const name=(gv('siName')||'').trim(), price=parseFloat(gv('siPrice'))||0;
  const parts=_siDescribeItemDiff(name,price,currentLookupItem);
  warn.style.display=parts.length?'block':'none';
  warn.textContent=parts.length?'⚠️ '+parts.join(' · '):'';
}
function resetSaleForm(){
  // Подсказки по названию (siSuggestNameM/siSuggestName) подставляют цену/артикул по
  // локальному кэшу iz_goods_derevo/iz_goods_dr — если на этом устройстве он отстал от сервера
  // (только что добавили варианты с другого устройства, а живой листенер ещё не успел/не смог
  // достучаться), продавец наберёт название+порода и не увидит ни одного варианта с ценой,
  // хотя они уже есть в каталоге. Подтягиваем оба каталога свежими с сервера при каждом
  // открытии формы продажи — тот же приём, что уже используется в накладной и в Настройках.
  if(typeof _refreshGoodsCatalogFromServer==='function'){
    _refreshGoodsCatalogFromServer('iz_goods_derevo');
    _refreshGoodsCatalogFromServer('iz_goods_dr');
    _refreshGoodsCatalogFromServer('iz_materials');
  }
  var accs = JSON.parse(localStorage.getItem('iz_admin_accounts')||'[]');
  var transferSel = document.getElementById('transferCardSelect');
  var rsSel = document.getElementById('rsAccountSelect');
  var cardAccs = accs.filter(function(a){ return a.type!=='bank'&&a.type!=='cash'; });
  var rsAccs = accs.filter(function(a){ return a.type==='bank'; });
  if(transferSel){
    transferSel.innerHTML='<option value="">— выберите карту —</option>'+
      (cardAccs.length ? cardAccs.map(function(a){return '<option value="'+a.name+'">'+a.name+'</option>';}).join('')
      : '<option disabled>Добавьте карты в настройках Администратора</option>');
  }
  if(rsSel){
    rsSel.innerHTML='<option value="">— выберите РС —</option>'+
      (rsAccs.length ? rsAccs.map(function(a){return '<option value="'+a.name+'">'+a.name+'</option>';}).join('')
      : '<option disabled>Добавьте РС в настройках Администратора</option>');
  }
  var tb=document.getElementById('transferCardBlock'); if(tb)tb.style.display='none';
  var rb=document.getElementById('rsAccountBlock'); if(rb)rb.style.display='none';
  saleItems=[];
  _siTypeManualOverride = false;
  setSiItemType('derevo');
  setDiscCategory('derevo');
  renderSaleItems(); calcSaleTotal();
  ['siNum','siName','siPrice','siQty','siAmt','siSpecies','siNameM','siPriceM','siQtyM','siAmtM','siSpeciesM','saleComment','mixCash','mixCard','discInput','saleDiscount','ordCustName','ordRecipPhone','ordOrdererPhone','ordDeliveryAddr','ordComment'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  var ordChk = document.getElementById('ordDiffOrderer'); if(ordChk){ ordChk.checked=false; toggleOrdererPhone(false); }
  setOrderChannel('ТГ канал');
  document.getElementById('siLookupResult').style.display='none';
  document.getElementById('siManualBlock').style.display='none';
  document.getElementById('siDiffWarn').style.display='none';
  document.getElementById('saleFinal').textContent='0₽';
  currentLookupItem=null; discType='pct'; setDiscType('pct');
  document.querySelectorAll('#saleMo .pc').forEach(p=>p.classList.remove('active'));
  document.querySelector('#saleMo .pc').classList.add('active'); payMethod='cash';
  document.getElementById('mixedBlock').style.display='none';
  var _cmb=document.getElementById('mixCardMethodBlock'); if(_cmb) _cmb.style.display='none';
  var _shopType = (session && session.shopType) || getShopType(session && session.shopName);
  var rsChip = document.getElementById('pcRS');
  if(rsChip) rsChip.style.display = (_shopType === 'shop') ? 'none' : '';
  _editSaleEntryId = null;
  _svArchiveEditId = null;
  _svArchiveAddMode = false;
  _siNoArticleMode = false;
  _siUpdateArticleModeUI();
  setMixCardMethod('terminal');
  var mt = document.querySelector('#saleMo .mt'); if(mt) mt.textContent = 'Оформить продажу';
  var delBtn = document.querySelector('#saleMo .sale-edit-del-btn'); if(delBtn) delBtn.remove();
}
function addSaleItem(){
  let num=(gv('siNum')||'').trim(); let name,price,species,qty=1,hasDiff=false,diffNote='';
  const lr=document.getElementById('siLookupResult'), mb=document.getElementById('siManualBlock');
  if(lr&&lr.style.display!=='none'){
    name=(gv('siName')||'').trim(); price=parseFloat(gv('siPrice'))||0; species=(gv('siSpecies')||'').trim(); qty=parseFloat(gv('siQty'))||1;
    if(!name){showToast('Введите наименование');return;} if(!price){showToast('Введите цену');return;}
    const differences=_siDescribeItemDiff(name,price,currentLookupItem);
    if(differences.length){ hasDiff=true; diffNote='⚠️ '+differences.join(' · '); }
  } else if(mb&&mb.style.display!=='none'){
    name=(gv('siNameM')||'').trim(); price=parseFloat(gv('siPriceM'))||0; species=_siGetCombinedSpeciesM().trim(); qty=parseFloat(gv('siQtyM'))||1;
    if(!name){showToast('Введите наименование');return;}
    // Продавцы вписывали в «Наименование» отсебятину, а реальное название клали во «Вкус/Состав» —
    // список/подсказки/📋 были только рекомендацией, ничего физически не мешало. Раз название не
    // совпадает ни с одной позицией базы — не пускаем дальше: либо выбрать из списка, либо явно
    // завести новое (кнопка ＋), но не мимо базы. Администратора это не касается: заявка летит
    // именно ему, и это ОН чинит старые продажи с историческими артефактами в названии (вроде
    // «?» из давних несовершенных записей) — самому себе заявку отправлять незачем.
    var _siIsAdminSale = session && session.role==='shopadmin';
    if(!_siIsAdminSale){
      var _siMbKey = _siItemGoodsType==='dr' ? 'iz_goods_dr' : 'iz_goods_derevo';
      var _siMbNorm = name.toLowerCase().trim();
      var _siMbInCatalog = getRefBook(_siMbKey).some(function(g){ return (g.name||g).toLowerCase().trim()===_siMbNorm; });
      if(!_siMbInCatalog){
        showNameRequestBanner(name, species, price, _siItemGoodsType);
        return;
      }
      // Та же дыра, что была с названием, только с породой: «Орех грецкий» уже есть в базе,
      // а продавец вписывает «Орех»/«орех» — ничего физически не мешает, и потом это приходится
      // разбирать вручную. Порода/материал должны совпадать со справочником (getSpecies(), тем
      // же списком, что подсказывается при вводе), а не приниматься любым текстом «на глаз».
      // Проверяем ДР Товар не трогаем — там это поле «Вкус/Состав», отдельная история.
      if(typeof _multiSpeciesViolation==='function' && _multiSpeciesViolation(name, species)){
        showToast('⛔ «'+name+'»: '+_multiSpeciesDenyMsg()); return;
      }
      if(_siItemGoodsType!=='dr'){
        var _siBadSpecies = _siFindInvalidSpecies(species);
        if(_siBadSpecies){
          showNameRequestBanner(name, _siBadSpecies, price, _siItemGoodsType, 'species');
          return;
        }
      }
    }
    // «Артикул не найден» — только если номер действительно ввели, а его нет в базе. Продажа без
    // номера (наименование выбрано из базы) — обычная продажа без артикула, не расхождение.
    if(num){
      hasDiff=true; diffNote='⚠️ артикул не найден в базе';
    }
  } else { showToast('Введите артикул'); return; }
  if(_siItemGoodsType==='dr' && mb && mb.style.display!=='none'){
    var drVariants = _siGetDrVariants(name);
    if(drVariants.length>=2){
      var matched = drVariants.find(function(v){ return Math.round(v.price)===Math.round(price); });
      if(matched){ num = matched.article; hasDiff=false; diffNote=''; }
      else {
        _siCheckVariantsM(name);
        showToast('⚠️ У «'+name+'» несколько вариантов с разными артикулами — выберите нужный вариант выше, не вводите цену вручную');
        return;
      }
    } else if(drVariants.length===1){
      // Один вариант — цена тоже должна с ним совпадать: раньше подставлялся его артикул при любой
      // вписанной цене (свеча за 450₽ уходила по 350₽ под справочным №СвечТр03).
      // Администратору не мешаем: он правит старые продажи, где цена с тех пор могла поменяться.
      if(drVariants[0].price && Math.round(drVariants[0].price)!==Math.round(price) && !(session && session.role==='shopadmin')){
        showToast('⚠️ «'+name+'» в справочнике стоит '+fmt(drVariants[0].price)+' — выберите вариант из списка; скидку дайте в блоке «Скидка»');
        return;
      }
      num = drVariants[0].article; hasDiff=false; diffNote='';
    }
  } else if(_siItemGoodsType!=='dr' && mb && mb.style.display!=='none' && !num){
    // Артикул из каталога «С артикулом вручную» ставим только при точном совпадении наименования,
    // породы И цены: у одной породы бывает много ценовых ступеней, у каждой свой артикул
    // (ЛопаткаКатал01…13). Раньше единственный вариант подставлялся без сверки породы, а из
    // нескольких брался первый по породе без сверки цены — в продажу попадал чужой номер.
    var matchedW = _siWoodCatalogMatch(name, species, price);
    if(matchedW){ num = matchedW.article; hasDiff=false; diffNote=''; }
  }
  if(qty<=0) qty=1;
  var key = _siItemGoodsType==='dr' ? 'iz_goods_dr' : 'iz_goods_derevo';
  var existingGoods = getRefBook(key);
  var normName = name.toLowerCase().trim();
  var exactGoods = existingGoods.find(function(g){ return (g.name||g).toLowerCase().trim()===normName; });
  if(!exactGoods){
    var closeGoods=null, bestScoreGoods=0;
    existingGoods.forEach(function(g){
      var sc=nameSimilarity(normName,(g.name||g).toLowerCase().trim());
      if(sc>bestScoreGoods){ bestScoreGoods=sc; closeGoods=g; }
    });
    if(bestScoreGoods>=0.65 && closeGoods){
      showDupWarning(name, closeGoods.name||closeGoods, function(useExisting){
        _finalizeAddSaleItem(num, useExisting?(closeGoods.name||closeGoods):name, price, species, qty, hasDiff, diffNote);
      });
      return;
    }
  }
  _finalizeAddSaleItem(num, name, price, species, qty, hasDiff, diffNote);
}
function _finalizeAddSaleItem(num, name, price, species, qty, hasDiff, diffNote){
  var amt=Math.round(price*qty*100)/100;
  saleItems.push({id:uid(),num,name,price,qty,amt,species,goodsType:_siItemGoodsType,hasDiff,diffNote});
  ['siNum','siName','siPrice','siQty','siAmt','siSpecies','siNameM','siPriceM','siQtyM','siAmtM','siSpeciesM'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  var lr=document.getElementById('siLookupResult'), mb=document.getElementById('siManualBlock');
  if(lr) lr.style.display='none'; if(mb) mb.style.display='none'; currentLookupItem=null;
  document.getElementById('siDiffWarn').style.display='none';
  setSiItemType('derevo');
  _siNoArticleMode = false;
  _siUpdateArticleModeUI();
  _siSelectedArticleM = '';
  _siResetSpeciesMulti();
  var vp = document.getElementById('siVariantPicker'); if(vp) vp.style.display='none';
  renderSaleItems(); calcSaleTotal();
}
function renderSaleItems(){
  const c=document.getElementById('saleItemsDisplay');
  updateDiscCategoryVisibility();
  if(typeof payMethod!=='undefined' && payMethod==='mixed') renderMixPerItemBlock();
  if(!saleItems.length){c.innerHTML='<div style="font-size:12px;color:#8888aa;padding:4px 0">Добавьте товары ↑</div>';return;}
  c.innerHTML=saleItems.map((it,i)=>`
    <div class="sir" style="border-color:${it.hasDiff?'#f06060':'#2e2e3e'};background:${it.hasDiff?'#2e1a1a':'#22222e'}">
      <div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0;width:28px">
        <div style="font-size:11px;font-weight:700;color:#c8f060;background:#1e2a14;border-radius:50%;width:20px;height:20px;display:flex;align-items:center;justify-content:center">${i+1}</div>
        <div class="sir-num" style="color:${it.hasDiff?'#f06060':'#8888aa'};font-size:9px;margin-top:2px">${it.num||'—'}</div>
      </div>
      <div class="sir-info"><div class="sir-name">${it.name}${it.species?` <span style="color:#f0c060;font-size:11px">· ${it.species}</span>`:''} <span style="font-size:10px;padding:1px 6px;border-radius:6px;background:${it.goodsType==='dr'?'#1e1a2e':'#1e2a14'};color:${it.goodsType==='dr'?'#a060f0':'#c8f060'}">${it.goodsType==='dr'?'🛍 ДР':'🌳 Дерево'}</span></div>
        <div class="sir-price" style="color:${it.hasDiff?'#f06060':'#c8f060'}">${(it.qty&&it.qty!==1)?(fmt(it.price)+' × '+it.qty+' = '+fmt(it.amt!=null?it.amt:it.price*it.qty)):fmt(it.amt!=null?it.amt:it.price)}</div>
        ${it.hasDiff?`<div style="font-size:11px;color:#f06060;margin-top:2px">${_mshEsc(it.diffNote)}</div>`:''}
      </div>
      <div style="display:flex;gap:4px;flex-shrink:0">
        <button class="sir-del" onpointerdown="event.preventDefault();_siCopyItem(${i})" style="background:#1a2a1e;border:1px solid #60f090;border-radius:6px;color:#60f090;font-size:10px;padding:3px 6px">📋</button>
        <button class="sir-del" onclick="siEditItem(${i})" style="border:1px solid #c8f060;border-radius:6px;color:#c8f060;font-size:13px;padding:3px 6px">✏️</button>
        <button class="sir-del" onclick="saleItems.splice(${i},1);renderSaleItems();calcSaleTotal()">✕</button>
      </div>
    </div>`).join('');
}
function _siCopyItem(i){
  var it = saleItems[i]; if(!it) return;
  currentLookupItem = null;
  var lr=document.getElementById('siLookupResult'), mb=document.getElementById('siManualBlock');
  var numEl=document.getElementById('siNum'); if(numEl) numEl.value='';
  if(lr) lr.style.display='none';
  if(mb) mb.style.display='block';
  var nameMEl=document.getElementById('siNameM'); if(nameMEl) nameMEl.value=it.name||'';
  var priceMEl=document.getElementById('siPriceM'); if(priceMEl) priceMEl.value=it.price||'';
  var spMEl=document.getElementById('siSpeciesM'); if(spMEl) spMEl.value=it.species||'';
  var qMEl=document.getElementById('siQtyM'); if(qMEl) qMEl.value=1;
  siCalcAmtM();
  setSiItemType(it.goodsType==='dr'?'dr':'derevo');
  setTimeout(function(){ var f=document.getElementById('siQtyM');if(f)f.focus(); },100);
  showToast('📋 Поля скопированы — измените нужное и добавьте в чек');
}
function siEditItem(i){
  var it = saleItems[i]; if(!it) return;
  saleItems.splice(i,1); renderSaleItems(); calcSaleTotal();
  _siTypeManualOverride = true;
  setSiItemType(it.goodsType==='dr'?'dr':'derevo');
  var numEl=document.getElementById('siNum');
  if(numEl){ numEl.value = it.num||''; }
  if(it.num){
    lookupItem(it.num);
  } else {
    currentLookupItem=null;
    _siNoArticleMode = !it.hasDiff;
    _siUpdateArticleModeUI();
  }
  var lr=document.getElementById('siLookupResult'), mb=document.getElementById('siManualBlock');
  if(!it.num){ if(lr) lr.style.display='none'; if(mb) mb.style.display='block'; }
  if(lr && lr.style.display!=='none'){
    var nameEl=document.getElementById('siName'); if(nameEl) nameEl.value=it.name||'';
    var priceEl=document.getElementById('siPrice'); if(priceEl) priceEl.value=it.price||'';
    var spEl=document.getElementById('siSpecies'); if(spEl) spEl.value=it.species||'';
    var qEl=document.getElementById('siQty'); if(qEl) qEl.value=it.qty||1;
    checkItemDiff(); siCalcAmt();
  } else {
    if(mb) mb.style.display='block';
    if(lr) lr.style.display='none';
    var nameMEl=document.getElementById('siNameM'); if(nameMEl) nameMEl.value=it.name||'';
    var priceMEl=document.getElementById('siPriceM'); if(priceMEl) priceMEl.value=it.price||'';
    var spMEl=document.getElementById('siSpeciesM'); if(spMEl) spMEl.value=it.species||'';
    var qMEl=document.getElementById('siQtyM'); if(qMEl) qMEl.value=it.qty||1;
    siCalcAmtM();
  }
  showToast('✏️ Исправьте поля и нажмите ＋');
}
function setDiscCategory(cat, explicit){
  var enteringSplit = cat==='split' && discCategory!=='split';
  discCategory = cat;
  if(explicit) _discCategoryChosen = true;
  ['derevo','dr','split'].forEach(function(c){
    var btn = document.getElementById('discCat_'+c);
    if(!btn) return;
    var active = c===cat;
    btn.style.borderWidth = active ? '2px' : '1px';
    btn.style.background = active ? '#1e2a14' : '#22222e';
    btn.style.color = active ? '#c8f060' : '#8888aa';
    btn.style.borderColor = active ? '#c8f060' : '#2e2e3e';
    btn.style.fontWeight = active ? '700' : '600';
  });
  var splitBlock = document.getElementById('discSplitBlock');
  if(splitBlock) splitBlock.style.display = cat==='split' ? 'block' : 'none';
  // Продавец в реальности иногда «на глаз» относит часть скидки на Дерево, часть на ДР Товар
  // (а не всю целиком на одну категорию) — при первом переключении на «Разделить» подставляем
  // ровный 50/50 разрез как отправную точку, дальше можно поправить вручную под нужную сумму.
  if(enteringSplit){
    var disc = parseFloat(gv('saleDiscount'))||0;
    var half = Math.round(disc/2);
    var wEl=document.getElementById('discSplitWood'), dEl=document.getElementById('discSplitDr');
    if(wEl) wEl.value = half||'';
    if(dEl) dEl.value = (disc-half)||'';
  }
  _siDiscMismatchCheck();
}
// Два поля разреза скидки связаны как качели: правка одного пересчитывает второе остатком от
// общей суммы скидки — так сумма всегда сходится с введённой скидкой без отдельной проверки.
function _siDiscSplitEdited(which){
  var disc = parseFloat(gv('saleDiscount'))||0;
  var wEl=document.getElementById('discSplitWood'), dEl=document.getElementById('discSplitDr');
  if(!wEl||!dEl) return;
  if(which==='wood'){
    var w = Math.min(Math.max(parseFloat(wEl.value)||0,0), disc);
    dEl.value = (disc-w)||'';
  } else {
    var d = Math.min(Math.max(parseFloat(dEl.value)||0,0), disc);
    wEl.value = (disc-d)||'';
  }
}
function updateDiscCategoryVisibility(){
  var block = document.getElementById('discCategoryBlock'); if(!block) return;
  var hasWood = saleItems.some(function(it){ return it.goodsType!=='dr'; });
  var hasDr = saleItems.some(function(it){ return it.goodsType==='dr'; });
  var ambiguous = hasWood && hasDr;
  block.style.display = ambiguous ? 'block' : 'none';
  // Раньше «была ли видна категория» читалось из display стиля прямо перед этим вызовом — а
  // siEditItem(✏️) на момент правки ВРЕМЕННО вынимает редактируемую позицию из корзины (splice,
  // потом добавляет обратно через «＋»). Если это была единственная позиция своей категории,
  // корзина на миг становится однокатегорийной — ambiguous=false — и код ниже принудительно
  // подставлял категорию скидки под то, что осталось, помечая её как «явный выбор продавца».
  // Когда позицию добавляли обратно, реальный выбор продавца уже был молча затёрт и не
  // восстанавливался — скидка застревала не в той категории, что попадало в итоговый расчёт
  // смены (несходящийся нал по Дереву/ДР на ровно ту же сумму, что скидка). Теперь автоматическая
  // подстановка категории никогда не трогает и не перетирает УЖЕ сделанный явный выбор
  // (_discCategoryChosen) — только заполняет её, пока продавец сам ничего не выбрал.
  if(!ambiguous){
    if(!_discCategoryChosen) setDiscCategory(hasDr?'dr':'derevo');
  } else if(!_discCategoryChosen){
    setDiscCategory(null);
  }
  _siDiscMismatchCheck();
}
function _siDiscMismatchCheck(){
  var hintEl = document.getElementById('discCatMismatch');
  if(!hintEl) return;
  var block = document.getElementById('discCategoryBlock');
  if(!block || block.style.display==='none'){ hintEl.style.display='none'; return; }
  var disc = parseFloat(gv('saleDiscount'))||0;
  if(!disc || discCategory==='split'){ hintEl.style.display='none'; return; }
  var otherCat = discCategory==='dr' ? 'derevo' : 'dr';
  var match = saleItems.find(function(it){
    var amt = it.amt!=null?it.amt:it.price*(it.qty||1);
    return (it.goodsType==='dr'?'dr':'derevo')===otherCat && Math.abs(amt-disc)<0.5;
  });
  if(match && discCategory){
    var catLabel = otherCat==='dr' ? 'ДР Товар' : 'Дерево';
    hintEl.style.display='block';
    hintEl.textContent = '⚠️ Скидка '+fmt(disc)+' совпадает с ценой позиции «'+match.name+'» ('+catLabel+') — возможно, скидку нужно отнести на '+catLabel+'?';
  } else {
    hintEl.style.display='none';
  }
}
function setDiscType(type){
  discType=type;
  const pb=document.getElementById('discTypePct'),sb=document.getElementById('discTypeSum'),u=document.getElementById('discUnit');
  if(type==='pct'){ pb.style.cssText='flex:1;padding:8px;border-radius:10px;border:2px solid #c8f060;background:#1e2a14;color:#c8f060;font-family:Golos Text,sans-serif;font-size:12px;font-weight:700;cursor:pointer'; sb.style.cssText='flex:1;padding:8px;border-radius:10px;border:1px solid #2e2e3e;background:#22222e;color:#8888aa;font-family:Golos Text,sans-serif;font-size:12px;font-weight:600;cursor:pointer'; if(u)u.textContent='%'; }
  else { sb.style.cssText='flex:1;padding:8px;border-radius:10px;border:2px solid #c8f060;background:#1e2a14;color:#c8f060;font-family:Golos Text,sans-serif;font-size:12px;font-weight:700;cursor:pointer'; pb.style.cssText='flex:1;padding:8px;border-radius:10px;border:1px solid #2e2e3e;background:#22222e;color:#8888aa;font-family:Golos Text,sans-serif;font-size:12px;font-weight:600;cursor:pointer'; if(u)u.textContent='₽'; }
  document.getElementById('discInput').value=''; document.getElementById('saleDiscount').value='';
  // discHint раньше не сбрасывался при переключении режима — «34% от 6 950₽ = ...», введённое
  // в режиме %, так и висело поверх уже переключённого режима «₽ Сумма», где эти же цифры значат
  // совсем другое (рубли, не проценты) — выглядело как будто скидка считается неправильно.
  var h=document.getElementById('discHint'); if(h) h.textContent = type==='pct' ? 'Введите % → посчитается сумма' : '';
  calcSaleTotal();
}
function calcDiscountFromInput(){
  const total=saleItems.reduce((s,it)=>s+(it.amt!=null?it.amt:it.price*(it.qty||1)),0), inp=parseFloat(gv('discInput'))||0;
  const de=document.getElementById('saleDiscount'); if(!de)return;
  if(discType==='pct'){ de.value=Math.round(total*inp/100)||''; const h=document.getElementById('discHint'); if(h&&inp>0)h.textContent=inp+'% от '+fmt(total)+' = '+fmt(Math.round(total*inp/100)); }
  else de.value=inp||'';
  calcSaleTotal();
}
function calcSaleTotal(){
  const total=saleItems.reduce((s,it)=>s+(it.amt!=null?it.amt:it.price*(it.qty||1)),0), disc=parseFloat(gv('saleDiscount'))||0;
  const el=document.getElementById('saleFinal'); if(el)el.textContent=fmt(Math.max(0,total-disc));
  _siDiscMismatchCheck();
}
var _orderChannel = 'ТГ канал';
function setPayM(m,el){
  payMethod=m;
  document.querySelectorAll('#saleMo .pc').forEach(p=>p.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('mixedBlock').style.display=m==='mixed'?'grid':'none';
  var cmb=document.getElementById('mixCardMethodBlock'); if(cmb) cmb.style.display=m==='mixed'?'block':'none';
  var transferSel=document.getElementById('transferCardBlock');
  var rsSel=document.getElementById('rsAccountBlock');
  if(transferSel) transferSel.style.display=(m==='transfer'||(m==='mixed'&&mixCardMethod==='transfer'))?'block':'none';
  if(rsSel) rsSel.style.display=m==='rs'?'block':'none';
  if(m==='mixed') renderMixPerItemBlock(); else { var b=document.getElementById('mixPerItemBlock'); if(b) b.style.display='none'; }
}
// Смешанная оплата: чем прошла безналичная часть. В одних магазинах это нал + терминал, в других —
// нал + перевод на карту; раньше безнал смешанной оплаты всегда считался терминалом.
var mixCardMethod = 'terminal';
function setMixCardMethod(m){
  mixCardMethod = m==='transfer' ? 'transfer' : 'terminal';
  var on = 'border:2px solid #60c8f0;background:#0c1a20;color:#60c8f0', off = 'border:1px solid #2e2e3e;background:#22222e;color:#8888aa';
  var t=document.getElementById('mixCmTerminal'), tr=document.getElementById('mixCmTransfer');
  var base = 'flex:1;padding:8px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer;';
  if(t) t.style.cssText = base+(mixCardMethod==='terminal'?on:off);
  if(tr) tr.style.cssText = base+(mixCardMethod==='transfer'?on:off);
  var lbl=document.getElementById('mixCardLbl'); if(lbl) lbl.textContent = mixCardMethod==='transfer' ? 'Перевод (₽)' : 'Терминал (₽)';
  var tb=document.getElementById('transferCardBlock');
  if(tb && payMethod==='mixed') tb.style.display = mixCardMethod==='transfer' ? 'block' : 'none';
  renderMixPerItemBlock();
}
function renderMixPerItemBlock(){
  var wrap = document.getElementById('mixPerItemBlock');
  var list = document.getElementById('mixPerItemList');
  if(!wrap || !list) return;
  if(!saleItems.length || saleItems.length<2){ wrap.style.display='none'; return; }
  wrap.style.display='block';
  list.innerHTML = saleItems.map(function(it,idx){
    var amt = it.amt!=null?it.amt:it.price*(it.qty||1);
    var isCash = it.mixPay==='cash', isCard = it.mixPay==='card';
    return '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #2e2e3e">'+
      '<div style="flex:1;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+(it.name||'')+' · '+fmt(amt)+'</div>'+
      '<button type="button" onpointerdown="event.preventDefault();setMixItemPay('+idx+',\'cash\')" style="padding:5px 9px;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer;border:'+(isCash?'2px solid #c8f060':'1px solid #2e2e3e')+';background:'+(isCash?'#1e2a14':'#22222e')+';color:'+(isCash?'#c8f060':'#8888aa')+'">💵 Нал</button>'+
      '<button type="button" onpointerdown="event.preventDefault();setMixItemPay('+idx+',\'card\')" style="padding:5px 9px;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer;border:'+(isCard?'2px solid #60c8f0':'1px solid #2e2e3e')+';background:'+(isCard?'#0c1a20':'#22222e')+';color:'+(isCard?'#60c8f0':'#8888aa')+'">'+(mixCardMethod==='transfer'?'🏦 Перевод':'💳 Терминал')+'</button>'+
    '</div>';
  }).join('');
}
function setMixItemPay(idx, method){
  if(!saleItems[idx]) return;
  saleItems[idx].mixPay = method;
  var mc=document.getElementById('mixCash'), mcr=document.getElementById('mixCard');
  if(mc) mc.value=''; if(mcr) mcr.value='';
  renderMixPerItemBlock();
}
function _mixPerItemCleared(){
  saleItems.forEach(function(it){ delete it.mixPay; });
  renderMixPerItemBlock();
}
var _savingSale = false;
function saveSale(){
  if(_savingSale) return; // guards against double-tap / double-submit creating a duplicate sale entry
  if(!saleItems.length){showToast('Добавьте товары');return;}
  _savingSale = true;
  setTimeout(function(){ _savingSale = false; }, 1200);
  try{
    _saveSaleInner();
  }catch(e){
    _savingSale = false;
    console.log('[saveSale] ошибка:', e);
    showToast('⛔ Ошибка при сохранении продажи: '+(e&&e.message?e.message:e)+'. Попробуйте ещё раз.');
  }
}
function _saveSaleInner(){
  const _discCheckAmt=parseFloat(gv('saleDiscount'))||0;
  const _hasWoodChk=saleItems.some(function(it){ return it.goodsType!=='dr'; });
  const _hasDrChk=saleItems.some(function(it){ return it.goodsType==='dr'; });
  if(_hasWoodChk && _hasDrChk && _discCheckAmt>0 && !_discCategoryChosen){
    _savingSale=false;
    showToast('⚠️ Укажите, к какой категории относится скидка — Дерево или ДР Товар');
    return;
  }
  const total=saleItems.reduce((s,it)=>s+(it.amt!=null?it.amt:it.price*(it.qty||1)),0), disc=parseFloat(gv('saleDiscount'))||0, paid=Math.max(0,total-disc);
  let cashPart=0,cardPart=0;
  if(payMethod==='cash')cashPart=paid; else if(payMethod==='mixed'){cashPart=parseFloat(gv('mixCash'))||0;cardPart=parseFloat(gv('mixCard'))||0;} else cardPart=paid;
  var transferDest=gv('transferCardSelect'), rsDest=gv('rsAccountSelect');
  var payLabels={cash:'💵 Нал',terminal:'💳 Терминал',sbp:'📱 СБП',transfer:'🏦 Перевод'+(transferDest?' → '+transferDest:''),qr:'🔲 QR',
    mixed:'➗ Нал + '+(mixCardMethod==='transfer'?'Перевод'+(transferDest?' → '+transferDest:''):'Терминал'),rs:'🏦 РС'+(rsDest?' → '+rsDest:'')};
  const payL=payLabels[payMethod]||payMethod;
  const hasDiff=saleItems.some(i=>i.hasDiff);
  var totalWood = saleItems.reduce(function(s,it){ var a=it.amt!=null?it.amt:it.price*(it.qty||1); return it.goodsType==='dr' ? s : s+a; },0);
  var totalDr = total - totalWood;
  var discWood, discDr;
  if(discCategory==='split'){
    // Продавец в реальности разнесла скидку по обеим категориям на глаз, а не всю в одну —
    // берём ровно то, что вписал администратор в оба поля разреза (там же сходится с disc,
    // поля связаны как качели), а не считаем заново.
    discWood = Math.min(Math.max(parseFloat(gv('discSplitWood'))||0,0), disc);
    discDr = disc - discWood;
  } else if(discCategory==='derevo'){
    discWood = Math.min(disc, totalWood);
    discDr = disc - discWood;
  } else if(discCategory==='dr'){
    discDr = Math.min(disc, totalDr);
    discWood = disc - discDr;
  } else {
    var shareWood = total>0 ? totalWood/total : 0;
    discWood = Math.round(disc*shareWood);
    discDr = disc - discWood;
  }
  var paidWood = Math.max(0, totalWood-discWood);
  var paidDr = Math.max(0, totalDr-discDr);
  var perItemMixed = payMethod==='mixed' && saleItems.length>1 && saleItems.every(function(it){ return it.mixPay==='cash'||it.mixPay==='card'; });
  var cashPartWood, cardPartWood, cashPartDr, cardPartDr;
  if(perItemMixed){
    var cashItemsWood=0, cardItemsWood=0, cashItemsDr=0, cardItemsDr=0;
    saleItems.forEach(function(it){
      var a = it.amt!=null?it.amt:it.price*(it.qty||1);
      var isDr = it.goodsType==='dr';
      if(it.mixPay==='cash'){ if(isDr) cashItemsDr+=a; else cashItemsWood+=a; }
      else { if(isDr) cardItemsDr+=a; else cardItemsWood+=a; }
    });
    var shareCashWood = totalWood>0 ? cashItemsWood/totalWood : 0;
    var shareCashDr = totalDr>0 ? cashItemsDr/totalDr : 0;
    cashPartWood = Math.round(paidWood*shareCashWood);
    cardPartWood = paidWood - cashPartWood;
    cashPartDr = Math.round(paidDr*shareCashDr);
    cardPartDr = paidDr - cashPartDr;
    cashPart = cashPartWood + cashPartDr;
    cardPart = cardPartWood + cardPartDr;
  } else {
    var sharePaidWood = paid>0 ? paidWood/paid : (total>0?totalWood/total:0);
    cashPartWood = Math.round(cashPart*sharePaidWood);
    cardPartWood = Math.round(cardPart*sharePaidWood);
    cashPartDr = cashPart-cashPartWood;
    cardPartDr = cardPart-cardPartWood;
  }
  var hasWood = saleItems.some(function(it){ return it.goodsType!=='dr'; });
  var hasDr = saleItems.some(function(it){ return it.goodsType==='dr'; });
  var overallGoodsType = (hasWood && hasDr) ? 'mixed' : (hasDr ? 'dr' : 'derevo');
  var _onlineOrderInfo = null;
  var _shopTypeNow = session.shopType || getShopType(session.shopName);
  if(_shopTypeNow==='online'){
    _onlineOrderInfo = {
      channel: _orderChannel,
      customerName: gv('ordCustName'),
      recipientPhone: gv('ordRecipPhone'),
      ordererPhone: (document.getElementById('ordDiffOrderer')&&document.getElementById('ordDiffOrderer').checked) ? gv('ordOrdererPhone') : '',
      deliveryAddress: gv('ordDeliveryAddr'),
      orderComment: gv('ordComment')
    };
  }
  var newEntryData = {ts:_workingNowISO(),icon:'💰',
    label:'Продажа',
    sub:saleItems.map(i=>'№'+(i.num||'—')+' '+i.name+(i.goodsType==='dr'?' · ДР':'')+(i.hasDiff?' ⚠️':'')).join(', ')+(disc?' · Скидка '+fmt(disc):'')+' · '+payL,
    items:[...saleItems],totalPrice:total,discount:disc,discCategory:discCategory,discWoodAmt:discCategory==='split'?discWood:null,totalPaid:paid,payMethod,cashPart,cardPart,goodsType:overallGoodsType,
    mixCardMethod:payMethod==='mixed'?mixCardMethod:null, transferTo:(payMethod==='transfer'||(payMethod==='mixed'&&mixCardMethod==='transfer'))?(transferDest||''):'',
    hasDiff,comment:gv('saleComment'),amount:paid,amtCls:'inc',amtSign:'+',
    cashEffect:cashPartWood,cardEffect:cardPartWood,staffEffect:0,goodsEffect:-totalWood,
    cashDrEffect:cashPartDr,cardDrEffect:cardPartDr,goodsDrEffect:-totalDr,
    onlineOrder:_onlineOrderInfo};
  if(_svArchiveAddMode && _currentShiftView){
    var jnlArch2 = _currentShiftView.journal||[];
    var newArchEntry = Object.assign({id:uid(), type:'sale'}, newEntryData, {
      addedByAdmin:(session&&(session.name||session.sellerName))||'admin',
      addedAt:new Date().toISOString()
    });
    jnlArch2.push(newArchEntry);
    jnlArch2.sort(function(a,b){ return (a.ts||'').localeCompare(b.ts||''); });
    _currentShiftView.journal = jnlArch2;
    _recordSaleIndependently(newArchEntry, _currentShiftView.shopName);
    if(typeof _scIsClosed==='function' && _scIsClosed(_currentShiftView.shopName)){ try{ _scHookEntryChange(null, newArchEntry, _currentShiftView.id||_currentShiftView._id, _currentShiftView.shopName); }catch(e){} }
    else { try{ stockApplySale(_currentShiftView.shopName, saleItems); }catch(e){} }
    try{ logAction('JOURNAL_ENTRY_ADD_MISSED', {entryType:'sale', shopName:_currentShiftView.shopName, snapshot:newArchEntry}, _currentShiftView.id||_currentShiftView._id); }catch(e){}
    svPersist();
    _svArchiveAddMode = false;
    resetSaleForm(); closeMo('saleMo'); _renderShiftView();
    showToast('✅ Пропущенная продажа добавлена');
    return;
  }
  if(_svArchiveEditId && _currentShiftView){
    var jnlArch = _currentShiftView.journal||[];
    var idxArch = jnlArch.findIndex(function(e){ return e.id===_svArchiveEditId; });
    if(idxArch<0){ showToast('Запись не найдена'); _svArchiveEditId=null; _savingSale=false; return; }
    var beforeArch = Object.assign({}, jnlArch[idxArch]);
    var afterArch = Object.assign({}, jnlArch[idxArch], newEntryData, {type:'sale', id:jnlArch[idxArch].id, ts:jnlArch[idxArch].ts, editedAt:new Date().toISOString()});
    jnlArch[idxArch] = afterArch;
    _currentShiftView.journal = jnlArch;
    try{ logEntryEdit(beforeArch, afterArch, _currentShiftView.id||_currentShiftView._id); }catch(e){}
    svPersist();
    _svArchiveEditId = null;
    resetSaleForm(); closeMo('saleMo'); _renderShiftView();
    showToast('✅ Продажа обновлена');
    return;
  }
  if(_editSaleEntryId){
    var idx = journal.findIndex(function(e){ return e.id===_editSaleEntryId; });
    if(idx<0){ showToast('Запись не найдена'); _editSaleEntryId=null; return; }
    var before = Object.assign({}, journal[idx]);
    var after = Object.assign({}, journal[idx], newEntryData, {type:'sale', id:journal[idx].id, ts:journal[idx].ts, editedAt:new Date().toISOString()});
    journal[idx] = after;
    logEntryEdit(before, after);
    saveJ(); resetSaleForm(); closeMo('saleMo'); renderAll();
    showToast('✅ Продажа обновлена');
    return;
  }
  var _liveSaleEntry = Object.assign({id:uid(),type:'sale'}, newEntryData);
  journal.push(_liveSaleEntry);
  _recordSaleIndependently(_liveSaleEntry, session&&session.shopName);
  _backupCheckPassed = false;
  var shopType = session.shopType || getShopType(session.shopName);
  var sourceShop = '';
  if(shopType !== 'shop'){
    sourceShop = (document.getElementById('goodsSource')||{}).value || '';
  }
  try{ stockApplySale(sourceShop || (session&&session.shopName), saleItems); }catch(e){}
  if(shopType !== 'shop' && sourceShop){
    var notif = {
      id:uid(), type:'online_sale',
      fromChannel: session.shopName,
      sellerName: session.sellerName,
      sourceShop: sourceShop,
      items: [...saleItems],
      date: new Date().toISOString().split('T')[0],
      ts: _workingNowISO(),
      read: false,
      orderChannel: _onlineOrderInfo ? _onlineOrderInfo.channel : '',
      customerName: _onlineOrderInfo ? _onlineOrderInfo.customerName : '',
      recipientPhone: _onlineOrderInfo ? _onlineOrderInfo.recipientPhone : '',
      ordererPhone: _onlineOrderInfo ? _onlineOrderInfo.ordererPhone : '',
      deliveryAddress: _onlineOrderInfo ? _onlineOrderInfo.deliveryAddress : '',
      orderComment: _onlineOrderInfo ? _onlineOrderInfo.orderComment : ''
    };
    var alerts = JSON.parse(localStorage.getItem('iz_shop_notifications')||'[]');
    alerts.unshift(notif);
    localStorage.setItem('iz_shop_notifications', JSON.stringify(alerts.slice(0,100)));
    try{ db.collection('iz_shop_notifications').add(notif); }catch(e){}
  }
  saveJ(); resetSaleForm(); closeMo('saleMo'); renderAll();
  logSale(saleItems.length, paid, session.shopName);
  showToast('✅ Продажа '+fmt(paid)+' зафиксирована'+(sourceShop?' · уведомление в '+sourceShop:''));
}
