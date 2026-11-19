/* ================= 政治理论考前200题 —— 粉笔风格答题系统 ================= */
(function () {
  'use strict';

  // ---------- 常量 ----------
  const LETTERS = ['A', 'B', 'C', 'D'];
  const STORAGE_KEY = 'zz200_records_v1';   // 答题记录
  const PROGRESS_KEY = 'zz200_progress_v1'; // 进行中的练习进度
  const SETTING_KEY = 'zz200_settings_v1';  // 设置（题数/模式）

  // ---------- 全局状态 ----------
  const state = {
    view: 'home',        // home | quiz | result | history | review
    mode: 'order',       // order 顺序 | random 随机
    count: 10,           // 本次练习题数
    questions: [],       // 本次练习题目（已按模式排列）
    answers: {},         // 题id -> 用户选的字母
    current: 0,          // 当前题目在 questions 中的索引
    startTime: null,     // 开始时间戳
    elapsed: 0,          // 已用秒数
    timerId: null,
    reviewId: null,      // 回顾的错题记录id
    submitted: false,    // 是否已提交
  };

  // ---------- DOM ----------
  const $ = (sel) => document.querySelector(sel);
  const page = $('#page');
  const topbarTitle = $('#topbarTitle');
  const bottombar = $('#bottombar');
  const btnBack = $('#btnBack');
  const btnMenu = $('#btnMenu');
  const btnSubmit = $('#btnSubmit');
  const btnCard = $('#btnCard');
  const progressText = $('#progressText');
  const cardMask = $('#cardMask');
  const confirmMask = $('#confirmMask');
  const toastEl = $('#toast');

  // ================= 工具函数 =================
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toastEl.style.display = 'none'; }, 1800);
  }

  function loadJSON(key, def) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; }
    catch (e) { return def; }
  }
  function saveJSON(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function fmtDate(ts) {
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  // 从 QUESTIONS 获取题目对象
  function getQuestion(id) {
    return QUESTIONS.find(q => q.id === id) || null;
  }

  // ================= 记录管理 =================
  function getRecords() { return loadJSON(STORAGE_KEY, []); }
  function saveRecords(r) { saveJSON(STORAGE_KEY, r); }

  // 已完成（做对）的题目 id 集合 —— 用于"续做未完成题"
  function getDoneIds() {
    const recs = getRecords();
    const done = new Set();
    recs.forEach(r => {
      (r.correct || []).forEach(id => done.add(id));
    });
    return done;
  }

  function getSettings() {
    return loadJSON(SETTING_KEY, { count: 10, mode: 'order' });
  }
  function saveSettings() {
    saveJSON(SETTING_KEY, { count: state.count, mode: state.mode });
  }

  function clearAllRecords() {
    saveRecords([]);
    localStorage.removeItem(PROGRESS_KEY);
  }

  // ================= 出题逻辑 =================
  // 根据设置生成本次练习的题目列表
  function buildQuestionList() {
    const total = QUESTIONS.length;
    const count = Math.min(state.count, total);
    let pool;

    if (state.mode === 'random') {
      // 随机：从未完成（未做对）的题目中随机抽
      const done = getDoneIds();
      const pending = QUESTIONS.filter(q => !done.has(q.id));
      if (pending.length === 0) {
        // 全部做完，允许重新随机全部
        pool = shuffle([...QUESTIONS]);
        toast('全部题目已刷完，已重新随机');
      } else {
        pool = shuffle(pending);
      }
    } else {
      // 顺序：从未完成的题目中按题号顺序取
      const done = getDoneIds();
      const pending = QUESTIONS.filter(q => !done.has(q.id));
      if (pending.length === 0) {
        pool = [...QUESTIONS]; // 全部做完，从头再来
        toast('全部题目已刷完，重新开始');
      } else {
        pool = pending; // 已按 id 顺序
      }
    }

    return pool.slice(0, count);
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ================= 计时 =================
  function startTimer() {
    stopTimer();
    state.startTime = Date.now() - state.elapsed * 1000;
    state.timerId = setInterval(() => {
      state.elapsed = Math.floor((Date.now() - state.startTime) / 1000);
      const clockEl = document.querySelector('.quiz-timer .clock');
      if (clockEl) clockEl.textContent = fmtTime(state.elapsed);
    }, 1000);
  }
  function stopTimer() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
  }

  // ================= 视图渲染 =================
  function setView(view) {
    state.view = view;
    if (view === 'quiz') {
      bottombar.style.display = 'flex';
      btnBack.style.display = 'flex';
    } else {
      bottombar.style.display = 'none';
      btnBack.style.display = view === 'home' ? 'none' : 'flex';
    }
  }

  function render() {
    switch (state.view) {
      case 'home': renderHome(); break;
      case 'quiz': renderQuiz(); break;
      case 'result': renderResult(); break;
      case 'history': renderHistory(); break;
      case 'review': renderReview(); break;
    }
  }

  // ---------- 首页 ----------
  function renderHome() {
    topbarTitle.textContent = '政治理论考前200题';
    btnBack.style.display = 'none';
    const done = getDoneIds();
    const doneCount = done.size;
    const total = QUESTIONS.length;
    const records = getRecords();

    page.innerHTML = `
      <div class="home">
        <div class="home-hero">
          <h1>政治理论考前刷题</h1>
          <p>共 ${total} 题 · 已掌握 ${doneCount} 题 · 累计练习 ${records.length} 次</p>
          <div class="progress-bar" style="background:rgba(255,255,255,0.3);margin-top:12px;">
            <div class="progress-bar-inner" style="background:#fff;width:${(doneCount/total*100).toFixed(1)}%;"></div>
          </div>
        </div>

        <div class="section-card">
          <div class="section-title">本次练习题数</div>
          <div class="count-group">
            ${[10, 20, 30, 50, 100].map(n => `
              <div class="count-item ${state.count===n?'active':''}" data-count="${n}">${n}题</div>
            `).join('')}
          </div>
        </div>

        <div class="section-card">
          <div class="section-title">出题方式</div>
          <div class="mode-group">
            <div class="mode-item ${state.mode==='order'?'active':''}" data-mode="order">按顺序出题</div>
            <div class="mode-item ${state.mode==='random'?'active':''}" data-mode="random">随机出题</div>
          </div>
          <div class="progress-info" style="margin-top:10px;">
            <span>顺序：按题号续做未完成题</span>
          </div>
          <div class="progress-info">
            <span>随机：从错题/未做题中随机抽</span>
          </div>
        </div>

        <button class="btn-primary" id="btnStart">开始练习</button>

        <div style="height:14px;"></div>
        <button class="btn-outline" id="btnHistory">答题记录（${records.length}）</button>
        <button class="btn-outline danger" id="btnClear">清空所有练习记录</button>
      </div>
    `;

    // 绑定题数
    page.querySelectorAll('.count-item').forEach(el => {
      el.addEventListener('click', () => {
        state.count = parseInt(el.dataset.count);
        saveSettings();
        renderHome();
      });
    });
    // 绑定模式
    page.querySelectorAll('.mode-item').forEach(el => {
      el.addEventListener('click', () => {
        state.mode = el.dataset.mode;
        saveSettings();
        renderHome();
      });
    });

    $('#btnStart').addEventListener('click', () => {
      // 恢复未完成的练习？
      const saved = loadJSON(PROGRESS_KEY, null);
      if (saved && saved.answers && Object.keys(saved.answers).length > 0 && !saved.submitted) {
        showConfirm(
          '继续上次练习',
          '检测到有未提交的练习进度，是否继续？',
          () => { resumeProgress(saved); },
          () => { startNew(); }
        );
      } else {
        startNew();
      }
    });

    $('#btnHistory').addEventListener('click', () => setView('history') && render());
    $('#btnClear').addEventListener('click', () => {
      showConfirm('清空记录', '确定要清空所有练习记录吗？此操作不可恢复，清空后将重新从第1题开始。', () => {
        clearAllRecords();
        toast('已清空所有记录');
        renderHome();
      }, null, true);
    });
  }

  function startNew() {
    state.questions = buildQuestionList();
    if (state.questions.length === 0) {
      toast('暂无题目');
      return;
    }
    state.answers = {};
    state.current = 0;
    state.submitted = false;
    state.elapsed = 0;
    state.reviewId = null;
    saveProgress();
    setView('quiz');
    startTimer();
    render();
  }

  function resumeProgress(saved) {
    state.questions = saved.questions || [];
    state.answers = saved.answers || {};
    state.current = saved.current || 0;
    state.elapsed = saved.elapsed || 0;
    state.submitted = false;
    state.reviewId = null;
    // 校验题目仍存在
    state.questions = state.questions.map(q => getQuestion(q.id)).filter(Boolean);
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
      count: state.count,
    });
  }

  // ---------- 答题页 ----------
  function renderQuiz() {
    const q = state.questions[state.current];
    if (!q) { setView('result'); render(); return; }
    const doneCount = Object.keys(state.answers).length;
    const total = state.questions.length;

    topbarTitle.textContent = `第 ${state.current+1}/${total} 题`;
    progressText.textContent = `${doneCount}/${total}`;
    btnSubmit.textContent = state.submitted ? '查看结果' : '提交';

    const myAns = state.answers[q.id];
    const isReview = state.submitted; // 已提交则进入对答案模式

    page.innerHTML = `
      <div class="quiz">
        <div class="quiz-top">
          <div class="quiz-timer">⏱ <span class="clock">${fmtTime(state.elapsed)}</span></div>
          <div class="quiz-badge">${state.mode==='random'?'随机':'顺序'}</div>
        </div>

        <div class="stem-card">
          <div class="stem-label">题干（第 ${q.id} 题）</div>
          <div class="stem-text">${esc(q.stem)}</div>
        </div>

        <div class="options">
          ${LETTERS.map((L, i) => {
            const optText = q.options[i] || '';
            let cls = 'option-item';
            let tag = '';
            if (isReview) {
              const isCorrect = L === q.answer;
              const isMine = L === myAns;
              if (isCorrect) { cls += ' correct'; tag = '<span class="result-tag right">✓ 正确答案</span>'; }
              else if (isMine) { cls += ' wrong'; tag = '<span class="result-tag wrong">✗ 你的选择</span>'; }
              else { cls += ' dim'; }
            } else {
              if (myAns === L) cls += ' selected';
            }
            return `
              <div class="${cls}" data-opt="${L}">
                <div class="option-letter">${L}</div>
                <div class="option-text">${esc(optText)}</div>
                ${tag}
              </div>
            `;
          }).join('')}
        </div>

        ${isReview ? renderAnalysisCard(q, myAns) : ''}
      </div>
    `;

    // 绑定选项
    page.querySelectorAll('.option-item').forEach(el => {
      el.addEventListener('click', () => {
        if (state.submitted) return; // 已提交不再允许作答
        const L = el.dataset.opt;
        selectOption(q.id, L);
      });
    });

    // 上一题/下一题 手势（底部）
  }

  function renderAnalysisCard(q, myAns) {
    const correct = myAns === q.answer;
    return `
      <div class="analysis-card">
        <div class="analysis-title">
          ${correct ? '✓ 回答正确' : '✗ 回答错误'}
          <span class="analysis-answer">正确答案：${q.answer}</span>
        </div>
        <div class="analysis-body">${esc(q.analysis || '暂无解析')}</div>
      </div>
    `;
  }

  function selectOption(qid, letter) {
    state.answers[qid] = letter;
    saveProgress();

    // 重新渲染当前题（高亮选中）
    // 自动跳转下一题
    const idx = state.current;
    if (idx < state.questions.length - 1) {
      state.current = idx + 1;
      saveProgress();
      render();
    } else {
      // 最后一题，停留在原地，提示可提交
      render();
      toast('已完成全部题目，点击提交查看结果');
    }
  }

  // ---------- 答题卡 ----------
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

    grid.querySelectorAll('.card-cell').forEach(el => {
      el.addEventListener('click', () => {
        state.current = parseInt(el.dataset.idx);
        saveProgress();
        cardMask.style.display = 'none';
        render();
      });
    });
  }

  // ---------- 提交 ----------
  function submit() {
    const total = state.questions.length;
    const answered = Object.keys(state.answers).length;
    const unanswered = total - answered;

    if (unanswered > 0) {
      showConfirm(
        '确认提交',
        `还有 ${unanswered} 题未作答，确定要提交吗？未答题将计为错误。`,
        () => doSubmit(),
        null
      );
    } else {
      doSubmit();
    }
  }

  function doSubmit() {
    stopTimer();
    state.submitted = true;

    // 计算正确/错误
    const correctIds = [];
    const wrongIds = [];
    let score = 0;
    state.questions.forEach(q => {
      if (state.answers[q.id] === q.answer) {
        score++;
        correctIds.push(q.id);
      } else {
        wrongIds.push(q.id);
      }
    });

    const total = state.questions.length;
    const accuracy = total ? (score / total * 100) : 0;

    // 保存记录
    const records = getRecords();
    records.push({
      id: Date.now(),
      time: Date.now(),
      total: total,
      score: score,
      accuracy: Math.round(accuracy),
      elapsed: state.elapsed,
      mode: state.mode,
      correct: correctIds,
      wrong: wrongIds,
      answers: { ...state.answers },
    });
    saveRecords(records);

    // 清空进行中进度
    localStorage.removeItem(PROGRESS_KEY);

    // 跳转结果页
    state.lastRecord = records[records.length - 1];
    setView('result');
    render();
  }

  // ---------- 结果页 ----------
  function renderResult() {
    const r = state.lastRecord;
    if (!r) { setView('home'); render(); return; }
    const accuracy = r.accuracy;
    const wrongQs = r.wrong.map(id => getQuestion(id)).filter(Boolean);

    topbarTitle.textContent = '练习结果';
    btnBack.style.display = 'flex';

    let accColor = accuracy >= 80 ? '#69f0ae' : accuracy >= 60 ? '#ffd54f' : '#ff8a80';

    page.innerHTML = `
      <div class="result">
        <div class="result-score-card">
          <div class="score-big" style="color:${accColor};">${r.score}<span style="font-size:24px;">/${r.total}</span></div>
          <div class="score-label">正确率 ${accuracy}%</div>
          <div class="score-stats">
            <div class="score-stat-item">
              <div class="score-stat-num">${fmtTime(r.elapsed)}</div>
              <div class="score-stat-label">用时</div>
            </div>
            <div class="score-stat-item">
              <div class="score-stat-num">${r.correct.length}</div>
              <div class="score-stat-label">答对</div>
            </div>
            <div class="score-stat-item">
              <div class="score-stat-num">${r.wrong.length}</div>
              <div class="score-stat-label">答错</div>
            </div>
            <div class="score-stat-item">
              <div class="score-stat-num">${r.mode==='random'?'随机':'顺序'}</div>
              <div class="score-stat-label">模式</div>
            </div>
          </div>
        </div>

        <div class="result-subtitle">错题回顾（${wrongQs.length}）</div>
        ${wrongQs.length === 0
          ? `<div class="all-correct"><span class="emoji">🎉</span>全部答对，太棒了！</div>`
          : wrongQs.map(q => `
              <div class="wrong-item" data-qid="${q.id}">
                <div class="wrong-item-head">
                  <span class="wrong-item-num">第${q.id}题</span>
                </div>
                <div class="wrong-item-stem">${esc(q.stem)}</div>
                <div class="wrong-item-ans">你的答案：${r.answers[q.id]||'未答'} · 正确答案：${q.answer}</div>
              </div>
            `).join('')
        }

        <div style="height:14px;"></div>
        <button class="btn-primary" id="btnAgain">继续练习</button>
        <div style="height:10px;"></div>
        <button class="btn-outline" id="btnReviewAll">回顾全部题目</button>
      </div>
    `;

    // 点击错题 → 回到题目页（对答案模式）
    page.querySelectorAll('.wrong-item').forEach(el => {
      el.addEventListener('click', () => {
        const qid = parseInt(el.dataset.qid);
        reviewQuestion(qid);
      });
    });

    $('#btnAgain').addEventListener('click', () => {
      setView('home');
      render();
    });
    $('#btnReviewAll').addEventListener('click', () => {
      reviewAll();
    });
  }

  // 回顾单个题目（对答案模式）
  function reviewQuestion(qid) {
    const q = getQuestion(qid);
    if (!q) return;
    const r = state.lastRecord;
    state.questions = [q];
    state.answers = r ? { [q.id]: r.answers[q.id] } : {};
    state.current = 0;
    state.submitted = true;
    state.reviewId = qid;
    setView('review');
    render();
  }

  // 回顾全部题目
  function reviewAll() {
    const r = state.lastRecord;
    if (!r) return;
    state.questions = r.answers ? Object.keys(r.answers).map(id => getQuestion(parseInt(id))).filter(Boolean) : [];
    // 用记录里的题目顺序（含未答）
    const ids = [];
    if (r.answers) {
      // 需要原始顺序；记录里没存顺序，用 id 排序近似
      Object.keys(r.answers).map(Number).sort((a,b)=>a-b).forEach(id => ids.push(id));
    }
    state.questions = ids.map(id => getQuestion(id)).filter(Boolean);
    state.answers = r.answers || {};
    state.current = 0;
    state.submitted = true;
    state.reviewId = null;
    setView('review');
    render();
  }

  function renderReview() {
    // 复用 quiz 渲染，但显示对答案
    renderQuiz();
    // 标题调整
    topbarTitle.textContent = `回顾 ${state.current+1}/${state.questions.length}`;
    btnSubmit.textContent = '返回';
  }

  // ---------- 历史记录页 ----------
  function renderHistory() {
    topbarTitle.textContent = '答题记录';
    const records = getRecords().slice().reverse();

    page.innerHTML = `
      <div class="history">
        ${records.length === 0
          ? `<div class="history-empty">暂无答题记录，快去练习吧！</div>`
          : records.map(r => `
              <div class="history-item" data-id="${r.id}">
                <div class="history-item-top">
                  <span class="history-score">${r.accuracy}% <span style="font-size:12px;font-weight:400;color:#8a93a0;">(${r.score}/${r.total})</span></span>
                  <span class="history-meta">${fmtDate(r.time)}</span>
                </div>
                <div class="history-detail">
                  <span>⏱ ${fmtTime(r.elapsed)}</span>
                  <span>✓ ${r.correct.length}</span>
                  <span>✗ ${r.wrong.length}</span>
                  <span>${r.mode==='random'?'随机':'顺序'}</span>
                </div>
              </div>
            `).join('')}
        ${records.length > 0 ? `<div style="height:14px;"></div><button class="btn-outline danger" id="btnClearHistory">清空全部记录</button>` : ''}
      </div>
    `;

    if (records.length > 0) {
      $('#btnClearHistory').addEventListener('click', () => {
        showConfirm('清空记录', '确定清空全部答题记录吗？', () => {
          clearAllRecords();
          toast('已清空');
          renderHistory();
        }, null, true);
      });
    }

    // 点击历史项 → 回顾该次错题
    page.querySelectorAll('.history-item').forEach(el => {
      el.addEventListener('click', () => {
        const rid = parseInt(el.dataset.id);
        const rec = getRecords().find(r => r.id === rid);
        if (!rec) return;
        state.lastRecord = rec;
        reviewAll();
      });
    });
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

  // ================= HTML 转义 =================
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // ================= 全局事件 =================
  btnBack.addEventListener('click', () => {
    if (state.view === 'quiz' && !state.submitted) {
      showConfirm('退出练习', '当前练习进度已保存，退出后可从首页继续。确定退出吗？', () => {
        stopTimer();
        saveProgress();
        setView('home');
        render();
      });
    } else if (state.view === 'review') {
      setView('result');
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
      setView('result');
      render();
    }
  });

  btnCard.addEventListener('click', () => {
    renderCard();
    cardMask.style.display = 'flex';
  });

  $('#btnCloseCard').addEventListener('click', () => { cardMask.style.display = 'none'; });
  $('#btnCloseCardBottom').addEventListener('click', () => { cardMask.style.display = 'none'; });
  cardMask.addEventListener('click', (e) => { if (e.target === cardMask) cardMask.style.display = 'none'; });
  confirmMask.addEventListener('click', (e) => { if (e.target === confirmMask) confirmMask.style.display = 'none'; });

  btnMenu.addEventListener('click', () => {
    // 顶部菜单：快速入口
    if (state.view === 'home') {
      setView('history'); render();
    } else if (state.view === 'quiz' || state.view === 'review') {
      renderCard();
      cardMask.style.display = 'flex';
    }
  });

  // 键盘快捷键（桌面调试）
  document.addEventListener('keydown', (e) => {
    if (state.view !== 'quiz' || state.submitted) return;
    const key = e.key.toUpperCase();
    if (['A','B','C','D'].includes(key)) {
      const q = state.questions[state.current];
      if (q) selectOption(q.id, key);
    }
    if (e.key === 'ArrowLeft' && state.current > 0) { state.current--; render(); }
    if (e.key === 'ArrowRight' && state.current < state.questions.length-1) { state.current++; render(); }
  });

  // ================= 注册 Service Worker =================
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').catch(() => {});
    });
  }

  // ================= 启动 =================
  function init() {
    const s = getSettings();
    state.count = s.count || 10;
    state.mode = s.mode || 'order';
    setView('home');
    render();
  }

  init();
})();
