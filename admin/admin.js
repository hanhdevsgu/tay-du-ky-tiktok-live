'use strict';
const actions = [
  [1,'Hộ Tống: +Đồ Đệ',0],[2,'Hộ Tống: Hỏa Tiễn',100],[3,'Cản Đường: Thiên Binh',100],[4,'Hộ Tống: Chiến Xa',300],
  [5,'Cản Đường: Yêu Xe',300],[6,'Hộ Tống: Đại Pháo',1000],[7,'Cản Đường: Thiết Giáp',1000],[8,'Cản Đường: Đẩy Lùi',0],
  [9,'Helper: Jab',0],[10,'Helper: + Win',0],[11,'Enemy: - Win',0],[12,'Enemy: Pig',0],[13,'Enemy: B52',0],
  [14,'Enemy: Meteor',2000],[15,'Helper: Tornado',2000],[16,'Enemy: Sơn Tinh',5000],[17,'Helper: Thủy Tinh',5000],
  [21,'Enemy: Dương Tiễn',8000],[22,'Helper: Tôn Ngộ Không',8000],
  [23,'Enemy: Phật Tổ',8000],[24,'Helper: Ngưu Ma Vương',8000],
  [25,'Enemy: Đông Hải Long Vương',8000],[26,'Helper: Na Tra',8000],
  [27,'Enemy: Thanh Long',2000],[28,'Helper: Chu Tước',2000],
];
const gifts = window.GIFT_CATALOG || [];
const giftById = new Map(gifts.map(g => [g[0], g]));
const socialNames = {like:['♥','Like','heart'],likeTarget:['◎','Mốc like','gold'],follow:['✦','Follow',''],share:['↗','Share',''],join:['◉','Vào live','']};
const makeRule = (number=0) => ({action:0,amount:1,number,units:0});
const defaults = () => ({version:1,enabled:true,wins:{current:0,target:0},social:{like:makeRule(30),likeTarget:makeRule(),follow:makeRule(),share:makeRule(),join:makeRule()},gifts:actions.filter(a=>a[0]!==1).map(([actionId,,units])=>({giftId:'',actionId,number:1,units}))});
let config=defaults(), state=null, saveTimer, saveChain=Promise.resolve(), toastTimer;
const $ = s => document.querySelector(s);
const safe = x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const positive = (value, fallback=0, max=1000000) => { const n=Number(value); return Number.isFinite(n) ? Math.max(0,Math.min(max,Math.floor(n))) : fallback; };
function options(selected, allowNone=true) { return `${allowNone?'<option value="0">Không chọn</option>':''}${actions.map(([id,name])=>`<option value="${id}" ${id===Number(selected)?'selected':''}>${safe(name)}</option>`).join('')}`; }
function notify(message){const el=$('#toast'); el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3000)}
function scheduleSave(){
  $('#saved').textContent='Đang lưu…'; clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{saveTimer=null;const snapshot=JSON.parse(JSON.stringify(config));saveChain=saveChain.catch(()=>{}).then(()=>window.zombieBridge.saveConfig(snapshot)).then(()=>{$('#saved').textContent='✓ Đã lưu cho phòng'}).catch(()=>{$('#saved').textContent='Không lưu được';notify('Không thể lưu cấu hình')});},300);
}
function canTest(){return Boolean(state?.gameState==='play'&&state?.loggedIn&&!state?.blocked)}
function updateState(next){
  state=next; const el=$('#connection');
  if (!saveTimer && document.activeElement !== $('#current') && Number.isFinite(next.wins)) {
    config.wins.current = positive(next.wins);
    $('#current').value = config.wins.current;
  }
  const connected=next.status==='connected'; el.classList.toggle('online',connected);
  el.innerHTML=`<i></i> ${connected?'Đã kết nối':'Chưa kết nối LIVE'}`;
  document.querySelectorAll('.test-btn').forEach(b=>{b.disabled=!canTest();b.title=canTest()?'Thử hành động':'Bắt đầu ván trước khi thử';});
}
function renderSocial(){
  $('#social-rows').innerHTML=Object.entries(socialNames).map(([key,[icon,name,color]])=>{const r=config.social[key];const condition=key==='like'||key==='likeTarget'?`<input type="number" min="${key==='like'?1:0}" max="1000000" value="${positive(r.number)}" data-social="${key}" data-field="number" aria-label="Điều kiện ${safe(name)}">`:'<span class="muted">—</span>';return `<tr><td><span class="event"><span class="event-icon ${color}">${icon}</span>${name}</span></td><td>${condition}</td><td><select data-social="${key}" data-field="action" aria-label="Hành động ${safe(name)}">${options(r.action)}</select></td><td><input type="number" min="1" max="100" value="${positive(r.amount,1,100)||1}" data-social="${key}" data-field="amount" aria-label="Số lượng ${safe(name)}"></td><td><input type="number" min="0" max="1000000" value="${positive(r.units)}" data-social="${key}" data-field="units" aria-label="Units ${safe(name)}"></td><td><button class="icon-btn social-test-btn" data-social-test="${key}" aria-label="Thử hành động ${safe(name)}" title="Chạy thử hành động ${safe(name)}" ${Number(r.action)>0?'':'disabled'}>▶</button></td></tr>`}).join('');
}
const giftIcon = src => `<img src="${safe(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
function giftLabel(id){
 const gift=giftById.get(String(id));
 if(gift)return `${giftIcon(gift[3])}<span>${safe(gift[1])}<small>${gift[2]} xu</small></span>`;
 return `<span>${id?`Mã quà ${safe(id)}`:'— Chọn quà —'}</span>`;
}
let pickingRow=null;
function renderGiftOptions(){
 const q=$('#gift-query').value.trim().toLocaleLowerCase();
 const matches=gifts.filter(([id,name,coins])=>!q||name.toLocaleLowerCase().includes(q)||id===q||String(coins)===q);
 const option=(id,html)=>`<button type="button" class="gift-option" data-pick="${safe(id)}" aria-pressed="${id===pickingRow?.giftId}">${html}</button>`;
 // Quà mới chưa có trong danh sách: vẫn dùng được bằng mã số.
 const custom=/^\d{1,20}$/.test(q)&&!giftById.has(q)?option(q,`<span>Dùng mã quà ${q}</span>`):'';
 $('#gift-options').innerHTML=(q?'':option('','<span>— Chưa chọn quà —</span>'))+custom+matches.map(g=>option(g[0],giftLabel(g[0]))).join('')+(q&&!matches.length&&!custom?'<p class="hint">Không tìm thấy quà.</p>':'');
}
function openGiftPicker(row){pickingRow=row;$('#gift-query').value='';renderGiftOptions();$('#gift-dialog').showModal();$('#gift-options').scrollTop=0}
function renderGifts(){
 const q=$('#search').value.trim().toLocaleLowerCase();
 $('#gift-count').textContent=`${config.gifts.length} HÀNH ĐỘNG`;
 $('#gift-rows').innerHTML=config.gifts.map((g,i)=>({g,i})).filter(({g})=>!q||`${g.giftId} ${giftById.get(String(g.giftId))?.[1]||''} ${actions.find(a=>a[0]===Number(g.actionId))?.[1]||''}`.toLocaleLowerCase().includes(q)).map(({g,i})=>`<tr><td><button class="icon-btn test-btn" data-test="${i}" title="Thử hành động" ${canTest()?'':'disabled'}>▶</button></td><td><button type="button" class="gift-current" data-choose="${i}" aria-label="Chọn quà ${i+1}">${giftLabel(g.giftId)}</button></td><td><select data-gift="${i}" data-field="actionId" aria-label="Hành động quà ${i+1}">${options(g.actionId,false)}</select></td><td><input type="number" min="1" max="100" value="${positive(g.number,1,100)||1}" data-gift="${i}" data-field="number" aria-label="Số lượng quà ${i+1}"></td><td><input type="number" min="0" max="1000000" value="${positive(g.units)}" data-gift="${i}" data-field="units" aria-label="Units quà ${i+1}"></td><td><button class="remove" data-remove="${i}" aria-label="Xóa hành động">×</button></td></tr>`).join('');
}
function render(){ $('#enabled').checked=!!config.enabled;$('#mode-label').textContent=config.enabled?'Đang bật':'Đang tắt';$('#current').value=positive(config.wins.current);$('#target').value=positive(config.wins.target);renderSocial();renderGifts(); }
function normalize(data){
 const base=defaults();if(!data||typeof data!=='object')return base;
 base.enabled=!!data.enabled;base.wins={...base.wins,...data.wins};
 for(const key of Object.keys(base.social))if(data.social?.[key])base.social[key]={...base.social[key],...data.social[key]};
 if(Array.isArray(data.gifts))base.gifts=data.gifts.slice(0,100).filter(x=>x&&typeof x==='object').map(x=>({giftId:String(x.giftId??'').replace(/\D/g,'').slice(0,20),actionId:actions.some(a=>a[0]===Number(x.actionId))?Number(x.actionId):2,number:positive(x.number,1,100)||1,units:positive(x.units)}));
 return base;
}
$('#enabled').addEventListener('change',e=>{config.enabled=e.target.checked;$('#mode-label').textContent=config.enabled?'Đang bật':'Đang tắt';scheduleSave()});
for(const [id,key] of [['current','current'],['target','target']])$('#'+id).addEventListener('input',e=>{config.wins[key]=positive(e.target.value);scheduleSave()});
$('#social-rows').addEventListener('input',e=>{const {social,field}=e.target.dataset;if(!social||!field)return;config.social[social][field]=positive(e.target.value,0,field==='amount'?100:1000000);if(field==='amount')config.social[social][field]||=1;if(field==='action'){const button=$(`#social-rows [data-social-test="${social}"]`);if(button)button.disabled=!config.social[social].action}scheduleSave()});
$('#social-rows').addEventListener('click',async e=>{const button=e.target.closest('[data-social-test]');if(!button)return;const rule=config.social[button.dataset.socialTest];if(!rule||!rule.action)return;if(!canTest()){notify('Hãy bắt đầu ván trước khi thử');return}try{await window.zombieBridge.sendAction({actionId:Number(rule.action),number:positive(rule.amount,1,100)||1,units:positive(rule.units)});notify('Đã gửi hành động vào game')}catch(err){notify(err.message||'Không gửi được hành động')}});
$('#gift-rows').addEventListener('input',e=>{const {gift,field}=e.target.dataset;if(gift===undefined||!field||!config.gifts[gift])return;const row=config.gifts[gift];row[field]=positive(e.target.value,0,field==='number'?100:1000000);if(field==='number')row[field]||=1;if(field==='actionId'){row.units=actions.find(a=>a[0]===row.actionId)?.[2]||0;renderGifts()}scheduleSave()});
$('#gift-rows').addEventListener('click',async e=>{const choose=e.target.closest('[data-choose]');if(choose){openGiftPicker(config.gifts[Number(choose.dataset.choose)]);return}const remove=e.target.closest('[data-remove]'),test=e.target.closest('[data-test]');if(remove){config.gifts.splice(Number(remove.dataset.remove),1);renderGifts();scheduleSave()}if(test&&canTest()){const g=config.gifts[Number(test.dataset.test)];try{await window.zombieBridge.sendAction({actionId:Number(g.actionId),number:positive(g.number,1,100)||1,units:positive(g.units)});notify('Đã gửi hành động vào game')}catch(err){notify(err.message||'Không gửi được hành động')}}});
$('#add-gift').addEventListener('click',()=>{if(config.gifts.length>=100){notify('Tối đa 100 hành động');return}config.gifts.push({giftId:'',actionId:2,number:1,units:100});$('#search').value='';renderGifts();scheduleSave()});
$('#search').addEventListener('input',renderGifts);
$('#gift-query').addEventListener('input',renderGiftOptions);
$('#gift-close').addEventListener('click',()=>$('#gift-dialog').close());
$('#gift-options').addEventListener('click',e=>{const option=e.target.closest('[data-pick]');if(!option||!pickingRow)return;pickingRow.giftId=option.dataset.pick;$('#gift-dialog').close();renderGifts();scheduleSave()});
(async()=>{if(!window.zombieBridge){$('#connection').innerHTML='<i></i> Mở từ LiveGameTool';render();return}try{config=normalize(await window.zombieBridge.loadConfig())}catch{}render();window.zombieBridge.onState(updateState)})();
