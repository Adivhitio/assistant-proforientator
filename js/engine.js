// =========================================================================
// ЯДРО ПРИЛОЖЕНИЯ: СОСТОЯНИЕ, РЕЕСТР НАПРАВЛЕНИЙ И ДВИЖОК СКОРИНГА
// =========================================================================
const DIRECTIONS = window.DIRECTIONS || {};

function buildEmptyExpMap(clusters) {
  const exp = {};
  clusters.forEach(c => {
    exp[c.id] = {
      level: 0,          // 0: Нет опыта | 1: Базовый опыт | 2: Уверенная практика
      attitude: 'like'   // 'like' | 'neutral' | 'leave'
    };
  });
  return exp;
}

function createCleanState() {
  const experienceByDir = {};
  Object.keys(DIRECTIONS).forEach(dirId => {
    experienceByDir[dirId] = buildEmptyExpMap(DIRECTIONS[dirId].experienceClusters);
  });

  const defaultDirId = DIRECTIONS.analytics ? 'analytics' : Object.keys(DIRECTIONS)[0];

  return {
    clientName: '',
    activeDirection: defaultDirId,
    currentStep: 0,
    navigatorOpen: false,
    navigatorAnswers: {
      nav_q1: null,
      nav_q2: null,
      nav_q3: null,
      nav_q4: null
    },
    sphereConfirmed: false,
    initialHypothesis: 'none',
    context: {
      currentSphere: null,
      sphereNote: '',
      triggers: [], // В порядке выбора. Первая причина — главная.
      promptsOpen: false,
      consultationAnswers: {},
      triggerNote: ''
    },
    experienceByDir: experienceByDir,
    experience: experienceByDir[defaultDirId] || {},
    workstyle: {
      ws_comm: null,
      ws_interest: null,
      ws_tech: null,
      ws_motive: null,
      ws_timeline: '6_8_months',
      ws_fears: [],
      ws_income: null,
      ws_growth: null
    },
    learning: {
      selfStudy: null,
      selfStudyGaps: [],
      recentLearning: null,
      lr_liked: [],
      lr_disliked: [],
      lr_result: null,
      lr_utp: [],
      utpNote: ''
    },
    finalTab: 'manager',
    selectedFinalSlot: 'primary' // 'primary' | 'secondary'
  };
}

function getActiveDir() {
  return DIRECTIONS[state.activeDirection] || DIRECTIONS.analytics;
}

function ensureExperienceMap(dirId) {
  const dir = DIRECTIONS[dirId] || DIRECTIONS.analytics;
  if (!state.experienceByDir[dir.id]) {
    state.experienceByDir[dir.id] = buildEmptyExpMap(dir.experienceClusters);
  }
  state.experience = state.experienceByDir[dir.id];
  return state.experience;
}

function getAltAdvantagesForPair(altProf, primaryProf) {
  const dir = getActiveDir();
  if (dir.altAdvantages && dir.altAdvantages[altProf.id] && dir.altAdvantages[altProf.id][primaryProf.id]) {
    return dir.altAdvantages[altProf.id][primaryProf.id];
  }
  if (altProf.altStrengths && altProf.altStrengths.length > 0) {
    return altProf.altStrengths;
  }
  return [];
}

let state = createCleanState();

// ---------------------------------------------------------------------
// 8. ХЕЛПЕРЫ ДЛЯ ПОЛЯ «ИМЯ КЛИЕНТА»
// ---------------------------------------------------------------------
function getCleanClientName() {
  return (state.clientName || '').trim();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function syncClientNameUI() {
  const headerInput = document.getElementById('client-name-input');
  const step0Input = document.getElementById('step0-client-name-input');
  const block00 = document.getElementById('block-00-client-name');
  const pill = document.getElementById('step0-name-status-pill');

  if (headerInput && headerInput.value !== state.clientName) {
    headerInput.value = state.clientName;
  }
  if (step0Input && step0Input.value !== state.clientName) {
    step0Input.value = state.clientName;
  }

  const filled = Boolean(getCleanClientName());
  if (block00) {
    block00.className = `bg-white rounded-[24px] p-6 sm:p-7 border-2 ${filled ? 'border-ui-border' : 'border-amber-300'} shadow-sm space-y-4 transition-colors`;
  }
  if (pill) {
    pill.textContent = filled ? '✓ Имя указано' : 'Обязательно для старта';
    pill.className = filled
      ? 'px-3 py-1 rounded-full text-xs font-bold bg-ui-greenLight text-ui-green'
      : 'px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800';
  }
}

function updateClientName(val) {
  state.clientName = val;
  syncClientNameUI();
  if (state.currentStep === 4) {
    renderStep4();
  }
}

// ---------------------------------------------------------------------
// 9. ДВИЖОК РАСЧЕТА СКЛОННОСТИ (FIT SCORE) И СТАРТОВОГО КАПИТАЛА ОПЫТА
// ---------------------------------------------------------------------
function calculateDiagnosis() {
  const dir = getActiveDir();
  const roleKeys = dir.roleKeys;
  const clusters = dir.experienceClusters;
  const wsQuestions = dir.workstyleQuestions;
  const professions = dir.professions;
  const expMap = ensureExperienceMap(dir.id);
  const results = {};

  const maxExpSum = { biz_analyst: 0, sys_analyst: 0 };
  if (dir.id === 'analytics') {
    clusters.forEach(cluster => {
      maxExpSum.biz_analyst += cluster.baseCapitalPoints[2].biz_analyst;
      maxExpSum.sys_analyst += cluster.baseCapitalPoints[2].sys_analyst;
    });
  }

  const rawExpSum = { biz_analyst: 0, sys_analyst: 0 };
  const step2OnlyScore = { biz_analyst: 0, sys_analyst: 0 };

  roleKeys.forEach(key => {
    let capital = 16;
    clusters.forEach(cluster => {
      const ans = expMap[cluster.id] || { level: 0, attitude: 'like' };
      const pts = cluster.baseCapitalPoints[ans.level][key] || 0;
      capital += pts;
      if (dir.id === 'analytics' && (key === 'biz_analyst' || key === 'sys_analyst')) {
        rawExpSum[key] += pts;
      }
    });
    const baseCapital = Math.min(45, Math.max(16, capital));

    let fitRaw = 32;

    clusters.forEach(cluster => {
      const ans = expMap[cluster.id] || { level: 0, attitude: 'like' };
      if (ans.level > 0) {
        const mult = ans.level === 2 ? 1.15 : 0.75;
        fitRaw += (cluster.attitudeFitWeights[ans.attitude][key] || 0) * mult;
      }
    });

    wsQuestions.forEach(q => {
      const pickedId = state.workstyle[q.id];
      if (pickedId) {
        const opt = q.options.find(o => o.id === pickedId);
        if (opt && opt.weights[key] !== undefined) {
          fitRaw += opt.weights[key];
          if (dir.id === 'analytics' && (key === 'biz_analyst' || key === 'sys_analyst')) {
            step2OnlyScore[key] += opt.weights[key];
          }
        }
      }
    });

    if (state.workstyle.ws_motive === 'fast_start') {
      fitRaw += (baseCapital - 16) * 0.45;
    }

    results[key] = {
      key,
      profession: professions[key],
      fitRaw,
      baseCapital
    };
  });

  let sysBizTriggerReason = null;
  if (dir.id === 'analytics') {
    const bizFit = results.biz_analyst.fitRaw;
    const sysFit = results.sys_analyst.fitRaw;
    const maxOtherFit = Math.max(
      results.data_analyst.fitRaw,
      results.data_scientist.fitRaw,
      results.analyst_1c.fitRaw
    );

    const bizExpPct = maxExpSum.biz_analyst > 0 ? Math.round((rawExpSum.biz_analyst / maxExpSum.biz_analyst) * 100) : 0;
    const sysExpPct = maxExpSum.sys_analyst > 0 ? Math.round((rawExpSum.sys_analyst / maxExpSum.sys_analyst) * 100) : 0;

    const isBizOrSysLeading = Math.max(bizFit, sysFit) >= maxOtherFit - 4;
    const isBalancedRule = isBizOrSysLeading && Math.min(bizFit, sysFit) >= 48 && Math.abs(bizFit - sysFit) <= 14;
    const isStrongBasePlusSecondRule = isBizOrSysLeading && (
      (bizExpPct >= 60 && step2OnlyScore.sys_analyst >= 18) ||
      (sysExpPct >= 60 && step2OnlyScore.biz_analyst >= 18)
    );

    if (isStrongBasePlusSecondRule) {
      results.sys_biz_analyst.fitRaw = Math.max(bizFit, sysFit, results.sys_biz_analyst.fitRaw) + 8;
      sysBizTriggerReason = bizExpPct >= 60
        ? `Уверенная база в бизнес-процессах (${bizExpPct}% профильного стека) + интерес к системной архитектуре`
        : `Уверенная база в ИТ-системах (${sysExpPct}% профильного стека) + интерес к бизнес-процессам`;
    } else if (isBalancedRule) {
      results.sys_biz_analyst.fitRaw = Math.max(bizFit, sysFit, results.sys_biz_analyst.fitRaw) + 6;
      sysBizTriggerReason = 'Сбалансированный профиль интересов: одинаково близки и бизнес-процессы, и проектирование ИТ-систем';
    } else {
      results.sys_biz_analyst.fitRaw = Math.min(results.sys_biz_analyst.fitRaw, Math.max(bizFit, sysFit) - 4);
    }
  }

  const ranked = Object.values(results).sort((a, b) => {
    if (b.fitRaw !== a.fitRaw) return b.fitRaw - a.fitRaw;
    return b.baseCapital - a.baseCapital;
  });

  const gap = Math.max(0, ranked[0].fitRaw - ranked[1].fitRaw);
  ranked[0].fitScore = Math.min(95, Math.max(87, Math.round(87 + Math.min(8, gap * 0.25))));
  ranked[1].fitScore = Math.min(ranked[0].fitScore - 15, Math.max(54, Math.round(ranked[0].fitScore - 15 - gap * 0.22)));
  for (let i = 2; i < ranked.length; i++) {
    ranked[i].fitScore = Math.max(14, ranked[i - 1].fitScore - Math.max(4, 12 - i * 2));
  }

  return {
    primary: ranked[0],
    expansion: ranked[1],
    ranked,
    sysBizTriggerReason
  };
}

// ---------------------------------------------------------------------
// СБОР ДОКАЗАТЕЛЬНОЙ БАЗЫ ИЗ ОТВЕТОВ КЛИЕНТА
// ---------------------------------------------------------------------
function getLearningScope(learning) {
  if (learning.selfStudy === 'systematic') return 'self';
  if (learning.selfStudy && learning.recentLearning === true) return 'recent';
  return null;
}

function getLearningLikes(scope) {
  return scope === 'self' ? SELF_STUDY_LIKED : LEARNING_LIKED_CHIPS;
}

function extractClientEvidence() {
  const allExperienced = [];
  const likedTasks = [];
  const neutralTasks = [];
  const avoidedTasks = [];

  const dir = getActiveDir();
  const expMap = ensureExperienceMap(dir.id);
  dir.experienceClusters.forEach(c => {
    const ans = expMap[c.id] || { level: 0, attitude: 'like' };
    if (ans.level > 0) {
      allExperienced.push(c.phrases.skillSummary);
      if (ans.attitude === 'like') likedTasks.push(c.phrases.skillSummary);
      else if (ans.attitude === 'neutral') neutralTasks.push(c.phrases.skillSummary);
      else if (ans.attitude === 'leave') avoidedTasks.push(c.phrases.leaveSummary);
    }
  });

  const wsQ = dir.workstyleQuestions;
  const commOpt = wsQ[0].options.find(o => o.id === state.workstyle.ws_comm) || wsQ[0].options[1];
  const intOpt = wsQ[1].options.find(o => o.id === state.workstyle.ws_interest) || wsQ[1].options[0];
  const techOpt = wsQ[2].options.find(o => o.id === state.workstyle.ws_tech) || wsQ[2].options[0];
  const motiveOpt = wsQ[3].options.find(o => o.id === state.workstyle.ws_motive) || wsQ[3].options[0];

  const { currentSphere, sphereNote, triggers, triggerNote, consultationAnswers } = state.context;
  const answeredConsultationQuestions = CONSULTATION_QUESTIONS
    .map(({ id, question }) => ({ question, answer: (consultationAnswers[id] || '').trim() }))
    .filter(({ answer }) => answer);
  const sphereObj = CURRENT_SPHERES.find(s => s.id === currentSphere);
  const [primaryTriggerObj, ...additionalTriggerObjs] = triggers.map(id => CHANGE_TRIGGERS.find(t => t.id === id));
  const hasOtherTrigger = triggers.includes('other');
  const timelineObj = TIMELINE_OPTIONS.find(t => t.id === state.workstyle.ws_timeline) || TIMELINE_OPTIONS[0];
  const selectedFears = FEAR_OPTIONS.filter(f => state.workstyle.ws_fears.includes(f.id));
  const fearObjs = selectedFears.length > 0 ? selectedFears : [FEAR_OPTIONS[4]];
  const incomeObj = INCOME_RANGES.find(i => i.id === state.workstyle.ws_income);
  const growthObj = CURRENT_GROWTH_OPTIONS.find(g => g.id === state.workstyle.ws_growth);
  const learningScope = getLearningScope(state.learning);
  const { selfStudy, selfStudyGaps, recentLearning } = state.learning;
  const selfStudyOption = SELF_STUDY_OPTIONS.find(option => option.id === selfStudy);
  const studyGaps = SELF_STUDY_GAPS.filter(item => selfStudyGaps.includes(item.id));
  const lrLikedObjs = getLearningLikes(learningScope).filter(p => learningScope && state.learning.lr_liked.includes(p.id));
  const lrDislikedObjs = LEARNING_DISLIKED_CHIPS.filter(p => learningScope === 'recent' && state.learning.lr_disliked.includes(p.id));
  const lrResultObj = LEARNING_RESULT_OPTIONS.find(r => learningScope && r.id === state.learning.lr_result);
  const utpObjs = UTP_PILLARS.filter(u => state.learning.lr_utp.includes(u.id));
  const hasOtherCriterion = state.learning.lr_utp.includes('other');

  return {
    allExperienced,
    likedTasks,
    neutralTasks,
    avoidedTasks,
    commOpt,
    intOpt,
    techOpt,
    motiveOpt,
    sphereObj,
    sphereNote: currentSphere === 'other' ? sphereNote.trim() : '',
    primaryTriggerObj,
    additionalTriggerObjs,
    triggerNote: hasOtherTrigger ? triggerNote.trim() : '',
    answeredConsultationQuestions,
    timelineObj,
    fearObjs,
    incomeObj,
    growthObj,
    learningScope,
    selfStudyOption,
    studyGaps,
    recentLearning,
    lrLikedObjs,
    lrDislikedObjs,
    lrResultObj,
    utpObjs,
    hasOtherCriterion,
    utpNote: hasOtherCriterion ? state.learning.utpNote.trim() : ''
  };
}
