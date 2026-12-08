const cities=[
 ['Москва','Moscow','Europe/Moscow'],['Санкт-Петербург','Saint Petersburg','Europe/Moscow'],['Лондон','London','Europe/London'],['Нью-Йорк','New York','America/New_York'],['Париж','Paris','Europe/Paris'],['Токио','Tokyo','Asia/Tokyo'],['Лос-Анджелес','Los Angeles','America/Los_Angeles'],['Дубай','Dubai','Asia/Dubai'],['Берлин','Berlin','Europe/Berlin'],['Рим','Rome','Europe/Rome'],['Пекин','Beijing','Asia/Shanghai'],['Сингапур','Singapore','Asia/Singapore'],['Сидней','Sydney','Australia/Sydney'],['Стамбул','Istanbul','Europe/Istanbul'],['Екатеринбург','Yekaterinburg','Asia/Yekaterinburg'],['Новосибирск','Novosibirsk','Asia/Novosibirsk'],['Владивосток','Vladivostok','Asia/Vladivostok'],['Калининград','Kaliningrad','Europe/Kaliningrad'],['Киев','Kyiv','Europe/Kyiv'],['Минск','Minsk','Europe/Minsk'],['Тбилиси','Tbilisi','Asia/Tbilisi'],['Ереван','Yerevan','Asia/Yerevan'],['Алматы','Almaty','Asia/Almaty'],['Дели','Delhi','Asia/Kolkata'],['Бангкок','Bangkok','Asia/Bangkok'],['Сеул','Seoul','Asia/Seoul'],['Гонконг','Hong Kong','Asia/Hong_Kong'],['Чикаго','Chicago','America/Chicago'],['Торонто','Toronto','America/Toronto'],['Ванкувер','Vancouver','America/Vancouver'],['Мехико','Mexico City','America/Mexico_City'],['Сан-Паулу','São Paulo','America/Sao_Paulo'],['Буэнос-Айрес','Buenos Aires','America/Argentina/Buenos_Aires'],['Окленд','Auckland','Pacific/Auckland'],['Гонолулу','Honolulu','Pacific/Honolulu'],['Каир','Cairo','Africa/Cairo'],['Йоханнесбург','Johannesburg','Africa/Johannesburg'],['Лиссабон','Lisbon','Europe/Lisbon'],['Мадрид','Madrid','Europe/Madrid'],['Хельсинки','Helsinki','Europe/Helsinki']
];
export class WorldClockEngine {
  constructor(storage) {
    this.storage=storage; this.cities=cities.map(([ru,en,zone])=>({ru,en,zone}));
    if (Intl.supportedValuesOf) for (const zone of Intl.supportedValuesOf('timeZone')) if(!this.cities.some(c=>c.zone===zone)) { const name=zone.split('/').pop().replaceAll('_',' '); this.cities.push({ru:name,en:name,zone}); }
    this.selected=storage.get('cities',[]); if(!Array.isArray(this.selected)) this.selected=[]; this.selected=this.selected.filter(c=>c && this.cities.some(x=>x.zone===c.zone&&x.en===c.en));
  }
  search(q) { q=q.toLocaleLowerCase();return this.cities.filter(c=>`${c.ru} ${c.en} ${c.zone}`.toLocaleLowerCase().includes(q)).slice(0,80); }
  add(city) { if(!this.selected.some(c=>c.en===city.en&&c.zone===city.zone)) this.selected.push(city); this.storage.set('cities',this.selected); }
  remove(i) { this.selected.splice(i,1); this.storage.set('cities',this.selected); }
  time(zone,locale='ru',hour12=false,date=new Date()) { return new Intl.DateTimeFormat(locale,{timeZone:zone,hour:'2-digit',minute:'2-digit',hour12}).format(date); }
  difference(zone,date=new Date()) {
    const offset=z=>{ const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:z,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date).map(p=>[p.type,p.value]));return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second); };
    return (offset(zone)-offset(Intl.DateTimeFormat().resolvedOptions().timeZone))/3600000;
  }
}
