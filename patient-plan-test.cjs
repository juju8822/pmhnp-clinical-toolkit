const {JSDOM}=require('jsdom');const fs=require('fs'),assert=require('assert');const html=fs.readFileSync(__dirname+'/patient-medication-plan.html','utf8');const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.org/'});const w=dom.window,d=w.document,$=id=>d.getElementById(id);const click=id=>$(id).click();click('example');assert.equal(d.querySelectorAll('#cards article').length,2);assert.match($('cards').textContent,/20 mg/);assert.match($('cards').textContent,/60 mg/);assert($('print').disabled);for(const cb of d.querySelectorAll('[id^=confirm-]'))cb.click();assert(!$('print').disabled);let slider=d.querySelector('input[type=range]');slider.value=9;slider.dispatchEvent(new w.Event('input'));assert.match($('schedule').textContent,/09:00/);assert($('print').disabled);$('import-text').value='Unknown 10 mg twice daily for test';click('import');assert.match($('cards').textContent,/Other strengths unavailable/);$('import-text').value='[{"name":"<img src=x onerror=alert(1)>","dose":"1 mg","times":["08:00","20:00"]}]';click('import');assert.equal(d.querySelectorAll('#cards img').length,0);assert.equal(d.querySelectorAll('#editor input[type=range]').length,6);let before=d.querySelectorAll('#cards article').length;$('import-text').value='[{"name":"bad","times":["25:00"]}]';click('import');assert.equal(d.querySelectorAll('#cards article').length,before);$('import-text').value='medication,dose,instructions,purpose,times\n"Example, drug",5 mg,as needed,"Sleep, anxiety",';click('import');assert.match($('cards').textContent,/Sleep, anxiety/);assert.match($('cards').textContent,/As needed/);assert(!/localStorage|fetch\(/.test(html));const colors=[...d.querySelectorAll('#cards article')].map(n=>n.style.getPropertyValue('--med-color'));assert.equal(new Set(colors).size,colors.length);const scheduleSlider=d.querySelector('#schedule input[type=range]');scheduleSlider.value=18;scheduleSlider.dispatchEvent(new w.Event('input'));assert.equal(d.querySelector('#schedule input[type=range]'),scheduleSlider,'Dragging preserves active slider');assert.equal(d.querySelector('#editor input[type=range]').value,'18');assert.match(d.querySelector('#cards article .take-time').textContent,/6:00 pm/);assert.match(d.querySelector('#cards article .directions').textContent,/18:00/);assert(!d.querySelector('#cards article .directions').textContent.includes('08:00'));assert.match(d.querySelector('#schedule .schedule-clock').textContent,/18:00/);assert.equal(d.querySelector('#cards article').style.getPropertyValue('--med-color'),d.querySelector('.schedule-row').style.getPropertyValue('--med-color'));click('view');assert($('editor').hidden);assert(d.querySelector('#schedule input[type=range]'));click('edit');assert(!$('editor').hidden);const toolkit=fs.readFileSync(__dirname+'/index.html','utf8');assert(toolkit.includes('tab-patient-plan'));assert(!toolkit.includes('Open patient plan in a full page'));const embedded=toolkit.match(/<script id="patient-plan-document" type="application\/json">([\s\S]*?)<\/script>/);assert(embedded);assert.equal(JSON.parse(embedded[1]),html);assert(toolkit.includes("if(!frame.hasAttribute('srcdoc'))"));console.log('Patient plan: import, exact products, review gating, sliders, PRN and injection checks passed');dom.window.close();

const timingDOM=new JSDOM(html,{runScripts:'dangerously'}),td=timingDOM.window.document;
function timing(instructions,name='Sertraline'){td.getElementById('import-text').value=JSON.stringify([{name,dose:'50 mg',purpose:'Test',instructions}]);td.getElementById('import').click();return [...td.querySelectorAll('#rows details')].at(-1)}
function values(row){return [...row.querySelectorAll('input[type=time]')].map(n=>n.value)}
assert.deepEqual(values(timing('once daily')),['09:00']);
assert.deepEqual(values(timing('once daily at bedtime')),['21:00']);
assert.deepEqual(values(timing('once daily at 8 pm')),['20:00']);
assert.deepEqual(values(timing('once daily at 08:30 pm')),['20:30']);
assert.deepEqual(values(timing('once daily at 14:20')),['14:20']);
assert.deepEqual(values(timing('twice daily')),['08:00','20:00']);
assert.deepEqual(values(timing('every 8 hours')),['08:00','16:00','00:00']);
assert.deepEqual(values(timing('as needed for anxiety')),[]);
assert.deepEqual(values(timing('once weekly')),[]);
assert.deepEqual(values(timing('daily, not at bedtime')),[]);
assert.deepEqual(values(timing('once daily','Mirtazapine')),['09:00']);
assert.deepEqual(values(timing('once daily','Adderall XR')),['09:00']);
assert.deepEqual(values(timing('','Unknown medicine')),['09:00']);assert.deepEqual(values(timing('once daily at bedtime','Mirtazapine')),['21:00']);const row=timing('once daily');const instruction=row.querySelector('[id^=directions-]');instruction.value='at bedtime';instruction.dispatchEvent(new timingDOM.window.Event('input'));instruction.dispatchEvent(new timingDOM.window.Event('change'));assert.equal([...td.querySelectorAll('#rows details')].at(-1).querySelector('input[type=time]').value,'21:00');assert(td.getElementById('print').disabled);assert(html.includes('CURRENT DOSE'));assert(html.includes('.strength.current{background:var(--med-color);color:white!important'));timingDOM.window.close();console.log('Timing: explicit clocks, named periods, AM defaults, intervals, PRN, variable schedules and manual editing passed');

const checkDOM=new JSDOM(html,{runScripts:'dangerously'}),sd=checkDOM.window.document;
sd.getElementById('import-text').value='A 1 mg once daily PRN for test\nB 1 mg BID PRN for test\nC 1 mg TID PRN for test\nD 1 mg QID PRN for test';
sd.getElementById('import').click();
const rows=[...sd.querySelectorAll('.schedule-row')];
assert.deepEqual(rows.map(r=>r.querySelectorAll('input[type=range]').length),[1,2,3,4]);
const slider2=rows[0].querySelector('input[type=range]');
assert.equal(slider2.max,'23');assert.equal(slider2.step,'1');
for(const [value,time] of [[0,'00:00'],[8,'08:00'],[23,'23:00']]){
 slider2.value=value;slider2.dispatchEvent(new checkDOM.window.Event('input'));
 assert(rows[0].textContent.includes(time));assert.equal(sd.querySelector('#editor input[type=time]').value,time);
 assert(rows[0].textContent.includes('Optional timing, not scheduled doses.'));
}
assert.equal(Math.round(parseFloat(sd.querySelector('.print-marker').style.left)),96);
assert.match(sd.querySelector('#cards article').textContent,/As needed only/);
checkDOM.window.close();console.log('Hourly timing and four PRN frequencies passed');
{
 const {window:v}=new JSDOM(html,{runScripts:'dangerously'}),doc=v.document;
 const paste=text=>{doc.querySelector('#import-text').value=text;doc.querySelector('#import').click()};
 paste('1. Sertraline 50 mg at 09:00 for depression; Escitalopram 10 mg at 18:00 for anxiety, Buspirone 5 mg twice daily for anxiety\r• Unknown 3 mg PRN for sleep');
 assert.equal(doc.querySelectorAll('#cards article').length,4);
 assert.equal(doc.querySelectorAll('#schedule .schedule-row').length,4);
 assert.match(doc.querySelector('#cards article').textContent,/Nausea/i);
 paste(JSON.stringify([{name:'Sertraline',dose:'100 mg',instructions:'daily',purpose:'depression',dailyMg:100,lowerMg:50,upperMg:200}]));
 const card=[...doc.querySelectorAll('#cards article')].at(-1);
 assert.equal(card.querySelector('.dose').textContent,'100 mg');
 assert.doesNotMatch(card.textContent,/Your daily dose/);
 v.close();
 console.log('Pasted list separators, four schedules, side effects and current-dose display passed');
}
{
 const {window:v}=new JSDOM(html,{runScripts:'dangerously'}),d=v.document;
 d.querySelector('#import-text').value='A 1 mg daily\nB 1 mg BID at 08:15\nC 1 mg TID\nD 1 mg QID';
 d.querySelector('#import').click();
 const rows=[...d.querySelectorAll('.schedule-row')];
 assert.deepEqual(rows.map(r=>r.querySelectorAll('input[type=range]').length),[1,2,3,4]);
 assert.match(rows[1].textContent,/08:15/);
 assert.match(rows[3].textContent,/Dose 4 of 4/);
 v.close();
}
{
 const {window:v}=new JSDOM(html,{runScripts:'dangerously'}),d=v.document;
 d.querySelector('#import-text').value='Lexapro 10mg QAM';
 d.querySelector('#import').click();
 const row=d.querySelector('.available-strengths');
 assert.deepEqual([...row.children].map(x=>x.textContent),['5 mg','10 mg','20 mg']);
 assert.equal(row.querySelector('.current').textContent,'10 mg');
 const dose=[...d.querySelectorAll('#editor label')].find(x=>x.textContent.includes('Prescribed dose (including units)')).querySelector('input');
 dose.value='15 mg';dose.dispatchEvent(new v.Event('input'));
 assert.equal(d.querySelector('.available-strengths .current'),null);
 v.close();
}
{
 const {window:v}=new JSDOM(html,{runScripts:'dangerously'}),d=v.document;
 const click=id=>d.getElementById(id).click();
 d.querySelector('#import-text').value='Example A 10 mg daily for test\nExample B 5 mg twice daily';
 click('import');click('review-all');
 assert.equal(d.querySelectorAll('[id^=confirm-]:checked').length,1);
 assert.match(d.querySelector('#review-all-feedback').textContent,/Example B: treatment purpose/);
 assert(d.querySelector('#print').disabled);
 const field=[...d.querySelectorAll('#editor label')].filter(x=>x.textContent==='Treatment purpose').at(-1).querySelector('input');
 field.value='Test';field.dispatchEvent(new v.Event('input'));click('review-all');
 assert.equal(d.querySelectorAll('[id^=confirm-]:checked').length,2);
 assert(!d.querySelector('#print').disabled);
 v.close();
}
