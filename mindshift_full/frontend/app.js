// MindShift — frontend behavior (same logic extended to optionally call backend if configured)
(function(){
  const $ = (sel) => document.querySelector(sel);

  const form = $('#checkin-form');
  const routineCard = $('#routine-card');
  const routineTitle = $('#routine-title');
  const routineDesc = $('#routine-desc');
  const noRoutine = $('#no-routine');
  const startBtn = $('#start-routine');
  const saveDiaryBtn = $('#save-diary');
  const diaryList = $('#diary-list');
  const exportDiaryBtn = $('#export-diary');
  const clearDiaryBtn = $('#clear-diary');

  const crisisBtn = $('#crisis-btn');
  const crisisModal = $('#crisis-modal');
  const closeCrisis = $('#close-crisis');
  const startBreath = $('#start-breath');
  const breathVisual = $('#breath-visual');

  const playerModal = $('#player-modal');
  const playerTitle = $('#player-title');
  const playerText = $('#player-text');
  const playerTimer = $('#player-timer');
  const playerPause = $('#player-pause');
  const playerStop = $('#player-stop');

  function generateRoutine({feeling, energy, stress, situation}) {
    energy = Number(energy); stress = Number(stress);
    if (feeling === 'ansioso' || stress >= 7) {
      return { id: 'grounding-1', title: 'Grounding Rápido', desc: '3 minutos — Respiração 4-4-6, grounding e afirmações.' };
    }
    if (feeling === 'tenso' || energy <= 3) {
      return { id: 'stretch-1', title: 'Alongamento e Respire', desc: '4 minutos — Alongamentos rápidos e respiração consciente.' };
    }
    if (feeling === 'triste' || feeling === 'desmotivado') {
      return { id: 'mood-1', title: 'Micro-boost de Humor', desc: '5 minutos — Gratidão breve e ação pequena que traz sentido.' };
    }
    return { id: 'focus-1', title: 'Foco & Energia', desc: '3 minutos — Mini-Pomodoro e respiração.' };
  }

  function saveToStorage(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
  function loadFromStorage(key, fallback){ const raw = localStorage.getItem(key); if(!raw) return fallback; try{return JSON.parse(raw);}catch(e){return fallback;} }

  let diary = loadFromStorage('mindshift_diary', []);
  function renderDiary(){ diaryList.innerHTML=''; if(!diary.length){ diaryList.innerHTML = '<p style="color:var(--muted)">Nenhuma entrada ainda. Salve rotinas no diário.</p>'; return; } diary.slice().reverse().forEach((entry)=>{ const el=document.createElement('div'); el.className='card'; el.style.marginBottom='8px'; el.innerHTML = `<strong>${new Date(entry.ts).toLocaleString()}</strong><p style="margin:6px 0">${entry.title}</p><small style="color:var(--muted)">${entry.meta}</small>`; diaryList.appendChild(el); }); }

  form.addEventListener('submit', (e)=>{ e.preventDefault(); const data = { feeling: $('#feeling').value, energy: $('#energy').value, stress: $('#stress').value, situation: $('#situation').value, ts: Date.now() }; const routine = generateRoutine(data); routineTitle.textContent = routine.title; routineDesc.textContent = routine.desc; routineCard.classList.remove('hidden'); noRoutine.style.display='none'; window.currentRoutine = { ...routine, meta: JSON.stringify(data)}; const log = loadFromStorage('mindshift_logs', []); log.push(data); saveToStorage('mindshift_logs', log); // optional: post to backend if API_URL configured
    if (window.MINDSHIFT_API) {
      fetch(window.MINDSHIFT_API + '/logs', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data) }).catch(()=>{});
    }
  });

  let timerInterval = null; let remaining = 0; let isPaused = false;
  startBtn.addEventListener('click', ()=>{ const r = window.currentRoutine; if(!r) return alert('Faça um check-in primeiro.'); playerTitle.textContent = r.title; playerText.textContent = r.desc; remaining = r.id.includes('mood') ? 300 : (r.id.includes('stretch')?240:(r.id.includes('grounding')?180:180)); updateTimerDisplay(); playerModal.classList.remove('hidden'); isPaused=false; playerPause.textContent='Pausar'; timerInterval=setInterval(()=>{ if(isPaused) return; remaining--; updateTimerDisplay(); if(remaining<=0){ clearInterval(timerInterval); timerInterval=null; alert('Rotina concluída. Ótimo trabalho!'); playerModal.classList.add('hidden'); } },1000); });

  function updateTimerDisplay(){ const mm = String(Math.floor(remaining/60)).padStart(2,'0'); const ss = String(remaining%60).padStart(2,'0'); playerTimer.textContent = `${mm}:${ss}`; }
  playerPause.addEventListener('click', ()=>{ isPaused=!isPaused; playerPause.textContent = isPaused ? 'Retomar' : 'Pausar'; });
  playerStop.addEventListener('click', ()=>{ if(timerInterval) clearInterval(timerInterval); timerInterval=null; playerModal.classList.add('hidden'); });

  saveDiaryBtn.addEventListener('click', ()=>{ const r = window.currentRoutine; if(!r) return alert('Nenhuma rotina ativa para salvar.'); const entry = { id: r.id, title: r.title, desc: r.desc, meta: r.meta, ts: Date.now() }; diary.push(entry); saveToStorage('mindshift_diary', diary); renderDiary(); alert('Entrada salva no diário.'); if(window.MINDSHIFT_API){ fetch(window.MINDSHIFT_API + '/diary', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(entry)}).catch(()=>{}); } });

  exportDiaryBtn.addEventListener('click', ()=>{ const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(diary, null, 2)); const dl = document.createElement('a'); dl.setAttribute('href', dataStr); dl.setAttribute('download', 'mindshift_diary.json'); document.body.appendChild(dl); dl.click(); dl.remove(); });
  clearDiaryBtn.addEventListener('click', ()=>{ if(!confirm('Apagar todas as entradas do diário?')) return; diary = []; saveToStorage('mindshift_diary', diary); renderDiary(); if(window.MINDSHIFT_API){ fetch(window.MINDSHIFT_API + '/diary/clear', {method:'POST'}).catch(()=>{}); } });

  crisisBtn.addEventListener('click', ()=> crisisModal.classList.remove('hidden'));
  closeCrisis.addEventListener('click', ()=> crisisModal.classList.add('hidden'));

  let breathTimer = null;
  startBreath.addEventListener('click', ()=>{ let t=60; breathVisual.textContent='🔵'; startBreath.disabled=true; breathTimer=setInterval(()=>{ t--; if(t%14<4) breathVisual.textContent='🔵'; else if(t%14<8) breathVisual.textContent='⚪️'; else breathVisual.textContent='🔵'; if(t<=0){ clearInterval(breathTimer); breathTimer=null; startBreath.disabled=false; alert('Respiração concluída — respire devagar e volte quando precisar.'); crisisModal.classList.add('hidden'); } },1000); });

  renderDiary();
  document.addEventListener('keydown',(e)=>{ if(e.key==='Escape'){ crisisModal.classList.add('hidden'); playerModal.classList.add('hidden'); } });

  const seen = loadFromStorage('mindshift_seen', false);
  if(!seen){ setTimeout(()=>{ alert('Bem-vindo ao MindShift — faça um check-in rápido para criar sua primeira micro-rotina.'); saveToStorage('mindshift_seen', true); },600); }

})();
