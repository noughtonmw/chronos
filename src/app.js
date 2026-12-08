import { ForceEngine, parseScript, validateConfig } from './ForceEngine.js';
import { StopwatchEngine, formatTime } from './StopwatchEngine.js';
import { SettingsStorage, makePIN } from './SettingsStorage.js';
import { PresetManager } from './PresetManager.js';
import { TimerEngine } from './TimerEngine.js';
import { AlarmEngine } from './AlarmEngine.js';
import { WorldClockEngine } from './WorldClockEngine.js';
import { SecretGestureController } from './SecretGestureController.js';
import { UIProfileManager } from './UIProfileManager.js';
import { PWAController } from './PWAController.js';
import { SoundEngine } from './SoundEngine.js';

const $ = s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const escape = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dictionary = {
 world:['Мировые часы','World Clock'],alarms:['Будильники','Alarms'],stopwatch:['Секундомер','Stopwatch'],timers:['Таймеры','Timers'],
 start:['Старт','Start'],stop:['Стоп','Stop'],lap:['Круг','Lap'],reset:['Сброс','Reset'],edit:['Править','Edit'],done:['Готово','Done'],cancel:['Отменить','Cancel'],save:['Сохранить','Save'],delete:['Удалить','Delete'],
 noCities:['Нет мировых часов','No World Clocks'],noAlarms:['Нет будильников','No Alarms'],citySearch:['Поиск города','Search for a city'],addCity:['Добавить город','Add City'],
 hours:['ч','hr'],minutes:['мин','min'],seconds:['с','sec'],pause:['Пауза','Pause'],resume:['Продолжить','Resume'],recent:['Недавние','Recents'],label:['Название','Label'],sound:['Мелодия','Sound'],snooze:['Повтор сигнала','Snooze'],snoozeDuration:['Длительность повтора, мин','Snooze Duration, min'],repeat:['Повтор','Repeat'],never:['Никогда','Never'],daily:['Каждый день','Every day'],alarm:['Будильник','Alarm'],newAlarm:['Добавить будильник','Add Alarm'],editAlarm:['Изменить будильник','Edit Alarm'],timer:['Таймер','Timer'],
 activeOnly:['Сигнал работает в открытом приложении. Блокировка экрана и сворачивание могут прервать звук.','Alerts work while the app is open. Locking or backgrounding may interrupt sound.'],today:['Сегодня','Today'],tomorrow:['Завтра','Tomorrow'],yesterday:['Вчера','Yesterday'],noResults:['Ничего не найдено','No results'],close:['Закрыть','Close'],add:['Добавить','Add'],timerLabel:['Название таймера','Timer Label']
};
const storage=new SettingsStorage();
let settings=storage.settings(), tab='stopwatch', face='digital', editing=false, pinFailures=0, pinBlockedUntil=0;
const t=k=>dictionary[k]?.[settings.language==='en'?1:0]||k;
const force=new ForceEngine();
if(settings.restoreForce) { try {const f=storage.get('force',null);if(f) force.restore(f);} catch {force.disable();} }
const watch=new StopwatchEngine(force);watch.restore(storage.get('stopwatch',null));
const presets=new PresetManager(storage), timers=new TimerEngine(storage), alarms=new AlarmEngine(storage), world=new WorldClockEngine(storage), profiles=new UIProfileManager(), pwa=new PWAController(), sound=new SoundEngine();
profiles.apply(settings);pwa.register();
const editor=$('#editor'), panel=$('#settings-dialog'), ring=$('#ring-dialog');
const field=(label,content,stack=false)=>`<label class="field${stack?' stack':''}"><span>${label}</span>${content}</label>`;
const option=(v,label,selected)=>`<option value="${escape(v)}"${String(v)===String(selected)?' selected':''}>${escape(label)}</option>`;
const select=(name,values,value)=>`<select name="${name}">${values.map(([v,label])=>option(v,label,value)).join('')}</select>`;
const checkbox=(name,value)=>`<input type="checkbox" name="${name}"${value?' checked':''}>`;
const toolbar=(title,extra='')=>`<div class="toolbar"><button data-action="edit">${t(editing?'done':'edit')}</button>${extra}<button class="add" data-action="add" aria-label="${t('add')}">+</button></div><h1>${t(title)}</h1>`;
function showEditor(html) { $('#editor-content').innerHTML=html; if(!editor.open)editor.showModal(); }
const sheetToolbar=(title,submit=false)=>`<div class="sheet-toolbar"><button type="button" data-action="close-editor">${t('cancel')}</button><h2>${title}</h2>${submit?`<button type="submit">${t('save')}</button>`:'<span></span>'}</div>`;
function errorIn(container,message) { const el=container.querySelector('[role=alert]');if(el)el.textContent=message; }
function persist() {storage.set('stopwatch',watch.snapshot());storage.set('force',force.snapshot());}
function chooseTab(value) {
 if(!['world','alarms','stopwatch','timers'].includes(value))return;
 tab=value;editing=false;
 $$('.screen').forEach(el=>el.hidden=el.id!==tab);
 $$('#navigation [data-tab]').forEach(el=>{el.classList.toggle('selected',el.dataset.tab===tab);if(el.dataset.tab===tab)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
 render();
}
function translateNav() { $$('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n)); $('#stopwatch').ariaLabel=t('stopwatch'); }
function paintWatch() {
 const ms=watch.paint(), text=formatTime(ms,settings.language==='en'?'.':',');
 $('#digital').textContent=text;$('#digital').classList.toggle('long',text.length>8);$('#analog-time').textContent=text;
 if(face==='analog') {$('#second-hand').setAttribute('transform',`rotate(${(ms%60000)/60000*360} 160 160)`);$('#minute-hand').setAttribute('transform',`rotate(${(ms%1800000)/1800000*360} 160 110)`);$('#lap-hand').setAttribute('transform',`rotate(${((ms-watch.lapBaseCS*10)%60000)/60000*360} 160 160)`);}
 const current=$('#current-lap-time');if(current)current.textContent=formatTime(ms-watch.lapBaseCS*10,settings.language==='en'?'.':',');
}
function renderWatch() {
 $('#start-stop').textContent=t(watch.running?'stop':'start');$('#start-stop').className='round '+(watch.running?'red':'green');
 $('#lap-reset').textContent=t(watch.running||!watch.elapsed?'lap':'reset');$('#lap-reset').disabled=!watch.running&&!watch.elapsed;
 const durations=watch.laps.map(l=>l.duration), min=Math.min(...durations),max=Math.max(...durations),colors=durations.length>1&&min!==max;
 const lapRow=(n,time,cls='')=>`<div class="lap-row ${cls}"><span>${t('lap')} ${n}</span><span>${formatTime(time,settings.language==='en'?'.':',')}</span></div>`;
 const pending=watch.running||watch.elapsed>watch.lapBaseCS*10;
 $('#laps').innerHTML=(pending?`<div class="lap-row"><span>${t('lap')} ${watch.laps.length+1}</span><span id="current-lap-time"></span></div>`:'')+watch.laps.map((l,i)=>lapRow(i+1,l.duration,colors?(l.duration===min?'fast':l.duration===max?'slow':''):'')).reverse().join('')+Array.from({length:Math.max(0,7-watch.laps.length-(pending?1:0))},()=>'<div class="lap-row placeholder" aria-hidden="true"></div>').join('');
 paintWatch();
}
function renderWorld() {
 $('#world').innerHTML=toolbar('world')+(!world.selected.length?`<p class="empty">${t('noCities')}</p>`:world.selected.map((c,i)=>`<div class="row">${editing?`<button class="delete" data-action="delete-city" data-index="${i}">${t('delete')}</button>`:''}<div class="row-main"><div class="subtext" data-diff="${i}"></div><div class="city-name">${escape(settings.language==='ru'?c.ru:c.en)}</div></div><div class="city-time" data-zone="${escape(c.zone)}"></div></div>`).join(''));
 paintWorld();
}
function paintWorld() {
 $$('[data-zone]').forEach(el=>el.textContent=world.time(el.dataset.zone,settings.language,settings.hour12));
 $$('[data-diff]').forEach(el=>{const c=world.selected[Number(el.dataset.diff)];if(!c)return;const d=world.difference(c.zone),now=new Date(),date=new Intl.DateTimeFormat('en-CA',{timeZone:c.zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now),local=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit'}).format(now);el.textContent=`${t(date===local?'today':date>local?'tomorrow':'yesterday')}, ${d>0?'+':''}${d} ${t('hours')}`;});
}
function cityEditor() {
 showEditor(sheetToolbar(t('addCity'))+`<input id="city-search" class="search" type="search" placeholder="${t('citySearch')}" aria-label="${t('citySearch')}" autocomplete="off"><div id="city-results"></div>`);
 const update=()=>{$('#city-results').innerHTML=world.search($('#city-search').value).map(c=>`<button class="search-result" data-action="choose-city" data-zone="${escape(c.zone)}" data-name="${escape(c.en)}">${escape(settings.language==='ru'?c.ru:c.en)}<span class="subtext"> · ${escape(c.zone)}</span></button>`).join('')||`<p>${t('noResults')}</p>`;};
 $('#city-search').addEventListener('input',update);update();
}
function daysText(a) {const labels=settings.language==='ru'?['Вс','Пн','Вт','Ср','Чт','Пт','Сб']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];return a.days.length===7?t('daily'):a.days.length?a.days.map(d=>labels[d]).join(', '):t('never');}
function alarmTime(a) {return settings.hour12?`${a.hour%12||12}:${String(a.minute).padStart(2,'0')} <small>${a.hour<12?'AM':'PM'}</small>`:`${String(a.hour).padStart(2,'0')}:${String(a.minute).padStart(2,'0')}`;}
function renderAlarms() {
 $('#alarms').innerHTML=toolbar('alarms')+(!alarms.items.length?`<p class="empty">${t('noAlarms')}</p>`:alarms.items.slice().sort((a,b)=>a.hour*60+a.minute-b.hour*60-b.minute).map(a=>`<div class="row alarm-row ${a.enabled?'':'off'}">${editing?`<button class="delete" data-action="delete-alarm" data-id="${a.id}">${t('delete')}</button>`:''}<button class="row-main" data-action="edit-alarm" data-id="${a.id}"><div class="alarm-time">${alarmTime(a)}</div><div class="subtext">${escape(a.label||t('alarm'))}, ${daysText(a)}</div></button><button class="toggle" role="switch" aria-checked="${a.enabled}" aria-label="${escape(a.label||t('alarm'))} ${a.hour}:${String(a.minute).padStart(2,'0')}" data-action="toggle-alarm" data-id="${a.id}"></button></div>`).join(''))+`<p class="notice">${t('activeOnly')}</p>`;
}
function alarmEditor(id) {
 const a=alarms.items.find(a=>a.id===id)||{hour:7,minute:0,label:'',days:[],sound:'radar',snooze:true,snoozeMinutes:9},labels=settings.language==='ru'?['Вс','Пн','Вт','Ср','Чт','Пт','Сб']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 showEditor(`<form id="alarm-form">${sheetToolbar(t(id?'editAlarm':'newAlarm'),true)}<div class="picker"><label><input name="hour" aria-label="${t('hours')}" type="number" min="0" max="23" required value="${a.hour}">${t('hours')}</label><label><input name="minute" aria-label="${t('minutes')}" type="number" min="0" max="59" required value="${a.minute}">${t('minutes')}</label></div>${field(t('label'),`<input name="label" maxlength="80" value="${escape(a.label)}" placeholder="${t('alarm')}">`)}<div class="field">${t('repeat')}</div><div class="days">${[1,2,3,4,5,6,0].map(d=>`<label>${labels[d]}<input name="day" type="checkbox" value="${d}"${a.days.includes(d)?' checked':''}></label>`).join('')}</div>${field(t('sound'),select('sound',[['radar','Radar'],['beacon','Beacon'],['chime','Chime']],a.sound))}${field(t('snooze'),checkbox('snooze',a.snooze))}${field(t('snoozeDuration'),`<input type="number" name="snoozeMinutes" min="1" max="15" value="${a.snoozeMinutes}">`)}<p class="error" role="alert"></p>${id?`<button type="button" class="secondary-button danger" data-action="delete-alarm-editor" data-id="${id}">${t('delete')}</button>`:''}<p class="notice">${t('activeOnly')}</p></form>`);
 $('#alarm-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);try{alarms.save({id,hour:f.get('hour'),minute:f.get('minute'),label:f.get('label'),days:f.getAll('day'),sound:f.get('sound'),snooze:f.has('snooze'),snoozeMinutes:f.get('snoozeMinutes'),enabled:a.enabled});editor.close();renderAlarms();}catch(err){errorIn(editor,err.message);}});
}
function durationLabel(ms) {const seconds=Math.ceil(ms/1000);return `${Math.floor(seconds/3600)?String(Math.floor(seconds/3600)).padStart(2,'0')+':':''}${String(Math.floor(seconds/60)%60).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
function renderTimers() {
 $('#timers').innerHTML=`<div class="toolbar"></div><h1>${t('timers')}</h1><form id="timer-form"><div class="picker">${[['th','hours',99],['tm','minutes',59],['ts','seconds',59]].map(([name,label,max])=>`<label><input name="${name}" type="number" min="0" max="${max}" value="${name==='tm'?5:0}" required aria-label="${t(label)}">${t(label)}</label>`).join('')}</div>${field(t('label'),`<input name="label" maxlength="80" placeholder="${t('timerLabel')}">`)}<div class="timer-actions"><button type="button" class="round gray" data-action="clear-timer-input">${t('cancel')}</button><button type="submit" class="round green">${t('start')}</button></div><p class="error" role="alert"></p></form><div id="timer-list">${timers.items.map(timerMarkup).join('')}</div>${timers.recent.length?`<h2>${t('recent')}</h2>`:''}<div id="recent-timers">${timers.recent.map(n=>`<div class="recent-row"><span>${durationLabel(n)}</span><button data-action="recent-timer" data-duration="${n}">${t('start')}</button></div>`).join('')}</div><p class="notice">${t('activeOnly')}</p>`;
 $('#timer-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);try {timers.add((Number(f.get('th'))*3600+Number(f.get('tm'))*60+Number(f.get('ts')))*1000,f.get('label'));renderTimers();}catch(err){errorIn($('#timer-form'),err.message);}});
}
function timerMarkup(a) {return `<div class="timer-item" data-timer-item="${a.id}"><div class="subtext">${escape(a.label||t('timer'))}</div><div class="timer-display" data-remaining="${a.id}">${durationLabel(timers.remaining(a))}</div><div class="timer-buttons"><button data-action="toggle-timer" data-id="${a.id}">${t(a.running?'pause':'resume')}</button><button data-action="cancel-timer" data-id="${a.id}">${t('cancel')}</button></div></div>`;}
function paintTimers() {$$('[data-remaining]').forEach(el=>{const a=timers.items.find(a=>a.id===el.dataset.remaining);if(a)el.textContent=durationLabel(timers.remaining(a));});}
function render() {translateNav();if(tab==='world')renderWorld();if(tab==='alarms')renderAlarms();if(tab==='timers')renderTimers();if(tab==='stopwatch')renderWatch();}
function setFace(value) {face=value;$('#digital').hidden=face!=='digital';$('#analog').hidden=face!=='analog';$$('[data-face]').forEach(b=>{b.classList.toggle('selected',b.dataset.face===face);b.setAttribute('aria-pressed',String(b.dataset.face===face));});paintWatch();}
for(let i=0;i<300;i++) {const mark=document.createElementNS('http://www.w3.org/2000/svg','line');const angle=i/300*360;mark.setAttribute('x1','160');mark.setAttribute('x2','160');mark.setAttribute('y1',i%5===0?'11':'15');mark.setAttribute('y2',i%25===0?'26':'21');mark.setAttribute('transform',`rotate(${angle} 160 160)`);mark.style.stroke=i%5===0?'var(--fg)':'var(--secondary)';$('#dial-marks').append(mark);if(i%25===0) {const n=document.createElementNS('http://www.w3.org/2000/svg','text'),a=angle*Math.PI/180;n.setAttribute('x',160+125*Math.sin(a));n.setAttribute('y',160-125*Math.cos(a));n.textContent=i?i/5:60;$('#dial-marks').append(n);}}
let swipeStart;
$('#watch-face').addEventListener('pointerdown',e=>{swipeStart={x:e.clientX,y:e.clientY};});
$('#watch-face').addEventListener('pointerup',e=>{if(swipeStart&&Math.abs(e.clientX-swipeStart.x)>45&&Math.abs(e.clientY-swipeStart.y)<45)setFace(face==='digital'?'analog':'digital');swipeStart=null;});
$('#watch-face').addEventListener('pointercancel',()=>swipeStart=null);
$('#watch-face').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setFace(face==='digital'?'analog':'digital');}});

let draftConfig=validateConfig(storage.get('lastConfig',{})),selectedPreset=null;
const modeNames=[['normal','A · Обычный'],['single','B · Одно число'],['sequence','C · Последовательность'],['delayed','D · Отложенный'],['script','E · Сценарий R / число'],['sum','F · Сумма'],['exact','G · Точное время']];
function configFromForm() {
 const f=new FormData($('#force-form')),mode=f.get('mode');
 if(mode==='single'&&!/^\d{1,2}$/.test(String(f.get('number'))))throw new Error('Введите число 00–99.');
 const seq=String(f.get('sequence')||'0'),script=String(f.get('script')||'R'),exact=String(f.get('exact')||'00:07,21');
 const m=exact.match(/^(\d{1,5}):([0-5]\d)[,.](\d{2})$/);
 if(mode==='exact'&&!m)throw new Error('Время: ММ:СС,СС, например 00:07,21.');
 return validateConfig({mode,number:Number(f.get('number')),sequence:parseScript(seq,false),script:parseScript(script),delay:Number(f.get('delay')),trigger:f.get('trigger'),end:f.get('end'),total:Number(f.get('total')),count:Number(f.get('count')),exact:m?(Number(m[1])*60000+Number(m[2])*1000+Number(m[3])*10):7210,resetProgress:f.has('resetProgress')});
}
async function openSettings() {
 if(Date.now()<pinBlockedUntil)return;
 const pin=storage.get('pin',null);
 if(pin) {
  showEditor(`${sheetToolbar('PIN')}<form id="pin-form"><input class="pin-input" name="pin" inputmode="numeric" type="password" pattern="[0-9]{4,8}" minlength="4" maxlength="8" autocomplete="off" required aria-label="PIN"><button class="primary">Открыть</button><p class="error" role="alert"></p></form>`);
  $('#pin-form').addEventListener('submit',async e=>{e.preventDefault();if(Date.now()<pinBlockedUntil){errorIn(editor,'Подождите 30 секунд.');return;}const p=await makePIN(new FormData(e.target).get('pin'),pin.salt);if(p.hash!==pin.hash){pinFailures++;if(pinFailures>=5){pinBlockedUntil=Date.now()+30000;pinFailures=0;}errorIn(editor,'Неверный PIN. После 5 попыток — пауза 30 секунд.');return;}pinFailures=0;editor.close();settingsPanel();});
 } else settingsPanel();
}
function settingsPanel() {
 const c=draftConfig;
 $('#settings-content').innerHTML=`<div class="sheet-toolbar"><button data-action="close-settings">Закрыть</button><h2>Chronos</h2><button data-action="disable-force">Отключить</button></div><p class="notice">${force.active?`Сценарий активен · шаг ${force.index+1}${c.mode==='sum'?` · сумма ${force.sum}`:''}`:'Обычный режим'}${force.lastError?` · ${escape(force.lastError)}`:''}</p><form id="force-form">${field('Режим',select('mode',modeNames,c.mode))}<div data-modes="single">${field('Быстрое число',`<input id="quick-number" name="number" type="text" inputmode="numeric" pattern="[0-9]{1,2}" maxlength="2" value="${String(c.number).padStart(2,'0')}">`)}<div class="keypad">${['1','2','3','4','5','6','7','8','9','00','0','⌫'].map(n=>`<button type="button" data-key="${n}" aria-label="${n==='⌫'?'Удалить цифру':n}">${n}</button>`).join('')}</div></div><div data-modes="sequence delayed">${field('Последовательность 00–99',`<input name="sequence" inputmode="text" value="${c.sequence.map(n=>String(n).padStart(2,'0')).join(', ')}">`,true)}</div><div data-modes="delayed">${field('Обычных действий до форсирования',`<input name="delay" type="number" min="0" max="100" value="${c.delay}">`)}</div><div data-modes="script">${field('Сценарий · R = реальный',`<input id="script-text" name="script" value="${c.script.map(n=>n===null?'R':String(n).padStart(2,'0')).join(', ')}">`,true)}<div id="script-chips" class="script-chips"></div><div class="button-pair"><button class="secondary-button" type="button" data-action="script-real">+ Реальный</button><button class="secondary-button" type="button" data-action="script-number">+ Число</button></div><p class="notice">Нажмите шаг, чтобы удалить его. Число можно исправить прямо в строке.</p></div><div data-modes="sum">${field('Итоговая сумма',`<input name="total" type="number" min="0" max="9900" value="${c.total}">`)}${field('Количество результатов',`<input name="count" type="number" min="1" max="100" value="${c.count}">`)}<p class="notice">Реальные сотые сохраняются, пока сумма достижима. При необходимости любой шаг корректируется заранее; последний дополняет сумму.</p></div><div data-modes="exact">${field('Точное время ММ:СС,СС',`<input name="exact" value="${formatTime(c.exact)}">`,true)}<p class="notice">Большая коррекция может быть заметна. Если время уже показано, сценарий отключится без изменения результата.</p></div>${field('Действие',select('trigger',[['stop','Стоп'],['lap','Круг'],['both','Стоп и круг']],c.trigger))}<div data-modes="sequence delayed script">${field('После окончания',select('end',[['normal','Обычный режим'],['repeat','Повторить'],['hold','Последнее значение']],c.end))}</div>${field('Сброс часов сбрасывает сценарий',checkbox('resetProgress',c.resetProgress))}<p class="error" role="alert"></p><button class="primary" type="submit">Сохранить и запустить</button><button class="secondary-button" type="button" data-action="restart-force">Сбросить прогресс сценария</button><h3>Пресеты</h3>${field('Название пресета',`<input name="presetName" maxlength="80" placeholder="Название">`)}<button class="secondary-button" type="button" data-action="save-preset">${selectedPreset?'Обновить пресет':'Сохранить новый пресет'}</button><div id="preset-list"></div></form><h3>Интерфейс и доступ</h3><form id="preferences-form">${field('Язык',select('language',[['ru','Русский'],['en','English']],settings.language))}${field('Тема',select('theme',[['dark','Тёмная'],['light','Светлая'],['auto','Системная']],settings.theme))}${field('Стиль',select('style',[['current','Текущий · плавающая панель'],['legacy','Классический · плоская панель']],settings.style))}${field('Размеры',select('profile',[['auto','Автоматически'],['iphone11','iPhone 11'],['notch','iPhone 13 / 14 / 15 Pro'],['island','iPhone 16 / 17 Pro']],settings.profile))}${field('Формат 12 часов',checkbox('hour12',settings.hour12))}${field('Восстанавливать активный сценарий',checkbox('restoreForce',settings.restoreForce))}${field('Вернуться на вкладку',select('returnTab',[['stopwatch','Секундомер'],['world','Мировые часы'],['alarms','Будильники'],['timers','Таймеры']],settings.returnTab))}${field('Зона удержания над панелью',select('gestureZone',[['center','Центр'],['left','Слева'],['right','Справа']],settings.gestureZone))}${field('Время удержания',select('holdMs',[[2000,'2 секунды'],[2500,'2,5 секунды'],[3500,'3,5 секунды']],settings.holdMs))}${field('Новый PIN · пусто = без изменений',`<input name="newPin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" autocomplete="new-password">`,true)}${field('Удалить текущий PIN',checkbox('clearPin',false))}<p class="notice">После удержания отпустите палец и коснитесь пустой области вверху справа в течение 2,5 секунд. Восстановление: откройте приложение с #recover в конце адреса.</p><p class="error" role="alert"></p><button type="submit" class="primary">Сохранить интерфейс и закрыть</button></form><h3>Данные и приложение</h3><button class="secondary-button" data-action="export">Экспорт JSON</button><button class="secondary-button" data-action="import">Импорт JSON (заменяет пресеты)</button><input id="import-file" class="file-input" type="file" accept="application/json,.json"><button class="secondary-button" data-action="check-update">Проверить обновления</button><p id="data-status" role="status" class="notice">${escape(storage.error||'Данные хранятся только на этом устройстве. PIN не экспортируется.')}</p><p class="notice">Chronos 1.0 · независимый развлекательный реквизит. Не разработан Apple. Сигналы требуют открытого приложения; звук зависит от настроек iPhone.</p>`;
 $('#force-form').addEventListener('submit',e=>{e.preventDefault();try{draftConfig=configFromForm();force.arm(draftConfig);storage.set('lastConfig',draftConfig);persist();panel.close();chooseTab(settings.returnTab);}catch(err){errorIn($('#force-form'),err.message);}});
 $('#force-form [name=mode]').addEventListener('change',updateModeFields);
 $('#script-text').addEventListener('input',scriptChips);
 $('#preferences-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);const next=SettingsStorage.validate({language:f.get('language'),theme:f.get('theme'),style:f.get('style'),profile:f.get('profile'),hour12:f.has('hour12'),restoreForce:f.has('restoreForce'),returnTab:f.get('returnTab'),gestureZone:f.get('gestureZone'),holdMs:Number(f.get('holdMs'))});const pin=String(f.get('newPin')||'');if(pin&&!/^\d{4,8}$/.test(pin)){errorIn(e.target,'PIN должен содержать 4–8 цифр.');return;}try{if(pin&&!storage.set('pin',await makePIN(pin)))throw new Error(storage.error);if(!pin&&f.has('clearPin'))storage.remove('pin');if(!storage.set('settings',next))throw new Error(storage.error);settings=next;profiles.apply(settings);panel.close();chooseTab(settings.returnTab);}catch(err){errorIn(e.target,err.message);}});
 $('#import-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>1000000)throw new Error('Максимальный размер — 1 МБ.');const content=await f.text();showImportConfirm(content);}catch(err){$('#data-status').textContent=err.message;}});
 updateModeFields();scriptChips();renderPresets();if(!panel.open)panel.showModal();
}
function updateModeFields() {const mode=$('#force-form [name=mode]').value;$$('[data-modes]').forEach(el=>el.hidden=!el.dataset.modes.split(' ').includes(mode));}
function scriptChips() {try {$('#script-chips').innerHTML=parseScript($('#script-text').value).map((n,i)=>`<button type="button" data-action="remove-script-step" data-index="${i}" aria-label="Удалить шаг ${i+1}">${n===null?'R':String(n).padStart(2,'0')}</button>`).join('');}catch{$('#script-chips').textContent='Используйте R и числа 00–99.';}}
function renderPresets() {$('#preset-list').innerHTML=presets.items.map(p=>`<div class="preset"><button type="button" class="preset-name" data-action="load-preset" data-id="${escape(p.id)}">${escape(p.name)}</button><div class="preset-actions"><button type="button" data-action="load-preset" data-id="${escape(p.id)}">Изменить</button><button type="button" data-action="duplicate-preset" data-id="${escape(p.id)}">Копия</button><button type="button" class="danger" data-action="delete-preset" data-id="${escape(p.id)}">Удалить</button></div></div>`).join('');}
function showImportConfirm(content) {
 showEditor(`${sheetToolbar('Импорт настроек')}<p>Текущие пресеты и настройки интерфейса будут заменены. Сначала сохраните экспорт, если они нужны.</p><p class="error" role="alert"></p><button id="confirm-import" class="primary">Заменить и импортировать</button>`);
 $('#confirm-import').onclick=()=>{try{settings=presets.import(content);force.disable();persist();profiles.apply(settings);selectedPreset=null;editor.close();settingsPanel();render();}catch(err){errorIn(editor,err.message);}};
}
const ringQueue=[];let currentRing;
function ringNext() {
 if(ring.open||!ringQueue.length)return;currentRing=ringQueue.shift();const a=currentRing.alarm;
 $('#ring-content').innerHTML=`<p class="subtext">${t(a?'alarm':'timer')}</p><h2>${escape(currentRing.label||t(a?'alarm':'timer'))}</h2>${a?.snooze?`<button data-action="snooze-ring">${t('snooze')} · ${a.snoozeMinutes} ${t('minutes')}</button>`:''}<button data-action="dismiss-ring">${t('stop')}</button>`;
 ring.showModal();sound.play(a?.sound||'radar');
}
function dismissRing(snooze=false) {if(snooze&&currentRing?.alarm)alarms.snooze(currentRing.alarm);sound.stop();ring.close();currentRing=null;ringNext();}
ring.addEventListener('cancel',e=>{e.preventDefault();dismissRing();});
document.addEventListener('pointerdown',()=>sound.unlock(),{passive:true});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab) {chooseTab(b.dataset.tab);return;}
 if(b.dataset.face){setFace(b.dataset.face);return;}
 if(b.id==='start-stop'){if(watch.running)watch.stop();else watch.start();renderWatch();persist();return;}
 if(b.id==='lap-reset'){if(watch.running)watch.lap();else watch.reset();renderWatch();persist();return;}
 if(b.dataset.key!==undefined){const input=$('#quick-number');input.value=b.dataset.key==='⌫'?input.value.slice(0,-1):(input.value+b.dataset.key).slice(-2);return;}
 const action=b.dataset.action,id=b.dataset.id;
 try {
 switch(action) {
  case 'edit':editing=!editing;render();break;
  case 'add':if(tab==='world')cityEditor();else if(tab==='alarms')alarmEditor();break;
  case 'close-editor':editor.close();break;
  case 'choose-city': {const c=world.cities.find(c=>c.zone===b.dataset.zone&&c.en===b.dataset.name);if(c)world.add(c);editor.close();renderWorld();break;}
  case 'delete-city':world.remove(Number(b.dataset.index));renderWorld();break;
  case 'edit-alarm':alarmEditor(id);break;
  case 'toggle-alarm':alarms.toggle(id);renderAlarms();break;
  case 'delete-alarm':alarms.remove(id);renderAlarms();break;
  case 'delete-alarm-editor':alarms.remove(id);editor.close();renderAlarms();break;
  case 'clear-timer-input':$('#timer-form').reset();break;
  case 'toggle-timer':timers.toggle(id);renderTimers();break;
  case 'cancel-timer':timers.cancel(id);renderTimers();break;
  case 'recent-timer':timers.add(Number(b.dataset.duration));renderTimers();break;
  case 'close-settings':panel.close();break;
  case 'disable-force':force.disable();persist();panel.close();chooseTab(settings.returnTab);break;
  case 'restart-force':draftConfig=configFromForm();force.arm(draftConfig);persist();settingsPanel();break;
  case 'script-real':$('#script-text').value=[$('#script-text').value,'R'].filter(Boolean).join(', ');scriptChips();break;
  case 'script-number':$('#script-text').value=[$('#script-text').value,'00'].filter(Boolean).join(', ');scriptChips();break;
  case 'remove-script-step':{const seq=parseScript($('#script-text').value);seq.splice(Number(b.dataset.index),1);$('#script-text').value=seq.map(n=>n===null?'R':String(n).padStart(2,'0')).join(', ');scriptChips();break;}
  case 'save-preset':{draftConfig=configFromForm();presets.save($('#force-form [name=presetName]').value,draftConfig,selectedPreset||undefined);selectedPreset=null;$('#force-form [name=presetName]').value='';renderPresets();break;}
  case 'load-preset':{const p=presets.items.find(p=>p.id===id);if(!p)break;draftConfig=p.config;selectedPreset=p.id;settingsPanel();$('#force-form [name=presetName]').value=p.name;break;}
  case 'duplicate-preset':presets.duplicate(id);renderPresets();break;
  case 'delete-preset':presets.remove(id);if(selectedPreset===id)selectedPreset=null;renderPresets();break;
  case 'export':{const blob=new Blob([presets.export(settings)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='chronos-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);break;}
  case 'import':$('#import-file').click();break;
  case 'check-update':$('#data-status').textContent=await pwa.update(!watch.running&&!force.active&&!timers.items.some(t=>t.running)&&!alarms.items.some(a=>a.enabled));break;
  case 'dismiss-ring':dismissRing();break;
  case 'snooze-ring':dismissRing(true);break;
 }
 }catch(err){if(panel.open)errorIn($('#force-form'),err.message);else if(editor.open)errorIn(editor,err.message);}
});
new SecretGestureController($('#secret-zone'),$('#confirm-zone'),()=>settings,openSettings);
document.addEventListener('visibilitychange',()=>{if(document.hidden){watch.suspend();persist();}else{watch.resume();tick();render();}});
window.addEventListener('pagehide',persist);
let lastSave=0;
function tick() {
 for(const a of alarms.tick())ringQueue.push({alarm:a,label:a.label});
 const due=timers.tick();for(const timer of due){ringQueue.push({label:timer.label||t('timer')});timers.cancel(timer.id);}
 if(due.length&&tab==='timers')renderTimers();ringNext();
 if(tab==='world')paintWorld();if(tab==='timers')paintTimers();
 if(Date.now()-lastSave>3000){persist();lastSave=Date.now();}
}
setInterval(tick,250);
function animate(){if(tab==='stopwatch'&&!document.hidden)paintWatch();requestAnimationFrame(animate);}requestAnimationFrame(animate);
function recover() {
 if(location.hash!=='#recover')return;
 showEditor(`${sheetToolbar('Восстановление доступа')}<p>Сбросить PIN и секретный жест? Пресеты и обычные часы сохранятся.</p><button id="recover-access" class="primary">Сбросить доступ</button>`);
 $('#recover-access').onclick=()=>{storage.remove('pin');settings={...settings,gestureZone:'center',holdMs:2500};storage.set('settings',settings);profiles.apply(settings);force.disable();persist();history.replaceState(null,'',location.pathname+location.search);editor.close();settingsPanel();};
}
window.addEventListener('hashchange',recover);
chooseTab('stopwatch');tick();recover();
