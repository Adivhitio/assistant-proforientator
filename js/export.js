// =========================================================================
// ЭКСПОРТ ПАМЯТКИ В PDF, КОПИРОВАНИЕ ДЛЯ МЕССЕНДЖЕРА/CRM И ЗАПУСК
// =========================================================================

// ---------------------------------------------------------------------
    // 16. ЭКСПОРТ ПАМЯТКИ В ОДНОСТРАНИЧНЫЙ PDF С КЛИКАБЕЛЬНОЙ ССЫЛКОЙ И QR-КОДОМ
    // ---------------------------------------------------------------------
    async function exportClientMemoAsImage() {
      const cardEl = document.getElementById('client-memo-card');
      if (!cardEl) return;

      if (typeof window.html2canvas !== 'function') {
        showToast('Библиотека экспорта еще загружается, попробуйте через секунду', true);
        return;
      }

      if (!window.jspdf || !window.jspdf.jsPDF) {
        showToast('Модуль генерации PDF еще загружается, попробуйте через секунду', true);
        return;
      }

      const btnPdf = document.getElementById('btn-export-pdf');
      const origPdfHtml = btnPdf ? btnPdf.innerHTML : '';

      if (btnPdf) {
        btnPdf.disabled = true;
        btnPdf.innerHTML = '<span>⏳ Формируем PDF...</span>';
      }

      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
        await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 60)));

        let clonedLinkRects = [];
        const canvas = await window.html2canvas(cardEl, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#FFFFFF',
          width: 960,
          windowWidth: 960,
          onclone: function (clonedDoc) {
            const clonedCard = clonedDoc.getElementById('client-memo-card');
            if (clonedCard) {
              clonedCard.classList.add('export-capture-mode');
            }

            const clonedSection = clonedDoc.getElementById('screen-4');
            if (clonedSection) {
              clonedSection.style.animation = 'none';
              clonedSection.style.opacity = '1';
              clonedSection.style.transform = 'none';
            }

            if (clonedCard) {
              const cRect = clonedCard.getBoundingClientRect();
              ['client-memo-landing-btn', 'client-memo-qr-link'].forEach(elId => {
                const el = clonedDoc.getElementById(elId);
                if (el) {
                  const r = el.getBoundingClientRect();
                  if (r.width > 0 && r.height > 0) {
                    clonedLinkRects.push({
                      x: r.left - cRect.left,
                      y: r.top - cRect.top,
                      w: r.width,
                      h: r.height,
                      cardW: cRect.width
                    });
                  }
                }
              });
            }
          }
        });

        const rawName = getCleanClientName();
        const safeFilePart = rawName
          ? '_' + rawName.replace(/[^a-zA-Zа-яА-ЯёЁ0-9_-]+/g, '_').replace(/^_+|_+$/g, '')
          : '';

        const { jsPDF } = window.jspdf;
        const w = canvas.width;
        const h = canvas.height;

        const pdf = new jsPDF({
          orientation: w > h ? 'l' : 'p',
          unit: 'px',
          format: [w, h],
          hotfixes: ['px_scaling']
        });

        const imgData = canvas.toDataURL('image/png');
        pdf.addImage(imgData, 'PNG', 0, 0, w, h, undefined, 'FAST');

        // Добавляем кликабельные области поверх кнопки и QR-кода в PDF по точным координатам 960px-макета
        const diagForLink = calculateDiagnosis();
        const winForLink = state.selectedFinalSlot === 'secondary' ? diagForLink.expansion : diagForLink.primary;
        const targetUrl = winForLink.profession.landingUrl;

        if (targetUrl && clonedLinkRects.length > 0) {
          clonedLinkRects.forEach(item => {
            const scaleFactor = item.cardW > 0 ? (w / item.cardW) : 2;
            pdf.link(
              item.x * scaleFactor,
              item.y * scaleFactor,
              item.w * scaleFactor,
              item.h * scaleFactor,
              { url: targetUrl }
            );
          });
        }

        pdf.save(`Памятка_профориентации${safeFilePart}.pdf`);
        showToast('Одностраничный PDF с кликабельной ссылкой и QR-кодом сохранен!');
      } catch (err) {
        console.error('Ошибка экспорта памятки:', err);
        showToast('Не удалось сформировать PDF. Попробуйте еще раз', true);
      } finally {
        if (btnPdf) {
          btnPdf.disabled = false;
          btnPdf.innerHTML = origPdfHtml;
        }
      }
    }

    // ---------------------------------------------------------------------
    // 17. КОПИРОВАНИЕ ПАМЯТКИ ДЛЯ МЕССЕНДЖЕРА И СВОДКИ ДЛЯ CRM
    // ---------------------------------------------------------------------
    function copyClientMessengerMemo() {
      const diag = calculateDiagnosis();
      const isSecondary = state.selectedFinalSlot === 'secondary';
      const win = isSecondary ? diag.expansion : diag.primary;
      const prof = win.profession;
      const expProf = (isSecondary ? diag.primary : diag.expansion).profession;
      const ev = extractClientEvidence();
      const cleanName = getCleanClientName();

      const dirName = getActiveDir().name;
      const headerIntro = cleanName
        ? `🎁 Персональная карта профориентации для: ${cleanName} (Направление «${dirName}»)`
        : `🎁 Персональная карта профориентации (Направление «${dirName}»)`;

      const functionsLines = prof.coreFunctions.map(f => `  • ${f}`).join('\n');
      const toolsLines = prof.fiveTools.map(t => `  • ${t}`).join('\n');
      const capitalLines = (ev.allExperienced.length > 0
        ? ev.allExperienced.map(s => s.charAt(0).toUpperCase() + s.slice(1))
        : ['Структурный подход к задачам и цифровая грамотность']
      ).map(c => `  ✓ ${c}`).join('\n');

      const text = `${headerIntro}

🏆 ВАША РЕКОМЕНДОВАННАЯ ПРОФЕССИЯ: ${prof.title} (${prof.engTitle})
• Совпадение по профилю задач: ${win.fitScore}%
• Стартовый капитал из вашего опыта: ${win.baseCapital}% базы уже в активе

📖 ЧЕМ ЗАНИМАЕТСЯ СПЕЦИАЛИСТ:
${prof.plainDescription}
Ключевые функции:
${functionsLines}

💡 4 ПРИЧИНЫ, ПОЧЕМУ ЭТА ПРОФЕССИЯ ПОДХОДИТ ИМЕННО ВАМ:
1. Стартовый капитал из опыта (${win.baseCapital}% базы) — ваши сильные стороны переносятся в фундамент новой работы.
2. Комфортный рабочий день — ${ev.commOpt.clientNote}; главный фокус — ${ev.intOpt.clientNote}.
3. Защита от нежелательной рутины — учтены ваши пожелания по тем задачам, которые хочется свести к минимуму.
4. Ваши интересы и цель — ${ev.techOpt.clientNote}; приоритет перехода: «${ev.motiveOpt.motiveShort}».

🟢 ЧТО УЖЕ В ВАШЕМ АКТИВЕ (${win.baseCapital}%):
${capitalLines}

🔓 ЧТО ПРЕДСТОИТ ОСВОИТЬ НА КУРСЕ (5 ключевых инструментов):
${toolsLines}

💰 КАРЬЕРНЫЙ ОРИЕНТИР ПО ДОХОДУ:
• Старт / Первая практика: ${prof.salaryLadder.start.range}
• Позиция Junior (после курса): ${prof.salaryLadder.junior.range}
• Уровень Middle (через 1–1,5 года): ${prof.salaryLadder.middle.range}

🔭 ВЕКТОР РАСШИРЕНИЯ ПРОФИЛЯ ПОСЛЕ СТАРТА:
После закрепления в роли «${prof.title}» вы сможете расширить профиль компетенциями направления «${expProf.title}».

🎓 ПРОГРАММА ОБУЧЕНИЯ:
Подробнее о программе «${prof.title}», модулях и проектах в портфолио: ${prof.landingUrl}`;

      copyTextSafe(text, 'Текст памятки скопирован — можно отправлять клиенту в Telegram или WhatsApp!');
    }

    function copyCrmSummaryText() {
      const diag = calculateDiagnosis();
      const isSecondary = state.selectedFinalSlot === 'secondary';
      const win = isSecondary ? diag.expansion : diag.primary;
      const prof = win.profession;
      const expProf = (isSecondary ? diag.primary : diag.expansion).profession;
      const ev = extractClientEvidence();
      const cleanName = getCleanClientName();

      const activeDirForCrm = getActiveDir();
      const hypLabel = (state.initialHypothesis === 'none' || !activeDirForCrm.professions[state.initialHypothesis])
        ? 'Не было заранее (подбор с нуля)'
        : activeDirForCrm.professions[state.initialHypothesis].title;
      const slotNote = isSecondary
        ? `Выбрана альтернатива (Приоритет №2 вместо №1 «${diag.primary.profession.title}»)`
        : 'Выбран основной вариант (Приоритет №1)';

      const clientLine = cleanName ? `Клиент: ${cleanName}\n` : '';
      const sphereNoteLine = ev.sphereNote ? `Уточнение менеджера (сфера / должность): ${ev.sphereNote}\n` : '';
      const triggerNoteLine = ev.triggerNote ? `Уточнение менеджера (${ev.primaryTriggerObj?.id === 'other' ? 'главная' : 'дополнительная'} причина): ${ev.triggerNote}\n` : '';
      const additionalTriggersLine = ev.additionalTriggerObjs.map(trigger => trigger.label).join(', ') || 'Не указаны';
      const fearsLine = ev.fearObjs.map(f => f.label).join('; ');
      const learningSummary = [`Самостоятельное изучение направления: ${ev.selfStudyOption?.label || 'Не уточняли'}`];
      if (ev.studyGaps.length) {
        learningSummary.push(`Чего не хватало при самостоятельных занятиях: ${ev.studyGaps.map(item => item.label).join(', ')}`);
      }
      if (ev.recentLearning !== null) {
        learningSummary.push(`Обучение за последние пару лет по любой теме: ${ev.recentLearning ? 'Да' : 'Нет'}`);
      }
      const context = ev.learningScope === 'self' ? 'Самостоятельные занятия' : 'Недавнее обучение';
      if (ev.lrLikedObjs.length) learningSummary.push(`${context} — что помогало: ${ev.lrLikedObjs.map(p => p.label).join(', ')}`);
      if (ev.lrDislikedObjs.length) learningSummary.push(`Недавнее обучение — трудности: ${ev.lrDislikedObjs.map(p => p.label).join(', ')}`);
      if (ev.lrResultObj) learningSummary.push(`${context} — результат: ${ev.lrResultObj.label}`);
      const criteria = ev.utpObjs.map(u => u.title);
      if (ev.hasOtherCriterion) criteria.push(ev.utpNote ? `Другое: ${ev.utpNote}` : 'Другое');
      const consultationLines = ev.answeredConsultationQuestions.map(({ question, answer }) => `${question}\n${answer}`);
      const consultationBlock = consultationLines.length
        ? `Дополнительные сведения о клиенте\n${consultationLines.join('\n\n')}\n`
        : '';

      const crmText = `[Итоги профориентации • Ассистент профориентолога]
${clientLine}Направление: ${activeDirForCrm.name}
Исходная гипотеза клиента: ${hypLabel}
Итоговый выбор на консультации: ${prof.title} (Склонность: ${win.fitScore}%, Стартовый капитал: ${win.baseCapital}%) — ${slotNote}
Вторая по приоритету роль / расширение: ${expProf.title}
Текущая сфера (Точка А): ${ev.sphereObj?.label || 'Не указано'}
${sphereNoteLine}Главная причина перемен: ${ev.primaryTriggerObj?.label || 'Не указана'}
Дополнительные причины: ${additionalTriggersLine}
${triggerNoteLine}${consultationBlock}Опыт в Точке А: ${ev.allExperienced.join('; ') || 'Старт с нуля'}
Берет в будущее: ${ev.likedTasks.join(', ') || 'Не отмечено'}
Нейтрально: ${ev.neutralTasks.join(', ') || 'Не отмечено'}
Свести к минимуму: ${ev.avoidedTasks.join(', ') || 'Не отмечено'}
Профиль Точки Б: ${ev.commOpt.badge} | ${ev.intOpt.badge} | ${ev.techOpt.badge}
Главный мотив: ${ev.motiveOpt.motiveShort}
Горизонт цели: ${ev.timelineObj.label} | Барьеры/страхи: ${fearsLine}
Желаемый ежемесячный доход в первые два года: ${ev.incomeObj?.label || 'Не указан'}
Возможности роста в нынешней сфере: ${ev.growthObj?.title || 'Не обсуждались'}
${learningSummary.join('\n')}
Критерии выбора обучения: ${criteria.join('; ') || 'Не указаны'}`;

      copyTextSafe(crmText, 'Сводка консультации скопирована для вставки в CRM!');
    }

    // Инициализация приложения при загрузке страницы
    window.addEventListener('DOMContentLoaded', () => {
      syncClientNameUI();
      renderStep0();
      renderStep1();
      renderStep2();
      renderStep3();
      goToStep(0);
    });
