
(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const has = id => Boolean($(id));
 const money = n => new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(Number.isFinite(n)?n:0);
 const percent = n => new Intl.NumberFormat('es-ES',{maximumFractionDigits:1}).format(Number.isFinite(n)?n:0)+' %';
 const val = id => Math.max(0,Number($(id)?.value)||0);
 const rate = id => Math.min(99.99,val(id))/100;
 let copyText = '';
 function toast(message){const t=$('toast');if(!t)return;t.textContent=message;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2300);}
 function bindInput(ids,fn){ids.forEach(id=>$(id)?.addEventListener('input',fn));}

 // Main margin calculator.
 function calculateProfit(){
  if(!has('profit'))return;
  const purchase=val('cost'),sale=val('sale'),r=rate('feeRate'),fixed=val('feeFixed');
  const shipping=val('shipping'),packing=val('packing'),other=val('other'),reserve=val('reserve'),goal=val('desired');
  const variableFee=sale*r,extra=purchase+shipping+packing+other+reserve;
  const total=extra+fixed+variableFee,profit=sale-total,payout=sale-variableFee-fixed;
  const margin=sale>0?profit/sale*100:0,roi=total>0?profit/total*100:0;
  const breakEven=(extra+fixed)/(1-r),target=(extra+fixed+goal)/(1-r);
  $('profit').textContent=money(profit);$('profit').classList.toggle('negative',profit<0);
  $('status').textContent=profit>0?'La operación deja beneficio con los datos introducidos.':profit<0?'La operación daría pérdidas. Revisa el precio o los costes.':'El resultado está en equilibrio: no hay beneficio ni pérdida.';
  $('margin').textContent=percent(margin);$('roi').textContent=percent(roi);$('payout').textContent=money(payout);$('totalCost').textContent=money(total);
  $('v-sale').textContent=money(sale);$('v-fee').textContent=money(variableFee);$('v-fixed').textContent=money(fixed);$('v-costs').textContent=money(extra);$('v-profit').textContent=money(profit);
  $('break-even').textContent=Number.isFinite(breakEven)?money(breakEven):'—';
  $('target-price').textContent=Number.isFinite(target)?money(target):'—';
  $('target-explain').textContent='Precio estimado para cubrir costes y alcanzar tu objetivo. No incluye costes no introducidos.';
  copyText=`MargenListo — resumen\nVenta: ${money(sale)}\nCostes totales: ${money(total)}\nBeneficio estimado: ${money(profit)}\nMargen: ${percent(margin)}\nRentabilidad sobre costes: ${percent(roi)}\nPrecio de equilibrio: ${money(breakEven)}\nPrecio objetivo: ${money(target)}`;
 }
 bindInput(['cost','sale','feeRate','feeFixed','shipping','packing','other','reserve','desired'],calculateProfit);
 $('reset-calc')?.addEventListener('click',()=>{const d={cost:20,sale:39.9,feeRate:5,feeFixed:0,shipping:3.5,packing:.5,other:0,reserve:0,desired:10};Object.entries(d).forEach(([k,v])=>$(k).value=v);calculateProfit();toast('Calculadora restablecida');});
 $('copy-result')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(copyText);toast('Resultado copiado');}catch(e){toast('No se pudo copiar. Selecciona el resultado manualmente.');}});

 // Platform comparison. Presets intentionally based only on official seller-side info and remain editable.
 function comparePlatforms(){
  if(!has('vinted-net'))return;
  const sale=val('compareSale'),purchase=val('comparePurchase'),packing=val('comparePacking'),other=val('compareOther');
  const configs=[
   {key:'vinted',rate:rate('vintedRate'),fixed:val('vintedFixed'),ship:val('vintedShip'),promo:val('vintedPromo')},
   {key:'wallapop',rate:rate('wallapopRate'),fixed:val('wallapopFixed'),ship:val('wallapopShip'),promo:val('wallapopPromo')}
  ];
  const results=configs.map(c=>{const fees=sale*c.rate+c.fixed+c.promo,net=sale-fees-c.ship-packing-other-purchase;return {...c,fees,net,margin:sale>0?net/sale*100:0};});
  const max=Math.max(...results.map(x=>x.net));
  results.forEach(r=>{const prefix=r.key;$(`${prefix}-net`).textContent=money(r.net);$(`${prefix}-fees`).textContent=money(r.fees+r.ship+r.promo);$(`${prefix}-margin`).textContent=percent(r.margin);$(`${prefix}-tag`).textContent=r.net===max?'Mayor beneficio estimado':'Resultado estimado';$(`${prefix}-tag`).classList.toggle('best',r.net===max);});
  const diff=Math.abs(results[0].net-results[1].net);
  $('compare-conclusion').textContent=diff<.005?'Con los datos introducidos, ambas opciones dejan un resultado prácticamente idéntico.':`${results[0].net>results[1].net?'Vinted':'Wallapop'} deja ${money(diff)} más en este escenario.`;
 }
 bindInput(['compareSale','comparePurchase','comparePacking','compareOther','vintedRate','vintedFixed','vintedShip','vintedPromo','wallapopRate','wallapopFixed','wallapopShip','wallapopPromo'],comparePlatforms);
 $('reset-compare')?.addEventListener('click',()=>{const d={compareSale:40,comparePurchase:20,comparePacking:1,compareOther:0,vintedRate:0,vintedFixed:0,vintedShip:0,vintedPromo:0,wallapopRate:0,wallapopFixed:0,wallapopShip:0,wallapopPromo:0};Object.entries(d).forEach(([k,v])=>$(k).value=v);comparePlatforms();toast('Comparador restablecido');});

 // Maximum sourcing price.
 function calculateBuy(){
  if(!has('maxBuy'))return;
  const sale=val('expectedSale'),goal=val('buyProfitGoal'),r=rate('buyFeeRate'),fixed=val('buyFeeFixed'),shipping=val('buyShipping'),other=val('buyOther');
  const max=sale-sale*r-fixed-shipping-other-goal;
  $('maxBuy').textContent=money(max);$('maxBuy').classList.toggle('negative',max<0);
  $('buyMessage').textContent=max>=0?'No pagues más de este importe si quieres mantener el beneficio objetivo (estimación).':'Con estos valores no alcanzarías el objetivo ni comprando el producto gratis.';
 }
 bindInput(['expectedSale','buyProfitGoal','buyFeeRate','buyFeeFixed','buyShipping','buyOther'],calculateBuy);

 // Opportunity scorer: transparent heuristic, not a market scanner.
 function calculateOpportunity(){
  if(!has('opProfit'))return;
  const sale=val('opSale'),buy=val('opBuy'),fees=val('opFees'),shipping=val('opShipping'),packing=val('opPacking');
  const demand=Number($('opDemand').value)||1,risk=Number($('opRisk').value)||5,days=val('opDays');
  const profit=sale-buy-fees-shipping-packing,investment=buy+fees+shipping+packing,roi=investment>0?profit/investment*100:0,margin=sale>0?profit/sale*100:0;
  let score=0;
  score+=Math.max(0,Math.min(35,(roi/60)*35));
  score+=(demand-1)*7.5;
  score+=(5-risk)*6;
  score+=Math.max(0,Math.min(10,(45-Math.max(0,days))/4.5));
  if(profit<=0)score=Math.min(score,15);
  score=Math.round(Math.max(0,Math.min(100,score)));
  $('opProfit').textContent=money(profit);$('opRoi').textContent=percent(roi);$('opMargin').textContent=percent(margin);$('opScore').textContent=score+'/100';
  let label='Riesgo alto o datos insuficientes';
  if(profit<=0)label='Descartar o renegociar: el beneficio estimado no es positivo.';
  else if(score>=75)label='Pinta interesante según los datos y la valoración introducidos.';
  else if(score>=50)label='Puede tener sentido, pero revisa precio, demanda y riesgos.';
  else label='Oportunidad débil: exige más margen o reduce la incertidumbre.';
  $('opVerdict').textContent=label;
 }
 bindInput(['opSale','opBuy','opFees','opShipping','opPacking','opDays','opDemand','opRisk'],calculateOpportunity);

 // Monthly target and discount calculators.
 function calculateGoal(){
  if(!has('salesNeeded'))return;
  const goal=val('monthlyGoal'),avg=val('avgProfit'),n=avg>0?Math.ceil(goal/avg):null;
  $('salesNeeded').textContent=n===null?'—':String(n);
  $('salesExplain').textContent=n===null?'Introduce un beneficio medio superior a cero.':`Unas ${Math.ceil(n/30)} ventas diarias si repartes la actividad en 30 días.`;
  $('goalProfit').textContent=money(n===null?0:n*avg);
 }
 bindInput(['monthlyGoal','avgProfit'],calculateGoal);
 function calculateDiscount(){
  if(!has('discountedPrice'))return;
  const price=val('originalPrice'),discount=Math.min(100,val('discountRate')),saved=price*discount/100;
  $('discountedPrice').textContent=money(price-saved);$('savedAmount').textContent=money(saved);
 }
 bindInput(['originalPrice','discountRate'],calculateDiscount);

 // Local sales ledger.
 const STORAGE_KEY='margenlisto.sales.v2';let records=[];
 function loadRecords(){
  try{const parsed=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');
   records=Array.isArray(parsed)?parsed.filter(r=>r&&typeof r.id==='string'&&typeof r.name==='string'&&typeof r.date==='string'&&['sale','costs','profit','purchase','fees','extra'].every(k=>Number.isFinite(r[k]))):[];
  }catch(e){records=[];}
 }
 function saveRecords(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(records));return true;}catch(e){toast('No se ha podido guardar: almacenamiento no disponible. Exporta una copia.');return false;}}
 function renderRecords(){
  if(!has('record-list'))return;
  const list=$('record-list');list.replaceChildren();
  const total=records.reduce((s,r)=>s+r.profit,0),average=records.length?total/records.length:0;
  $('record-count').textContent=String(records.length);$('record-profit').textContent=money(total);$('record-average').textContent=money(average);
  if(!records.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=6;td.className='empty';td.textContent='Todavía no has guardado ninguna venta.';tr.appendChild(td);list.appendChild(tr);return;}
  [...records].sort((a,b)=>b.date.localeCompare(a.date)).forEach(r=>{
   const tr=document.createElement('tr');
   [r.date,r.name,money(r.sale),money(r.costs)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.appendChild(td);});
   const tdProfit=document.createElement('td'),strong=document.createElement('strong');strong.textContent=money(r.profit);strong.className=r.profit>=0?'positive':'negative-text';tdProfit.appendChild(strong);tr.appendChild(tdProfit);
   const tdAction=document.createElement('td'),del=document.createElement('button');del.type='button';del.className='btn danger small';del.textContent='Eliminar';del.setAttribute('aria-label','Eliminar '+r.name);
   del.addEventListener('click',()=>{records=records.filter(x=>x.id!==r.id);if(saveRecords()){renderRecords();toast('Venta eliminada');}});
   tdAction.appendChild(del);tr.appendChild(tdAction);list.appendChild(tr);
  });
 }
 if(has('recordDate'))$('recordDate').value=new Date().toISOString().slice(0,10);
 $('sale-form')?.addEventListener('submit',e=>{
  e.preventDefault();const name=$('recordName').value.trim(),date=$('recordDate').value;
  const purchase=val('recordBuy'),sale=val('recordSale'),fees=val('recordFee'),extra=val('recordExtra');
  if(!name||!date){toast('Completa el producto y la fecha.');return;}
  if(sale<0||purchase<0){toast('Los importes no pueden ser negativos.');return;}
  const costs=purchase+fees+extra,profit=sale-costs;
  const id=(crypto?.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.floor(Math.random()*1e8)}`);
  records.push({id,name,date,purchase,sale,fees,extra,costs,profit});
  if(saveRecords()){renderRecords();e.target.reset();$('recordDate').value=new Date().toISOString().slice(0,10);$('recordFee').value='0';$('recordExtra').value='0';toast('Venta guardada en este dispositivo.');}
 });
 $('clearRecords')?.addEventListener('click',()=>{if(!records.length){toast('No hay registros.');return;}if(confirm('¿Borrar todas las ventas guardadas en este dispositivo?')){records=[];if(saveRecords()){renderRecords();toast('Historial borrado.');}}});
 $('exportCsv')?.addEventListener('click',()=>{
  if(!records.length){toast('No hay registros para exportar.');return;}
  const safe=v=>{const s=String(v);return /^[=+\-@\t\r]/.test(s)?"'"+s:s;};
  const rows=[['Fecha','Producto','Compra EUR','Venta EUR','Comisiones EUR','Otros gastos EUR','Costes EUR','Beneficio EUR'],...records.map(r=>[r.date,r.name,r.purchase.toFixed(2),r.sale.toFixed(2),r.fees.toFixed(2),r.extra.toFixed(2),r.costs.toFixed(2),r.profit.toFixed(2)])];
  const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+safe(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='margenlisto-ventas.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);toast('CSV exportado.');
 });
 $('importCsv')?.addEventListener('change',async e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(file.size>2*1024*1024){toast('El archivo supera el límite de 2 MB.');e.target.value='';return;}
  const text=await file.text();const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean);
  if(lines.length<2){toast('El archivo no contiene filas de datos.');e.target.value='';return;}
  const parseLine=line=>{const out=[];let cur='',quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&quoted){cur+='"';i++;}else if(c==='"'){quoted=!quoted;}else if(c===';'&&!quoted){out.push(cur);cur='';}else cur+=c;}out.push(cur);return out;};
  let imported=0;
  lines.slice(1).forEach(line=>{const a=parseLine(line);if(a.length<8)return;const [date,name,purchase,sale,fees,extra,costs,profit]=a;const nums=[purchase,sale,fees,extra,costs,profit].map(Number);if(!date||!name||nums.some(n=>!Number.isFinite(n)))return;records.push({id:(crypto?.randomUUID?crypto.randomUUID():`${Date.now()}-${imported}`),date,name,purchase:nums[0],sale:nums[1],fees:nums[2],extra:nums[3],costs:nums[4],profit:nums[5]});imported++;});
  if(imported&&saveRecords()){renderRecords();toast(`${imported} ventas importadas.`);}else toast('No se encontraron filas válidas.');e.target.value='';
 });

 // Navigation.
 $('menuBtn')?.addEventListener('click',()=>{const nav=$('mainNav'),open=nav.classList.toggle('open');$('menuBtn').setAttribute('aria-expanded',String(open));$('menuBtn').textContent=open?'×':'☰';});
 $('mainNav')?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{$('mainNav').classList.remove('open');$('menuBtn').setAttribute('aria-expanded','false');$('menuBtn').textContent='☰';}));
 if($('year'))$('year').textContent=new Date().getFullYear();

 calculateProfit();comparePlatforms();calculateBuy();calculateOpportunity();calculateGoal();calculateDiscount();loadRecords();renderRecords();
 if('serviceWorker' in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
