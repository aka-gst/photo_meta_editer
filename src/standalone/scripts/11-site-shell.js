// «НА САЙТ» (п.29б) через общий модуль site-shell@v1.1.0 (встраивается сборкой как window.SiteShell).
// Счётчик (п.30, «Да, включай» Сергея 27.11): CSP пускает скрипт и отправку только на свой сайт ('self').
// Два события — «открыт экран» и «дата записана» — без имён, количества и любых данных файлов (тест приватности сторожит).
// События: «photodata:screen» — открыт рабочий экран; «photodata:data-zapisana» — дата реально записана
// (скачаны новые файлы или обновлены оригиналы). Про файлы и человека в событие ничего не уходит.
(function(){
  const S=window.SiteShell;if(!S)return;
  const pulse=S.createPulse({game:'photodata'});
  // Очередь: /pulse/script.js грузится с defer, а этот скрипт встроен и идёт раньше — без очереди событие
  // открытия терялось на бою (нашёл сайт 27.11). Копим до появления umami, шлём по load и по загрузке скрипта счётчика;
  // нет счётчика — молча глохнем (п.30), кадр не роняем.
  const q=[],ready=()=>!!(window.umami&&typeof window.umami.track==='function');
  const send=fn=>{if(ready()){try{fn()}catch{}}else if(q.length<20)q.push(fn)};
  const flush=()=>{if(!ready())return false;while(q.length){try{q.shift()()}catch{}}return true};
  document.querySelector('script[src="/pulse/script.js"]')?.addEventListener('load',flush);
  addEventListener('load',()=>{if(flush())return;let n=0;const t=setInterval(()=>{if(flush()||++n>40)clearInterval(t)},250)});
  send(()=>pulse.screen('rabota'));
  const home=document.querySelector('.home-link');
  // «партия» — загруженные файлы: уход их теряет, поэтому сперва вопрос
  if(home)S.attachExit(home,{started:()=>P.length>0,pulse});
  const notice=document.getElementById('notice');
  if(notice)new MutationObserver(()=>{
    if(!notice.classList.contains('save-result'))return;
    const head=notice.querySelector('strong')?.textContent||'';
    if(/^(Подготовлено|Оригиналы обновлены)/.test(head))send(()=>pulse.track('data-zapisana'));
  }).observe(notice,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});
})();
