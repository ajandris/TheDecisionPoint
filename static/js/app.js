// ==========================================
// THE DECISION POINT — FRONTEND CLIENT ENGINE
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const decisionForm = document.getElementById('decisionForm');
  const decisionQueryInput = document.getElementById('decisionQuery');
  const contextInput = document.getElementById('contextInput');
  const optionsList = document.getElementById('optionsList');
  const btnAddOption = document.getElementById('btnAddOption');
  const optionsCountBadge = document.getElementById('optionsCountBadge');
  const btnSubmit = document.getElementById('btnSubmit');
  const btnText = btnSubmit.querySelector('.btn-text');
  const btnLoader = btnSubmit.querySelector('.btn-loader');
  
  const apiStatusText = document.getElementById('apiStatusText');
  const refusalSection = document.getElementById('refusalSection');
  const resultsSection = document.getElementById('resultsSection');

  // Winner Banner Elements
  const winningOptionTitle = document.getElementById('winningOptionTitle');
  const winningScoreNum = document.getElementById('winningScoreNum');
  const confidenceVal = document.getElementById('confidenceVal');
  const executiveSummary = document.getElementById('executiveSummary');
  const keyReasonText = document.getElementById('keyReasonText');

  // Views & Tabs
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  // Presets
  const presetBtns = document.querySelectorAll('.preset-btn');

  // History Modal
  const btnHistory = document.getElementById('btnHistory');
  const historyModal = document.getElementById('historyModal');
  const btnCloseHistory = document.getElementById('btnCloseHistory');
  const historyList = document.getElementById('historyList');
  const btnClearHistory = document.getElementById('btnClearHistory');

  // Export Buttons
  const btnExportMarkdown = document.getElementById('btnExportMarkdown');
  const btnExportJSON = document.getElementById('btnExportJSON');
  const btnPrint = document.getElementById('btnPrint');

  // Current State
  let currentAnalysisData = null;
  let criteriaWeights = {}; // Criterion name -> weight
  let optionsCount = 0;

  // Preset Configurations
  const presets = {
    tech: {
      query: "Which frontend framework should our team choose for our next web app?",
      context: "Need fast rendering, great component ecosystem, and long-term maintainability.",
      options: ["React", "Vue.js", "Svelte"]
    },
    career: {
      query: "Should I accept a Product Manager job offer or stay in my Senior Developer role?",
      context: "Offered 15% salary increase as PM, but love coding and current team stability.",
      options: ["Accept PM Offer", "Stay in Senior Dev Role", "Negotiate Lead Engineer Path"]
    },
    relocate: {
      query: "Which city should I relocate to for my tech career and personal life?",
      context: "Balancing cost of living, tech ecosystem, climate, and distance to family.",
      options: ["San Francisco", "Austin", "London"]
    },
    car: {
      query: "What type of vehicle should I purchase for daily commute and road trips?",
      context: "Drive ~12,000 miles/year, budget $45,000, access to home charging.",
      options: ["All-Electric (BEV)", "Plug-in Hybrid (PHEV)", "Efficient Gas (ICE)"]
    }
  };

  // Initialize App
  init();

  function init() {
    checkEngineHealth();
    renderInitialOptions(["Option A", "Option B"]);
    setupEventListeners();
  }

  function checkEngineHealth() {
    fetch('/api/health')
      .then(res => res.json())
      .then(data => {
        if (data.api_key_configured) {
          apiStatusText.textContent = "Live OpenAI Engine";
        } else {
          apiStatusText.textContent = "Smart AI Simulation Mode";
        }
      })
      .catch(() => {
        apiStatusText.textContent = "Engine Offline";
      });
  }

  // Dynamic Options Management
  function renderInitialOptions(optsArray) {
    optionsList.innerHTML = '';
    optionsCount = 0;
    optsArray.forEach(optVal => addOptionInput(optVal));
    updateOptionsCountBadge();
  }

  function addOptionInput(value = '') {
    if (optionsCount >= 6) return; // Cap at 6 options
    optionsCount++;

    const div = document.createElement('div');
    div.className = 'option-input-item';
    div.innerHTML = `
      <span class="option-badge-num">${optionsCount}</span>
      <input type="text" class="form-input option-val" placeholder="Option ${optionsCount} name" value="${escapeHtml(value)}" required />
      <button type="button" class="btn-remove-opt" title="Remove option">
        <i class="fa-solid fa-trash-can"></i>
      </button>
    `;

    const removeBtn = div.querySelector('.btn-remove-opt');
    removeBtn.addEventListener('click', () => {
      if (document.querySelectorAll('.option-input-item').length > 2) {
        div.remove();
        reindexOptions();
      } else {
        alert("A decision requires at least 2 options to compare.");
      }
    });

    optionsList.appendChild(div);
    updateOptionsCountBadge();
  }

  function reindexOptions() {
    const items = optionsList.querySelectorAll('.option-input-item');
    optionsCount = items.length;
    items.forEach((item, index) => {
      item.querySelector('.option-badge-num').textContent = index + 1;
      const input = item.querySelector('.option-val');
      if (!input.value) {
        input.placeholder = `Option ${index + 1} name`;
      }
    });
    updateOptionsCountBadge();
  }

  function updateOptionsCountBadge() {
    optionsCountBadge.textContent = `${optionsCount} Option${optionsCount > 1 ? 's' : ''}`;
  }

  // Event Listeners
  function setupEventListeners() {
    btnAddOption.addEventListener('click', () => addOptionInput(''));

    // Presets
    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset;
        if (presets[key]) {
          decisionQueryInput.value = presets[key].query;
          contextInput.value = presets[key].context;
          renderInitialOptions(presets[key].options);
        }
      });
    });

    // Form Submit
    decisionForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleDecisionSubmit();
    });

    // Tab Switching
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        const targetId = btn.dataset.tab;
        document.getElementById(targetId).classList.add('active');
      });
    });

    // History Modal Controls
    btnHistory.addEventListener('click', openHistoryModal);
    btnCloseHistory.addEventListener('click', () => historyModal.classList.add('hidden'));
    historyModal.addEventListener('click', (e) => {
      if (e.target === historyModal) historyModal.classList.add('hidden');
    });
    btnClearHistory.addEventListener('click', () => {
      localStorage.removeItem('decision_history');
      renderHistoryList();
    });

    // Export Handlers
    btnExportMarkdown.addEventListener('click', exportMarkdown);
    btnExportJSON.addEventListener('click', exportJSON);
    btnPrint.addEventListener('click', () => window.print());
  }

  // Handle Form Submit
  function handleDecisionSubmit() {
    const query = decisionQueryInput.value.trim();
    const context = contextInput.value.trim();
    const optionInputs = Array.from(optionsList.querySelectorAll('.option-val'));
    const options = optionInputs.map(input => input.value.trim()).filter(val => val.length > 0);
    const selectedMode = document.querySelector('input[name="viewMode"]:checked').value;

    if (options.length < 2) {
      alert("Please provide at least 2 distinct options.");
      return;
    }

    setLoading(true);
    refusalSection.classList.add('hidden');
    resultsSection.classList.add('hidden');

    const payload = {
      decision_query: query,
      context: context,
      options: options,
      view_mode: selectedMode
    };

    fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(res => {
        if (!res.ok) throw new Error("API response error");
        return res.json();
      })
      .then(data => {
        setLoading(false);
        if (data.refused) {
          renderRefusal(data);
        } else {
          currentAnalysisData = data;
          saveToHistory(query, data);
          renderDashboardResults(data);
        }
      })
      .catch(err => {
        setLoading(false);
        alert("Failed to analyze decision: " + err.message);
      });
  }

  function setLoading(isLoading) {
    if (isLoading) {
      btnText.classList.add('hidden');
      btnLoader.classList.remove('hidden');
      btnSubmit.disabled = true;
    } else {
      btnText.classList.remove('hidden');
      btnLoader.classList.add('hidden');
      btnSubmit.disabled = false;
    }
  }

  // Render Refusal Alert
  function renderRefusal(data) {
    document.getElementById('refusalTitle').textContent = "Decision Prompt Flagged";
    document.getElementById('refusalReason').textContent = data.refusal_reason || "Invalid or unsafe decision query.";
    document.getElementById('refusalSuggestion').textContent = data.suggestion || "Please rephrase as a clear decision choice.";
    refusalSection.classList.remove('hidden');
    refusalSection.scrollIntoView({ behavior: 'smooth' });
  }

  // Render Analysis Dashboard
  function renderDashboardResults(data) {
    // 1. Executive Winner Banner
    winningOptionTitle.textContent = data.winning_option;
    
    // Find score of winning option
    const winnerObj = data.options_analysis.find(o => o.option_name === data.winning_option);
    winningScoreNum.textContent = winnerObj ? winnerObj.overall_score : 85;

    confidenceVal.textContent = `${data.confidence_score}%`;
    executiveSummary.textContent = data.executive_summary;
    keyReasonText.textContent = data.key_recommendation_reason;

    // 2. Tab 1: Overview & Score Cards
    renderOverviewScores(data);
    renderSensitivitySliders(data);

    // 3. Tab 2: Pros & Cons
    renderProsCons(data);

    // 4. Tab 3: Matrix Table
    renderMatrixTable(data);

    // 5. Tab 4: SWOT Analysis
    renderSWOTSection(data);

    // 6. Tab 5: Next Steps
    renderNextSteps(data);

    resultsSection.classList.remove('hidden');
    resultsSection.scrollIntoView({ behavior: 'smooth' });
  }

  // Overview Tab Score Cards
  function renderOverviewScores(data) {
    const container = document.getElementById('overviewScoreCards');
    container.innerHTML = '';

    data.options_analysis.forEach(opt => {
      const isWinner = opt.option_name === data.winning_option;
      const card = document.createElement('div');
      card.className = `option-score-card ${isWinner ? 'is-winner' : ''}`;
      card.innerHTML = `
        <div>
          <div class="option-card-name">${escapeHtml(opt.option_name)} ${isWinner ? '🏆' : ''}</div>
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--accent-cyan);">
            <span class="calculated-score" data-option="${escapeHtml(opt.option_name)}">${opt.overall_score}</span> <span style="font-size: 0.8rem; color: var(--text-muted);">/ 100</span>
          </div>
        </div>
        <div class="option-card-bar-wrapper">
          <div class="option-card-bar-fill" data-option="${escapeHtml(opt.option_name)}" style="width: ${opt.overall_score}%;"></div>
        </div>
      `;
      container.appendChild(card);
    });
  }

  // Interactive Sensitivity Tuner Sliders
  function renderSensitivitySliders(data) {
    const container = document.getElementById('tunerSliders');
    container.innerHTML = '';
    criteriaWeights = {};

    data.comparison_criteria.forEach((criterion, idx) => {
      criteriaWeights[criterion.name] = criterion.weight || 1.0;

      const group = document.createElement('div');
      group.className = 'slider-group';
      group.innerHTML = `
        <div class="slider-label-row">
          <span>${escapeHtml(criterion.name)}</span>
          <span class="weight-val-badge" id="weightVal_${idx}">${(criteriaWeights[criterion.name]).toFixed(1)}x</span>
        </div>
        <input 
          type="range" 
          class="weight-slider" 
          min="0.1" 
          max="2.0" 
          step="0.1" 
          value="${criteriaWeights[criterion.name]}" 
          data-criterion="${escapeHtml(criterion.name)}"
          data-idx="${idx}"
        />
      `;

      const slider = group.querySelector('.weight-slider');
      slider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        const name = e.target.dataset.criterion;
        const i = e.target.dataset.idx;

        criteriaWeights[name] = val;
        document.getElementById(`weightVal_${i}`).textContent = `${val.toFixed(1)}x`;
        recalculateScoresLive();
      });

      container.appendChild(group);
    });
  }

  // Live Recalculation Engine
  function recalculateScoresLive() {
    if (!currentAnalysisData) return;

    // Calculate weighted scores for each option
    const totalWeights = Object.values(criteriaWeights).reduce((a, b) => a + b, 0);
    const newScores = {};

    currentAnalysisData.options_analysis.forEach(opt => {
      let weightedSum = 0;
      currentAnalysisData.comparison_criteria.forEach(crit => {
        const score = crit.scores[opt.option_name] || 70;
        const weight = criteriaWeights[crit.name] || 1.0;
        weightedSum += score * weight;
      });

      const finalScore = Math.round(weightedSum / totalWeights);
      newScores[opt.option_name] = finalScore;
    });

    // Update DOM score counters & progress bars
    Object.keys(newScores).forEach(optName => {
      const scoreVal = newScores[optName];
      document.querySelectorAll(`.calculated-score[data-option="${optName}"]`).forEach(el => {
        el.textContent = scoreVal;
      });
      document.querySelectorAll(`.option-card-bar-fill[data-option="${optName}"]`).forEach(bar => {
        bar.style.width = `${scoreVal}%`;
      });
    });
  }

  // Pros & Cons View
  function renderProsCons(data) {
    const container = document.getElementById('prosConsContainer');
    container.innerHTML = '';

    data.options_analysis.forEach(opt => {
      const card = document.createElement('div');
      card.className = 'pros-cons-card';
      
      let prosHtml = opt.pros.map(p => `
        <li class="pc-item">
          <span>${escapeHtml(p.text)}</span>
          <span class="pc-impact-pill pro">+${p.impact}</span>
        </li>
      `).join('');

      let consHtml = opt.cons.map(c => `
        <li class="pc-item">
          <span>${escapeHtml(c.text)}</span>
          <span class="pc-impact-pill con">-${c.impact}</span>
        </li>
      `).join('');

      card.innerHTML = `
        <div class="pros-cons-card-title">${escapeHtml(opt.option_name)}</div>
        
        <div class="pc-section-header pro"><i class="fa-solid fa-circle-plus"></i> Pros / Advantages</div>
        <ul class="pc-list">${prosHtml}</ul>

        <div class="pc-section-header con"><i class="fa-solid fa-circle-minus"></i> Cons / Drawbacks</div>
        <ul class="pc-list">${consHtml}</ul>
      `;

      container.appendChild(card);
    });
  }

  // Comparison Matrix View
  function renderMatrixTable(data) {
    const headerRow = document.getElementById('matrixHeaderRow');
    const body = document.getElementById('matrixBody');

    let headersHtml = `<th>Criteria</th>`;
    data.options_analysis.forEach(opt => {
      headersHtml += `<th>${escapeHtml(opt.option_name)}</th>`;
    });
    headerRow.innerHTML = headersHtml;

    let bodyHtml = '';
    data.comparison_criteria.forEach(crit => {
      bodyHtml += `<tr><td><strong>${escapeHtml(crit.name)}</strong></td>`;
      data.options_analysis.forEach(opt => {
        const score = crit.scores[opt.option_name] || 0;
        let scoreClass = 'score-medium';
        if (score >= 80) scoreClass = 'score-high';
        if (score < 65) scoreClass = 'score-low';

        bodyHtml += `<td><span class="score-badge ${scoreClass}">${score}/100</span></td>`;
      });
      bodyHtml += `</tr>`;
    });

    body.innerHTML = bodyHtml;
  }

  // SWOT Analysis Section
  function renderSWOTSection(data) {
    const selectorContainer = document.getElementById('swotSelectorContainer');
    const grid = document.getElementById('swotQuadrantsGrid');

    selectorContainer.innerHTML = '';
    
    // Create option toggle pills
    data.options_analysis.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = `btn-secondary btn-small ${idx === 0 ? 'active' : ''}`;
      btn.style.borderColor = idx === 0 ? 'var(--accent-cyan)' : '';
      btn.textContent = opt.option_name;
      btn.addEventListener('click', () => {
        selectorContainer.querySelectorAll('button').forEach(b => {
          b.classList.remove('active');
          b.style.borderColor = '';
        });
        btn.classList.add('active');
        btn.style.borderColor = 'var(--accent-cyan)';
        renderSWOTQuadrants(opt.swot);
      });
      selectorContainer.appendChild(btn);
    });

    // Render SWOT for first option by default
    if (data.options_analysis.length > 0) {
      renderSWOTQuadrants(data.options_analysis[0].swot);
    }
  }

  function renderSWOTQuadrants(swot) {
    const grid = document.getElementById('swotQuadrantsGrid');
    
    grid.innerHTML = `
      <div class="swot-quadrant strengths">
        <div class="swot-title" style="color: var(--accent-emerald);"><i class="fa-solid fa-shield-halved"></i> Strengths</div>
        <ul class="swot-list">
          ${swot.strengths.map(s => `<li>• ${escapeHtml(s)}</li>`).join('')}
        </ul>
      </div>

      <div class="swot-quadrant weaknesses">
        <div class="swot-title" style="color: var(--accent-rose);"><i class="fa-solid fa-triangle-exclamation"></i> Weaknesses</div>
        <ul class="swot-list">
          ${swot.weaknesses.map(w => `<li>• ${escapeHtml(w)}</li>`).join('')}
        </ul>
      </div>

      <div class="swot-quadrant opportunities">
        <div class="swot-title" style="color: var(--accent-cyan);"><i class="fa-solid fa-compass"></i> Opportunities</div>
        <ul class="swot-list">
          ${swot.opportunities.map(o => `<li>• ${escapeHtml(o)}</li>`).join('')}
        </ul>
      </div>

      <div class="swot-quadrant threats">
        <div class="swot-title" style="color: var(--accent-amber);"><i class="fa-solid fa-bolt"></i> Threats</div>
        <ul class="swot-list">
          ${swot.threats.map(t => `<li>• ${escapeHtml(t)}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  // Next Steps List
  function renderNextSteps(data) {
    const list = document.getElementById('nextStepsList');
    list.innerHTML = '';

    (data.actionable_next_steps || []).forEach((step, idx) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <div class="step-number">${idx + 1}</div>
        <div>${escapeHtml(step)}</div>
      `;
      list.appendChild(li);
    });
  }

  // History Management
  function saveToHistory(query, data) {
    const history = JSON.parse(localStorage.getItem('decision_history') || '[]');
    const item = {
      id: Date.now(),
      query: query,
      date: new Date().toLocaleDateString(),
      winning_option: data.winning_option,
      data: data
    };
    history.unshift(item);
    localStorage.setItem('decision_history', JSON.stringify(history.slice(0, 15)));
  }

  function openHistoryModal() {
    renderHistoryList();
    historyModal.classList.remove('hidden');
  }

  function renderHistoryList() {
    const history = JSON.parse(localStorage.getItem('decision_history') || '[]');
    historyList.innerHTML = '';

    if (history.length === 0) {
      historyList.innerHTML = '<p style="color: var(--text-dim); text-align: center; padding: 2rem;">No saved decisions yet.</p>';
      return;
    }

    history.forEach(item => {
      const div = document.createElement('div');
      div.className = 'history-item';
      div.innerHTML = `
        <div class="history-title">${escapeHtml(item.query)}</div>
        <div class="history-date">Saved on ${item.date} • Winner: <strong style="color: var(--accent-cyan);">${escapeHtml(item.winning_option)}</strong></div>
      `;
      div.addEventListener('click', () => {
        currentAnalysisData = item.data;
        renderDashboardResults(item.data);
        historyModal.classList.add('hidden');
      });
      historyList.appendChild(div);
    });
  }

  // Export Markdown Report
  function exportMarkdown() {
    if (!currentAnalysisData) return;

    let md = `# The Decision Point Report: ${currentAnalysisData.decision_title}\n\n`;
    md += `**Winning Recommendation**: ${currentAnalysisData.winning_option} (${currentAnalysisData.confidence_score}% Confidence)\n\n`;
    md += `### Executive Summary\n${currentAnalysisData.executive_summary}\n\n`;
    md += `### Key Rationale\n${currentAnalysisData.key_recommendation_reason}\n\n`;

    md += `### Options Breakdown\n`;
    currentAnalysisData.options_analysis.forEach(opt => {
      md += `#### ${opt.option_name} (Score: ${opt.overall_score}/100)\n`;
      md += `**Pros:**\n`;
      opt.pros.forEach(p => md += `- ${p.text} (Impact: +${p.impact})\n`);
      md += `**Cons:**\n`;
      opt.cons.forEach(c => md += `- ${c.text} (Impact: -${c.impact})\n`);
      md += `\n`;
    });

    navigator.clipboard.writeText(md).then(() => {
      alert("Markdown report copied to clipboard!");
    });
  }

  function exportJSON() {
    if (!currentAnalysisData) return;
    const blob = new Blob([JSON.stringify(currentAnalysisData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `decision_point_analysis.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
});
