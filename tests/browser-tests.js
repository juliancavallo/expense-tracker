const frame = document.getElementById('app');
const checks = document.getElementById('checks');
const waitFor = async predicate => {
  for (let i=0;i<150;i++) { if (predicate()) return; await new Promise(resolve=>setTimeout(resolve,30)); }
  throw new Error('La interfaz no respondió a tiempo.');
};
const assert = (condition,message) => { if (!condition) throw new Error(message); };
const pass = text => { const li=document.createElement('li');li.textContent=`OK · ${text}`;checks.append(li); };
try {
  await waitFor(()=>frame.contentDocument?.getElementById('demo-banner')?.hidden === false);
  const doc = frame.contentDocument;
  const $ = id => doc.getElementById(id);
  const change = (id,value) => { $(id).value=value; $(id).dispatchEvent(new Event('input',{bubbles:true})); $(id).dispatchEvent(new Event('change',{bubbles:true})); };
  const save = async (amount,date,double=false) => {
    change('amount',amount);change('date',date);change('category','Supermercado');
    $('save-button').click(); if(double) $('save-button').click();
    await waitFor(()=>$('amount').value==='' && !$('save-button').disabled);
  };
  await save('100','2026-12-01',true);
  change('summary-month','2026-12');
  assert($('summary-count').textContent==='1 gasto registrado','El doble clic duplicó el movimiento.');pass('Doble clic en Guardar: una sola fila.');
  await save('250','2026-12-15');await save('80','2027-01-02');
  $('tab-summary').click();change('summary-month','2026-12');
  assert($('summary-total').textContent.includes('350,00'),'Diciembre no suma 350.');
  const market=[...$('category-breakdown').children].find(li=>li.textContent.includes('Supermercado'));
  assert(market.textContent.includes('350,00'),'Categoría incorrecta.');pass('Diciembre 2026: Supermercado y total = $350,00.');
  change('summary-month','2027-01');assert($('summary-total').textContent.includes('80,00'),'Enero no tiene 80.');pass('Enero 2027: $80,00 separado de diciembre.');
  $('tab-entry').click();change('amount','12500,50');change('detail','Compra de prueba');change('date','2027-01-03');
  $('add-category-toggle').click();change('new-category','Transporte público');$('add-category').click();
  await waitFor(()=>$('category').value==='Transporte público');
  assert($('amount').value==='12500,50' && $('detail').value==='Compra de prueba' && $('date').value==='2027-01-03','Se perdió el formulario al agregar una categoría.');
  const count=$('category').options.length;
  change('new-category','  TRANSPORTE PUBLICO  ');$('add-category').click();
  await waitFor(()=>$('category-status').textContent.includes('ya existía'));
  assert($('category').options.length===count,'Se duplicó la categoría.');pass('Alta sin perder el formulario y deduplicación de espacios, tildes y mayúsculas.');
  $('save-button').click();await waitFor(()=>$('amount').value==='' && !$('save-button').disabled);
  assert($('form-status').textContent.includes('12.500,50'),'No se guardó la coma decimal.');pass('12500,50 guardado como importe y mostrado en es-AR.');
  assert(doc.documentElement.scrollWidth<=frame.clientWidth+1,'Hay desbordamiento horizontal en móvil.');pass('Diseño móvil sin desbordamiento a 390 px.');
  document.getElementById('result').textContent=`Todas las pruebas pasaron (${checks.children.length}).`;
} catch(error) { document.getElementById('result').textContent=`FALLÓ: ${error.message}`;document.getElementById('result').className='failed'; }
