// ===== HOME MODE: SAVED TASTE SUMMARY VS 5-STEP CURATION WIZARD =====
let homeQuizStep = 0;
const HOME_QUIZ_TOTAL = 5;
let hasCompletedQuiz = safeGetStorage('speakeasy-quiz-done') === 'true';
let homeMode = hasCompletedQuiz ? 'summary' : 'quiz'; // 'summary' | 'quiz'

function syncHomeCtaVisibility() {
  const ctaEl = document.getElementById('ctaContainer');
  if (!ctaEl) return;
  const showCta = state.view === 'home' && homeMode === 'quiz';
  ctaEl.classList.toggle('hidden', !showCta);
}

function renderHomeSummary() {
  const wrap = document.getElementById('homeSummaryWrap');
  if (!wrap) return;
  const matched = getFilteredBars(false);
  const rows = [
    { key: 'mood', stepIdx: 1, title: t('sliderMood'), val: state.prefs.mood },
    { key: 'price', stepIdx: 2, title: t('sliderPrice'), val: state.prefs.price },
    { key: 'space', stepIdx: 3, title: t('sliderSpace'), val: state.prefs.space },
    { key: 'taste', stepIdx: 4, title: t('sliderTaste'), val: state.prefs.taste }
  ];

  wrap.innerHTML = `
    <div class="home-sum-eyebrow">MY TASTE PROFILE</div>
    <h1 class="home-sum-title">${tl('저장된 내 위스키 취향', 'Your Whisky Bar Taste', '保存されたマイ好み')}</h1>
    <p class="home-sum-sub">${tl('이전 테스트 기록을 바탕으로 어울리는 위스키 바를 바로 찾아드려요.', 'Jump straight into bars curated for your saved profile, or retake the test anytime.', '前回の診断結果をもとにぴったりのバーをご提案します。いつでも再診断できます。')}</p>

    <div class="home-taste-card">
      <div class="home-taste-top">
        <button type="button" class="home-taste-region-btn" data-sum-edit="0">
          <svg viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span>${tRegion(state.region)}</span>
        </button>
        <span class="home-taste-match-meta">${tl(matched.length + '곳 매칭', matched.length + ' bars matched', matched.length + '軒マッチ')}</span>
      </div>

      <div class="home-taste-rows">
        ${rows.map(r => {
          const val = Math.max(1, Math.min(5, Number(r.val) || 1));
          const shortTag = tLabel(r.key, val - 1);
          const descFn = QUIZ_READOUTS[r.key] && QUIZ_READOUTS[r.key][val - 1];
          const desc = descFn ? descFn() : '';
          return `
            <button type="button" class="home-taste-row" data-sum-edit="${r.stepIdx}">
              <div class="home-taste-row-left">
                <div class="home-taste-row-head">
                  <span class="home-taste-row-label">${r.title}</span>
                  <span class="home-taste-row-pill">${shortTag}</span>
                </div>
                <div class="home-taste-row-desc">${desc}</div>
              </div>
              <div class="home-taste-dots" aria-hidden="true">
                ${[1, 2, 3, 4, 5].map(n => `<span class="home-taste-dot ${n <= val ? 'on' : ''}"></span>`).join('')}
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="home-sum-actions">
      <button type="button" class="cta-button" id="summarySeeResultsBtn">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <span>${tl('이 취향으로 추천 바 보기', 'See My Matched Bars', 'この好みでバーを見る')}</span>
        <span class="cta-count">${tl(matched.length + '곳', matched.length + ' bars', matched.length + '軒')}</span>
      </button>

      <button type="button" class="home-retake-btn" id="summaryRetakeBtn">
        <svg viewBox="0 0 24 24"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
        <span>${tl('다시 테스트하기', 'Retake Taste Test', 'もう一度診断する')}</span>
      </button>
      <div class="home-sum-hint">${tl('위 항목을 누르면 해당 질문만 바로 수정할 수 있어요', 'Tap any row above to tweak just that preference', '各項目をタップするとその質問だけ調整できます')}</div>
    </div>
  `;

  document.getElementById('summarySeeResultsBtn')?.addEventListener('click', startSearchTransition);
  document.getElementById('summaryRetakeBtn')?.addEventListener('click', () => {
    setHomeMode('quiz', 0);
  });
  wrap.querySelectorAll('[data-sum-edit]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.sumEdit, 10) || 0;
      setHomeMode('quiz', idx);
    });
  });
}

function setHomeMode(mode, startStep) {
  homeMode = mode === 'summary' ? 'summary' : 'quiz';
  const sumWrap = document.getElementById('homeSummaryWrap');
  const quizWrap = document.getElementById('homeQuizWrap');
  if (sumWrap) sumWrap.style.display = homeMode === 'summary' ? 'flex' : 'none';
  if (quizWrap) quizWrap.style.display = homeMode === 'quiz' ? 'flex' : 'none';

  const quickBtn = document.getElementById('quizQuickResultBtn');
  if (quickBtn) {
    quickBtn.textContent = hasCompletedQuiz
      ? tl('이전 기록 보기 ›', 'Back to Saved ›', '保存済みへ戻る ›')
      : tl('바로 결과 보기 ›', 'Skip to Results ›', 'すぐ結果を見る ›');
  }

  if (homeMode === 'summary') {
    renderHomeSummary();
  } else {
    goToQuizStep(typeof startStep === 'number' ? startStep : 0, true);
  }
  syncHomeCtaVisibility();
}

function markQuizCompleted() {
  hasCompletedQuiz = true;
  safeSetStorage('speakeasy-quiz-done', 'true');
}

const QUIZ_STEP_COPY = [
  {
    title: () => tl('어느 지역을 찾으시나요?', 'Where are you heading?', 'どのエリアでお探しですか？'),
    helper: () => tl('방문하고 싶은 지역을 선택해 주세요. 전국 전체에서 찾을 수도 있어요.', 'Pick the area you’d like to explore, or browse across South Korea.', '訪れたいエリアを選んでください。韓国全体から探すこともできます。')
  },
  {
    title: () => tl('분위기', 'Atmosphere', '雰囲気'),
    helper: () => tl('당신이 원하는 바 공간의 분위기를 이야기해 주세요.', 'Tell us the kind of mood and energy you’re in for tonight.', '今夜過ごしたいバー空間の雰囲気を教えてください。')
  },
  {
    title: () => tl('가격대', 'Price Range', '価格帯'),
    helper: () => tl('한 잔 기준으로 부담 없이 즐길 수 있는 가격대를 알려주세요.', 'Let us know your comfortable budget per glass.', '1杯あたり、気軽に楽しめる価格帯を選んでください。')
  },
  {
    title: () => tl('공간', 'Setting', '過ごし方'),
    helper: () => tl('혼자 조용히 즐기고 싶은지, 함께 어울리고 싶은지 알려주세요.', 'Are you unwinding solo at the bar, or sharing drinks with company?', 'ひとりで静かに楽しむか、誰かと語り合うかを選んでください。')
  },
  {
    title: () => tl('위스키 취향', 'Whisky Style', 'ウイスキーの好み'),
    helper: () => tl('가볍고 달콤한 스타일부터 묵직하고 강렬한 풍미까지, 선호하는 느낌을 골라주세요.', 'From light and sweet pours to bold, smoky depth — pick your flavor vibe.', '軽やかで甘い一杯から重厚でスモーキーな味わいまで、お好みをどうぞ。')
  }
];

const QUIZ_READOUTS = {
  mood: [
    () => tl('아주 조용하고 프라이빗한 대화 공간', 'Whisper-quiet & intimate conversation', 'とても静かで落ち着いた隠れ家空間'),
    () => tl('차분하고 아늑한 클래식 바 무드', 'Calm, cozy classic bar mood', '穏やかで心地よいクラシックな空間'),
    () => tl('적당히 여유롭고 균형 잡힌 분위기', 'Relaxed & balanced atmosphere', '程よく心地よいバランスの取れた雰囲気'),
    () => tl('기분 좋은 음악과 활기가 감도는 공간', 'Upbeat energy with lively music', '心地よい音楽と活気のある空間'),
    () => tl('열기 넘치고 트렌디한 소셜 바', 'Vibrant & bustling social energy', 'にぎやかで華やかなソーシャルバー')
  ],
  price: [
    () => tl('부담 없이 즐기는 1만원대 가성비 바', 'Easy-going value pours (~₩10k/glass)', '気軽に楽しめる1万ウォン台のお手頃バー'),
    () => tl('합리적인 1~2만원대 데일리 바', 'Everyday approachable (~₩15–20k/glass)', '日常使いしやすい1〜2万ウォン台'),
    () => tl('퀄리티와 가격의 균형 잡힌 2만원대', 'Balanced quality & price (~₩20–25k/glass)', '質と価格のバランスが良い2万ウォン台'),
    () => tl('특별한 날 어울리는 세련된 고급 바', 'Refined & upscale (~₩25–35k/glass)', '特別な夜にふさわしい上質なバー'),
    () => tl('최상급 바틀과 서비스의 하이엔드 바', 'Top-shelf luxury & rare bottles (₩35k+)', '希少ボトルと極上の空間（3.5万ウォン〜）')
  ],
  space: [
    () => tl('혼술에 최적인 바텐더 앞 카운터 좌석', 'Ideal for solo sipping at the counter', 'ひとり飲みに最適なカウンター中心'),
    () => tl('혼자서도, 둘이서도 편안한 아담한 공간', 'Cozy for solo visits or a quiet duo', 'ひとりでもふたりでも居心地の良い空間'),
    () => tl('데이트나 소규모 대화에 딱 좋은 자리', 'Great for dates & intimate catch-ups', 'デートや少人数にぴったりの席'),
    () => tl('친구들과 여유롭게 어울리기 좋은 테이블', 'Comfortable tables for small groups', '友人とゆったり過ごせるテーブル席'),
    () => tl('여럿이 함께 즐기기 좋은 넉넉한 라운지', 'Spacious lounge built for groups', '大人数でも楽しめる開放的なラウンジ')
  ],
  taste: [
    () => tl('가볍고 달콤해 입문자도 편한 스타일', 'Light, sweet & super beginner-friendly', '軽やかで甘く、初心者にも優しいスタイル'),
    () => tl('부드러운 과일·꿀·바닐라 향 위주', 'Smooth orchard fruit, honey & vanilla', 'フルーティーで蜂蜜・バニラ香る味わい'),
    () => tl('다양한 스타일을 고루 즐기는 밸런스', 'Well-rounded mix of classic styles', '幅広いスタイルをバランスよく楽しむ'),
    () => tl('깊은 셰리 오크와 묵직한 풍미', 'Rich sherry oak & full-bodied depth', '濃厚なシェリー樽と深みのあるボディ'),
    () => tl('강렬한 피트 스모크·고도수 매니아 취향', 'Bold Islay smoke & high-proof pours', '力強いピートスモーク・高アルコール派')
  ]
};

function updateQuizReadout(key) {
  const el = document.getElementById('quizReadout-' + key);
  if (!el || !QUIZ_READOUTS[key]) return;
  const val = Math.max(1, Math.min(5, Number(state.prefs[key]) || 1));
  const fn = QUIZ_READOUTS[key][val - 1];
  if (fn) el.textContent = fn();
}

function updateAllQuizReadouts() {
  ['mood', 'price', 'space', 'taste'].forEach(updateQuizReadout);
}

function updateQuizStepChrome() {
  const counterEl = document.getElementById('quizStepCounter');
  if (counterEl) {
    counterEl.textContent = '0' + (homeQuizStep + 1) + ' / 0' + HOME_QUIZ_TOTAL;
  }
  document.querySelectorAll('#quizProgressSegs .quiz-seg').forEach((seg, idx) => {
    seg.classList.toggle('active', idx === homeQuizStep);
    seg.classList.toggle('done', idx < homeQuizStep);
  });

  const prevBtn = document.getElementById('quizPrevBtn');
  const mainLabel = document.getElementById('ctaMainLabel');
  const iconSearch = document.getElementById('ctaIconSearch');
  const iconNext = document.getElementById('ctaIconNext');
  const countEl = document.getElementById('ctaCount');
  const isLast = homeQuizStep === HOME_QUIZ_TOTAL - 1;

  if (prevBtn) {
    prevBtn.classList.toggle('hidden', homeQuizStep === 0);
    prevBtn.setAttribute('aria-label', tl('이전 단계', 'Previous step', '前の質問へ'));
  }
  if (mainLabel) {
    mainLabel.textContent = isLast ? t('homeCta') : tl('다음', 'Next', '次へ');
  }
  if (iconSearch) iconSearch.style.display = isLast ? '' : 'none';
  if (iconNext) iconNext.style.display = isLast ? 'none' : '';
  if (countEl) countEl.style.display = isLast ? '' : 'none';
}

function goToQuizStep(nextStep, instant) {
  const target = Math.max(0, Math.min(HOME_QUIZ_TOTAL - 1, nextStep));
  const steps = Array.from(document.querySelectorAll('#quizStage .quiz-step'));
  const prevStep = homeQuizStep;
  const prevEl = steps[prevStep];
  const nextEl = steps[target];
  if (!nextEl) return;

  homeQuizStep = target;
  updateQuizStepChrome();

  if (instant || prevStep === target) {
    steps.forEach((el, idx) => {
      el.classList.remove('enter-from-right', 'enter-from-left', 'exit-to-left', 'exit-to-right');
      el.classList.toggle('active', idx === target);
    });
    positionAllOrbs(true);
    return;
  }

  const goingForward = target > prevStep;
  steps.forEach(el => el.classList.remove('enter-from-right', 'enter-from-left', 'exit-to-left', 'exit-to-right'));

  if (prevEl) {
    prevEl.classList.remove('active');
    prevEl.classList.add(goingForward ? 'exit-to-left' : 'exit-to-right');
  }

  nextEl.classList.add(goingForward ? 'enter-from-right' : 'enter-from-left');
  void nextEl.offsetWidth;
  nextEl.classList.remove('enter-from-right', 'enter-from-left');
  nextEl.classList.add('active');

  // Position magnetic orb cleanly inside the newly revealed step
  const track = nextEl.querySelector('.slider-track');
  if (track) {
    const pos = parseInt(track.dataset.selected, 10) || 0;
    positionOrb(track, pos, true);
  }

  // Quietly warm up top matched bar photos when reaching the final step so Results load instantly!
  if (target === HOME_QUIZ_TOTAL - 1 && typeof prefetchBarPhotos === 'function') {
    prefetchBarPhotos(getFilteredBars(false), 8);
  }

  clearTimeout(window.__quizStepCleanup);
  window.__quizStepCleanup = setTimeout(() => {
    steps.forEach((el, idx) => {
      if (idx !== homeQuizStep) {
        el.classList.remove('exit-to-left', 'exit-to-right', 'enter-from-right', 'enter-from-left');
      }
    });
  }, 360);
}

function updateHomeQuizLanguage() {
  QUIZ_STEP_COPY.forEach((copy, idx) => {
    const tEl = document.getElementById('qTitle' + idx);
    const hEl = document.getElementById('qHelper' + idx);
    if (tEl) tEl.textContent = copy.title();
    if (hEl) hEl.textContent = copy.helper();
  });
  const quickBtn = document.getElementById('quizQuickResultBtn');
  if (quickBtn) {
    quickBtn.textContent = hasCompletedQuiz
      ? tl('이전 기록 보기 ›', 'Back to Saved ›', '保存済みへ戻る ›')
      : tl('바로 결과 보기 ›', 'Skip to Results ›', 'すぐ結果を見る ›');
  }
  updateAllQuizReadouts();
  updateQuizStepChrome();
  updateCtaCount();
  if (homeMode === 'summary') renderHomeSummary();
}

// ===== MAGNETIC WAVE SLIDERS =====
function positionOrb(track, targetPos, instant, prevPos) {
  const dots = track.querySelectorAll('.slider-dot');
  const orb = track.querySelector('.slider-orb');
  const core = track.querySelector('.slider-orb-core');
  const glow = track.querySelector('.slider-track-glow');
  const targetDot = dots[targetPos];
  if (!targetDot || !orb || !core) return;

  const centerX = targetDot.offsetLeft + targetDot.offsetWidth / 2;
  const size = DOT_SIZES[targetPos];

  if (instant) {
    orb.style.transition = 'none';
    core.style.transition = 'none';
    if (glow) glow.style.transition = 'none';
  } else {
    orb.style.transition = '';
    core.style.transition = '';
    if (glow) glow.style.transition = '';
  }

  orb.style.left = centerX + 'px';
  orb.style.width = size.outer + 'px';
  orb.style.height = size.outer + 'px';
  core.style.width = size.inner + 'px';
  core.style.height = size.inner + 'px';

  if (glow) {
    glow.style.left = (targetPos * 25) + '%';
  }

  if (instant) {
    // Force reflow then restore smooth transitions
    void orb.offsetWidth;
    orb.style.transition = '';
    core.style.transition = '';
    if (glow) glow.style.transition = '';
    return;
  }

  // Directional liquid magnetic flow & wave ripple across passed dots
  if (typeof prevPos === 'number' && prevPos !== targetPos) {
    const dir = targetPos > prevPos ? 1 : -1;
    const waveClass = dir > 0 ? 'wave-right' : 'wave-left';

    // Magnetic stretch while traveling
    orb.classList.remove('flowing');
    void orb.offsetWidth;
    orb.classList.add('flowing');
    clearTimeout(orb._flowTimer);
    orb._flowTimer = setTimeout(() => {
      orb.classList.remove('flowing');
    }, 130);

    // Staggered wave along intermediate dots toward target
    const distance = Math.abs(targetPos - prevPos);
    for (let step = 1; step <= distance; step++) {
      const idx = prevPos + dir * step;
      const d = dots[idx];
      if (!d) continue;
      const delay = (step - 1) * 26;
      setTimeout(() => {
        d.classList.remove('wave-right', 'wave-left');
        void d.offsetWidth;
        d.classList.add(waveClass);
      }, delay);
    }
  }
}

function positionAllOrbs(instant) {
  document.querySelectorAll('.slider-track').forEach(track => {
    const pos = parseInt(track.dataset.selected, 10) || 0;
    positionOrb(track, pos, instant);
  });
}

document.querySelectorAll('.slider-track').forEach(track => {
  const key = track.dataset.slider;
  track.querySelectorAll('.slider-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const prevPos = parseInt(track.dataset.selected, 10);
      const nextPos = parseInt(dot.dataset.pos, 10);
      if (prevPos === nextPos) return;
      track.dataset.selected = String(nextPos);
      state.prefs[key] = parseInt(dot.dataset.value, 10);
      safeSetStorage('speakeasy-prefs', JSON.stringify(state.prefs));
      postToNative({ type: 'PREFS', prefs: state.prefs, region: state.region });
      if (typeof scheduleCloudSync === 'function') scheduleCloudSync('prefs');
      positionOrb(track, nextPos, false, prevPos);
      updateQuizReadout(key);
      updateCtaCount();
    });
  });
});

function applyPrefsToUI() {
  document.querySelectorAll('.slider-track').forEach(track => {
    const key = track.dataset.slider;
    const val = state.prefs[key];
    if (typeof val !== 'number') return;
    const matchingDot = track.querySelector('.slider-dot[data-value="' + val + '"]');
    if (matchingDot) {
      const pos = parseInt(matchingDot.dataset.pos, 10);
      track.dataset.selected = String(pos);
      positionOrb(track, pos, true);
    }
  });
  document.querySelectorAll('.location-chip').forEach(chip => {
    chip.classList.toggle('active', chip.dataset.region === state.region);
  });
  updateAllQuizReadouts();
  if (homeMode === 'summary') renderHomeSummary();
}

// ===== MATCHING ALGORITHM =====
function calcMatch(bar) {
  const dMood  = Math.abs(bar.mood  - state.prefs.mood);
  const dPrice = Math.abs(bar.price - state.prefs.price);
  const dSpace = Math.abs(bar.space - state.prefs.space);
  const dTaste = Math.abs(bar.taste - state.prefs.taste);
  const maxDiff = 16;
  const totalDiff = dMood * 1.15 + dPrice * 1.0 + dSpace * 0.9 + dTaste * 0.95;
  const score = Math.round(Math.max(58, Math.min(99, 100 - (totalDiff / maxDiff) * 46)));
  return score;
}

function getFilteredBars(likesOnly) {
  let list = BARS.map(b => ({ ...b, match: calcMatch(b), distKm: getBarDistanceKm(b) }));
  if (likesOnly) {
    list = list.filter(b => state.likes.has(b.id));
  } else if (state.region !== '전체') {
    list = list.filter(b => b.city === state.region || b.region === state.region);
  }
  if (state.sortBy === 'price') {
    list.sort((a, b) => a.price - b.price || b.match - a.match);
  } else if (state.sortBy === 'distance') {
    list.sort((a, b) => {
      const da = a.distKm == null ? 99999 : a.distKm;
      const db = b.distKm == null ? 99999 : b.distKm;
      return da - db || b.match - a.match;
    });
  } else {
    list.sort((a, b) => b.match - a.match);
  }
  return list;
}

function updateCtaCount() {
  const matched = getFilteredBars(false);
  const el = document.getElementById('ctaCount');
  if (el) el.textContent = tl(matched.length + '곳', matched.length + ' bars', matched.length + '軒');
}

// ===== LOCATION CHIPS =====
document.querySelectorAll('.location-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.location-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    state.region = chip.dataset.region;
    safeSetStorage('speakeasy-region', state.region);
    postToNative({ type: 'PREFS', prefs: state.prefs, region: state.region });
    if (typeof scheduleCloudSync === 'function') scheduleCloudSync('region');
    updateCtaCount();
  });
});

// ===== BLUR LOADING TRANSITION -> RESULTS =====
let isLoadingResults = false;
function startSearchTransition() {
  if (isLoadingResults) return;
  isLoadingResults = true;
  // Prefetch & preload top 8 real Google bar photos IN PARALLEL during the 1.15s loading animation!
  if (typeof prefetchBarPhotos === 'function') {
    prefetchBarPhotos(getFilteredBars(false), 8);
  }
  const overlay = document.getElementById('loadingOverlay');
  const pctEl = document.getElementById('loadingPercent');
  pctEl.textContent = '0%';
  overlay.classList.add('active');

  const duration = 1150;
  const start = performance.now();

  function tick(now) {
    const elapsed = now - start;
    const t = Math.min(1, elapsed / duration);
    // Smooth ease-out curve for natural progress feel
    const eased = 1 - Math.pow(1 - t, 2.4);
    const pct = Math.round(eased * 100);
    pctEl.textContent = pct + '%';

    if (t < 1) {
      requestAnimationFrame(tick);
    } else {
      pctEl.textContent = '100%';
      markQuizCompleted();
      setHomeMode('summary');
      setView('results', { resetScroll: true });
      setTimeout(() => {
        overlay.classList.remove('active');
        isLoadingResults = false;
      }, 180);
    }
  }
  requestAnimationFrame(tick);
}

document.getElementById('ctaButton')?.addEventListener('click', () => {
  if (homeQuizStep < HOME_QUIZ_TOTAL - 1) {
    goToQuizStep(homeQuizStep + 1, false);
  } else {
    startSearchTransition();
  }
});
document.getElementById('quizPrevBtn')?.addEventListener('click', () => {
  if (homeQuizStep > 0) goToQuizStep(homeQuizStep - 1, false);
});
document.getElementById('quizQuickResultBtn')?.addEventListener('click', () => {
  if (hasCompletedQuiz) {
    setHomeMode('summary');
  } else {
    startSearchTransition();
  }
});
document.querySelectorAll('#quizProgressSegs .quiz-seg').forEach(seg => {
  seg.addEventListener('click', () => {
    const idx = parseInt(seg.dataset.qjump, 10);
    if (!isNaN(idx)) goToQuizStep(idx, false);
  });
});
setHomeMode(homeMode, 0);
window.addEventListener('resize', () => positionAllOrbs(true));
// Warm top matched bar photos gently on startup if already in summary mode so opening Results is instantaneous
setTimeout(() => {
  if (typeof prefetchBarPhotos === 'function') {
    prefetchBarPhotos(getFilteredBars(false), 6);
  }
}, 500);
document.getElementById('backBtn').addEventListener('click', () => {
  const authEl = document.getElementById('authScreen');
  if (authEl && authEl.classList.contains('open') && typeof closeAuthScreen === 'function') {
    closeAuthScreen();
    return;
  }
  const setEl = document.getElementById('settingsScreen');
  if (setEl && setEl.classList.contains('open') && typeof closeSettingsScreen === 'function') {
    closeSettingsScreen();
    return;
  }
  const fs = document.getElementById('searchFilterScreen');
  if (fs && fs.classList.contains('open') && typeof closeSearchFilterScreen === 'function') {
    closeSearchFilterScreen();
    return;
  }
  if (state.view === 'search' && typeof handleSearchBack === 'function' && handleSearchBack()) return;
  if (state.view === 'guide' && typeof handleGuideBack === 'function' && handleGuideBack()) return;
  if (state.view === 'likes') {
    setView(typeof lastViewBeforeLikes !== 'undefined' && lastViewBeforeLikes ? lastViewBeforeLikes : (typeof getRootTabView === 'function' ? getRootTabView() : 'home'));
    return;
  }
  setView(typeof getRootTabView === 'function' ? getRootTabView() : 'home');
});
document.getElementById('headerLikeBtn').addEventListener('click', () => {
  if (state.view === 'likes') {
    setView(typeof lastViewBeforeLikes !== 'undefined' && lastViewBeforeLikes ? lastViewBeforeLikes : (typeof getRootTabView === 'function' ? getRootTabView() : 'home'));
  } else {
    setView('likes', { resetScroll: true });
  }
});

const sortBarEl = document.getElementById('sortBar');
const viewResultsEl = document.getElementById('viewResults');
if (sortBarEl && viewResultsEl) {
  let sortTouchStartX = 0;
  let sortTouchStartY = 0;
  let sortLastHandled = 0;

  const activateSortBtn = (btn) => {
    if (!btn) return;
    const now = Date.now();
    if (now - sortLastHandled < 220) return;
    sortLastHandled = now;
    document.querySelectorAll('#sortBar .sort-option').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.sortBy = btn.dataset.sort;
    if (state.sortBy === 'distance' && !state.userLocation) {
      requestWebUserLocation(false);
      showToast(tl('현재 위치를 확인해 가까운 순으로 정렬하고 있어요', 'Checking your location to sort by distance…', '現在地を取得して近い順に並べ替えています…'));
    }
    renderResults();
  };

  // Match tap coordinates directly against exact visual button rects so iOS WKWebView never drifts hitbox below text
  const findSortBtnAtPoint = (x, y) => {
    const barRect = sortBarEl.getBoundingClientRect();
    if (barRect.width === 0 || barRect.height === 0) return null;
    if (x < barRect.left - 4 || x > barRect.right + 4 || y < barRect.top - 8 || y > barRect.bottom + 8) {
      return null;
    }
    const btns = Array.from(sortBarEl.querySelectorAll('.sort-option'));
    for (const btn of btns) {
      const r = btn.getBoundingClientRect();
      if (x >= r.left - 3 && x <= r.right + 3) return btn;
    }
    return null;
  };

  viewResultsEl.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    sortTouchStartX = e.touches[0].clientX;
    sortTouchStartY = e.touches[0].clientY;
  }, { passive: true });

  viewResultsEl.addEventListener('touchend', (e) => {
    if (!viewResultsEl.classList.contains('active')) return;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    if (Math.abs(t.clientX - sortTouchStartX) > 16 || Math.abs(t.clientY - sortTouchStartY) > 16) {
      return;
    }
    const btn = findSortBtnAtPoint(t.clientX, t.clientY)
      || (e.target && e.target.closest ? e.target.closest('.sort-option') : null);
    if (!btn) return;
    if (e.cancelable) e.preventDefault();
    activateSortBtn(btn);
  }, { passive: false });

  viewResultsEl.addEventListener('click', (e) => {
    if (!viewResultsEl.classList.contains('active')) return;
    const btn = findSortBtnAtPoint(e.clientX, e.clientY)
      || (e.target && e.target.closest ? e.target.closest('.sort-option') : null);
    if (btn) activateSortBtn(btn);
  });
}
