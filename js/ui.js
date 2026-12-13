// =========================================================================
// ИНТЕРФЕЙС: НАВИГАЦИЯ, ОБРАБОТЧИКИ КЛИКОВ И ОТРИСОВКА ЭТАПОВ 0–4
// =========================================================================

// ---------------------------------------------------------------------
// 10. ОБЩИЕ УТИЛИТЫ (TOAST, КОПИРОВАНИЕ, НАВИГАЦИЯ, СБРОС)
// ---------------------------------------------------------------------
let toastTimeout = null;
function showToast(msg, isWarn = false) {
  const box = document.getElementById('toast-box');
  const icon = document.getElementById('toast-icon');
  document.getElementById('toast-message').textContent = msg;
  icon.className = isWarn
    ? 'fa-solid fa-triangle-exclamation text-amber-400'
    : 'fa-solid fa-circle-check text-ui-lime';
  box.classList.remove('hidden');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => box.classList.add('hidden'), 3200);
}

function copyTextSafe(text, toastMessage) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
    showToast(toastMessage);
  } catch (e) {
    showToast('Не удалось скопировать текст', true);
  }
  document.body.removeChild(textarea);
}

function resetAllState() {
  state = createCleanState();
  syncClientNameUI();
  renderStep0();
  renderStep1();
  renderStep2();
  renderStep3();
  goToStep(0);
  showToast('Диагностика сброшена — можно начинать с нового клиента');
}

function goToStep(stepNum) {
  if (stepNum > 0 && !getCleanClientName()) {
    showToast('Сначала введите имя клиента на Этапе 0', true);
    if (state.currentStep !== 0) {
      goToStep(0);
    }
    const block00 = document.getElementById('block-00-client-name');
    const step0Input = document.getElementById('step0-client-name-input');
    if (block00) block00.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (step0Input) setTimeout(() => step0Input.focus(), 200);
    return;
  }

  state.currentStep = stepNum;

  [0, 1, 2, 3, 4].forEach(idx => {
    const sec = document.getElementById(`screen-${idx}`);
    const nav = document.getElementById(`step-nav-${idx}`);
    const spanClass = idx === 4 ? 'col-span-2 sm:col-span-1 ' : '';
    if (idx === stepNum) {
      sec.classList.remove('hidden');
      nav.className = `${spanClass}px-2.5 py-2 rounded-lg text-xs font-bold transition-all text-center bg-ui-lime text-ui-dark`;
    } else {
      sec.classList.add('hidden');
      nav.className = `${spanClass}px-2.5 py-2 rounded-lg text-xs font-medium transition-all text-center text-slate-300 hover:text-white hover:bg-white/5`;
    }
  });

  const labels = {
    0: 'Этап 0 из 4 • Определение сферы и фиксация гипотезы',
    1: 'Этап 1 из 4 • Точка А: Контекст перемен и инвентаризация опыта',
    2: 'Этап 2 из 4 • Точка Б: Профиль идеального рабочего дня, цели и доход',
    3: 'Этап 3 из 4 • Опыт обучения и критерии выбора курса (УТП)',
    4: 'Этап 4 из 4 • Итог диагностики, резюмирование и памятка'
  };
  const pcts = { 0: '20%', 1: '40%', 2: '60%', 3: '80%', 4: '100%' };

  document.getElementById('subheader-stage-label').textContent = labels[stepNum];
  document.getElementById('subheader-pct-label').textContent = pcts[stepNum];
  document.getElementById('subheader-progress-bar').style.width = pcts[stepNum];

  if (stepNum === 1) renderStep1();
  if (stepNum === 2) renderStep2();
  if (stepNum === 3) renderStep3();
  if (stepNum === 4) renderStep4();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------------------------------------------------------------------
// 11. ЭТАП 0: ЛОГИКА ОПРЕДЕЛЕНИЯ СФЕРЫ И ГИПОТЕЗЫ РОЛИ
// ---------------------------------------------------------------------
function activateSphereNavigator() {
  state.navigatorOpen = !state.navigatorOpen;
  renderStep0();
}

function selectNavigatorAnswer(qId, sphereKey) {
  if (state.navigatorAnswers[qId] === sphereKey) return;
  state.navigatorAnswers[qId] = sphereKey;
  if (qId !== 'nav_q4') state.navigatorAnswers.nav_q4 = null;
  renderStep0();
}

function syncHeaderDirectionUI() {
  const badge = document.getElementById('header-direction-badge');
  if (!badge) return;
  if (state.sphereConfirmed) {
    const dir = getActiveDir();
    badge.textContent = dir.headerBadge;
    document.title = `Ассистент профориентолога • ${dir.name}`;
  } else {
    badge.textContent = 'Направление: Аналитика и IT';
    document.title = 'Ассистент профориентолога • Аналитика и IT';
  }
}

function confirmSphereDirect(dirId) {
  const targetDir = DIRECTIONS[dirId] ? dirId : 'analytics';
  const dirChanged = state.activeDirection !== targetDir;
  state.activeDirection = targetDir;
  state.sphereConfirmed = true;
  ensureExperienceMap(targetDir);

  if (dirChanged) {
    state.initialHypothesis = 'none';
    state.selectedFinalSlot = 'primary';
    state.workstyle.ws_comm = null;
    state.workstyle.ws_interest = null;
    state.workstyle.ws_tech = null;
    state.workstyle.ws_motive = null;
  }

  syncHeaderDirectionUI();
  renderStep0();
  setTimeout(() => {
    const b02 = document.getElementById('block-02-hypothesis');
    if (b02) b02.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 60);
}

function selectHypothesisRole(roleId) {
  state.initialHypothesis = roleId;
  renderStep0();
}

function renderStep0() {
  syncHeaderDirectionUI();

  const navPanel = document.getElementById('sphere-navigator-panel');
  const navToggleLabel = document.getElementById('navigator-toggle-label');
  const btnOpenNav = document.getElementById('btn-open-navigator');

  if (state.navigatorOpen) {
    navPanel.classList.remove('hidden');
    navToggleLabel.textContent = 'Свернуть вопросы ↑';
    btnOpenNav.className = 'w-full text-left rounded-[24px] p-5 border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-ui-blue bg-white shadow-sm';
  } else {
    navPanel.classList.add('hidden');
    navToggleLabel.textContent = 'Открыть 3 вопроса →';
    btnOpenNav.className = 'w-full text-left rounded-[24px] p-5 border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-ui-border bg-ui-soft hover:border-ui-blue hover:bg-white';
  }

  const qWrap = document.getElementById('sphere-navigator-questions');
  const openHints = new Set(
    Array.from(qWrap.querySelectorAll('details[open]'), hint => hint.dataset.question)
  );
  qWrap.innerHTML = SPHERE_NAVIGATOR_QUESTIONS.map(q => {
    const picked = state.navigatorAnswers[q.id];
    return `
      <div class="bg-white rounded-[24px] p-5 border border-ui-border space-y-3.5 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">${q.num} • ${q.tag}</span>
          ${picked ? '<span class="text-xs font-bold text-ui-green">✓ Ответ выбран</span>' : ''}
        </div>
        <p class="text-sm sm:text-base font-medium text-ui-dark italic leading-relaxed">${q.script}</p>
        <div class="grid grid-cols-1 gap-2.5">
          ${q.options.map(opt => {
            const isSel = picked === opt.sphere;
            return `
              <button type="button" onclick="selectNavigatorAnswer('${q.id}', '${opt.sphere}')"
                aria-pressed="${isSel}"
                class="w-full text-left rounded-2xl p-3.5 sm:p-4 border-2 transition-all flex items-start gap-3.5 ${
                  isSel
                    ? 'border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm'
                    : 'border-ui-border bg-ui-soft/70 hover:bg-white hover:border-slate-300 text-slate-800'
                }">
                <div class="w-9 h-9 rounded-xl ${isSel ? 'bg-ui-blue text-white' : 'bg-white border border-ui-border text-slate-600'} flex items-center justify-center text-sm shrink-0 mt-0.5">
                  <i class="fa-solid ${opt.icon}"></i>
                </div>
                <div class="self-center font-bold text-xs sm:text-sm">${opt.title}</div>
              </button>
            `;
          }).join('')}
        </div>
        <details data-question="${q.id}" ${openHints.has(q.id) ? 'open' : ''}
          class="rounded-2xl border border-ui-border bg-ui-soft px-4 py-3 text-sm">
          <summary class="cursor-pointer font-bold text-ui-blue">Если клиент затрудняется</summary>
          <p class="mt-2 text-ui-dark italic">${q.hint}</p>
          <ol class="mt-2 list-decimal pl-5 space-y-1 text-slate-700">
            ${q.options.map(opt => `<li>${opt.example}</li>`).join('')}
          </ol>
        </details>
      </div>
    `;
  }).join('');

  renderSphereNavigatorResult();

  const activeCards = [
    { dirId: 'analytics', cardId: 'card-sphere-analytics', iconId: 'icon-sphere-analytics', badgeId: 'badge-sphere-analytics' },
    { dirId: 'it', cardId: 'card-sphere-it', iconId: 'icon-sphere-it', badgeId: 'badge-sphere-it' }
  ];

  activeCards.forEach(item => {
    const card = document.getElementById(item.cardId);
    const icon = document.getElementById(item.iconId);
    const badge = document.getElementById(item.badgeId);
    const isSelected = state.sphereConfirmed && state.activeDirection === item.dirId;

    if (isSelected) {
      card.className = 'cursor-pointer group rounded-[24px] p-5 sm:p-6 border-2 border-ui-blue bg-ui-blueLight/25 shadow-md ring-4 ring-ui-blue/5 transition-all flex flex-col justify-between gap-4';
      icon.className = 'w-11 h-11 rounded-2xl bg-ui-blue text-white flex items-center justify-center text-lg font-bold shrink-0';
      badge.textContent = '✓ Выбрано';
      badge.className = 'px-2.5 py-1 rounded-lg bg-ui-blue text-white font-bold text-xs shrink-0';
    } else {
      card.className = 'cursor-pointer group rounded-[24px] p-5 sm:p-6 border-2 border-ui-border bg-white hover:border-ui-blue shadow-sm transition-all flex flex-col justify-between gap-4';
      icon.className = 'w-11 h-11 rounded-2xl bg-ui-blueLight text-ui-blue flex items-center justify-center text-lg font-bold shrink-0';
      badge.textContent = 'Доступно';
      badge.className = 'px-2.5 py-1 rounded-lg bg-ui-greenLight text-ui-green font-bold text-xs shrink-0';
    }
  });

  const statusPill = document.getElementById('sphere-status-pill');
  const block02 = document.getElementById('block-02-hypothesis');

  if (state.sphereConfirmed) {
    const dir = getActiveDir();
    statusPill.textContent = `✓ Сфера «${dir.name}» подтверждена`;
    statusPill.className = 'px-3 py-1 rounded-full text-xs font-bold bg-ui-greenLight text-ui-green';
    block02.classList.remove('hidden');
    renderBlock02Hypothesis();
  } else {
    statusPill.textContent = 'Ожидает выбора направления';
    statusPill.className = 'px-3 py-1 rounded-full text-xs font-bold bg-ui-bg text-slate-600';
    block02.classList.add('hidden');
  }
}

function renderSphereNavigatorResult() {
  const verdictBox = document.getElementById('sphere-navigator-verdict');
  const answers = SPHERE_NAVIGATOR_QUESTIONS.map(q => state.navigatorAnswers[q.id]);
  if (answers.some(answer => !answer)) {
    verdictBox.classList.add('hidden');
    verdictBox.innerHTML = '';
    return;
  }

  const selectedSpheres = [...new Set(answers)];
  const needsFollowUp = selectedSpheres.length === answers.length;
  const followUpAnswer = state.navigatorAnswers.nav_q4;
  const leadingSphere = needsFollowUp
    ? (selectedSpheres.includes(followUpAnswer) ? followUpAnswer : null)
    : answers.find((sphere, index) => answers.indexOf(sphere) !== index);
  const clearSignal = selectedSpheres.length === 1;

  const followUp = needsFollowUp ? `
    <div class="bg-white rounded-[24px] p-5 border border-ui-border space-y-3.5 shadow-sm">
      <h4 class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">Уточняющий вопрос • С чего начать</h4>
      <p class="text-sm sm:text-base font-medium text-ui-dark italic">${SPHERE_NAVIGATOR_FOLLOW_UP.script}</p>
      <div class="grid gap-2.5">
        ${selectedSpheres.map(sphere => `
          <button type="button" onclick="selectNavigatorAnswer('nav_q4', '${sphere}')" aria-pressed="${leadingSphere === sphere}"
            class="w-full text-left rounded-2xl p-3.5 border-2 font-bold text-xs sm:text-sm text-ui-dark
              ${leadingSphere === sphere ? 'border-ui-blue bg-ui-blueLight/40' : 'border-ui-border bg-ui-soft hover:border-ui-blue'}">
            ${SPHERE_NAVIGATOR_FOLLOW_UP.options[sphere]}
          </button>
        `).join('')}
        ${leadingSphere ? `
          <button type="button" onclick="selectNavigatorAnswer('nav_q4', null)"
            class="justify-self-start px-2 py-1 text-xs font-bold text-ui-blue hover:underline">
            Пока трудно выбрать
          </button>
        ` : ''}
      </div>
    </div>
  ` : '';

  verdictBox.classList.remove('hidden');
  if (!leadingSphere) {
    verdictBox.innerHTML = `
      <div class="space-y-4">
        ${followUp}
        <div class="rounded-[24px] bg-white border border-ui-border p-5 space-y-1.5">
          <h4 class="font-extrabold text-ui-dark text-sm sm:text-base">Приоритет не определён</h4>
          <p class="text-sm text-slate-700">В ответах проявился интерес к нескольким направлениям.</p>
          <ul class="list-disc pl-5 text-sm text-slate-700">
            ${selectedSpheres.map(sphere => `<li>${SPHERE_LABELS[sphere]}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
    return;
  }

  const directionId = leadingSphere === 'dev' ? 'it' : leadingSphere;
  const direction = DIRECTIONS[directionId];
  const directionName = direction?.name || SPHERE_LABELS[leadingSphere];
  verdictBox.innerHTML = `
    <div class="space-y-4">
      ${followUp}
      <div class="rounded-[24px] border p-5 sm:p-6 space-y-3
        ${clearSignal ? 'bg-ui-greenLight border-emerald-200' : 'bg-amber-50 border-amber-200'}">
        <h4 class="font-extrabold text-ui-dark text-sm sm:text-base">
          ${clearSignal ? 'Чёткий сигнал · 3 балла' : 'Слабый сигнал · 2 балла'}
        </h4>
        <p class="text-sm text-slate-700">
          ${clearSignal ? 'Стоит начать с направления' : 'Предварительный вариант —'} <b>«${directionName}»</b>.
          ${clearSignal ? '' : 'Уточните, насколько клиенту интересно это направление.'}
        </p>
        ${direction ? `
          <button type="button" onclick="confirmSphereDirect('${directionId}')"
            class="px-5 py-3 rounded-2xl bg-ui-blue hover:bg-ui-blueHover text-white font-bold text-xs sm:text-sm shadow-sm transition-all">
            Перейти к выбору профессии в направлении «${directionName}» ↓
          </button>
        ` : `
          <p class="text-sm text-slate-700">
            Подбор профессий в этом направлении пока в разработке. Если клиент хочет обсудить доступное направление, выберите его ниже.
          </p>
        `}
      </div>
    </div>
  `;
}

function renderBlock02Hypothesis() {
  const dir = getActiveDir();
  const options = dir.hypothesisOptions;

  const b02Badge = document.getElementById('block02-dir-badge');
  const b02Speech = document.getElementById('block02-dir-speech');
  if (b02Badge) b02Badge.textContent = dir.block02Badge;
  if (b02Speech) b02Speech.textContent = dir.block02Speech;

  const grid = document.getElementById('hypothesis-pills-grid');
  grid.innerHTML = options.map(opt => {
    const isSel = state.initialHypothesis === opt.id;
    return `
      <button type="button" onclick="selectHypothesisRole('${opt.id}')"
        class="w-full text-left rounded-2xl p-4 border-2 transition-all flex items-start gap-3.5 ${
          isSel
            ? 'border-ui-blue bg-ui-blueLight/35 text-ui-dark shadow-sm'
            : 'border-ui-border bg-ui-soft/70 hover:bg-white hover:border-slate-300 text-slate-800'
        }">
        <div class="w-10 h-10 rounded-xl ${isSel ? 'bg-ui-blue text-white' : 'bg-white border border-ui-border text-slate-600'} flex items-center justify-center text-sm shrink-0 mt-0.5">
          <i class="fa-solid ${opt.icon}"></i>
        </div>
        <div class="flex-1">
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold text-sm sm:text-base">${opt.title}</span>
            ${isSel ? '<span class="px-2.5 py-0.5 rounded-md bg-ui-blue text-white text-[11px] font-bold shrink-0">Зафиксировано</span>' : ''}
          </div>
          <p class="text-xs text-slate-600 mt-1 leading-relaxed">${opt.desc}</p>
        </div>
      </button>
    `;
  }).join('');

  const noteEl = document.getElementById('hypothesis-manager-note');
  if (state.initialHypothesis !== 'none' && dir.professions[state.initialHypothesis]) {
    const prof = dir.professions[state.initialHypothesis];
    noteEl.classList.remove('hidden');
    noteEl.innerHTML = `
      <div class="font-bold text-amber-950 mb-1">📌 Памятка менеджеру по роли «${prof.title}»:</div>
      <p>${prof.plainDescription} На финальном экране система сравнит реальную рутину этой роли с ответами клиента и подскажет, стоит ли поддержать выбор или предложить мягкий разворот.</p>
    `;
  } else {
    noteEl.classList.add('hidden');
  }
}

// ---------------------------------------------------------------------
// 12. ЭТАП 1 (ТОЧКА А): КОНТЕКСТ ПЕРЕМЕН + РЕНДЕР 8 КЛАСТЕРОВ + STICKY САЙДБАР
// ---------------------------------------------------------------------
function selectCurrentSphere(sphereId) {
  const context = state.context;
  context.currentSphere = context.currentSphere === sphereId ? null : sphereId;
  renderStep1ContextBlock();
}

const MAX_CHANGE_TRIGGERS = 3;

function toggleChangeTrigger(triggerId) {
  const { triggers } = state.context;
  const index = triggers.indexOf(triggerId);
  if (index !== -1) {
    triggers.splice(index, 1);
  } else if (triggers.length < MAX_CHANGE_TRIGGERS) {
    triggers.push(triggerId);
  }
  renderStep1ContextBlock();
  document.getElementById(`trigger-${triggerId}`)?.focus({ preventScroll: true });
}

function selectSelfAttempt(attemptId) {
  state.context.selfAttempt = attemptId;
  renderStep1();
}

function setExperienceLevel(clusterId, levelNum) {
  const expMap = ensureExperienceMap(state.activeDirection);
  if (!expMap[clusterId]) expMap[clusterId] = { level: 0, attitude: 'like' };
  expMap[clusterId].level = levelNum;
  if (levelNum === 0) {
    expMap[clusterId].attitude = 'like';
  }
  renderStep1();
}

function setExperienceAttitude(clusterId, attitudeKey) {
  const expMap = ensureExperienceMap(state.activeDirection);
  if (!expMap[clusterId]) expMap[clusterId] = { level: 0, attitude: 'like' };
  expMap[clusterId].attitude = attitudeKey;
  renderStep1();
}

function renderChangeTriggerOption(trigger) {
  const { triggers } = state.context;
  const rank = triggers.indexOf(trigger.id);
  const disabled = rank < 0 && triggers.length >= MAX_CHANGE_TRIGGERS;
  const colors = rank === 0
    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 accent-emerald-600'
    : rank > 0
      ? 'border-yellow-400 bg-yellow-50 text-yellow-900 accent-yellow-600'
      : 'border-ui-border bg-ui-soft/70 text-slate-800';
  return `
    <label class="flex items-center gap-3 rounded-2xl px-4 py-3 border-2 text-xs sm:text-sm font-semibold ${colors}
      ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}">
      <input type="checkbox" id="trigger-${trigger.id}" class="w-4 h-4 shrink-0"
        onchange="toggleChangeTrigger('${trigger.id}')" ${rank >= 0 ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
      <span>${trigger.label}
        ${rank >= 0 ? `<span class="block text-xs font-bold">${rank === 0 ? 'Главная' : 'Дополнительная'}</span>` : ''}
      </span>
    </label>
  `;
}

function renderStep1ContextBlock() {
  const box = document.getElementById('step1-context-block');
  if (!box) return;

  const context = state.context;
  const hasOtherTrigger = context.triggers.includes('other');

  box.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-ui-border pb-4">
      <div>
        <span class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">Блок 1.0 • Контекст Точки А</span>
        <h2 class="text-lg sm:text-xl font-bold text-ui-dark mt-0.5">Контекст и причины перемен</h2>
      </div>
      <span class="px-3 py-1 rounded-full text-xs font-bold bg-ui-blueLight text-ui-blue">
        3 последовательных вопроса
      </span>
    </div>

    <!-- Подблок 1: Текущая сфера / роль (строго 1 вопрос) -->
    <div class="space-y-3">
      <div class="text-xs sm:text-sm font-bold text-ui-dark">1. Текущая сфера / должность клиента</div>
      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «Расскажите коротко, чем вы сейчас занимаетесь. Если работаете — в какой сфере и кем?»
        </p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        ${CURRENT_SPHERES.map(sp => {
          const isSel = state.context.currentSphere === sp.id;
          return `
            <button type="button" onclick="selectCurrentSphere('${sp.id}')" aria-pressed="${isSel}"
              class="text-left rounded-2xl p-3.5 border-2 transition-all flex items-center gap-3 ${
                isSel
                  ? 'border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white hover:border-slate-300 text-slate-700'
              }">
              <div class="w-9 h-9 rounded-xl ${isSel ? 'bg-ui-blue text-white' : 'bg-white border border-ui-border text-slate-500'} flex items-center justify-center text-xs shrink-0">
                <i class="fa-solid ${sp.icon}"></i>
              </div>
              <div class="min-w-0">
                <div class="text-xs sm:text-sm font-bold leading-snug">${sp.label}</div>
                <div class="text-[11px] text-slate-500 truncate">${sp.sub}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
      ${context.currentSphere === 'other' ? `
        <label class="block text-xs sm:text-sm font-semibold text-ui-dark">
          Уточните сферу или должность <span class="font-normal text-slate-500">(необязательно)</span>
          <input type="text" value="${escapeHtml(context.sphereNote)}" oninput="state.context.sphereNote = this.value"
            class="mt-1 block w-full rounded-xl border border-ui-border px-3 py-2 font-normal">
        </label>
      ` : ''}
    </div>

    <!-- Подблок 2: Причины перемен -->
    <div class="space-y-3 pt-4 border-t border-ui-border">
      <div class="text-xs sm:text-sm font-bold text-ui-dark">2. Причины перемен</div>
      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «Что подтолкнуло вас задуматься о смене профессии или развитии новых навыков? Что из этого для вас сейчас важнее всего?»
        </p>
      </div>
      <p class="text-xs text-slate-600">Отметьте до трёх причин. Первая станет главной. Чтобы изменить порядок, снимите галочки и отметьте причины заново.</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="group" aria-label="Причины перемен">
        ${CHANGE_TRIGGERS.map(renderChangeTriggerOption).join('')}
      </div>

      ${hasOtherTrigger ? `
        <label class="block text-xs sm:text-sm font-semibold text-ui-dark">
          Уточните причину <span class="font-normal text-slate-500">(необязательно)</span>
          <input type="text" value="${escapeHtml(context.triggerNote)}" oninput="state.context.triggerNote = this.value"
            class="mt-1 block w-full rounded-xl border border-ui-border px-3 py-2 font-normal">
        </label>
      ` : ''}
    </div>

    <!-- Подблок 3: Опыт самостоятельных попыток (строго 1 вопрос) -->
    <div class="space-y-3 pt-4 border-t border-ui-border">
      <div class="text-xs sm:text-sm font-bold text-ui-dark">3. Опыт самостоятельных попыток</div>
      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «Пробовали ли вы уже осваивать новое направление самостоятельно — по статьям, видео или другим материалам?»
        </p>
      </div>
      <div class="space-y-2">
        ${SELF_ATTEMPT_OPTIONS.map(opt => {
          const isSel = state.context.selfAttempt === opt.id;
          return `
            <button type="button" onclick="selectSelfAttempt('${opt.id}')"
              class="w-full text-left rounded-2xl p-3.5 sm:p-4 border-2 transition-all flex items-start gap-3 ${
                isSel
                  ? 'border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white hover:border-slate-300 text-slate-800'
              }">
              <span class="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                isSel ? 'border-ui-blue bg-ui-blue text-white' : 'border-slate-300 bg-white'
              }">
                ${isSel ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
              </span>
              <div class="space-y-0.5">
                <div class="text-xs sm:text-sm font-bold">${opt.title}</div>
                <p class="text-xs text-slate-600 leading-relaxed">${opt.desc}</p>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <details id="consultation-prompts" class="rounded-2xl border border-ui-border bg-ui-soft p-4"
      ${context.promptsOpen ? 'open' : ''} ontoggle="if (this.isConnected) state.context.promptsOpen = this.open">
      <summary class="cursor-pointer text-sm font-bold text-ui-blue">💬 Дополнительные вопросы для консультации</summary>
      <p class="mt-3 text-xs text-slate-600">Используйте по необходимости. Выберите вопросы, которые помогут лучше понять ситуацию клиента.</p>
      <ul class="my-3 pl-5 list-disc space-y-1.5 text-sm text-ui-dark">
        <li>Какие задачи вы выполняете на текущей работе или выполняли на предыдущей?</li>
        <li>Что вам нравится в вашей работе, а что хотелось бы изменить?</li>
        <li>Что именно заставило вас задуматься о смене профессии или развитии новых навыков?</li>
        <li>Как давно вы об этом думаете?</li>
        <li>Что до сих пор мешало сделать первый шаг?</li>
        <li>Что изменилось сейчас?</li>
      </ul>
      <label class="block text-sm font-semibold text-ui-dark">Заметки менеджера
        <span class="text-xs font-normal text-slate-500">(необязательно, только для менеджера и CRM)</span>
        <textarea rows="4" oninput="state.context.consultationNotes = this.value"
          placeholder="Зафиксируйте важные детали разговора с клиентом"
          class="mt-2 block w-full rounded-xl border border-ui-border px-3 py-2 font-normal">${escapeHtml(context.consultationNotes)}</textarea>
      </label>
    </details>
  `;
}

function renderStep1() {
  const dir = getActiveDir();
  const expMap = ensureExperienceMap(dir.id);
  const introEl = document.getElementById('step1-exp-intro-speech');
  if (introEl) introEl.textContent = dir.step1IntroSpeech;

  renderStep1ContextBlock();

  const container = document.getElementById('step1-clusters-column');
  container.innerHTML = dir.experienceClusters.map(cluster => {
    const ans = expMap[cluster.id] || { level: 0, attitude: 'like' };
    const hasExp = ans.level > 0;

    const badgeHtml = ans.level === 2
      ? '<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-ui-greenLight text-ui-green">Уверенная практика</span>'
      : ans.level === 1
      ? '<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-ui-blueLight text-ui-blue">Базовый опыт</span>'
      : '<span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500">Нет опыта</span>';

    return `
      <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-ui-blueLight text-ui-blue flex items-center justify-center text-xs font-bold shrink-0">
              <i class="fa-solid ${cluster.icon}"></i>
            </div>
            <h3 class="text-base sm:text-lg font-bold text-ui-dark">
              ${cluster.num}. ${cluster.title}
            </h3>
          </div>
          ${badgeHtml}
        </div>

        <!-- Речь менеджера -->
        <div class="speech-bubble rounded-2xl p-4 space-y-1">
          <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
          <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">${cluster.managerQuestion}</p>
        </div>

        <!-- 3 верхнеуровневые карточки уровня опыта (без вложенных чекбоксов) -->
        <div class="space-y-2.5">
          ${[0, 1, 2].map(lvlCode => {
            const lvlData = cluster.levels[lvlCode];
            const isSel = ans.level === lvlCode;

            let cardStyle = 'border border-ui-border bg-ui-soft/70 hover:bg-white hover:border-slate-300 text-slate-800';
            let dotStyle = 'border-slate-300 bg-white';
            if (isSel && lvlCode === 2) {
              cardStyle = 'border-2 border-ui-green bg-ui-greenLight/45 text-ui-dark shadow-sm';
              dotStyle = 'border-ui-green bg-ui-green text-white';
            } else if (isSel && lvlCode === 1) {
              cardStyle = 'border-2 border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm';
              dotStyle = 'border-ui-blue bg-ui-blue text-white';
            } else if (isSel && lvlCode === 0) {
              cardStyle = 'border-2 border-slate-500 bg-slate-100/80 text-ui-dark';
              dotStyle = 'border-slate-600 bg-slate-600 text-white';
            }

            return `
              <button type="button" onclick="setExperienceLevel('${cluster.id}', ${lvlCode})"
                class="w-full text-left rounded-2xl p-4 transition-all flex items-start gap-3.5 ${cardStyle}">
                <span class="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${dotStyle}">
                  ${isSel ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
                </span>
                <div class="flex-1 space-y-0.5">
                  <div class="font-bold text-xs sm:text-sm">${lvlData.title}</div>
                  <p class="text-xs text-slate-600 leading-relaxed">${lvlData.desc}</p>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <!-- 3-позиционный переключатель отношения к задачам (только при наличии опыта) -->
        ${hasExp ? `
          <div class="rounded-2xl bg-ui-soft border border-ui-border p-4 sm:p-5 space-y-3.5 fade-in">
            <div class="space-y-1">
              <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">
                💬 Уточнение менеджера (вектор в будущее)
              </div>
              <p class="text-xs sm:text-sm font-semibold text-ui-dark leading-relaxed">
                «Готовы ли вы взять эти задачи в вашу будущую профессию, относитесь нейтрально или хотите оставить позади?»
              </p>
              <p class="text-xs text-slate-500 leading-relaxed">
                💡 <b>Подсказка менеджеру:</b> напомните клиенту, что если задачи не приносили удовольствия раньше — это еще не значит, что они не нравятся в принципе: возможно, их было слишком много, они были однотипными или не хватало современных инструментов.
              </p>
            </div>

            <div class="grid grid-cols-1 gap-2">
              <button type="button" onclick="setExperienceAttitude('${cluster.id}', 'like')"
                class="w-full text-left px-4 py-3 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all flex items-center justify-between ${
                  ans.attitude === 'like'
                    ? 'border-ui-green bg-ui-green text-white shadow-sm'
                    : 'border-ui-border bg-white text-slate-700 hover:border-emerald-300'
                }">
                <span>💚 Нравится / Беру в будущее</span>
                ${ans.attitude === 'like' ? '<i class="fa-solid fa-check text-xs"></i>' : ''}
              </button>

              <button type="button" onclick="setExperienceAttitude('${cluster.id}', 'neutral')"
                class="w-full text-left px-4 py-3 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all flex items-center justify-between ${
                  ans.attitude === 'neutral'
                    ? 'border-ui-blue bg-ui-blue text-white shadow-sm'
                    : 'border-ui-border bg-white text-slate-700 hover:border-blue-300'
                }">
                <span>⚖️ Нейтрально / Готов(а), если в меру и с нормальными инструментами</span>
                ${ans.attitude === 'neutral' ? '<i class="fa-solid fa-check text-xs"></i>' : ''}
              </button>

              <button type="button" onclick="setExperienceAttitude('${cluster.id}', 'leave')"
                class="w-full text-left px-4 py-3 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all flex items-center justify-between ${
                  ans.attitude === 'leave'
                    ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                    : 'border-ui-border bg-white text-slate-700 hover:border-rose-300'
                }">
                <span>🛑 Устал(а) / Хочу свести к минимуму</span>
                ${ans.attitude === 'leave' ? '<i class="fa-solid fa-check text-xs"></i>' : ''}
              </button>
            </div>
          </div>
        ` : ''}
      </article>
    `;
  }).join('');

  renderStickySidebar('step1-sticky-sidebar', 1);
}

// ---------------------------------------------------------------------
// 13. ЭТАП 2 (ТОЧКА Б): РЕНДЕР ВОПРОСОВ 2.1 – 2.8 + STICKY САЙДБАР
// ---------------------------------------------------------------------
function selectWorkstyleOption(qId, optId) {
  if (qId === 'ws_income' && optId !== state.workstyle.ws_income) {
    state.workstyle.ws_growth = null;
  }
  state.workstyle[qId] = optId;
  renderStep2();
}

function toggleFearOption(fearId) {
  if (fearId === 'no_fears') {
    state.workstyle.ws_fears = ['no_fears'];
  } else {
    state.workstyle.ws_fears = state.workstyle.ws_fears.filter(x => x !== 'no_fears');
    const idx = state.workstyle.ws_fears.indexOf(fearId);
    if (idx > -1) state.workstyle.ws_fears.splice(idx, 1);
    else state.workstyle.ws_fears.push(fearId);
  }
  renderStep2();
}

function validateAndGoStep3() {
  const missing = getActiveDir().workstyleQuestions.filter(q => !state.workstyle[q.id]);
  if (missing.length > 0) {
    showToast(`Ответьте на «${missing[0].num}», чтобы перейти к следующему этапу`, true);
    const card = document.getElementById(`ws-card-${missing[0].id}`);
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  goToStep(3);
}

function renderStep2() {
  const container = document.getElementById('step2-questions-column');
  if (!container) return;

  const wsHtml = getActiveDir().workstyleQuestions.map(q => {
    const picked = state.workstyle[q.id];
    return `
      <article id="ws-card-${q.id}" class="bg-white rounded-[24px] p-5 sm:p-6 border ${picked ? 'border-ui-border' : 'border-amber-300'} shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">
            ${q.num} • ${q.tag}
          </span>
          ${picked
            ? '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-ui-greenLight text-ui-green">✓ Зафиксировано</span>'
            : '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800">Обязательный вопрос</span>'
          }
        </div>

        <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">${q.title}</h3>

        <div class="speech-bubble rounded-2xl p-4 space-y-1">
          <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
          <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">${q.managerScript}</p>
        </div>

        <div class="space-y-2.5">
          ${q.options.map(opt => {
            const isSel = picked === opt.id;
            return `
              <button type="button" onclick="selectWorkstyleOption('${q.id}', '${opt.id}')"
                class="w-full text-left rounded-2xl p-4 sm:p-5 border-2 transition-all flex items-start gap-3.5 ${
                  isSel
                    ? 'border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm'
                    : 'border-ui-border bg-ui-soft/70 hover:bg-white hover:border-slate-300 text-slate-800'
                }">
                <div class="w-10 h-10 rounded-xl ${isSel ? 'bg-ui-blue text-white' : 'bg-white border border-ui-border text-slate-600'} flex items-center justify-center text-base shrink-0 mt-0.5">
                  <i class="fa-solid ${opt.icon}"></i>
                </div>
                <div class="flex-1 space-y-1">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md ${
                      isSel ? 'bg-ui-blue text-white' : 'bg-white border border-ui-border text-slate-600'
                    }">
                      ${opt.badge}
                    </span>
                    ${isSel ? '<span class="text-xs font-bold text-ui-blue">✓ Выбрано</span>' : ''}
                  </div>
                  <div class="font-bold text-sm sm:text-base pt-0.5">${opt.title}</div>
                  <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${opt.desc}</p>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </article>
    `;
  }).join('');

  // Вопрос 2.5 (ОТДЕЛЬНАЯ карточка, строго 1 вопрос): Срок реализации цели
  const q25Html = `
    <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">
          Вопрос 2.5 • Горизонт старта
        </span>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-ui-greenLight text-ui-green">✓ Зафиксировано</span>
      </div>

      <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">
        Срок реализации цели
      </h3>

      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «Когда вы хотели бы уже начать работать на новом месте или приступить к задачам в новой профессии?»
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        ${TIMELINE_OPTIONS.map(t => {
          const isSel = state.workstyle.ws_timeline === t.id;
          return `
            <button type="button" onclick="selectWorkstyleOption('ws_timeline', '${t.id}')"
              class="text-left rounded-2xl p-3.5 border-2 text-xs sm:text-sm font-bold transition-all ${
                isSel
                  ? 'border-ui-blue bg-ui-blue text-white shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white text-slate-800'
              }">
              ${t.label}
            </button>
          `;
        }).join('')}
      </div>
    </article>
  `;

  // Вопрос 2.6 (ОТДЕЛЬНАЯ карточка, строго 1 вопрос, множественный выбор): Главный барьер / страх перехода
  const q26Html = `
    <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">
          Вопрос 2.6 • Главный барьер перехода
        </span>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${state.workstyle.ws_fears.length > 0 ? 'bg-ui-greenLight text-ui-green' : 'bg-ui-bg text-slate-500'}">
          ${state.workstyle.ws_fears.length > 0 ? `✓ Выбрано: ${state.workstyle.ws_fears.length}` : 'Мультивыбор'}
        </span>
      </div>

      <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">
        Главный барьер / страх перехода
      </h3>

      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «Есть ли сейчас какие-то опасения или страхи, связанные с освоением новой профессии?»
        </p>
      </div>

      <div class="grid grid-cols-1 gap-2.5">
        ${FEAR_OPTIONS.map(f => {
          const isSel = state.workstyle.ws_fears.includes(f.id);
          return `
            <button type="button" onclick="toggleFearOption('${f.id}')"
              class="w-full text-left rounded-2xl p-3.5 sm:p-4 border-2 transition-all flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
                isSel
                  ? 'border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white text-slate-700'
              }">
              <span>${f.label}</span>
              <span class="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                isSel ? 'border-ui-blue bg-ui-blue text-white' : 'border-slate-300 bg-white'
              }">
                ${isSel ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
              </span>
            </button>
          `;
        }).join('')}
      </div>
    </article>
  `;

  // Вопрос 2.7. Желаемый доход и зависящий от него вопрос 2.8.
  const income = INCOME_RANGES.find(i => i.id === state.workstyle.ws_income);
  const hasTarget = income?.min != null;
  const growthOptions = CURRENT_GROWTH_OPTIONS.filter(g => !g.requiresTarget || hasTarget);
  const q27Html = `
    <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">
          Вопрос 2.7 • Желаемый уровень дохода
        </span>
      ${income ? `
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-ui-greenLight text-ui-green">✓ Зафиксировано</span>
      ` : ''}
      </div>

      <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">
        Доход в месяц в новой профессии
      </h3>

      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «На какой ежемесячный доход вы хотели бы выйти в течение первых двух лет работы в новой профессии? Можно назвать примерно.»
        </p>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${INCOME_RANGES.map(inc => {
          const isSel = state.workstyle.ws_income === inc.id;
          return `
            <button type="button" onclick="selectWorkstyleOption('ws_income', '${inc.id}')" aria-pressed="${isSel}"
              class="px-3 py-3 rounded-2xl border-2 text-xs sm:text-sm font-mono font-bold text-center transition-all ${
                isSel
                  ? 'border-ui-blue bg-ui-blue text-white shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white text-slate-800'
              }">
              ${inc.label}
            </button>
          `;
        }).join('')}
      </div>
    </article>
  `;

  // Вопрос 2.8 (ОТДЕЛЬНАЯ карточка, строго 1 вопрос): Перспектива роста на текущем месте
  const q28Html = `
    <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">
          Вопрос 2.8 • Возможности роста на текущем месте
        </span>
      ${state.workstyle.ws_growth ? `
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-ui-greenLight text-ui-green">✓ Зафиксировано</span>
      ` : ''}
      </div>

      <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">
        Рост дохода в нынешней сфере
      </h3>

      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          ${hasTarget
            ? '«Как вам кажется, насколько реально выйти на такой доход в те же сроки, если продолжать работать в вашей нынешней сфере?»'
            : '«Как вы в целом оцениваете возможности роста дохода в вашей нынешней сфере?»'}
        </p>
      </div>

      <div class="space-y-2">
        ${growthOptions.map(gr => {
          const isSel = state.workstyle.ws_growth === gr.id;
          return `
            <button type="button" onclick="selectWorkstyleOption('ws_growth', '${gr.id}')" aria-pressed="${isSel}"
              class="w-full text-left rounded-2xl p-3.5 sm:p-4 border-2 transition-all flex items-start gap-3 ${
                isSel
                  ? 'border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white text-slate-800'
              }">
              <span class="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                isSel ? 'border-ui-blue bg-ui-blue text-white' : 'border-slate-300 bg-white'
              }">
                ${isSel ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
              </span>
              <div class="space-y-0.5">
                <div class="text-xs sm:text-sm font-bold">${gr.title}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    </article>
  `;

  container.innerHTML = wsHtml + q25Html + q26Html + q27Html + q28Html;
  renderStickySidebar('step2-sticky-sidebar', 2);
}

// ---------------------------------------------------------------------
// 14. ЭТАП 3: ОПЫТ ОБУЧЕНИЯ И КРИТЕРИИ ВЫБОРА КУРСА (5 ОДИНОЧНЫХ ВОПРОСОВ)
// ---------------------------------------------------------------------
function selectLearningExp(val) {
  state.learning.lr_exp = val;
  if (val === 'no_recent') {
    state.learning.lr_liked = ['no_positive'];
    state.learning.lr_disliked = ['all_good'];
    state.learning.lr_result = 'no_exp';
  } else {
    state.learning.lr_liked = state.learning.lr_liked.filter(x => x !== 'no_positive');
    state.learning.lr_disliked = state.learning.lr_disliked.filter(x => x !== 'all_good');
    if (state.learning.lr_result === 'no_exp') {
      state.learning.lr_result = 'partial_no_system';
    }
  }
  renderStep3();
}

function toggleLearningLiked(chipId) {
  if (chipId === 'no_positive') {
    state.learning.lr_liked = ['no_positive'];
  } else {
    state.learning.lr_liked = state.learning.lr_liked.filter(x => x !== 'no_positive');
    const idx = state.learning.lr_liked.indexOf(chipId);
    if (idx > -1) state.learning.lr_liked.splice(idx, 1);
    else state.learning.lr_liked.push(chipId);
  }
  renderStep3();
}

function toggleLearningDisliked(chipId) {
  if (chipId === 'all_good') {
    state.learning.lr_disliked = ['all_good'];
  } else {
    state.learning.lr_disliked = state.learning.lr_disliked.filter(x => x !== 'all_good');
    const idx = state.learning.lr_disliked.indexOf(chipId);
    if (idx > -1) state.learning.lr_disliked.splice(idx, 1);
    else state.learning.lr_disliked.push(chipId);
  }
  renderStep3();
}

function selectLearningResult(val) {
  state.learning.lr_result = val;
  renderStep3();
}

function toggleUtpPillar(pillarId) {
  const idx = state.learning.lr_utp.indexOf(pillarId);
  if (idx > -1) {
    state.learning.lr_utp.splice(idx, 1);
  } else {
    state.learning.lr_utp.push(pillarId);
  }
  renderStep3();
}

function renderStep3() {
  const container = document.getElementById('step3-learning-column');
  if (!container) return;

  const hasRecentExp = state.learning.lr_exp !== 'no_recent';

  const expandedLearningBlocks = hasRecentExp ? `
    <!-- Вопрос 3.2 (ОТДЕЛЬНАЯ карточка, строго 1 вопрос): Что особенно понравилось -->
    <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-4 fade-in">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">Вопрос 3.2 • Позитивный опыт</span>
        <span class="text-[11px] text-slate-400 font-semibold">Мультивыбор</span>
      </div>
      <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">Что особенно понравилось в прошлом обучении</h3>
      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «Что вам особенно понравилось и помогло в этом обучении?»
        </p>
      </div>
      <div class="grid grid-cols-1 gap-2">
        ${LEARNING_LIKED_CHIPS.map(ch => {
          const isSel = state.learning.lr_liked.includes(ch.id);
          return `
            <button type="button" onclick="toggleLearningLiked('${ch.id}')"
              class="w-full text-left rounded-2xl px-4 py-3.5 border-2 transition-all flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
                isSel
                  ? 'border-ui-green bg-ui-green text-white shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white text-slate-800'
              }">
              <span>${ch.label}</span>
              <span class="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                isSel ? 'border-white bg-white/20 text-white' : 'border-slate-300 bg-white'
              }">
                ${isSel ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
              </span>
            </button>
          `;
        }).join('')}
      </div>
    </article>

    <!-- Вопрос 3.3 (ОТДЕЛЬНАЯ карточка, строго 1 вопрос): Что хотелось бы поменять -->
    <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-4 fade-in">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">Вопрос 3.3 • Точки разочарования</span>
        <span class="text-[11px] text-slate-400 font-semibold">Мультивыбор</span>
      </div>
      <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">Что хотелось бы поменять в обучении</h3>
      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «А что в этом обучении не устраивало или чего вам больше всего не хватало?»
        </p>
      </div>
      <div class="grid grid-cols-1 gap-2">
        ${LEARNING_DISLIKED_CHIPS.map(ch => {
          const isSel = state.learning.lr_disliked.includes(ch.id);
          return `
            <button type="button" onclick="toggleLearningDisliked('${ch.id}')"
              class="w-full text-left rounded-2xl px-4 py-3.5 border-2 transition-all flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
                isSel
                  ? 'border-ui-blue bg-ui-blue text-white shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white text-slate-800'
              }">
              <span>${ch.label}</span>
              <span class="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                isSel ? 'border-white bg-white/20 text-white' : 'border-slate-300 bg-white'
              }">
                ${isSel ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
              </span>
            </button>
          `;
        }).join('')}
      </div>
    </article>

    <!-- Вопрос 3.4 (строго 1 вопрос): Практический результат прошлого обучения -->
    <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-4 fade-in">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">Вопрос 3.4 • Практический выхлоп</span>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-ui-greenLight text-ui-green">✓ Зафиксировано</span>
      </div>
      <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">Практический результат прошлого обучения</h3>
      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «Удалось ли применить полученные тогда знания на практике и получить результат?»
        </p>
      </div>
      <div class="grid grid-cols-1 gap-2.5">
        ${LEARNING_RESULT_OPTIONS.map(opt => {
          const isSel = state.learning.lr_result === opt.id;
          return `
            <button type="button" onclick="selectLearningResult('${opt.id}')"
              class="w-full text-left rounded-2xl p-4 border-2 transition-all flex items-center justify-between gap-3 text-xs sm:text-sm font-bold ${
                isSel
                  ? 'border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white text-slate-700'
              }">
              <span>${opt.label}</span>
              ${isSel ? '<i class="fa-solid fa-circle-check text-ui-blue"></i>' : ''}
            </button>
          `;
        }).join('')}
      </div>
    </article>
  ` : `
    <div class="rounded-2xl bg-ui-soft border border-dashed border-slate-300 px-5 py-4 flex items-center gap-3 text-xs sm:text-sm text-slate-500">
      <i class="fa-solid fa-compress text-slate-400"></i>
      <span>Вопросы <b>3.2 – 3.4</b> свернуты, так как свежего опыта обучения нет. Переходите сразу к <b>Вопросу 3.5</b> (критерии выбора курса).</span>
    </div>
  `;

  container.innerHTML = `
    <!-- Вопрос 3.1 (строго 1 вопрос): Свежий опыт обучения -->
    <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-4">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">Вопрос 3.1 • Бэкграунд обучения</span>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-ui-greenLight text-ui-green">✓ Зафиксировано</span>
      </div>
      <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">Свежий опыт обучения (за последние 2–3 года)</h3>
      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «Был ли у вас за последние пару лет свежий опыт дополнительного обучения — онлайн-курсы, интенсивы, повышение квалификации или системное самообучение?»
        </p>
      </div>
      <div class="grid grid-cols-1 gap-2.5">
        ${LEARNING_EXP_OPTIONS.map(opt => {
          const isSel = state.learning.lr_exp === opt.id;
          return `
            <button type="button" onclick="selectLearningExp('${opt.id}')"
              class="w-full text-left rounded-2xl p-4 border-2 transition-all flex items-center justify-between gap-3 text-xs sm:text-sm font-bold ${
                isSel
                  ? 'border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm'
                  : 'border-ui-border bg-ui-soft/70 hover:bg-white text-slate-700'
              }">
              <span>${opt.label}</span>
              ${isSel ? '<i class="fa-solid fa-circle-check text-ui-blue"></i>' : ''}
            </button>
          `;
        }).join('')}
      </div>
    </article>

    ${expandedLearningBlocks}

    <!-- Вопрос 3.5 (строго 1 вопрос): Главные критерии выбора обучения + Раскрывающаяся экспертная рамка УТП -->
    <article class="bg-white rounded-[24px] p-5 sm:p-6 border border-ui-border shadow-sm space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">Вопрос 3.5 • Критерии выбора и отстройка от конкурентов</span>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-ui-lime text-ui-dark">Ключевой блок УТП</span>
      </div>
      <h3 class="text-base sm:text-lg font-extrabold text-ui-dark">
        Главные критерии выбора обучения
      </h3>
      <div class="speech-bubble rounded-2xl p-4 space-y-1">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
        <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
          «Что для вас наиболее важно при выборе программы обучения сейчас?»
        </p>
      </div>

      <!-- Раскрывающийся блок-подсказка экспертной рамки УТП -->
      <details class="group rounded-2xl bg-amber-50 border border-amber-200 overflow-hidden">
        <summary class="cursor-pointer list-none px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-extrabold text-amber-950">
          <span>💡 Если клиент говорит «Не знаю» или называет всего 1 критерий — раскрыть экспертную рамку УТП</span>
          <i class="fa-solid fa-chevron-down text-xs text-amber-700 group-open:rotate-180 transition-transform shrink-0"></i>
        </summary>
        <div class="px-4 sm:px-5 pb-4 pt-1 border-t border-amber-200/70">
          <p class="text-xs sm:text-sm text-ui-dark leading-relaxed italic">
            «Как эксперт в обучении, советую вам обратить внимание на три критерия, которые напрямую влияют на выход к цели: во-первых, актуальная программа под потребности рынка с реальной практикой; во-вторых, живой формат с высоким уровнем обратной связи; и в-третьих, официальный диплом и прозрачный договор, чтобы вы были защищены как потребитель. Подскажите, что из этого для вас самое важное?»
          </p>
        </div>
      </details>

      <div class="space-y-2.5">
        <div class="text-xs sm:text-sm font-bold text-ui-dark">
          Отметьте критерии, которые назвал клиент. Можно выбрать несколько вариантов.
        </div>
        <div class="space-y-2.5">
          ${[...UTP_PILLARS, { id: 'other', title: 'Другое', icon: 'fa-pen' }].map(p => {
            const isSel = state.learning.lr_utp.includes(p.id);
            return `
              <button type="button" onclick="toggleUtpPillar('${p.id}')" aria-pressed="${isSel}"
                class="w-full text-left rounded-2xl p-4 border-2 transition-all flex items-start gap-3.5 ${
                  isSel
                    ? 'border-ui-blue bg-ui-blueLight/40 text-ui-dark shadow-sm'
                    : 'border-ui-border bg-ui-soft/70 hover:bg-white text-slate-800'
                }">
                <div class="w-10 h-10 rounded-xl ${isSel ? 'bg-ui-blue text-white' : 'bg-white border border-ui-border text-slate-600'} flex items-center justify-center text-sm shrink-0 mt-0.5">
                  <i class="fa-solid ${p.icon}"></i>
                </div>
                <div class="flex-1 space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-xs sm:text-sm">${p.title}</span>
                    <span class="px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                      isSel ? 'bg-ui-blue text-white' : 'bg-white border border-ui-border text-slate-500'
                    }">
                      ${isSel ? '✓ Приоритет' : 'Выбрать'}
                    </span>
                  </div>
                  ${p.desc ? `<p class="text-xs text-slate-600 leading-relaxed">${p.desc}</p>` : ''}
                </div>
              </button>
            `;
          }).join('')}
          ${state.learning.lr_utp.includes('other') ? `
            <label class="block text-sm font-semibold text-ui-dark">Что ещё важно клиенту?
              <span class="text-xs font-normal text-slate-500">(необязательно, только для менеджера и CRM)</span>
              <textarea rows="2" oninput="state.learning.utpNote = this.value"
                placeholder="Например, возможность учиться в выходные или доступ к материалам после окончания курса."
                class="mt-2 block w-full rounded-xl border border-ui-border px-3 py-2 font-normal">${escapeHtml(state.learning.utpNote)}</textarea>
            </label>
          ` : ''}
        </div>
      </div>
    </article>
  `;

  renderStickySidebar('step3-sticky-sidebar', 3);
}

// Общий рендер правой sticky-панели «Живой расчет профиля» (на Шагах 1, 2 и 3)
function renderStickySidebar(targetId, stepContext) {
  const el = document.getElementById(targetId);
  if (!el) return;

  const diag = calculateDiagnosis();
  const lead = diag.primary;

  const dir = getActiveDir();
  const expMap = ensureExperienceMap(dir.id);
  const clusters = dir.experienceClusters;
  const expClustersCount = clusters.filter(c => (expMap[c.id] && expMap[c.id].level > 0)).length;
  const likeCount = clusters.filter(c => (expMap[c.id] && expMap[c.id].level > 0 && expMap[c.id].attitude === 'like')).length;
  const neutralCount = clusters.filter(c => (expMap[c.id] && expMap[c.id].level > 0 && expMap[c.id].attitude === 'neutral')).length;
  const leaveCount = clusters.filter(c => (expMap[c.id] && expMap[c.id].level > 0 && expMap[c.id].attitude === 'leave')).length;

  const wsAnswered = dir.workstyleQuestions.filter(q => Boolean(state.workstyle[q.id])).length;
  const incomeObj = INCOME_RANGES.find(i => i.id === state.workstyle.ws_income);

  let progressNumerator = expClustersCount;
  let progressDenominator = 8;
  let progressLabel = 'Отмечено блоков с опытом:';

  if (stepContext === 2) {
    progressNumerator = wsAnswered;
    progressDenominator = 4;
    progressLabel = 'Заполнено вопросов профиля дня:';
  }

  const progressPct = Math.round((progressNumerator / progressDenominator) * 100);

  let ctaHtml = '';
  if (stepContext === 1) {
    ctaHtml = `<button type="button" onclick="goToStep(2)"
      class="w-full py-3.5 px-5 rounded-2xl bg-ui-blue hover:bg-ui-blueHover text-white font-bold text-xs sm:text-sm shadow-sm transition-all">
      Перейти к Этапу 2: Точка Б →
    </button>`;
  } else if (stepContext === 2) {
    ctaHtml = `<button type="button" onclick="validateAndGoStep3()"
      class="w-full py-3.5 px-5 rounded-2xl ${wsAnswered === 4 ? 'bg-ui-blue hover:bg-ui-blueHover text-white shadow-sm' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'} font-bold text-xs sm:text-sm transition-all">
      ${wsAnswered === 4 ? 'Перейти к Этапу 3: Обучение →' : `Ответьте на вопросы (${wsAnswered}/4)`}
    </button>`;
  } else {
    ctaHtml = `<button type="button" onclick="goToStep(4)"
      class="w-full py-3.5 px-5 rounded-2xl bg-ui-blue hover:bg-ui-blueHover text-white font-bold text-xs sm:text-sm shadow-sm transition-all">
      Сформировать итог и памятку →
    </button>`;
  }

  el.innerHTML = `
    <div class="flex items-center justify-between gap-2 border-b border-ui-border pb-4">
      <div>
        <span class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">Онлайн-диагностика</span>
        <h3 class="text-base font-extrabold text-ui-dark mt-0.5">Живой расчет профиля</h3>
      </div>
      ${stepContext !== 3 ? `
        <span class="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-ui-bg text-slate-700">
          ${progressNumerator} / ${progressDenominator}
        </span>
      ` : ''}
    </div>

      ${stepContext !== 3 ? `
      <div class="space-y-1.5">
        <div class="flex justify-between text-xs">
          <span class="font-medium text-slate-500">${progressLabel}</span>
          <span class="font-bold text-ui-dark">${progressNumerator} из ${progressDenominator}</span>
        </div>
        <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div class="h-full bg-ui-blue transition-all duration-300 rounded-full" style="width: ${progressPct}%"></div>
        </div>
      </div>
      ` : ''}

    <!-- Текущий сигнал лидирующего профиля -->
    <div class="rounded-2xl bg-ui-dark text-white p-4 space-y-2.5">
      <div class="flex items-center justify-between">
        <span class="text-[11px] font-bold uppercase tracking-wider text-ui-lime">Лидирующий профиль</span>
        <span class="text-xs font-mono font-bold text-emerald-400">База ${lead.baseCapital}%</span>
      </div>
      <div class="text-sm sm:text-base font-extrabold leading-snug">
        ${lead.profession.title}
      </div>
      <p class="text-[11px] text-slate-300 leading-relaxed">
        ${stepContext === 1
          ? 'Предварительный сигнал по опыту. Решающее уточнение происходит на Этапе 2.'
          : `Индекс склонности: ${lead.fitScore}% • Желаемый доход: ${incomeObj?.label || 'Не указан'}`}
      </p>
    </div>

    <!-- Сводка по балансу задач Точки А -->
    <div class="rounded-2xl bg-ui-soft border border-ui-border p-4 space-y-2.5 text-xs">
      <div class="font-bold text-ui-dark">Баланс задач из Точки А:</div>
      <div class="flex items-center justify-between">
        <span class="text-slate-600">💚 Беру в будущее:</span>
        <span class="font-bold text-ui-green">${likeCount} класт.</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-slate-600">⚖️ Нейтрально (в меру):</span>
        <span class="font-bold text-ui-blue">${neutralCount} класт.</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-slate-600">🛑 Свести к минимуму:</span>
        <span class="font-bold text-rose-600">${leaveCount} класт.</span>
      </div>
    </div>

    <div class="pt-1">
      ${ctaHtml}
    </div>
  `;
}

// ---------------------------------------------------------------------
// 15. ЭТАП 4 (ФИНАЛ): РЕЗЮМИРОВАНИЕ + СКРИПТ МЕНЕДЖЕРА + ПАМЯТКА-БОНУС
// ---------------------------------------------------------------------
function switchFinalTab(tabName) {
  state.finalTab = tabName;
  const btnM = document.getElementById('final-tab-manager');
  const btnC = document.getElementById('final-tab-client');
  const viewM = document.getElementById('view-final-manager');
  const viewC = document.getElementById('view-final-client');

  if (tabName === 'manager') {
    btnM.className = 'py-3.5 px-5 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 bg-ui-dark text-white shadow-sm';
    btnC.className = 'py-3.5 px-5 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 text-slate-600 hover:bg-ui-soft';
    viewM.classList.remove('hidden');
    viewC.classList.add('hidden');
  } else {
    btnC.className = 'py-3.5 px-5 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 bg-ui-dark text-white shadow-sm';
    btnM.className = 'py-3.5 px-5 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 text-slate-600 hover:bg-ui-soft';
    viewC.classList.remove('hidden');
    viewM.classList.add('hidden');
  }
}

function selectFinalProfessionSlot(slot) {
  state.selectedFinalSlot = slot;
  renderStep4();
}

function describeIncomeTarget(ladder, target) {
  const ranges = `Junior — ${ladder.junior.range}, Middle — ${ladder.middle.range} в месяц.`;
  const caveat = 'Это ориентиры. Доход и сроки роста зависят от опыта, региона и работодателя.';
  if (target?.min == null) {
    return `Желаемый доход пока не определён. Обсудите с клиентом диапазоны зарплат. ${ranges} ${caveat}`;
  }

  // В обозначениях вида «130 000 – 245 000+ ₽» сравниваем указанные ориентиры.
  // Знак «+» допускает предложения выше указанной суммы.
  const levels = ['Junior', 'Middle'].map(name => {
    const range = ladder[name.toLowerCase()].range;
    const [min, max] = range.replace(/\s/g, '').match(/\d+/g)?.map(Number) || [];
    return { name, min, max };
  });
  const goal = `Желаемый доход в первые два года — ${target.label} в месяц.`;
  if (levels.some(level => !Number.isFinite(level.min) || !Number.isFinite(level.max))) {
    return `${goal} ${ranges} ${caveat}`;
  }

  const matches = levels.filter(level => target.min <= level.max && target.max >= level.min);
  let comparison;
  if (matches.length) {
    comparison = `Выбранный диапазон пересекается с ориентирами для ${matches.map(level => level.name).join(' и ')}.`;
  } else if (levels.every(level => target.min > level.max)) {
    comparison = 'Цель выше указанных ориентиров. Обсудите с клиентом реалистичность ожиданий, сроки и дальнейшие возможности роста.';
  } else if (levels.every(level => target.max < level.min)) {
    comparison = 'Выбранный диапазон ниже ориентиров для Junior и Middle. Обсудите условия на старте.';
  } else {
    comparison = 'Выбранный диапазон находится между ориентирами для Junior и Middle. Обсудите этапы роста.';
  }
  return `${goal} ${ranges} ${comparison} ${caveat}`;
}

function renderStep4() {
  switchFinalTab(state.finalTab);

  const diag = calculateDiagnosis();
  const isSecondary = state.selectedFinalSlot === 'secondary';
  const win = isSecondary ? diag.expansion : diag.primary;
  const otherWin = isSecondary ? diag.primary : diag.expansion;
  const prof = win.profession;
  const expProf = otherWin.profession;
  const ev = extractClientEvidence();
  const cleanName = getCleanClientName();
  const safeName = escapeHtml(cleanName);

  // 1. Блок «Резюмирование перед презентацией (Согласие клиента)»
  const recapGreeting = safeName ? `${safeName}, спасибо` : 'Спасибо';
  const sphereRecap = ev.sphereObj?.recapPhrase;
  const primaryTriggerRecap = ev.primaryTriggerObj?.recapPhrase;

  document.getElementById('final-recap-agreement-block').innerHTML = `
    <div class="bg-white rounded-[24px] p-6 sm:p-7 border-2 border-ui-blue/25 shadow-sm space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">
          🤝 Шаг 1 презентации • Резюмирование перед предложением («Три ДА»)
        </span>
        <span class="px-2.5 py-0.5 rounded-full bg-ui-blueLight text-ui-blue text-[11px] font-bold">
          Фиксация боли и целей
        </span>
      </div>

      <div class="speech-bubble rounded-2xl p-4 sm:p-5 space-y-2">
        <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">
          💬 Говорит менеджер (зачитываем и получаем подтверждение клиента)
        </div>
        <p class="text-sm sm:text-base text-ui-dark leading-relaxed">
          «${recapGreeting}, что поделились. Давайте подведём итог.
          ${sphereRecap ? `<b>${sphereRecap}</b>.` : ''}
          ${primaryTriggerRecap ? `Вы задумались о переменах прежде всего потому, что <b>вы ${primaryTriggerRecap}</b>.` : ''}
          В новой профессии вам важно, чтобы был <b>${ev.commOpt.clientNote}</b> и главный приоритет — <b>«${ev.motiveOpt.motiveShort.toLowerCase()}»</b>, а выйти на новый уровень вы хотели бы <b>${ev.timelineObj.recapPhrase}</b>. Всё верно?»
        </p>
      </div>
      ${ev.sphereNote || ev.triggerNote || ev.consultationNotes || ev.utpNote ? `
        <div class="rounded-2xl border border-ui-border bg-ui-soft p-4 text-sm text-ui-dark space-y-1">
          <p class="font-bold">Заметки менеджера</p>
          ${ev.sphereNote ? `<p><b>Сфера или должность</b> — ${escapeHtml(ev.sphereNote)}</p>` : ''}
          ${ev.triggerNote ? `<p><b>${ev.primaryTriggerObj?.id === 'other' ? 'Главная причина' : 'Дополнительная причина'}</b> — ${escapeHtml(ev.triggerNote)}</p>` : ''}
          ${ev.consultationNotes ? `<p class="whitespace-pre-wrap break-words"><b>Дополнительные сведения о клиенте</b> — ${escapeHtml(ev.consultationNotes)}</p>` : ''}
          ${ev.utpNote ? `<p class="whitespace-pre-wrap break-words"><b>Другой критерий выбора обучения</b> — ${escapeHtml(ev.utpNote)}</p>` : ''}
        </div>
      ` : ''}
    </div>
  `;

  // 1.5. Переключатель между Приоритетом №1 и Альтернативой №2 (только для менеджера)
  const p1 = diag.primary;
  const p2 = diag.expansion;
  document.getElementById('final-profession-switcher').innerHTML = `
    <div class="bg-white rounded-[24px] p-5 border border-ui-border shadow-sm space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          🔀 Переключатель сценария презентации (только для менеджера)
        </span>
        <span class="text-[11px] text-slate-500">
          Если первый выбор вызывает сопротивление — переключитесь на альтернативу №2
        </span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button type="button" onclick="selectFinalProfessionSlot('primary')"
          class="text-left rounded-2xl p-4 border-2 transition-all flex items-center justify-between gap-3 ${
            !isSecondary
              ? 'border-ui-blue bg-ui-blueLight/40 shadow-sm'
              : 'border-ui-border bg-ui-soft/70 hover:bg-white hover:border-slate-300'
          }">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                !isSecondary ? 'bg-ui-blue text-white' : 'bg-slate-200 text-slate-700'
              }">🥇 Приоритет №1</span>
              <span class="text-[11px] text-slate-500 font-medium">Основной выбор</span>
            </div>
            <div class="font-extrabold text-sm sm:text-base text-ui-dark">${p1.profession.title}</div>
            <div class="text-xs text-slate-500">Склонность: <b>${p1.fitScore}%</b> • База опыта: <b>${p1.baseCapital}%</b></div>
          </div>
          <span class="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
            !isSecondary ? 'border-ui-blue bg-ui-blue text-white' : 'border-slate-300 bg-white'
          }">
            ${!isSecondary ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
          </span>
        </button>

        <button type="button" onclick="selectFinalProfessionSlot('secondary')"
          class="text-left rounded-2xl p-4 border-2 transition-all flex items-center justify-between gap-3 ${
            isSecondary
              ? 'border-amber-500 bg-amber-50/70 shadow-sm'
              : 'border-ui-border bg-ui-soft/70 hover:bg-white hover:border-amber-300'
          }">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                isSecondary ? 'bg-amber-500 text-white' : 'bg-amber-100 text-amber-900'
              }">🥈 Приоритет №2</span>
              <span class="text-[11px] text-slate-500 font-medium">Запасная альтернатива</span>
            </div>
            <div class="font-extrabold text-sm sm:text-base text-ui-dark">${p2.profession.title}</div>
            <div class="text-xs text-slate-500">Склонность: <b>${p2.fitScore}%</b> • База опыта: <b>${p2.baseCapital}%</b></div>
          </div>
          <span class="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
            isSecondary ? 'border-amber-500 bg-amber-500 text-white' : 'border-slate-300 bg-white'
          }">
            ${isSecondary ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
          </span>
        </button>
      </div>
    </div>
  `;

  // 2. Hero-баннер выбранной профессии
  document.getElementById('final-hero-profession-banner').innerHTML = `
    <div class="rounded-[24px] bg-ui-dark text-white p-6 sm:p-8 shadow-sm relative overflow-hidden space-y-6">
      <div class="absolute -right-12 -top-12 w-60 h-60 rounded-full bg-ui-blue/20 blur-2xl pointer-events-none"></div>
      <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div class="space-y-2.5 max-w-2xl">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${isSecondary ? 'bg-amber-400 text-ui-dark' : 'bg-ui-lime text-ui-dark'} text-xs font-extrabold">
            <i class="fa-solid ${isSecondary ? 'fa-arrows-turn-right' : 'fa-trophy'}"></i>
            <span>${isSecondary ? 'АЛЬТЕРНАТИВНЫЙ ВЫБОР • ПРИОРИТЕТ №2' : 'РЕКОМЕНДОВАННАЯ ПРОФЕССИЯ №1'}</span>
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
            ${prof.title} <span class="text-slate-400 font-normal text-lg">(${prof.engTitle})</span>
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
            ${prof.shortTagline}
          </p>
          ${prof.id === 'sys_biz_analyst' && diag.sysBizTriggerReason ? `
            <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-ui-blue/25 border border-ui-blue/40 text-xs text-blue-100 mt-1">
              <i class="fa-solid fa-layer-group text-ui-lime"></i>
              <span><b>Логика выбора 2-в-1:</b> ${diag.sysBizTriggerReason}</span>
            </div>
          ` : ''}
        </div>

        <div class="grid grid-cols-2 gap-3 bg-ui-darkCard p-4 sm:p-5 rounded-2xl border border-white/10 shrink-0">
          <div>
            <div class="text-[11px] uppercase tracking-wider text-slate-400">Индекс склонности</div>
            <div class="text-2xl sm:text-3xl font-mono font-extrabold text-ui-lime mt-0.5">${win.fitScore}%</div>
            <div class="text-[11px] text-slate-400">Fit Score</div>
          </div>
          <div class="border-l border-white/10 pl-4">
            <div class="text-[11px] uppercase tracking-wider text-slate-400">Стартовый капитал</div>
            <div class="text-2xl sm:text-3xl font-mono font-extrabold text-emerald-400 mt-0.5">${win.baseCapital}%</div>
            <div class="text-[11px] text-slate-400">базы из опыта</div>
          </div>
        </div>
      </div>

      <div class="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10 text-xs sm:text-sm">
        <div class="rounded-xl bg-ui-darkCard px-4 py-3 border border-white/10 flex items-center justify-between">
          <span class="text-slate-400">Ориентир дохода Junior:</span>
          <span class="font-extrabold text-white">${prof.salaryLadder.junior.range}</span>
        </div>
        <div class="rounded-xl bg-ui-darkCard px-4 py-3 border border-white/10 flex items-center justify-between">
          <span class="text-slate-400">Перспектива Middle (1–1,5 года):</span>
          <span class="font-extrabold text-ui-lime">${prof.salaryLadder.middle.range}</span>
        </div>
      </div>
    </div>
  `;

  // 2.5. Блок преимуществ второго выбора над первым (только при выборе Приоритета №2)
  const altAdvEl = document.getElementById('final-alt-advantages-block');
  if (isSecondary) {
    const primaryProf = diag.primary.profession;
    const dynamicBullets = [];

    if (win.baseCapital > diag.primary.baseCapital) {
      dynamicBullets.push({
        title: `Больше готовой базы из вашего прошлого опыта (${win.baseCapital}% против ${diag.primary.baseCapital}%)`,
        text: `По накопленным навыкам «${prof.title}» даже ближе к вашему текущему опыту, чем «${primaryProf.title}» — это делает старт еще более плавным и уверенным.`
      });
    }

    if (state.initialHypothesis === prof.id) {
      dynamicBullets.push({
        title: 'Полное совпадение с вашей исходной интуицией',
        text: `Вы изначально присматривались именно к роли «${prof.title}», а значит, внутренняя мотивация учиться и работать здесь будет значительно выше.`
      });
    }

    const staticBullets = getAltAdvantagesForPair(prof, primaryProf);
    const allAltBullets = [...dynamicBullets, ...staticBullets];
    const altNamePrefix = safeName ? `${safeName}, ` : '';

    altAdvEl.classList.remove('hidden');
    altAdvEl.innerHTML = `
      <div class="bg-white rounded-[24px] p-6 sm:p-7 border-2 border-amber-300 shadow-sm space-y-5 fade-in">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-ui-border pb-4">
          <div>
            <span class="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
              🔄 Снятие сопротивления первому выбору
            </span>
            <h2 class="text-lg sm:text-xl font-extrabold text-ui-dark mt-0.5">
              В чем «${prof.title}» лучше первого варианта («${primaryProf.title}»)
            </h2>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
            Сильные стороны альтернативы
          </span>
        </div>

        <div class="speech-bubble-amber rounded-2xl p-4 sm:p-5 space-y-1.5">
          <div class="text-[11px] font-bold uppercase tracking-wider text-amber-800">
            💬 Говорит менеджер (мягкий переход к альтернативе №2)
          </div>
          <p class="text-sm sm:text-base text-ui-dark leading-relaxed">
            «${altNamePrefix}это абсолютно нормально, если к первому варианту («${primaryProf.title}») душа не легла — цифры диагностики дают ориентир, но финальное решение всегда за вашим внутренним откликом. Давайте посмотрим на вторую по совпадению роль — <b>${prof.title}</b>. У нее есть несколько сильных преимуществ именно перед «${primaryProf.title}», которые могут закрыть ваши сомнения».
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          ${allAltBullets.map((b, idx) => `
            <div class="rounded-2xl bg-amber-50/55 border border-amber-200 p-4 space-y-1.5">
              <div class="flex items-start gap-2.5">
                <span class="w-6 h-6 rounded-lg bg-amber-200 text-amber-950 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  +${idx + 1}
                </span>
                <div class="space-y-1">
                  <div class="font-bold text-ui-dark text-xs sm:text-sm leading-snug">${b.title}</div>
                  <p class="text-xs text-slate-700 leading-relaxed">${b.text}</p>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    altAdvEl.classList.add('hidden');
    altAdvEl.innerHTML = '';
  }

  // 3. Блок отработки исходной гипотезы клиента
  const hyp = state.initialHypothesis;
  const alignContainer = document.getElementById('final-expectation-alignment');
  const namePrefix = safeName ? `${safeName}, ` : '';

  const activeDir = getActiveDir();
  if (hyp !== 'none' && hyp !== prof.id && activeDir.professions[hyp]) {
    const wantedProf = activeDir.professions[hyp];
    const mismatchReason = ev.avoidedTasks.length > 0
      ? `вы отметили, что хотите свести к минимуму рутину вроде ${ev.avoidedTasks[0]}`
      : `по комфортному рабочему дню вам гораздо ближе ${ev.intOpt.clientNote}`;

    alignContainer.innerHTML = `
      <div class="bg-white rounded-[24px] p-6 border border-amber-200 shadow-sm">
        <div class="speech-bubble-amber rounded-2xl p-4 sm:p-5 space-y-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-md bg-amber-200 text-amber-950 text-[11px] font-extrabold uppercase tracking-wider">
              ⚠️ Мягкий разворот ожиданий (в начале клиент называл «${wantedProf.title}»)
            </span>
          </div>
          <p class="text-sm sm:text-base text-ui-dark leading-relaxed">
            <span class="font-bold text-amber-950">💬 Говорит менеджер:</span>
            «${namePrefix}в начале разговора вы упомянули профессию <b>${wantedProf.title}</b>. Давайте посмотрим честно на итоги диагностики: работа в этой роли на практике ${wantedProf.expectationPainNote} — а ${mismatchReason}. Если пойти туда, высок риск быстро устать от однотипной нагрузки. А вот профессия <b>${prof.title} (совпадение ${win.fitScore}%)</b> забирает ваши сильные стороны и попадает в ваш комфортный стиль работы. Давайте сначала расскажу, в чем суть этой роли, а затем покажу 4 причины, почему она подходит именно вам».
          </p>
        </div>
      </div>
    `;
  } else if (hyp !== 'none' && hyp === prof.id) {
    alignContainer.innerHTML = `
      <div class="bg-white rounded-[24px] p-6 border border-emerald-200 shadow-sm">
        <div class="speech-bubble-green rounded-2xl p-4 sm:p-5 space-y-1.5">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
            ✅ Подтверждение исходной гипотезы клиента
          </div>
          <p class="text-sm sm:text-base text-ui-dark leading-relaxed">
            <span class="font-bold text-emerald-950">💬 Говорит менеджер:</span>
            «${namePrefix}у вас отличное профессиональное чутье! Вы с самого начала присматривались к роли <b>${prof.title}</b>, и диагностика подтвердила, что это попадание на <b>${win.fitScore}%</b>, а ваш прошлый опыт уже дает <b>${win.baseCapital}%</b> стартового капитала. Давайте разберем, как устроена эта профессия изнутри и почему она так точно ложится на ваш профиль».
          </p>
        </div>
      </div>
    `;
  } else {
    alignContainer.innerHTML = `
      <div class="bg-white rounded-[24px] p-6 border border-ui-border shadow-sm">
        <div class="speech-bubble rounded-2xl p-4 sm:p-5 space-y-1.5">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-ui-blue">
            🎯 Оглашение результата диагностики
          </div>
          <p class="text-sm sm:text-base text-ui-dark leading-relaxed">
            <span class="font-bold text-ui-blue">💬 Говорит менеджер:</span>
            «${namePrefix}по итогам нашей диагностики с уверенным отрывом (<b>${win.fitScore}% склонности</b>) вам подходит профессия <b>${prof.title}</b>. Прежде чем мы разберем, почему она так хорошо ложится на ваши ответы, давайте в двух словах обрисуем, чем именно занимается этот специалист каждый день».
          </p>
        </div>
      </div>
    `;
  }

  // 4. Суть и функции профессии (ДО 4 причин!)
  document.getElementById('final-role-essence-block').innerHTML = `
    <div class="border-b border-ui-border pb-4">
      <span class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">Сначала объясняем профессию</span>
      <h2 class="text-lg sm:text-xl font-extrabold text-ui-dark mt-0.5">
        Суть и функции профессии «${prof.title}» простыми словами
      </h2>
      <p class="text-xs sm:text-sm text-slate-500 mt-0.5">
        Проговорите этот блок до аргументации, чтобы у клиента сложился ясный образ будущей работы
      </p>
    </div>

    <div class="speech-bubble rounded-2xl p-4 sm:p-5 space-y-2">
      <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер</div>
      <p class="text-sm sm:text-base text-ui-dark leading-relaxed">
        «Если объяснить без сложного жаргона, то <b>${prof.plainDescription}</b>»
      </p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      <div class="rounded-2xl bg-ui-soft border border-ui-border p-4 sm:p-5 space-y-2.5">
        <div class="text-xs font-extrabold uppercase tracking-wider text-ui-dark">
          4 ключевые рабочие функции:
        </div>
        <ul class="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
          ${prof.coreFunctions.map(fn => `
            <li class="flex items-start gap-2">
              <span class="text-ui-blue font-bold mt-0.5">•</span>
              <span>${fn}</span>
            </li>
          `).join('')}
        </ul>
      </div>

      <div class="rounded-2xl bg-ui-blueLight/40 border border-blue-200 p-4 sm:p-5 flex flex-col justify-between space-y-3">
        <div class="space-y-1.5">
          <div class="text-xs font-extrabold uppercase tracking-wider text-ui-blue">
            Главная ценность специалиста для бизнеса:
          </div>
          <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
            ${prof.businessValue}
          </p>
        </div>
        <div class="pt-3 border-t border-blue-200/70 text-xs text-slate-600">
          Теперь, когда понятно, как устроена профессия, переходим к 4 личным причинам, почему она подходит именно вам ↓
        </div>
      </div>
    </div>
  `;

  // 5. Блок «4 причины, почему эта профессия подходит именно вам»
  document.getElementById('final-reasons-heading').textContent = `4 причины, почему «${prof.title}» подходит именно вам`;

  const reason1Text = ev.allExperienced.length > 0
    ? `«Первая причина — ваш готовый стартовый капитал в <b>${win.baseCapital}%</b>. В нашем разборе вы отметили практический опыт в таких вещах, как <i>${ev.allExperienced.slice(0, 3).join('; ')}</i>. Вам не придется перечеркивать прошлую карьеру: эти навыки переносятся в фундамент новой работы и ускоряют освоение инструментов».`
    : `«Первая причина — безопасная стартовая точка в <b>${win.baseCapital}%</b>. Даже без профильного опыта в таблицах или базах ваш структурный подход к решению задач позволяет войти в обучение последовательно и без ощущения, что вы прыгаете в неизвестность».`;

  const reason2Text = `«Вторая причина — точное попадание в ваш комфортный ритм дня и личный интерес. Вы указали, что вам важен <b>${ev.commOpt.clientNote}</b>, а наибольший азарт вызывает <b>${ev.intOpt.clientNote}</b>. Ваши ответы на эти два вопроса напрямую совпали с профилем этой роли».`;

  let reason3Text = '';
  if (ev.avoidedTasks.length > 0 && ev.likedTasks.length > 0) {
    reason3Text = `«Третья причина — защита от выгорания и учет ваших границ. Вы отметили, что хотите свести к минимуму <i>${ev.avoidedTasks.slice(0, 2).join(' и ')}</i>, но готовы развивать <i>${ev.likedTasks.slice(0, 2).join(' и ')}</i>. Мы выбрали роль, где нежелательная нагрузка не является доминирующей рутиной».`;
  } else if (ev.avoidedTasks.length > 0) {
    reason3Text = `«Третья причина — защита от нежелательной рутины. Вы честно обозначили, что устали от <i>${ev.avoidedTasks.slice(0, 2).join(' и ')}</i>. Выбранная роль позволяет сменить фокус ежедневных задач и уйти от того, что забирало энергию на прошлой работе».`;
  } else if (ev.likedTasks.length > 0 || ev.neutralTasks.length > 0) {
    const activePool = [...ev.likedTasks, ...ev.neutralTasks];
    reason3Text = `«Третья причина — здоровое отношение к рабочим задачам. Те навыки, которые вы готовы забрать в будущее или выполнять в меру с современными инструментами (<i>${activePool.slice(0, 2).join(', ')}</i>), органично встраиваются в ваш будущий график без перегруза».`;
  } else {
    reason3Text = `«Третья причина — отсутствие накопленной усталости от старой рутины: вы сразу осваиваете современные, выстроенные подходы к работе без необходимости переучиваться со старых привычек».`;
  }

  const selfAttemptBridge = ev.selfAttemptObj.id !== 'none_systematic'
    ? ` Учитывая, что вы уже пробовали разбираться самостоятельно и уперлись в нехватку структуры и наставника, выстроенный трек с практикой закроет этот пробел.`
    : '';

  const activeFears = ev.fearObjs.filter(f => f.id !== 'no_fears');
  const fearReasonPart = activeFears.length > 0
    ? `и отметили опасения (${activeFears.map(f => `«${f.label.toLowerCase()}»`).join(', ')}) — здесь важно знать, что ${activeFears.map(f => f.reassurance).join('; кроме того, ')}`
    : `и отметили, что серьезных опасений нет — ${ev.fearObjs[0].reassurance}`;

  const reason4Text = `«Четвертая причина — снятие ваших барьеров и выход к цели <b>${ev.timelineObj.recapPhrase}</b>. Вы обозначили <b>${ev.techOpt.clientNote}</b> ${fearReasonPart}.${selfAttemptBridge}»`;

  const reasonsData = [
    {
      num: 'Причина 1',
      tag: `Переносимый капитал опыта • ${win.baseCapital}% базы`,
      title: 'Опора на ваш реальный бэкграунд вместо старта с нуля',
      speech: reason1Text,
      cardStyle: 'bg-ui-greenLight/45 border-emerald-200'
    },
    {
      num: 'Причина 2',
      tag: 'Совпадение по психотипу и ритму дня',
      title: 'Идеальный баланс общения и фокуса внимания',
      speech: reason2Text,
      cardStyle: 'bg-ui-blueLight/40 border-blue-200'
    },
    {
      num: 'Причина 3',
      tag: 'Фильтр нежелательной рутины',
      title: 'Учет того, что вам нравится и что хочется оставить позади',
      speech: reason3Text,
      cardStyle: 'bg-ui-purpleLight/45 border-purple-200'
    },
    {
      num: 'Причина 4',
      tag: `Мотив: «${ev.motiveOpt.motiveShort}»`,
      title: 'Снятие барьеров и комфортный путь к вашей цели',
      speech: reason4Text,
      cardStyle: 'bg-amber-50/70 border-amber-200'
    }
  ];

  document.getElementById('final-four-reasons-list').innerHTML = reasonsData.map(r => `
    <div class="rounded-2xl p-4 sm:p-5 border ${r.cardStyle} space-y-2">
      <div class="text-xs font-extrabold uppercase tracking-wider text-slate-700">
        ${r.num} • ${r.tag}
      </div>
      <h3 class="font-bold text-ui-dark text-sm sm:text-base">${r.title}</h3>
      <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
        <span class="font-bold text-ui-blue">💬 Говорит менеджер:</span> ${r.speech}
      </p>
    </div>
  `).join('');

  // 6. Презентация в потребность (3 столбца: Комфорт / Возможности / Деньги с расчетом прироста)
  const motiveKey = state.workstyle.ws_motive || 'fast_start';
  document.getElementById('final-motive-badge').textContent = `Акцент: ${ev.motiveOpt.motiveShort}`;

  const comfortItems = [
    prof.presentation.comfort[motiveKey] || prof.presentation.comfort.fast_start,
    ...ev.fearObjs.map(f => `Снятие опасения («${f.label.toLowerCase()}»): ${f.reassurance}.`),
    prof.presentation.comfort.base1,
    prof.presentation.comfort.base2
  ];

  const moneyItems = [
    describeIncomeTarget(prof.salaryLadder, ev.incomeObj),
    ...prof.presentation.money
  ];

  document.getElementById('final-three-columns-grid').innerHTML = `
    <div class="rounded-2xl p-4 sm:p-5 bg-ui-soft border border-ui-border space-y-3">
      <span class="inline-block px-2.5 py-1 rounded-lg bg-ui-blueLight text-ui-blue text-xs font-extrabold uppercase tracking-wider">
        🛋️ Комфорт
      </span>
      <ul class="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
        ${comfortItems.map((txt, idx) => `
          <li class="flex items-start gap-2 ${idx === 0 ? 'bg-white p-3 rounded-xl border border-blue-200 font-semibold text-ui-dark shadow-sm' : ''}">
            <span class="text-ui-blue font-bold">•</span>
            <span>${txt}</span>
          </li>
        `).join('')}
      </ul>
    </div>

    <div class="rounded-2xl p-4 sm:p-5 bg-ui-soft border border-ui-border space-y-3">
      <span class="inline-block px-2.5 py-1 rounded-lg bg-ui-greenLight text-ui-green text-xs font-extrabold uppercase tracking-wider">
        🚀 Возможности
      </span>
      <ul class="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
        ${prof.presentation.opportunities.map(txt => `
          <li class="flex items-start gap-2">
            <span class="text-ui-green font-bold">•</span>
            <span>${txt}</span>
          </li>
        `).join('')}
      </ul>
    </div>

    <div class="rounded-2xl p-4 sm:p-5 bg-ui-soft border border-ui-border space-y-3">
      <span class="inline-block px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-extrabold uppercase tracking-wider">
        💰 Деньги
      </span>
      <ul class="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
        ${moneyItems.map((txt, idx) => `
          <li class="flex items-start gap-2 ${idx === 0 ? 'bg-white p-3 rounded-xl border border-amber-300 font-semibold text-ui-dark shadow-sm' : ''}">
            <span class="text-amber-600 font-bold">•</span>
            <span>${txt}</span>
          </li>
        `).join('')}
      </ul>
    </div>
  `;

  // 7. Мостик к презентации программы и УТП компании (на основе Этапа 3)
  const likedMentions = ev.lrLikedObjs.filter(p => p.id !== 'no_positive');
  const dislikedMentions = ev.lrDislikedObjs.filter(p => p.id !== 'all_good');

  let pastLearningContext = '';
  if (ev.lrExpObj.id === 'no_recent') {
    pastLearningContext = 'Поскольку свежего опыта дополнительного обучения за последние пару лет у вас не было, критически важно, чтобы старт был бережным, структурным и с постоянной поддержкой наставника.';
  } else {
    const likedPart = likedMentions.length > 0
      ? `В недавнем обучении вам помогли: <b>${likedMentions.map(p => p.label.toLowerCase()).join('; ')}</b> — мы обязательно сохраним эти сильные стороны. `
      : '';
    const dislikedPart = dislikedMentions.length > 0
      ? `При этом вы отметили, чего не хватило: <b>${dislikedMentions.map(p => p.label.toLowerCase()).join('; ')}</b> (итог: «${ev.lrResultObj.label.toLowerCase()}»). Именно поэтому мы выстроили процесс так, чтобы исключить эти риски.`
      : `Вы уже имеете свежий опыт обучения («${ev.lrExpObj.label.toLowerCase()}») и четко понимаете ценность системного подхода.`;
    pastLearningContext = likedPart + dislikedPart;
  }

  document.getElementById('final-learning-utp-block').innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-ui-border pb-4">
      <div>
        <span class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">Отстройка от конкурентов • На основе Этапа 3</span>
        <h2 class="text-lg sm:text-xl font-extrabold text-ui-dark mt-0.5">
          Мостик к презентации программы и УТП компании
        </h2>
      </div>
    </div>

    <div class="speech-bubble rounded-2xl p-4 sm:p-5 space-y-1.5">
      <div class="text-[11px] font-bold uppercase tracking-wider text-ui-blue">💬 Говорит менеджер (связка с прошлым опытом обучения)</div>
      <p class="text-xs sm:text-sm text-ui-dark leading-relaxed">
        «${pastLearningContext}»
      </p>
    </div>

      ${ev.utpObjs.length ? `
      <div class="space-y-3">
        <div class="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Аргументы по выбранным критериям клиента:
        </div>
        ${ev.utpObjs.map(u => `
          <div class="rounded-2xl bg-ui-soft border border-ui-border p-4 sm:p-5 flex items-start gap-3.5">
            <div class="w-9 h-9 rounded-xl bg-ui-blueLight text-ui-blue flex items-center justify-center text-sm shrink-0 mt-0.5">
              <i class="fa-solid ${u.icon}"></i>
            </div>
            <div class="space-y-1">
              <div class="font-bold text-ui-dark text-xs sm:text-sm">${u.title}</div>
              <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">«${u.utpPitch}»</p>
            </div>
          </div>
        `).join('')}
      </div>
      ` : ''}
  `;

  // 8. Компактный блок «Вектор расширения профиля после старта»
  document.getElementById('final-expansion-vector-block').innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="text-xs font-extrabold uppercase tracking-wider text-ui-lime">
        🔭 Вектор расширения профиля после старта
      </span>
      <span class="text-[11px] px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300">
        Горизонт 6–12 месяцев работы
      </span>
    </div>
    <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
      Сейчас мы фокусируемся исключительно на профессии <b class="text-white">${prof.title}</b>, чтобы без метаний выйти на рынок труда. А после закрепления на позиции Junior у вас открывается естественный вектор расширения компетенций в сторону смежного профиля <b class="text-white">«${expProf.title}»</b>: ${prof.futureExpansionPitch}
    </p>
  `;

  // 9. Финальный контрольный вопрос по 10-балльной шкале
  const closingPrefix = safeName ? `${safeName}, если` : 'Если';
  document.getElementById('final-closing-question-text').innerHTML = `
    «${closingPrefix} резюмировать всё, что мы сейчас обсудили — насколько вам откликается профессия <b>${prof.title}</b> по 10-балльной шкале? Если представить, что вы уже освоили недостающие инструменты и вышли на такую работу — это решит ваш текущий запрос?»
  `;

  // Рендер клиентской памятки (Вкладка 2 — строго одна выбранная профессия, без сравнения и альтернатив)
  renderClientBonusMemo(win, expProf, ev);
}

function renderClientBonusMemo(win, expProf, ev) {
  const prof = win.profession;
  const missingPct = 100 - win.baseCapital;
  const cleanName = getCleanClientName();
  const safeName = escapeHtml(cleanName);

  // Шапка памятки + чистая визуальная шкала готовности
  document.getElementById('client-memo-header').innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
        <span class="text-xs font-extrabold uppercase tracking-wider text-ui-lime leading-normal">
          Персональная карта профориентации • Направление «${getActiveDir().name}»
        </span>
        <span class="text-xs font-semibold text-slate-200 leading-normal">
          ${safeName ? `Подготовлено для: <b class="text-white">${safeName}</b>` : 'Бонус по итогам карьерной консультации'}
        </span>
      </div>

      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div class="space-y-2 max-w-2xl">
          <div class="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Ваша рекомендованная профессия:
          </div>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
            ${prof.title} <span class="text-slate-400 font-normal text-lg">(${prof.engTitle})</span>
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
            ${prof.shortTagline}
          </p>
        </div>

        <div class="grid grid-cols-2 gap-3 bg-ui-darkCard p-4 rounded-2xl border border-white/10 shrink-0">
          <div>
            <span class="text-[11px] uppercase tracking-wider text-slate-400 block">Совпадение</span>
            <span class="text-2xl sm:text-3xl font-mono font-extrabold text-ui-lime leading-tight block">${win.fitScore}%</span>
            <span class="text-[11px] text-slate-400 block">по профилю задач</span>
          </div>
          <div class="border-l border-white/10 pl-3">
            <span class="text-[11px] uppercase tracking-wider text-slate-400 block">База опыта</span>
            <span class="text-2xl sm:text-3xl font-mono font-extrabold text-emerald-400 leading-tight block">${win.baseCapital}%</span>
            <span class="text-[11px] text-slate-400 block">уже в активе</span>
          </div>
        </div>
      </div>

      <!-- Сегментированная шкала стартовой готовности (цифры вынесены в подписи над шкалой без сжатия внутри полосы) -->
      <div class="pt-4 border-t border-white/10 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm leading-normal">
          <span class="font-semibold text-emerald-300">✓ Стартовый капитал из вашего опыта: <b class="font-mono text-white">${win.baseCapital}%</b></span>
          <span class="font-semibold text-slate-300">🔓 Инструменты и проекты на курсе: <b class="font-mono text-white">${missingPct}%</b></span>
        </div>
        <div class="w-full h-3.5 bg-ui-darkCard rounded-full overflow-hidden flex items-stretch border border-white/15 p-0.5 gap-1">
          <div class="h-full bg-emerald-500 rounded-l-full" style="width: ${win.baseCapital}%"></div>
          <div class="h-full bg-slate-600 rounded-r-full" style="width: ${missingPct}%"></div>
        </div>
      </div>
    </div>
  `;

  // Раздел 01: Суть и функции профессии
  document.getElementById('client-memo-essence').innerHTML = `
    <div class="flex items-baseline gap-2.5">
      <span class="text-base sm:text-lg font-mono font-extrabold text-ui-blue shrink-0">01.</span>
      <h3 class="text-lg sm:text-xl font-bold text-ui-dark leading-snug">
        Чем занимается ${prof.title} и какую пользу приносит бизнесу
      </h3>
    </div>
    <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">
      ${prof.plainDescription}
    </p>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
      ${prof.coreFunctions.map((fn, idx) => `
        <div class="rounded-2xl bg-ui-soft border border-ui-border p-4 flex items-baseline gap-2.5">
          <span class="text-xs sm:text-sm font-mono font-extrabold text-ui-blue shrink-0">${idx + 1}.</span>
          <span class="text-xs sm:text-sm text-ui-dark leading-relaxed">${fn}</span>
        </div>
      `).join('')}
    </div>
  `;

  // Раздел 02: 4 причины, почему эта профессия подходит именно вам
  document.getElementById('client-memo-reasons-title').textContent = `4 причины, почему «${prof.title}» подходит именно вам`;

  const clientReasonsCards = [
    {
      title: `1. Стартовый капитал из прошлого опыта (${win.baseCapital}% базы)`,
      text: ev.allExperienced.length > 0
        ? `Ваши практические навыки (${ev.allExperienced.slice(0, 3).join('; ')}) формируют прочный фундамент — вам не придется начинать с полного нуля.`
        : `Ваш структурный подход к решению задач дает ${win.baseCapital}% стартовой базы для последовательного входа в профессию.`
    },
    {
      title: '2. Совпадение с комфортным рабочим днем',
      text: `Роль объединяет ${ev.commOpt.clientNote} и фокус на задачах, связанных с ${ev.intOpt.clientNote}.`
    },
    {
      title: '3. Защита от нежелательной рутины',
      text: ev.avoidedTasks.length > 0
        ? `Выбор профессии учитывает ваши границы: задачи, которые вы хотите свести к минимуму (${ev.avoidedTasks.slice(0, 2).join(', ')}), здесь не доминируют.`
        : `Характер ежедневных задач совпадает с тем, что вам действительно комфортно и интересно развивать дальше.`
    },
    {
      title: `4. Ваши интересы и приоритет «${ev.motiveOpt.motiveShort}»`,
      text: `При подборе профессии мы учли ваш ${ev.techOpt.clientNote}. Ваш ориентир — ${ev.timelineObj.recapPhrase}.`
    }
  ];

  document.getElementById('client-memo-reasons-grid').innerHTML = clientReasonsCards.map(c => `
    <div class="rounded-2xl bg-ui-soft border border-ui-border p-4 sm:p-5 space-y-1.5">
      <div class="font-bold text-ui-dark text-sm leading-snug">${c.title}</div>
      <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${c.text}</p>
    </div>
  `).join('');

  // Раздел 03: Стартовый капитал и 5 инструментов на курсе
  document.getElementById('client-memo-base-badge').textContent = `${win.baseCapital}% готово`;

  const capitalList = ev.allExperienced.length > 0
    ? ev.allExperienced.map(s => s.charAt(0).toUpperCase() + s.slice(1))
    : [
        'Структурный подход к решению задач и внимание к деталям',
        'Уверенная цифровая грамотность и работа с информацией',
        getActiveDir().zeroExpFallback
      ];

  document.getElementById('client-memo-capital-list').innerHTML = capitalList.map(item => `
    <li class="flex items-start gap-2">
      <span class="text-ui-green font-bold mt-0.5">✓</span>
      <span>${item}</span>
    </li>
  `).join('');

  document.getElementById('client-memo-tools-list').innerHTML = prof.fiveTools.map(tool => `
    <li class="flex items-start gap-2">
      <span class="text-ui-blue font-bold mt-0.5">→</span>
      <span>${tool}</span>
    </li>
  `).join('');

  // Раздел 04: Зарплатная лестница и вектор развития
  document.getElementById('client-memo-salary-cards').innerHTML = `
    <div class="rounded-2xl bg-ui-soft border border-ui-border p-4 space-y-1">
      <span class="text-xs font-semibold text-slate-500">Ступень 1 • Старт и первая практика</span>
      <div class="text-lg sm:text-xl font-extrabold text-ui-dark">${prof.salaryLadder.start.range}</div>
      <p class="text-xs text-slate-600 leading-relaxed pt-1">${prof.salaryLadder.start.note}</p>
    </div>
    <div class="rounded-2xl bg-ui-blueLight/50 border border-blue-200 p-4 space-y-1">
      <span class="text-xs font-bold text-ui-blue">Ступень 2 • Позиция Junior (после курса)</span>
      <div class="text-lg sm:text-xl font-extrabold text-ui-dark">${prof.salaryLadder.junior.range}</div>
      <p class="text-xs text-slate-700 leading-relaxed pt-1">${prof.salaryLadder.junior.note}</p>
    </div>
    <div class="rounded-2xl bg-ui-greenLight/60 border border-emerald-200 p-4 space-y-1">
      <span class="text-xs font-bold text-emerald-800">Ступень 3 • Уровень Middle (1–1,5 года)</span>
      <div class="text-lg sm:text-xl font-extrabold text-ui-dark">${prof.salaryLadder.middle.range}</div>
      <p class="text-xs text-slate-700 leading-relaxed pt-1">${prof.salaryLadder.middle.note}</p>
    </div>
  `;

  document.getElementById('client-memo-expansion-note').innerHTML = `
    <div class="text-xs font-extrabold uppercase tracking-wider text-ui-blue leading-normal">
      🔭 Вектор расширения профиля после старта (через 6–12 месяцев работы)
    </div>
    <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">
      После уверенного закрепления в роли <b>${prof.title}</b> вы сможете расширить свой профессиональный профиль компетенциями направления <b>«${expProf.title}»</b>: ${prof.futureExpansionPitch}
    </p>
  `;

  // Раздел 05: Ссылка на страницу программы и QR-код (кликабельный в PDF)
  let qrDataUrl = '';
  try {
    if (typeof window.QRious === 'function') {
      const qrCanvas = document.createElement('canvas');
      new window.QRious({
        element: qrCanvas,
        value: prof.landingUrl,
        size: 240,
        level: 'M',
        background: '#FFFFFF',
        foreground: '#14151A'
      });
      qrDataUrl = qrCanvas.toDataURL('image/png');
    }
  } catch (e) {
    console.warn('QR generation fallback:', e);
  }

  const qrImgHtml = qrDataUrl
    ? `<img id="client-memo-qr-img" src="${qrDataUrl}" alt="QR-код на программу ${escapeHtml(prof.title)}" class="w-28 h-28 sm:w-32 sm:h-32 rounded-xl border border-ui-border bg-white p-1.5 object-contain shrink-0" />`
    : `<div id="client-memo-qr-img" class="w-28 h-28 rounded-xl border border-ui-border bg-white flex items-center justify-center text-[10px] text-slate-500 text-center p-2 shrink-0">QR: ${escapeHtml(prof.title)}</div>`;

  document.getElementById('client-memo-course-link-section').innerHTML = `
    <div class="rounded-2xl bg-ui-dark text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
      <div class="space-y-2.5 flex-1">
        <div class="flex items-center gap-2">
          <span class="text-xs font-extrabold uppercase tracking-wider text-ui-lime leading-normal">
            🎓 Программа обучения по вашей профессии
          </span>
        </div>
        <h4 class="text-base sm:text-lg font-extrabold text-white leading-snug">
          Курс «${prof.title}» — учебный план, проекты и формат занятий
        </h4>
        <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Наведите камеру смартфона на QR-код или нажмите на кнопку ниже, чтобы изучить программу подробнее:
        </p>
        <div class="pt-1 flex flex-wrap items-center gap-3">
          <a id="client-memo-landing-btn" href="${prof.landingUrl}" target="_blank" rel="noopener noreferrer"
            class="memo-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-ui-blue hover:bg-ui-blueHover text-white font-bold text-xs sm:text-sm transition-colors">
            <span>Открыть страницу программы ↗</span>
          </a>
        </div>
      </div>

      <a id="client-memo-qr-link" href="${prof.landingUrl}" target="_blank" rel="noopener noreferrer" class="self-start sm:self-center shrink-0" title="Перейти на страницу программы">
        ${qrImgHtml}
      </a>
    </div>
  `;
}
