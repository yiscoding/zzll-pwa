/* ================= 政治理论考前200题 —— 刷题系统 ================= */
(function () {
  'use strict';

  const LETTERS = ['A', 'B', 'C', 'D'];
  const STORAGE_KEY = 'zz200_records_v2';
  const PROGRESS_KEY = 'zz200_progress_v2';
  const SETTING_KEY = 'zz200_settings_v2';
  const FAVORITE_KEY = 'zz200_favorites_v2';

  const state = {
    view: 'home',        // home | quiz | result | history | favorite | review
    mode: 'order',       // order | random
    practiceType: 'exam',// exam 考试 | recite 背题
    count: 10,
    questions: [],
    answers: {},
    current: 0,
    startTime: null,
    elapsed: 0,
    timerId: null,
    submitted: false,
    lastRecord: null,
  };

  const $ = (sel) => document.querySelector(sel);
  const page = $('#page');
  const topbarTitle = $('#topbarTitle');
  const bottombar = $('#bottombar');
  const btnBack = $('#btnBack');
  const btnMenu = $('#btnMenu');
  const btnSubmit = $('#btnSubmit');
  const btnCard = $('#btnCard');
  const cardMask = $('#cardMask');
  const confirmMask = $('#confirmMask');
  const toastEl = $('#toast');

  // ================= 工具 =================
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toastEl.style.display = 'none'; }, 1600);
  }
  function loadJSON(key, def) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function saveJSON(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
  function fmtTime(sec) { sec = Math.max(0, Math.floor(sec)); const m = Math.floor(sec/60), s = sec%60; return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'); }
  function fmtDate(ts) { const d = new Date(ts); const p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; }
  function getQuestion(id) { return QUESTIONS.find(q => q.id === id) || null; }
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  // ================= 记录 =================
  function getRecords() { return loadJSON(STORAGE_KEY, []); }
  function saveRecords(r) { saveJSON(STORAGE_KEY, r); }
  function getDoneIds() {
    const done = new Set();
    getRecords().forEach(r => (r.correct || []).forEach(id => done.add(id)));
    return done;
  }
  function getFavorites() { return loadJSON(FAVORITE_KEY, []); }
  function saveFavorites(f) { saveJSON(FAVORITE_KEY, f); }
  function toggleFavorite(qid) {
    const f = getFavorites();
    const i = f.indexOf(qid);
    if (i >= 0) { f.splice(i, 1); saveFavorites(f); return false; }
    else { f.push(qid); saveFavorites(f); return true; }
  }
  function isFavorite(qid) { return getFavorites().includes(qid); }

  function getSettings() { return loadJSON(SETTING_KEY, { count: 10, mode: 'order', practiceType: 'exam' }); }
  function saveSettings() { saveJSON(SETTING_KEY, { count: state.count, mode: state.mode, practiceType: state.practiceType }); }
  function clearAllRecords() { saveRecords([]); localStorage.removeItem(PROGRESS_KEY); }

  // ================= 出题 =================
  function buildQuestionList() {
    const count = Math.min(state.count, QUESTIONS.length);
    const done = getDoneIds();
    let pending = QUESTIONS.filter(q => !done.has(q.id));
    if (pending.length === 0) { pending = [...QUESTIONS]; toast('已刷完全部题目，重新开始'); }
    if (state.mode === 'random') pending = shuffle(pending);
    return pending.slice(0, count);
  }
  function shuffle(arr) { const a=[...arr]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

  // ================= 计时 =================
  function startTimer() {
    stopTimer();
    state.startTime = Date.now() - state.elapsed * 1000;
    state.timerId = setInterval(() => {
      state.elapsed = Math.floor((Date.now() - state.startTime) / 1000);
      const el = document.querySelector('.quiz-timer .clock');
      if (el) el.textContent = fmtTime(state.elapsed);
    }, 1000);
  }
  function stopTimer() { if (state.timerId) { clearInterval(state.timerId); state.timerId = null; } }

  // ================= 视图 =================
  function setView(view) {
    state.view = view;
    const inQuiz = (view === 'quiz' || view === 'review');
    bottombar.style.display = inQuiz ? 'flex' : 'none';
    btnBack.style.display = view === 'home' ? 'none' : 'flex';
    btnMenu.style.display = 'flex';
  }
  function render() {
    switch (state.view) {
      case 'home': renderHome(); break;
      case 'quiz': renderQuiz(); break;
      case 'result': renderResult(); break;
      case 'history': renderHistory(); break;
      case 'favorite': renderFavorite(); break;
      case 'review': renderReview(); break;
    }
  }

  // ================= 首页 =================
  function renderHome() {
    topbarTitle.textContent = '政治理论考前200题';
    btnBack.style.display = 'none';
    const doneCount = getDoneIds().size;
    const total = QUESTIONS.length;
    const records = getRecords();
    const favCount = getFavorites().length;
    const wrongCount = getWrongIds().size;

    page.innerHTML = `
      <div class="home">
        <div class="home-hero">
          <h1>政治理论考前刷题</h1>
          <p>已掌握 ${doneCount}/${total} 题</p>
          <div class="home-progress"><div style="width:${(doneCount/total*100).toFixed(1)}%"></div></div>
        </div>

        <div class="section-card">
          <div class="section-title">练习题数</div>
          <div class="count-group">
            ${[10,20,30,50,100].map(n => `<div class="count-item ${state.count===n?'active':''}" data-count="${n}">${n}</div>`).join('')}
          </div>
        </div>

        <div class="section-card">
          <div class="section-title">出题方式</div>
          <div class="mode-group">
            <div class="mode-item ${state.mode==='order'?'active':''}" data-mode="order">顺序</div>
            <div class="mode-item ${state.mode==='random'?'active':''}" data-mode="random">随机</div>
          </div>
        </div>

        <div class="section-card">
          <div class="section-title">练习模式</div>
          <div class="mode-group">
            <div class="mode-item ${state.practiceType==='exam'?'active':''}" data-ptype="exam">考试</div>
            <div class="mode-item ${state.practiceType==='recite'?'active':''}" data-ptype="recite">背题</div>
          </div>
        </div>

        <button class="btn-primary" id="btnStart">开始练习</button>

        <div class="home-tabs">
          <div class="home-tab" id="tabWrong"><span class="tab-num">${wrongCount}</span>错题</div>
          <div class="home-tab" id="tabFav"><span class="tab-num">${favCount}</span>收藏</div>
          <div class="home-tab" id="tabHistory"><span class="tab-num">${records.length}</span>记录</div>
        </div>

        <div style="height:16px;"></div>
        <button class="btn-outline" id="btnClear">清空记录</button>
      </div>
    `;

    page.querySelectorAll('.count-item').forEach(el => el.addEventListener('click', () => { state.count = +el.dataset.count; saveSettings(); renderHome(); }));
    page.querySelectorAll('.mode-item[data-mode]').forEach(el => el.addEventListener('click', () => { state.mode = el.dataset.mode; saveSettings(); renderHome(); }));
    page.querySelectorAll('.mode-item[data-ptype]').forEach(el => el.addEventListener('click', () => { state.practiceType = el.dataset.ptype; saveSettings(); renderHome(); }));

    $('#btnStart').addEventListener('click', () => {
      const saved = loadJSON(PROGRESS_KEY, null);
      if (saved && saved.answers && Object.keys(saved.answers).length > 0 && !saved.submitted && !saved.recite) {
        showConfirm('继续上次练习', `上次练到第 ${saved.current+1} 题，是否继续？`, () => resumeProgress(saved), () => startNew());
      } else {
        startNew();
      }
    });

    $('#tabWrong').addEventListener('click', () => startWrongPractice());
    $('#tabFav').addEventListener('click', () => { setView('favorite'); render(); });
    $('#tabHistory').addEventListener('click', () => { setView('history'); render(); });
    $('#btnClear').addEventListener('click', () => {
      showConfirm('清空记录', '确定清空所有练习记录和收藏吗？', () => { clearAllRecords(); saveFavorites([]); toast('已清空'); renderHome(); }, null, true);
    });
  }

  function getWrongIds() {
    const wrong = new Set();
    getRecords().forEach(r => (r.wrong || []).forEach(id => wrong.add(id)));
    return wrong;
  }

  function startWrongPractice() {
    const wrong = [...getWrongIds()];
    if (wrong.length === 0) { toast('暂无错题'); return; }
    state.questions = wrong.map(id => getQuestion(id)).filter(Boolean);
    if (state.mode === 'random') state.questions = shuffle(state.questions);
    state.answers = {};
    state.current = 0;
    state.submitted = false;
    state.elapsed = 0;
    state.practiceType = 'exam';
    startTimer();
    setView('quiz');
    render();
  }

  function startNew() {
    state.questions = buildQuestionList();
    if (state.questions.length === 0) { toast('暂无题目'); return; }
    state.answers = {};
    state.current = 0;
    state.submitted = false;
    state.elapsed = 0;
    saveProgress();
    setView('quiz');
    startTimer();
    render();
  }

  function resumeProgress(saved) {
    state.questions = (saved.questions || []).map(q => getQuestion(q.id)).filter(Boolean);
    state.answers = saved.answers || {};
    state.current = saved.current || 0;
    state.elapsed = saved.elapsed || 0;
    state.submitted = false;
    setView('quiz');
    startTimer();
    render();
  }

  function saveProgress() {
    saveJSON(PROGRESS_KEY, {
      questions: state.questions.map(q => ({ id: q.id })),
      answers: state.answers,
      current: state.current,
      elapsed: state.elapsed,
      mode: state.mode,
      recite: state.practiceType === 'recite',
    });
  }

  // ================= 答题页 =================
  function renderQuiz() {
    const q = state.questions[state.current];
    if (!q) { finishOrExit(); return; }
    const total = state.questions.length;
    const myAns = state.answers[q.id];
    const isReview = state.submitted;
    const isRecite = state.practiceType === 'recite';
    const revealed = isRecite && !!myAns;  // 背题模式：选中后立即显示对错
    const fav = isFavorite(q.id);

    topbarTitle.textContent = `${state.current+1}/${total}`;
    btnSubmit.textContent = isReview ? '返回' : '提交';
    btnSubmit.style.display = isRecite && !isReview ? 'none' : 'flex';

    const showResult = isReview || revealed;

    page.innerHTML = `
      <div class="quiz">
        <div class="quiz-top">
          <div class="quiz-timer">⏱ <span class="clock">${fmtTime(state.elapsed)}</span></div>
          <button class="fav-btn ${fav?'active':''}" id="btnFav" aria-label="收藏">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="${fav?'currentColor':'none'}" stroke="currentColor" stroke-width="2"><path d="M12 3l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.4l6-.9z"/></svg>
          </button>
        </div>

        <div class="stem-card">
          <div class="stem-label">第 ${q.id} 题</div>
          <div class="stem-text">${esc(q.stem)}</div>
        </div>

        ${LETTERS.map((L, i) => {
          const optText = q.options[i] || '';
          let cls = 'option-item';
          let tag = '';
          if (showResult) {
            const isCorrect = L === q.answer;
            const isMine = L === myAns;
            if (isCorrect) { cls += ' correct'; tag = '<span class="result-tag right">正确</span>'; }
            else if (isMine) { cls += ' wrong'; tag = '<span class="result-tag wrong">错误</span>'; }
            else { cls += ' dim'; }
          } else if (myAns === L) {
            cls += ' selected';
          }
          return `<div class="${cls}" data-opt="${L}"><div class="option-letter">${L}</div><div class="option-text">${esc(optText)}</div>${tag}</div>`;
        }).join('')}

        ${showResult ? renderAnalysisCard(q, myAns) : ''}

        ${revealed ? `<div class="quiz-actions"><button class="btn btn-next" id="btnNext">${state.current < total-1 ? '下一题' : '完成'}</button></div>` : ''}
      </div>
    `;

    page.querySelectorAll('.option-item').forEach(el => {
      el.addEventListener('click', () => {
        if (isReview) return;
        const L = el.dataset.opt;
        if (isRecite) {
          // 背题模式：选中即显示对错，不自动跳转
          if (state.answers[q.id]) return; // 已选过，不允许改
          state.answers[q.id] = L;
          saveProgress();
          renderQuiz();
        } else {
          selectOption(q.id, L);
        }
      });
    });

    const favBtn = $('#btnFav');
    if (favBtn) favBtn.addEventListener('click', () => {
      const now = toggleFavorite(q.id);
      toast(now ? '已收藏' : '已取消收藏');
      renderQuiz();
    });

    const nextBtn = $('#btnNext');
    if (nextBtn) nextBtn.addEventListener('click', () => {
      if (state.current < total - 1) { state.current++; saveProgress(); render(); }
      else finishOrExit();
    });
  }

  function renderAnalysisCard(q, myAns) {
    const correct = myAns === q.answer;
    const title = correct ? '回答正确' : '回答错误';
    return `
      <div class="analysis-card">
        <div class="analysis-title ${correct?'right':'wrong'}">${title}</div>
        <div class="analysis-answer">正确答案：${q.answer}</div>
        <div class="analysis-body">${esc(q.analysis || '暂无解析')}</div>
      </div>
    `;
  }

  function selectOption(qid, letter) {
    if (state.answers[qid]) return; // 已作答不允许改
    state.answers[qid] = letter;
    saveProgress();
    const idx = state.current;
    if (idx < state.questions.length - 1) {
      state.current = idx + 1;
      saveProgress();
      render();
    } else {
      render();
    }
  }

  function finishOrExit() {
    // 背题模式结束后直接回首页（不计分）
    if (state.practiceType === 'recite') {
      stopTimer();
      localStorage.removeItem(PROGRESS_KEY);
      setView('home');
      render();
      return;
    }
    setView('result');
    render();
  }

  // ================= 答题卡 =================
  function renderCard() {
    const grid = $('#cardGrid');
    const doneCount = Object.keys(state.answers).length;
    $('#cardDone').textContent = doneCount;
    $('#cardTodo').textContent = state.questions.length - doneCount;
    grid.innerHTML = state.questions.map((q, i) => {
      let cls = 'card-cell';
      if (state.answers[q.id]) cls += ' done';
      if (i === state.current) cls += ' current';
      return `<div class="${cls}" data-idx="${i}">${i+1}</div>`;
    }).join('');
    grid.querySelectorAll('.card-cell').forEach(el => el.addEventListener('click', () => {
      state.current = +el.dataset.idx;
      saveProgress();
      cardMask.style.display = 'none';
      render();
    }));
  }

  // ================= 提交 =================
  function submit() {
    const total = state.questions.length;
    const answered = Object.keys(state.answers).length;
    const unanswered = total - answered;
    if (unanswered > 0) {
      showConfirm('确认提交', `${unanswered} 题未作答，将计为错误。`, () => doSubmit(), null);
    } else {
      doSubmit();
    }
  }

  function doSubmit() {
    stopTimer();
    state.submitted = true;
    const correctIds = [], wrongIds = [];
    let score = 0;
    state.questions.forEach(q => {
      if (state.answers[q.id] === q.answer) { score++; correctIds.push(q.id); }
      else wrongIds.push(q.id);
    });
    const total = state.questions.length;
    const accuracy = total ? Math.round(score / total * 100) : 0;
    const records = getRecords();
    records.push({ id: Date.now(), time: Date.now(), total, score, accuracy, elapsed: state.elapsed, mode: state.mode, correct: correctIds, wrong: wrongIds, answers: { ...state.answers } });
    saveRecords(records);
    localStorage.removeItem(PROGRESS_KEY);
    state.lastRecord = records[records.length - 1];
    setView('result');
    render();
  }

  // ================= 结果页 =================
  function renderResult() {
    const r = state.lastRecord;
    if (!r) { setView('home'); render(); return; }
    topbarTitle.textContent = '练习结果';
    const wrongQs = r.wrong.map(id => getQuestion(id)).filter(Boolean);

    page.innerHTML = `
      <div class="result">
        <div class="result-score-card">
          <div class="score-big">${r.score}<span style="font-size:22px;">/${r.total}</span></div>
          <div class="score-label">正确率 ${r.accuracy}%</div>
          <div class="score-stats">
            <div class="score-stat-item"><div class="score-stat-num">${fmtTime(r.elapsed)}</div><div class="score-stat-label">用时</div></div>
            <div class="score-stat-item"><div class="score-stat-num">${r.correct.length}</div><div class="score-stat-label">答对</div></div>
            <div class="score-stat-item"><div class="score-stat-num">${r.wrong.length}</div><div class="score-stat-label">答错</div></div>
          </div>
        </div>

        <div class="result-subtitle">错题（${wrongQs.length}）</div>
        ${wrongQs.length === 0
          ? `<div class="all-correct">🎉 全部答对</div>`
          : wrongQs.map(q => `
              <div class="wrong-item" data-qid="${q.id}">
                <div class="wrong-item-num">${q.id}</div>
                <div class="wrong-item-body">
                  <div class="wrong-item-stem">${esc(q.stem)}</div>
                  <div class="wrong-item-ans">你的答案 ${r.answers[q.id]||'未答'} · 正确 ${q.answer}</div>
                </div>
              </div>`).join('')}

        <div style="height:16px;"></div>
        <button class="btn-primary" id="btnAgain">继续练习</button>
      </div>
    `;

    page.querySelectorAll('.wrong-item').forEach(el => el.addEventListener('click', () => reviewQuestion(+el.dataset.qid)));
    $('#btnAgain').addEventListener('click', () => { setView('home'); render(); });
  }

  function reviewQuestion(qid) {
    const q = getQuestion(qid);
    if (!q) return;
    const r = state.lastRecord;
    state.questions = [q];
    state.answers = r && r.answers ? { [q.id]: r.answers[q.id] } : {};
    state.current = 0;
    state.submitted = true;
    state.practiceType = 'exam';
    setView('review');
    render();
  }

  function renderReview() {
    renderQuiz();
    topbarTitle.textContent = `回顾 ${state.current+1}/${state.questions.length}`;
  }

  // ================= 历史记录 =================
  function renderHistory() {
    topbarTitle.textContent = '答题记录';
    const records = getRecords().slice().reverse();
    page.innerHTML = `
      <div class="history">
        ${records.length === 0 ? `<div class="list-empty">暂无记录</div>` : records.map(r => `
          <div class="list-item" data-id="${r.id}">
            <div class="list-item-top"><span class="list-score">${r.accuracy}%</span><span class="list-meta">${fmtDate(r.time)}</span></div>
            <div class="list-detail"><span>${r.score}/${r.total}</span><span>⏱ ${fmtTime(r.elapsed)}</span><span>✗ ${r.wrong.length}</span></div>
          </div>`).join('')}
        ${records.length > 0 ? `<div style="height:16px;"></div><button class="btn-outline" id="btnClearHistory" style="color:var(--red);">清空记录</button>` : ''}
      </div>`;
    if (records.length > 0) {
      $('#btnClearHistory').addEventListener('click', () => showConfirm('清空记录', '确定清空全部答题记录吗？', () => { clearAllRecords(); toast('已清空'); renderHistory(); }, null, true));
    }
    page.querySelectorAll('.list-item').forEach(el => el.addEventListener('click', () => {
      const rec = getRecords().find(r => r.id === +el.dataset.id);
      if (!rec) return;
      state.lastRecord = rec;
      state.questions = Object.keys(rec.answers).map(Number).sort((a,b)=>a-b).map(id => getQuestion(id)).filter(Boolean);
      state.answers = rec.answers;
      state.current = 0;
      state.submitted = true;
      state.practiceType = 'exam';
      setView('review');
      render();
    }));
  }

  // ================= 收藏 =================
  function renderFavorite() {
    topbarTitle.textContent = '收藏';
    const favs = getFavorites();
    page.innerHTML = `
      <div class="favorite">
        ${favs.length === 0 ? `<div class="list-empty">暂无收藏</div>` : favs.map(id => {
          const q = getQuestion(id);
          if (!q) return '';
          return `<div class="fav-item" data-qid="${id}"><div class="fav-item-num">第 ${id} 题</div><div class="fav-item-stem">${esc(q.stem)}</div></div>`;
        }).join('')}
      </div>`;
    page.querySelectorAll('.fav-item').forEach(el => el.addEventListener('click', () => reviewQuestion(+el.dataset.qid)));
  }

  // ================= 确认弹窗 =================
  function showConfirm(title, msg, onOk, onCancel, danger) {
    $('#confirmTitle').textContent = title;
    $('#confirmMsg').textContent = msg;
    const okBtn = $('#btnOk');
    okBtn.className = 'btn-ok' + (danger ? ' danger' : '');
    confirmMask.style.display = 'flex';
    okBtn.onclick = () => { confirmMask.style.display = 'none'; onOk && onOk(); };
    $('#btnCancel').onclick = () => { confirmMask.style.display = 'none'; onCancel && onCancel(); };
  }

  // ================= 全局事件 =================
  btnBack.addEventListener('click', () => {
    if ((state.view === 'quiz') && !state.submitted) {
      // 退出前自动保存进度
      stopTimer();
      saveProgress();
      setView('home');
      render();
      toast('进度已保存');
    } else if (state.view === 'review') {
      if (state.lastRecord && state.questions.length === 1) { setView('result'); }
      else setView('home');
      render();
    } else {
      setView('home');
      render();
    }
  });

  btnSubmit.addEventListener('click', () => {
    if (state.view === 'quiz') {
      if (state.submitted) { setView('result'); render(); }
      else submit();
    } else if (state.view === 'review') {
      setView('home');
      render();
    }
  });

  btnCard.addEventListener('click', () => { renderCard(); cardMask.style.display = 'flex'; });
  cardMask.addEventListener('click', (e) => { if (e.target === cardMask) cardMask.style.display = 'none'; });
  confirmMask.addEventListener('click', (e) => { if (e.target === confirmMask) confirmMask.style.display = 'none'; });

  btnMenu.addEventListener('click', () => {
    if (state.view === 'quiz' || state.view === 'review') { renderCard(); cardMask.style.display = 'flex'; }
    else { setView('home'); render(); }
  });

  // ================= 滑动切换题目 =================
  let swipeStartX = 0, swipeStartY = 0, swipeTrack = false;
  page.addEventListener('pointerdown', (e) => {
    if (state.view !== 'quiz' && state.view !== 'review') return;
    if (e.target.closest('.option-item') || e.target.closest('.modal-mask') || e.target.closest('.fav-btn')) return;
    swipeStartX = e.clientX;
    swipeStartY = e.clientY;
    swipeTrack = true;
  }, { passive: true });
  page.addEventListener('pointermove', (e) => {
    if (!swipeTrack) return;
    if (state.view !== 'quiz' && state.view !== 'review') return;
    const dx = e.clientX - swipeStartX;
    const dy = e.clientY - swipeStartY;
    // 横向位移明显大于纵向，判定为横向滑动（避免和纵向滚动冲突）
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swipeTrack = false; // 已判定为滑动，避免重复触发
      if (dx < 0 && state.current < state.questions.length - 1) { state.current++; saveProgress(); render(); }
      else if (dx > 0 && state.current > 0) { state.current--; saveProgress(); render(); }
    }
  }, { passive: true });
  page.addEventListener('pointerup', () => { swipeTrack = false; }, { passive: true });
  page.addEventListener('pointercancel', () => { swipeTrack = false; }, { passive: true });

  // 键盘（桌面调试）
  document.addEventListener('keydown', (e) => {
    if ((state.view !== 'quiz' && state.view !== 'review') || state.submitted) return;
    const key = e.key.toUpperCase();
    if (['A','B','C','D'].includes(key)) {
      const q = state.questions[state.current];
      if (q && !state.answers[q.id]) {
        if (state.practiceType === 'recite') { state.answers[q.id] = key; saveProgress(); renderQuiz(); }
        else selectOption(q.id, key);
      }
    }
    if (e.key === 'ArrowLeft' && state.current > 0) { state.current--; saveProgress(); render(); }
    if (e.key === 'ArrowRight' && state.current < state.questions.length-1) { state.current++; saveProgress(); render(); }
  });

  // ================= Service Worker =================
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./service-worker.js').catch(() => {}); });
  }

  // ================= 启动 =================
  function init() {
    const s = getSettings();
    state.count = s.count || 10;
    state.mode = s.mode || 'order';
    state.practiceType = s.practiceType || 'exam';
    setView('home');
    render();
  }
  init();
})();
