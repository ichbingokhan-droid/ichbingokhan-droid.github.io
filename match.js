'use strict'
const $=id=>document.getElementById(id),languages=Object.keys(words)
const leagueText=['Dünya ilk 10 · Haftalık oyun puanları her gün güncellenir.','Global top 10 · Weekly game scores updated daily.','Top 10 mundial · Puntos semanales actualizados a diario.','Top 10 mundial · Pontos da semana atualizados diariamente.','Top 10 mondial · Scores hebdomadaires actualisés chaque jour.','10 besar dunia · Skor mingguan diperbarui setiap hari.','世界トップ10 · 週間スコアを毎日更新','세계 상위 10위 · 주간 점수는 매일 갱신됩니다.','أفضل 10 عالميًا · يتم تحديث النقاط الأسبوعية يوميًا.']
const unavailable=['Sıralamaya şu an ulaşılamıyor.','Scores unavailable.','Clasificación no disponible.','Placar indisponível.','Classement indisponible.','Skor tidak tersedia.','現在取得できません。','순위를 불러올 수 없습니다.','الترتيب غير متاح حاليًا.']
const read=k=>{try{return localStorage.getItem('mw27.'+k)}catch{}},write=(k,v)=>{try{localStorage.setItem('mw27.'+k,v)}catch{}}
let lang=[read('lang'),...(navigator.languages||[navigator.language]).map(l=>l.split('-')[0]),'en'].find(l=>languages.includes(l)),t,league,failed=false
let tiles=[],tray=[],bonus=false,ready=false,started=0,finish='',score=0,turn=0
const day=()=>Math.floor((Date.now()+10800000)/86400000),week=()=>Math.floor((day()+3)/7)
const sfx=new Audio('img/stone.wav')
const board=$('board'),sounds=$('audio')
const icons=['🐞','🐸','🐷','🐥','🌸','⭐','🌼','🦋','⚽','🐤','🐟','🐱','❤️','🟢','🔵','🟣']
function tile(id,button){
 const el=document.createElement(button?'button':'i')
 el.className='tile'
 const face=document.createElement('b')
 face.style.backgroundPosition=(id%4)*100/3+'% '+Math.floor(id/4)*100/3+'%'
 el.append(face)
 if(button)el.setAttribute('aria-label',t[20]+' '+(id+1)+' '+icons[id])
 return el
}
function podium(){
 $('leagueInfo').textContent=leagueText[languages.indexOf(lang)]
 $('stamp').textContent=failed?unavailable[languages.indexOf(lang)]:league?new Date(league.time).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Istanbul'})+' · UTC+3':'…'
 $('podium').replaceChildren();$('top').replaceChildren()
 if(!league)return
 for(let i=0;i<Math.max(3,league.scores.length);i++){
 const points=league.scores[i]?.toLocaleString(lang)??'—'
 if(i<3){
 const item=document.createElement('article')
 if(i===0&&league.scores.length){let img=new Image();img.src='img/hug.webp';img.alt='Piko';item.append(img)}
 const medal=document.createElement('strong');medal.textContent=['🥇','🥈','🥉'][i]
 const base=document.createElement('b');base.textContent=points
 const text=document.createElement('span');text.textContent='#'+(i+1)+' · '+t[22]
 base.append(text);item.append(medal,base);$('podium').append(item)
 }else{const li=document.createElement('li'),v=document.createElement('strong');v.textContent=points;li.append('#'+(i+1),v);$('top').append(li)}
 }
}
async function loadLeague(){
 try{const r=await fetch('https://matchy-world-v12.ichbingokhan.workers.dev/weekly.json',{credentials:'omit',signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error()
 const d=await r.json()
 if(!Array.isArray(d.scores)||d.scores.length>10||!d.scores.every(n=>Number.isSafeInteger(n)&&n>0)||Math.floor((d.time+10800000)/86400000)!==day())throw Error()
 league=d;failed=false
 }catch{failed=true;league=null}
 podium()
}
function historyList(add){
 let a=[]
 try{a=JSON.parse(read('week'+week())||'[]').filter(x=>Number.isFinite(x.p))}catch{}
 if(add){a.push({p:score,b:bonus});a.sort((x,y)=>y.p-x.p);a=a.slice(0,3);write('week'+week(),JSON.stringify(a))}
 $('ranks').replaceChildren()
 a.forEach((x,i)=>{const li=document.createElement('li'),v=document.createElement('strong');v.textContent=x.p.toLocaleString(lang);li.append(['🥇','🥈','🥉'][i]+' '+t[x.b?10:9],v);$('ranks').append(li)})
}
function render(){
 board.replaceChildren();$('tray').replaceChildren()
 $('daily').setAttribute('aria-pressed',String(!bonus));$('gift').setAttribute('aria-pressed',String(bonus))
 $('stage').textContent=t[bonus?10:9];$('count').textContent=(6-((tiles.length+tray.length)/3))+'/6'
 tiles.forEach(o=>{
 const el=tile(o.id,true)
 el.style.left=(o.x*25+.3)+'%';el.style.top=(o.y*25+.3)+'%';el.style.zIndex=String(o.z+1)
 el.disabled=!!finish||tiles.some(h=>h.z>o.z&&Math.abs(h.x-o.x)<1&&Math.abs(h.y-o.y)<1)
 el.onclick=()=>take(o)
 board.append(el)
 })
 for(let i=0;i<7;i++)$('tray').append(i<tray.length?tile(tray[i],false):document.createElement('i'))
 $('status').textContent=finish==='win'?t[18]+' ⭐ '+score:finish?t[19]:tray.length+' / 7'
 $('again').hidden=!finish
}
function start(isBonus){
 bonus=isBonus;finish='';tray=[];started=score=0;tiles=[];turn=day()
 let seed=turn*31+Number(bonus)
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
 const pool=[0,1,2,3,4,5,6,7,8,9,10,11]
 const ids=Array.from({length:6},()=>pool.splice(rand(pool.length),1)[0])
 const todo=Array.from({length:16},(_,i)=>({x:i%4,y:i>>2,z:0}))
 todo.push({x:.5,y:bonus?.5:1.5,z:1},{x:2.5,y:1.5,z:1})
 if(bonus){todo[16].x=1.5;todo[17]={x:2,y:1,z:2}}
 // Each group of three is assigned in an actual legal removal order.
 for(let i=0;i<18;i++){
 const legal=todo.filter(o=>!todo.some(h=>h.z>o.z&&Math.abs(h.x-o.x)<1&&Math.abs(h.y-o.y)<1))
 const o=legal[rand(legal.length)]
 todo.splice(todo.indexOf(o),1);o.id=ids[Math.floor(i/3)];tiles.push(o)
 }
 render()
}
function take(o){
 if(finish||!tiles.includes(o)||tiles.some(h=>h.z>o.z&&Math.abs(h.x-o.x)<1&&Math.abs(h.y-o.y)<1))return
 if(!started)started=performance.now()
 if(sounds.getAttribute('aria-pressed')==='true'){sfx.currentTime=0;sfx.play().catch(()=>{})}
 tiles.splice(tiles.indexOf(o),1);tray.push(o.id);tray.sort((a,b)=>a-b)
 if(tray.filter(x=>x===o.id).length===3)tray=tray.filter(x=>x!==o.id)
 if(!tiles.length){finish='win';score=600+Math.max(0,1200-Math.floor((performance.now()-started)/50));historyList(true)}
 else if(tray.length>=7)finish='lose'
 render()
}
const downloads=['Şimdi indir','Download now','Descargar ahora','Baixe agora','Télécharger','Unduh sekarang','今すぐダウンロード','지금 다운로드','حمّل الآن']
const betaText={"tr":"Android erken erişim|Play Store hesabınla gruba katıl. Grup üyeliği otomatik. Test açıldığında aynı hesapla katılıp oyunu indir. Bağlantı açılmazsa Google Play incelemesi sürüyor olabilir.|Gruba katıl|Teste katıl|Google Play’den indir|Beklerken günlük bulmacayı oyna","en":"Android early access|Join the group with your Play Store account. Membership is automatic. Once the test opens, opt in and install with the same account. If unavailable, Google Play review may still be in progress.|Join group|Join test|Download on Google Play|Play the daily puzzle while you wait","es":"Acceso anticipado en Android|Únete al grupo con tu cuenta de Google Play. La admisión es automática. Cuando se abra la prueba, participa y descarga el juego con la misma cuenta. Google Play podría seguir revisando la versión.|Unirse al grupo|Unirse a la prueba|Descargar en Google Play|Juega al reto diario mientras esperas","pt":"Acesso antecipado no Android|Entre no grupo com sua conta do Google Play. A entrada é automática. Quando o teste abrir, participe e baixe com a mesma conta. A análise do Google Play pode estar em andamento.|Entrar no grupo|Entrar no teste|Baixar no Google Play|Jogue o desafio diário enquanto espera","fr":"Accès anticipé sur Android|Rejoignez automatiquement le groupe avec votre compte Google Play. Dès l’ouverture du test, inscrivez-vous et téléchargez le jeu avec ce compte. Google Play peut encore examiner la version.|Rejoindre le groupe|Rejoindre le test|Télécharger sur Google Play|Jouer au défi du jour en attendant","id":"Akses awal Android|Gabung otomatis ke grup dengan akun Google Play. Saat tes dibuka, ikut dan unduh dengan akun yang sama. Jika belum tersedia, peninjauan Google Play mungkin masih berlangsung.|Gabung grup|Ikuti uji coba|Unduh di Google Play|Mainkan teka-teki harian sambil menunggu","ja":"Android 早期アクセス|Google Play アカウントでグループに参加できます。承認は自動です。テスト開始後、同じアカウントで参加しダウンロードしてください。利用できない場合は審査中の可能性があります。|グループに参加|テストに参加|Google Play で入手|待っている間に今日のパズルで遊ぶ","ko":"Android 사전 체험|Google Play 계정으로 그룹에 가입하면 자동으로 승인됩니다. 테스트가 열리면 같은 계정으로 참여하고 설치하세요. 아직 열리지 않았다면 Google Play 심사 중일 수 있습니다.|그룹 가입|테스트 참여|Google Play에서 다운로드|기다리는 동안 오늘의 퍼즐 즐기기","ar":"الوصول المبكر على Android|انضم تلقائيًا إلى المجموعة بحساب Google Play. عند فتح الاختبار، اشترك ونزّل اللعبة بالحساب نفسه. إذا تعذر الوصول فقد تكون المراجعة مستمرة.|انضم للمجموعة|انضم للاختبار|التنزيل من Google Play|العب لغز اليوم أثناء الانتظار"};
function choose35(n,play){
 const v=document.querySelector('video'),file='video/'+(n===23?lang+'V':'reel'+n)
 v.pause();v.poster=file+'.jpg';v.src=file+'.mp4'
 document.querySelectorAll('[data-n]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===n))
 document.querySelector('[data-t="14"]').textContent=n===23?t[14]:n===1?'Üç arabayı gördün mü?':'Hata hangi hamlede?'
 document.querySelector('[data-t="15"]').textContent=n===23?t[15]:n===1?'İlk bölümde üç kırmızı arabayı bul. Sonra sıra yeşil elmalarda.':'87. bölümde hazne hızla doluyor. Sen hangi taşı seçerdin?'
 if(play)v.play().catch(()=>{})
}
document.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>choose35(+b.dataset.n,true))
function localize(){
 const betaLabels=(betaText[lang]||betaText.en).split("|");document.querySelectorAll("[data-beta]").forEach(el=>el.textContent=betaLabels[+el.dataset.beta]);
 const i=languages.indexOf(lang)
 t=words[lang].split('|').slice(1)
 document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr'
 $('locale').value=lang;document.title=lang==='tr'?"Matchy World | Ücretsiz üçlü taş eşleştirme oyunu":'Matchy World • '+t[4]
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t[+e.dataset.t])
 document.querySelectorAll('[data-dl]').forEach(el=>el.textContent=downloads[i])
 const badges=$('stores').cloneNode(true);badges.removeAttribute('id');$('badges').replaceChildren(badges)
 $('guide').hidden=$('picks').hidden=lang!=='tr'
 choose35(lang==='tr'?1:23,false)
 $('restart').ariaLabel=t[13];$('code').setCustomValidity('');historyList(false);podium();if(tiles.length||finish)render()
}
for(const k of languages)$('locale').add(new Option(words[k].split('|')[0],k))
$('locale').onchange=e=>{lang=e.target.value;write('lang',lang);localize()}
$('restart').onclick=$('again').onclick=()=>start(bonus)
sounds.onclick=()=>{const on=sounds.getAttribute('aria-pressed')!=='true';sounds.textContent=on?'🔊':'🔇';sounds.setAttribute('aria-pressed',String(on))}
$('daily').onclick=()=>{document.querySelector('.gift').hidden=true;start(false)}
$('gift').onclick=()=>{if(ready)return start(true);document.querySelector('.gift').hidden=false;$('code').focus()}
$('code').oninput=()=>$('code').setCustomValidity('')
$('claim').onsubmit=e=>{e.preventDefault();if($('code').value.trim().toUpperCase()!=='PIKO'){$('code').setCustomValidity(t[21]);$('code').reportValidity();return}ready=true;document.querySelector('.gift').hidden=true;start(true)}
localize();start(false);loadLeague()
let last=day()
function midnight(){if(last!==day()){last=day();historyList(false);loadLeague();if(!started)start(bonus)}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)midnight()})
function watch(){setTimeout(()=>{midnight();watch()},(day()+1)*86400000-10800000-Date.now()+1100)}
watch()
