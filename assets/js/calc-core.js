/**
 * Sistema MAFI - Núcleo compartido para las 28 calculadoras financieras.
 * - Detección inteligente de tasas (porcentajes, decimales y fracciones).
 * - Formateo numérico y monetario uniforme (es-MX).
 * - Manejo seguro de diagramas de tiempo, secciones y MathJax.
 */
(function (global) {
    'use strict';

    const NUMERIC_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
    const MAX_TABLE_ROWS = 2500;
    const INT_FORMATTER = new Intl.NumberFormat('es-MX');
    const CURRENCY_FORMATTER = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
    const NUMBER_FORMATTERS = Object.create(null);

    /**
     * Parsea una tasa ingresada en %, decimal o fracción con autodetección inteligente.
     *
     * Reglas de interpretación:
     * - Si incluye '%' en cualquier posición (ej. '5%', '0.5%', '5/12%', '5%/12'): divide entre 100.
     * - En modo 'percent': siempre divide el valor o fracción entre 100.
     * - En modo 'decimal': toma el valor o fracción tal cual en forma decimal.
     * - En modo 'auto' (por defecto, sin '%'):
     *   * Número >= 1 (ej. '5', '12.5') -> porcentaje (0.05, 0.125).
     *   * Número < 1 (ej. '0.05', '0.15') -> decimal (0.05, 0.15).
     *   * Fracción a/b con |a| >= 1 (ej. '5/12', '18/360') -> (a/b)/100.
     *   * Fracción a/b con |a| < 1 (ej. '0.05/12') -> a/b directamente.
     */
    function parseRateDetailed(rawValue, forceMode = 'auto') {
        const original = String(rawValue ?? '').trim().replace(/,/g, '.');
        if (original === '') {
            return { rate: NaN, percent: NaN, detectedMode: forceMode, isFraction: false, valid: false };
        }

        const hasPercent = original.includes('%');
        const cleaned = original.replace(/%/g, '').replace(/\s+/g, '');
        if (cleaned === '') {
            return { rate: NaN, percent: NaN, detectedMode: forceMode, isFraction: false, valid: false };
        }

        let numericValue = NaN;
        let isFraction = false;
        let baseMagnitude = NaN;

        if (cleaned.includes('/')) {
            const parts = cleaned.split('/');
            if (parts.length !== 2 || !NUMERIC_RE.test(parts[0]) || !NUMERIC_RE.test(parts[1])) {
                return { rate: NaN, percent: NaN, detectedMode: forceMode, isFraction: true, valid: false };
            }
            const num = parseFloat(parts[0]);
            const den = parseFloat(parts[1]);
            if (!isFinite(num) || !isFinite(den) || den === 0) {
                return { rate: NaN, percent: NaN, detectedMode: forceMode, isFraction: true, valid: false };
            }
            isFraction = true;
            baseMagnitude = Math.abs(num);
            numericValue = num / den;
        } else {
            if (!NUMERIC_RE.test(cleaned)) {
                return { rate: NaN, percent: NaN, detectedMode: forceMode, isFraction: false, valid: false };
            }
            numericValue = parseFloat(cleaned);
            baseMagnitude = Math.abs(numericValue);
        }

        let rate = numericValue;
        let detectedMode = 'decimal';

        if (hasPercent) {
            rate = numericValue / 100;
            detectedMode = 'percent_explicit';
        } else if (forceMode === 'percent') {
            rate = numericValue / 100;
            detectedMode = 'percent_forced';
        } else if (forceMode === 'decimal') {
            rate = numericValue;
            detectedMode = 'decimal_forced';
        } else {
            if (baseMagnitude >= 1) {
                rate = numericValue / 100;
                detectedMode = 'auto_percent';
            } else {
                rate = numericValue;
                detectedMode = 'auto_decimal';
            }
        }

        return {
            rate,
            percent: rate * 100,
            detectedMode,
            isFraction,
            valid: isFinite(rate)
        };
    }

    function readRateFromInput(inputId) {
        const el = document.getElementById(inputId);
        if (!el) return NaN;
        const mode = el.getAttribute('data-rate-mode') || 'auto';
        return parseRateDetailed(el.value, mode).rate;
    }

    function formatPreviewNum(n, maxDecimals = 6) {
        if (!isFinite(n)) return '—';
        const rounded = parseFloat(n.toFixed(maxDecimals));
        return String(rounded);
    }

    function updateRateHelper(inputEl) {
        if (!inputEl) return;
        const bar = inputEl.closest('td')?.querySelector('.rate-helper-bar');
        if (!bar) return;
        const info = bar.querySelector('.rate-interpretation');
        if (!info) return;

        const raw = inputEl.value.trim();
        if (raw === '') {
            info.textContent = 'Acepta % (5%), dec (0.05) o fracción (5/12)';
            info.classList.remove('is-error');
            return;
        }

        const mode = inputEl.getAttribute('data-rate-mode') || 'auto';
        const parsed = parseRateDetailed(raw, mode);
        if (!parsed.valid) {
            info.textContent = 'Formato inválido';
            info.classList.add('is-error');
            return;
        }

        info.classList.remove('is-error');
        const label =
            parsed.detectedMode === 'percent_explicit' ? 'Explícito %' :
            parsed.detectedMode === 'percent_forced'   ? 'Modo %' :
            parsed.detectedMode === 'decimal_forced'   ? 'Modo Dec' :
            parsed.detectedMode === 'auto_percent'     ? 'Auto %' : 'Auto Dec';

        info.textContent = `${label}: ${formatPreviewNum(parsed.percent, 4)}% (dec ${formatPreviewNum(parsed.rate, 6)})`;
    }

    function attachRateHelper(inputEl) {
        if (!inputEl || inputEl.dataset.rateHelperAttached === 'true') return;
        inputEl.dataset.rateHelperAttached = 'true';

        if (!inputEl.getAttribute('data-rate-mode')) {
            inputEl.setAttribute('data-rate-mode', 'auto');
        }

        const td = inputEl.closest('td');
        if (!td) return;

        const bar = document.createElement('div');
        bar.className = 'rate-helper-bar';
        bar.innerHTML = `
            <div class="rate-mode-pills" role="group" aria-label="Modo de tasa">
                <button type="button" class="rate-mode-btn active" data-mode="auto" title="Detección automática">Auto</button>
                <button type="button" class="rate-mode-btn" data-mode="percent" title="Interpretar siempre como porcentaje">%</button>
                <button type="button" class="rate-mode-btn" data-mode="decimal" title="Interpretar siempre como decimal">Dec</button>
            </div>
            <span class="rate-interpretation">Acepta % (5%), dec (0.05) o fracción (5/12)</span>
        `;

        td.appendChild(bar);

        bar.querySelectorAll('.rate-mode-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const newMode = btn.getAttribute('data-mode');
                inputEl.setAttribute('data-rate-mode', newMode);
                bar.querySelectorAll('.rate-mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
                updateRateHelper(inputEl);
                inputEl.dispatchEvent(new Event('change', { bubbles: true }));
            });
        });

        ['input', 'change'].forEach((evt) => {
            inputEl.addEventListener(evt, () => updateRateHelper(inputEl));
        });

        updateRateHelper(inputEl);
    }

    function formatNumber(value, decimals = 2) {
        const num = Number(value);
        if (!Number.isFinite(num)) return 'Valor fuera de rango';
        if (Math.abs(num) >= 1e15) {
            return num.toExponential(Math.min(Math.max(decimals, 2), 4)).replace('e+', ' × 10^');
        }
        if (!NUMBER_FORMATTERS[decimals]) {
            NUMBER_FORMATTERS[decimals] = new Intl.NumberFormat('es-MX', {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals
            });
        }
        return NUMBER_FORMATTERS[decimals].format(num);
    }

    function formatCurrency(value, decimals = 2) {
        const num = Number(value);
        if (!Number.isFinite(num)) return 'Valor fuera de rango';
        const sign = num < 0 ? '-' : '';
        return sign + '$' + formatNumber(Math.abs(num), decimals);
    }

    const SAFE_CURRENCY_FORMATTER = {
        format(value) {
            return formatCurrency(value, 2);
        }
    };

    function formatCompactCurrency(value) {
        const num = Number(value);
        if (!Number.isFinite(num)) return '';
        const sign = num < 0 ? '-' : '';
        const abs = Math.abs(num);
        if (abs >= 1e15) return sign + '$' + abs.toExponential(2);
        if (abs >= 1e12) return sign + '$' + (abs / 1e12).toFixed(1) + 'T';
        if (abs >= 1e9)  return sign + '$' + (abs / 1e9).toFixed(1) + 'B';
        if (abs >= 1e6)  return sign + '$' + (abs / 1e6).toFixed(1) + 'M';
        if (abs >= 1e3)  return sign + '$' + (abs / 1e3).toFixed(0) + 'k';
        return sign + '$' + abs.toFixed(0);
    }

    function formatPeriodResult(value) {
        if (!isFinite(value)) return '¿?';
        return Math.abs(value - Math.round(value)) < 1e-6
            ? String(Math.round(value))
            : value.toFixed(2);
    }

    function resolvePeriodCount(value) {
        if (!isFinite(value) || value <= 0) return 0;
        const rounded = Math.round(value);
        if (Math.abs(value - rounded) < 1e-5) {
            return rounded;
        }
        return Math.ceil(value - 1e-9);
    }

    function buildPeriodConversionLatex(nOriginal, mFrom, mTo, nConv) {
        const origUnit = periodUnitText(mFrom, nOriginal);
        const targetUnit = periodUnitText(mTo, mTo);
        const denUnit = periodUnitText(mFrom, mFrom);
        const numeratorText = formatPeriodResult(nOriginal * mTo);
        const resultText = formatPeriodResult(nConv);
        return `$$ \\Large n = \\frac{${nOriginal} \\text{ ${origUnit}}}{1} \\times \\frac{${mTo} \\text{ ${targetUnit}}}{${mFrom} \\text{ ${denUnit}}} = \\frac{${numeratorText}}{${mFrom}} = ${resultText} \\text{ ${targetUnit}} $$`;
    }

    function parseFormattedNumber(rawValue) {
        if (rawValue === null || typeof rawValue === 'undefined') return 0;
        const cleaned = String(rawValue).replace(/,/g, '').trim();
        const num = parseFloat(cleaned);
        return isFinite(num) ? num : 0;
    }

    function applyThousandFormatting(selector = 'input[data-format-number="true"]') {
        document.querySelectorAll(selector).forEach((input) => {
            if (input.dataset.thousandAttached === 'true') return;
            input.dataset.thousandAttached = 'true';

            input.addEventListener('input', (e) => {
                const el = e.target;
                const originalValue = el.value;
                const cursor = el.selectionStart || 0;
                const origLen = originalValue.length;
                const cleaned = originalValue.replace(/,/g, '');
                const parts = cleaned.split('.');
                const intPart = parts[0].replace(/[^0-9]/g, '');
                const decPart = parts.length > 1 ? parts[1].replace(/[^0-9]/g, '') : undefined;

                if (intPart === '' && decPart === undefined) {
                    el.value = '';
                    return;
                }

                let formatted = INT_FORMATTER.format(intPart ? parseInt(intPart, 10) : 0);
                if (decPart !== undefined) {
                    formatted += '.' + decPart.substring(0, 6);
                }

                el.value = formatted;
                const diff = formatted.length - origLen;
                if (typeof el.setSelectionRange === 'function') {
                    const nextPos = Math.max(0, cursor + diff);
                    el.setSelectionRange(nextPos, nextPos);
                }
            });
        });
    }

    function typesetMath(targets) {
        if (!global.MathJax || typeof global.MathJax.typesetPromise !== 'function') return;
        const list = targets ? (Array.isArray(targets) ? targets : [targets]).filter(Boolean) : undefined;
        global.MathJax.typesetPromise(list).catch(() => {});
    }

    // =========================================================================
    // SECCIÓN 3: Navegación entre vistas, periodicidades y limpieza
    // =========================================================================
    function showSection(sectionId, onShowMap) {
        const knownIds = [
            'calculator-section',
            'conversions-section',
            'simulation-section',
            'amortization-section',
            'fund-section',
            'perpetuity-section'
        ];
        knownIds.forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });

        const target = document.getElementById(sectionId);
        if (target) target.style.display = 'block';

        if (onShowMap && typeof onShowMap[sectionId] === 'function') {
            onShowMap[sectionId]();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const PERIODICITY_SINGULAR = {
        1: 'Anual',
        2: 'Semestral',
        3: 'Cuatrimestral',
        4: 'Trimestral',
        6: 'Bimestral',
        12: 'Mensual',
        24: 'Quincenal',
        52: 'Semanal',
        360: 'Diario'
    };

    const PERIODICITY_UNITS = {
        1: 'Años',
        2: 'Semestres',
        3: 'Cuatrimestres',
        4: 'Trimestres',
        6: 'Bimestres',
        12: 'Meses',
        24: 'Quincenas',
        52: 'Semanas',
        360: 'Días'
    };

    const PERIODICITY_UNIT_SINGULAR = {
        1: 'año',
        2: 'semestre',
        3: 'cuatrimestre',
        4: 'trimestre',
        6: 'bimestre',
        12: 'mes',
        24: 'quincena',
        52: 'semana',
        360: 'día'
    };

    function periodUnitText(freq, quantity) {
        const key = Number(freq);
        const singular = PERIODICITY_UNIT_SINGULAR[key] || '';
        const plural = (PERIODICITY_UNITS[key] || (singular ? singular + 's' : '')).toLowerCase();
        return Number(quantity) === 1 ? singular : plural;
    }

    function tableLimitNoticeRow(totalPeriods, colSpan = 6, maxRows = MAX_TABLE_ROWS) {
        if (!isFinite(totalPeriods) || totalPeriods <= maxRows) {
            return '';
        }
        return `<tr class="table-note-row"><td colspan="${colSpan}">Mostrando los primeros ${INT_FORMATTER.format(maxRows)} de ${INT_FORMATTER.format(totalPeriods)} periodos para mantener el rendimiento del navegador.</td></tr>`;
    }

    function bindPeriodicitySelectors(ids) {
        if (!Array.isArray(ids)) return;
        ids.forEach((id) => {
            const element = document.getElementById(id);
            if (!element || element.dataset.freqBound === '1') return;
            element.dataset.freqBound = '1';
            element.addEventListener('change', (e) => {
                const type = e.target.id.split('-')[1];
                const freqEl = document.getElementById(`freq-${type}`);
                if (freqEl) {
                    freqEl.textContent = e.target.value || '?';
                }
            });
        });
    }

    function syncPeriodicityLabels(types) {
        if (!Array.isArray(types)) return;
        types.forEach((type) => {
            const select = document.getElementById(`periodicity-${type}`);
            const freqEl = document.getElementById(`freq-${type}`);
            if (select && freqEl) {
                freqEl.textContent = select.value || '?';
            }
        });
    }

    function attachEnterToCalculate() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection || calcSection.dataset.enterCalculateBound === '1') {
            return;
        }
        calcSection.dataset.enterCalculateBound = '1';
        calcSection.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter') {
                return;
            }
            const target = event.target;
            if (!target || (target.tagName !== 'INPUT' && target.tagName !== 'SELECT')) {
                return;
            }
            if (target.tagName === 'INPUT' && (target.type === 'button' || target.type === 'submit' || target.type === 'reset')) {
                return;
            }
            const btn = document.getElementById('btn-calculate');
            if (btn) {
                event.preventDefault();
                btn.click();
            }
        });
    }

    const MODULE_META = {
        'Interes_Simple': { name: 'Interés Simple', menu: 'interes_simple.php' },
        'Interes_Compuesto': { name: 'Interés Compuesto', menu: 'interes_compuesto.php' },
        'Descuento_Bancario': { name: 'Descuento Bancario', menu: 'descuento_bancario.php' },
        'Amortizacion_con_RV': { name: 'Amortización (Renta Vencida)', menu: 'amortizacion_con_rv.php' },
        'Amortizacion_con_RA': { name: 'Amortización (Renta Anticipada)', menu: 'amortizacion_con_ra.php' },
        'Fondo_RV': { name: 'Fondo de Ahorro (Renta Vencida)', menu: 'fondo_rv.php' },
        'Fondo_RA': { name: 'Fondo de Ahorro (Renta Anticipada)', menu: 'fondo_ra.php' }
    };

    function attachCalculatorNav() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection || calcSection.dataset.navAttached === '1') return;
        calcSection.dataset.navAttached = '1';

        const path = window.location.pathname.replace(/\\/g, '/');
        let matchedKey = null;
        for (const key of Object.keys(MODULE_META)) {
            if (path.includes('/' + key + '/')) {
                matchedKey = key;
                break;
            }
        }
        if (!matchedKey) return;
        const meta = MODULE_META[matchedKey];
        const h1El = calcSection.querySelector('.header-box h1') || calcSection.querySelector('h1');
        const calcTitle = h1El ? h1El.textContent.trim() : 'Calculadora';

        // Unificar botón inferior redundante "REGRESAR" en la barra superior única
        const legacyBackLink = calcSection.querySelector('a.btn-secondary[href*="../Simuladores/"], a.btn-secondary[href*="../Menus/"], a.btn-navegacion[href*="../Simuladores/"], a.btn-navegacion[href*="../Menus/"]');
        let backHref = `../Menus/${meta.menu}`;
        let backLabel = `Volver a ${meta.name}`;
        let simCrumb = '';

        if (legacyBackLink) {
            const href = legacyBackLink.getAttribute('href') || '';
            if (href) {
                backHref = href;
                if (href.includes('/Simuladores/')) {
                    backLabel = 'Volver al Simulador';
                    simCrumb = `<span class="calc-crumb-sep">/</span><a href="${href}" class="calc-crumb-link">Simulador</a>`;
                }
            }
            const wrap = legacyBackLink.closest('.button-grid-single');
            if (wrap) {
                wrap.style.display = 'none';
            } else {
                legacyBackLink.style.display = 'none';
            }
        }

        const topNav = document.createElement('div');
        topNav.className = 'calc-header-subbar';
        topNav.innerHTML = `
            <div class="calc-header-subbar-inner">
                <a href="${backHref}" class="calc-subbar-back">
                    <i class="fas fa-arrow-left me-1" aria-hidden="true"></i>${backLabel}
                </a>
                <nav class="calc-subbar-crumbs" aria-label="Ruta de navegación">
                    <a href="../temas.php" class="calc-subbar-link"><i class="fas fa-home me-1" aria-hidden="true"></i>Inicio</a>
                    <span class="calc-subbar-sep">/</span>
                    <a href="../Menus/${meta.menu}" class="calc-subbar-link">${meta.name}</a>
                    ${simCrumb.replace(/calc-crumb-sep/g, 'calc-subbar-sep').replace(/calc-crumb-link/g, 'calc-subbar-link')}
                    <span class="calc-subbar-sep">/</span>
                    <span class="calc-subbar-current">${calcTitle}</span>
                </nav>
            </div>
        `;

        // Integrar la barra directamente como parte del header principal únicamente en calculadoras
        const siteHeader = document.querySelector('header.header-wrapper');
        if (siteHeader) {
            siteHeader.classList.add('has-calc-subbar');
            siteHeader.appendChild(topNav);
        } else {
            calcSection.prepend(topNav);
        }

        const headerBox = calcSection.querySelector('.header-box');
        if (headerBox) {
            headerBox.classList.add('calc-header-unified');
            if (!headerBox.querySelector('.calc-header-title-wrap')) {
                const titleWrap = document.createElement('div');
                titleWrap.className = 'calc-header-title-wrap';
                const existingTitleEls = Array.from(headerBox.children).filter(
                    (el) => !el.classList.contains('calc-var-switcher')
                );
                existingTitleEls.forEach((el) => titleWrap.appendChild(el));
                headerBox.prepend(titleWrap);
            }
        }
    }

    function updateRateBanner(rate, periodFreq, opts = {}) {
        const {
            decimals = 4,
            valid = true,
            toggleContainer = false,
            periodMap = PERIODICITY_SINGULAR
        } = opts;
        const displayRateEl = document.getElementById('display-rate');
        const displayRatePeriodEl = document.getElementById('display-rate-period');
        const rateInfoDiv = toggleContainer ? document.getElementById('rate-info') : null;
        if (!displayRateEl || !displayRatePeriodEl) return;

        if (valid && typeof rate === 'number' && !isNaN(rate) && isFinite(rate) && periodFreq) {
            displayRateEl.textContent = (rate * 100).toFixed(decimals);
            displayRatePeriodEl.textContent = (periodMap[periodFreq] || '').toLowerCase();
            if (rateInfoDiv) rateInfoDiv.style.display = 'block';
        } else {
            displayRateEl.textContent = '-';
            displayRatePeriodEl.textContent = '-';
            if (rateInfoDiv) rateInfoDiv.style.display = 'none';
        }
    }

    function resetCalculator(partial = false, opts = {}) {
        const calcSection = document.getElementById('calculator-section') || document;
        if (!partial) {
            const inputs = Array.isArray(opts.inputs)
                ? opts.inputs.map((id) => document.getElementById(id)).filter(Boolean)
                : Array.from(calcSection.querySelectorAll('input[type="text"], input[type="number"]'));
            inputs.forEach((inp) => {
                inp.value = '';
                inp.classList.remove('is-invalid', 'is-valid');
            });

            const selects = Array.isArray(opts.selects)
                ? opts.selects.map((id) => document.getElementById(id)).filter(Boolean)
                : Array.from(calcSection.querySelectorAll('select'));
            selects.forEach((sel) => {
                sel.selectedIndex = 0;
                if (opts.clearSelectValue) sel.value = '';
            });

            calcSection.querySelectorAll('#i-input, #d-input, [data-rate-input="true"]').forEach((el) => {
                updateRateHelper(el);
            });

            const alertEl = calcSection.querySelector('.calc-validation-alert');
            if (alertEl) alertEl.classList.remove('is-visible');
        }

        calcSection.querySelectorAll('.result-field').forEach((el) => {
            el.textContent = '¿?';
            el.classList.remove('calc-result-pop');
        });
        calcSection.querySelectorAll('.output-final, .substitution-text, [id^="sustitucion_"], [id$="-converted"], [id$="-period-text"], [id$="-base"]').forEach((el) => {
            el.textContent = '-';
            el.classList.remove('calc-result-pop');
        });
        [
            'n-calculated-explanation', 'verification-substitution', 'verification-result',
            'i-conv-display-result', 'i-conv-display-result-c',
            'period-conv-display-i-target', 'period-conv-display-i-target-c',
            ...(Array.isArray(opts.clearText) ? opts.clearText : [])
        ].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.textContent = '-';
        });
        calcSection.querySelectorAll('[id^="freq-"]').forEach((el) => {
            el.textContent = '?';
        });

        updateRateBanner(NaN, null, { toggleContainer: !!opts.hideRateInfo });
        clearFundRVCache();

        ['amortization-table-body', 'amortization-table-footer', 'fund-table-body', 'simulation-body', 'perpetuity-table-body'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = '';
        });

        document.querySelectorAll('.calc-table-summary-bar, .calc-chart-card').forEach((el) => {
            el.style.display = 'none';
        });

        if (typeof opts.onReset === 'function') {
            opts.onReset(partial);
        }
        updateTimeDiagram();
    }

    // Generadores compartidos de tablas de simulación y fondos
    function renderSimpleSimulationTable({ C, n, i, m, ceilN = false }) {
        const simulationBody = document.getElementById('simulation-body');
        if (!simulationBody) return;
        updateRateBanner(i, m, { decimals: 2, valid: !!C });

        if (!C || !i || !n || isNaN(n)) {
            simulationBody.innerHTML = '<tr><td colspan="3">Ingrese datos válidos para generar la tabla</td></tr>';
            return;
        }

        const n_int = ceilN ? resolvePeriodCount(n) : Math.round(n);
        const isFractional = ceilN && Math.abs(n - Math.round(n)) >= 1e-5;
        const interesPorPeriodo = C * i;
        let saldoInicial = C;
        const rows = [];
        const maxRows = MAX_TABLE_ROWS;
        const loopLimit = Math.min(n_int, maxRows);

        for (let t = 1; t <= loopLimit; t++) {
            const frac = (isFractional && t === n_int) ? (n - Math.floor(n)) : 1;
            const interes = interesPorPeriodo * frac;
            const saldoFinal = saldoInicial + interes;
            rows.push(`<tr><td>${SAFE_CURRENCY_FORMATTER.format(saldoInicial)}</td><td>${SAFE_CURRENCY_FORMATTER.format(interes)}</td><td>${SAFE_CURRENCY_FORMATTER.format(saldoFinal)}</td></tr>`);
            saldoInicial = saldoFinal;
        }
        const limitNotice = tableLimitNoticeRow(n_int, 3, maxRows);
        if (limitNotice) rows.push(limitNotice);
        simulationBody.innerHTML = rows.join('');
    }

    function renderCompoundSimulationTable({ C, n, i, m, ceilN = false }) {
        const simulationBody = document.getElementById('simulation-body');
        if (!simulationBody) return;
        updateRateBanner(i, m, { decimals: 4, valid: !!C });

        if (!C || !i || !n || isNaN(n)) {
            simulationBody.innerHTML = '<tr><td colspan="3">Ingrese datos válidos para generar la tabla</td></tr>';
            return;
        }

        const n_int = ceilN ? resolvePeriodCount(n) : Math.round(n);
        const isFractional = ceilN && Math.abs(n - Math.round(n)) >= 1e-5;
        let saldoInicial = C;
        const rows = [];
        const maxRows = MAX_TABLE_ROWS;
        const loopLimit = Math.min(n_int, maxRows);

        for (let t = 1; t <= loopLimit; t++) {
            let current_i = i;
            if (isFractional && t === n_int) {
                const partial_n = n - Math.floor(n);
                current_i = Math.pow(1 + i, partial_n) - 1;
            }
            const interes = saldoInicial * current_i;
            const saldoFinal = saldoInicial + interes;
            rows.push(`<tr><td>${SAFE_CURRENCY_FORMATTER.format(saldoInicial)}</td><td>${SAFE_CURRENCY_FORMATTER.format(interes)}</td><td>${SAFE_CURRENCY_FORMATTER.format(saldoFinal)}</td></tr>`);
            saldoInicial = saldoFinal;
        }
        const limitNotice = tableLimitNoticeRow(n_int, 3, maxRows);
        if (limitNotice) rows.push(limitNotice);
        simulationBody.innerHTML = rows.join('');
    }

    function renderFundRATable({ F, Ra, n, i, m, adjustLast = false, toggleRateInfo = false }) {
        const tableBody = document.getElementById('fund-table-body');
        if (!tableBody) return;

        updateRateBanner(i, m, { decimals: 4, valid: F > 0, toggleContainer: toggleRateInfo });

        if (!Ra || isNaN(n) || n <= 0 || isNaN(i)) {
            tableBody.innerHTML = '<tr><td colspan="7">Ingrese datos válidos para generar la tabla</td></tr>';
            return;
        }

        const n_int = resolvePeriodCount(n);
        let saldoInicial = 0;
        const rows = [];
        const maxRows = MAX_TABLE_ROWS;
        const loopLimit = Math.min(n_int, maxRows);

        for (let t = 1; t <= loopLimit; t++) {
            let current_Ra = Ra;
            if (adjustLast && t === n_int && Math.abs(n - n_int) >= 1e-4) {
                current_Ra = Math.max(0, (F / (1 + i)) - saldoInicial);
            }
            const saldoParcial = saldoInicial + current_Ra;
            const interes = saldoParcial * i;
            const agregadoAlFondo = current_Ra + interes;
            const saldoFinal = saldoInicial + agregadoAlFondo;

            rows.push(`<tr><td>${t}</td><td>${SAFE_CURRENCY_FORMATTER.format(saldoInicial)}</td><td>${SAFE_CURRENCY_FORMATTER.format(current_Ra)}</td><td>${SAFE_CURRENCY_FORMATTER.format(saldoParcial)}</td><td>${SAFE_CURRENCY_FORMATTER.format(interes)}</td><td>${SAFE_CURRENCY_FORMATTER.format(agregadoAlFondo)}</td><td>${SAFE_CURRENCY_FORMATTER.format(saldoFinal)}</td></tr>`);
            saldoInicial = saldoFinal;
        }
        const limitNotice = tableLimitNoticeRow(n_int, 7, maxRows);
        if (limitNotice) rows.push(limitNotice);
        tableBody.innerHTML = rows.join('');
    }

    let _fundRVCacheKey = '';
    function renderFundRVTable({ F, R, n, i, m, useResolvePeriod = false, emptyMsg = 'Ingrese datos válidos para generar la tabla', showFinalNote = false }) {
        const tableBody = document.getElementById('amortization-table-body');
        const tableFooter = document.getElementById('amortization-table-footer');
        if (!tableBody) return;

        updateRateBanner(i, m, { decimals: 4, valid: F > 0 });

        if (!F || F <= 0 || !R || isNaN(n) || isNaN(i) || !isFinite(i)) {
            _fundRVCacheKey = '';
            tableBody.innerHTML = `<tr><td colspan="6">${emptyMsg}</td></tr>`;
            if (tableFooter) tableFooter.innerHTML = '';
            return;
        }

        const cacheKey = [R, n, i, F, m, useResolvePeriod].join('|');
        if (_fundRVCacheKey === cacheKey && tableBody.children.length > 0) return;

        const n_int = useResolvePeriod ? resolvePeriodCount(n) : Math.round(n);
        let saldoAnterior = 0;
        let totalDepositos = 0;
        let totalIntereses = 0;
        const rows = [];
        const maxRows = MAX_TABLE_ROWS;
        const loopLimit = Math.min(n_int, maxRows);

        for (let t = 1; t <= loopLimit; t++) {
            const saldoInicial = saldoAnterior;
            const interes = saldoInicial * i;
            let deposito = R;
            if (t === n_int) {
                const totalSumadoAjustado = F - saldoInicial;
                deposito = totalSumadoAjustado - interes;
            }
            const totalSumado = deposito + interes;
            const saldoFinal = saldoInicial + totalSumado;

            totalDepositos += deposito;
            totalIntereses += interes;
            rows.push(`<tr><td>${t}</td><td>${SAFE_CURRENCY_FORMATTER.format(saldoInicial)}</td><td>${SAFE_CURRENCY_FORMATTER.format(interes)}</td><td>${SAFE_CURRENCY_FORMATTER.format(deposito)}</td><td>${SAFE_CURRENCY_FORMATTER.format(totalSumado)}</td><td>${SAFE_CURRENCY_FORMATTER.format(saldoFinal)}</td></tr>`);
            saldoAnterior = saldoFinal;
        }

        const limitNotice = tableLimitNoticeRow(n_int, 6, maxRows);
        if (limitNotice) rows.push(limitNotice);
        tableBody.innerHTML = rows.join('');
        _fundRVCacheKey = cacheKey;

        if (tableFooter) {
            const noteHtml = showFinalNote
                ? `<tr class="table-note-row"><td colspan="6"><i class="fas fa-info-circle"></i> El saldo final del período ${n_int} es igual al valor futuro F = ${SAFE_CURRENCY_FORMATTER.format(F)}</td></tr>`
                : '';
            tableFooter.innerHTML = `<tr class="table-highlight-row"><td class="cell-accent"><strong>TOTALES</strong></td><td>-</td><td class="cell-accent">${SAFE_CURRENCY_FORMATTER.format(totalIntereses)}</td><td class="cell-accent">${SAFE_CURRENCY_FORMATTER.format(totalDepositos)}</td><td class="cell-accent">${SAFE_CURRENCY_FORMATTER.format(totalDepositos + totalIntereses)}</td><td class="cell-accent">${SAFE_CURRENCY_FORMATTER.format(saldoAnterior)}</td></tr>${noteHtml}`;
        }
    }

    function clearFundRVCache() {
        _fundRVCacheKey = '';
    }

    // =========================================================================
    // SECCIÓN 4: Copiar resultado, exportación CSV/TSV y gráficas Chart.js
    // =========================================================================
    function attachCopyResultButton() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection || calcSection.querySelector('.btn-copiar-resultado')) return;

        const outputEl = calcSection.querySelector('.output-final') || document.getElementById('sustitucion_linea2');
        if (!outputEl) return;
        const targetCard = outputEl.closest('.data-card') || outputEl.parentElement;
        if (!targetCard) return;

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'btn btn-sm btn-copiar-resultado';
        copyBtn.title = 'Copiar resultado al portapapeles';
        copyBtn.innerHTML = '<i class="far fa-copy me-1"></i> Copiar';

        copyBtn.addEventListener('click', async () => {
            const textToCopy = outputEl.textContent.trim();
            if (!textToCopy || textToCopy === '-' || textToCopy === '¿?') return;
            try {
                await navigator.clipboard.writeText(textToCopy);
                copyBtn.innerHTML = '<i class="fas fa-check text-success me-1"></i> ¡Copiado!';
                setTimeout(() => {
                    copyBtn.innerHTML = '<i class="far fa-copy me-1"></i> Copiar';
                }, 2000);
            } catch (err) {
                const ta = document.createElement('textarea');
                ta.value = textToCopy;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                copyBtn.innerHTML = '<i class="fas fa-check text-success me-1"></i> ¡Copiado!';
                setTimeout(() => {
                    copyBtn.innerHTML = '<i class="far fa-copy me-1"></i> Copiar';
                }, 2000);
            }
        });

        const titleEl = targetCard.querySelector('.card-title');
        if (titleEl) {
            titleEl.classList.add('calc-title-with-action');
            titleEl.appendChild(copyBtn);
        } else {
            targetCard.appendChild(copyBtn);
        }
    }

    function exportTableToCSV(tableEl, defaultName = 'tabla_financiera.csv') {
        if (!tableEl) return;
        const rows = [];
        tableEl.querySelectorAll('tr').forEach((tr) => {
            const cells = [];
            tr.querySelectorAll('th, td').forEach((cell) => {
                let text = cell.innerText.replace(/"/g, '""').trim();
                cells.push(`"${text}"`);
            });
            if (cells.length > 0) rows.push(cells.join(','));
        });
        if (rows.length === 0) return;
        const csvContent = '\uFEFF' + rows.join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = defaultName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    function copyTableAsTSV(tableEl, btn) {
        if (!tableEl) return;
        const rows = [];
        tableEl.querySelectorAll('tr').forEach((tr) => {
            const cells = [];
            tr.querySelectorAll('th, td').forEach((cell) => {
                cells.push((cell.textContent || '').trim().replace(/\s+/g, ' '));
            });
            if (cells.length > 0) rows.push(cells.join('\t'));
        });
        if (rows.length === 0) return;
        const text = rows.join('\n');
        const markDone = () => {
            if (!btn) return;
            const prev = btn.innerHTML;
            btn.classList.add('copied');
            btn.innerHTML = '<i class="fas fa-check me-1"></i> ¡Tabla copiada!';
            setTimeout(() => {
                btn.classList.remove('copied');
                btn.innerHTML = prev;
            }, 2000);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(markDone).catch(() => {});
        } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            markDone();
        }
    }

    function attachTableEnhancements() {
        const tableEls = document.querySelectorAll('#amortization-table, #fund-table, #simulation-table, table.amortization-table');
        tableEls.forEach((table) => {
            const parentSection = table.closest('section') || table.parentElement;
            if (!parentSection || table.dataset.enhancedTable === '1' || parentSection.dataset.enhancedTable === '1') return;
            table.dataset.enhancedTable = '1';
            parentSection.dataset.enhancedTable = '1';

            const toolbar = document.createElement('div');
            toolbar.className = 'calc-table-toolbar';
            toolbar.innerHTML = `
                <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                    <button type="button" class="btn btn-sm btn-outline-primary btn-export-csv">
                        <i class="fas fa-file-csv me-1"></i> Exportar a Excel (CSV)
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-secondary btn-copy-table">
                        <i class="far fa-copy me-1"></i> Copiar tabla
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-secondary btn-print-table">
                        <i class="fas fa-print me-1"></i> Imprimir tabla
                    </button>
                </div>
            `;
            const tid = (table.id || '').toLowerCase();
            const isFund = tid.includes('fund');
            const isAmort = tid.includes('amortization') || table.classList.contains('amortization-table');
            const isSim = tid.includes('simulation');
            const csvName = isFund ? 'tabla_fondo_ahorro.csv' : (isSim ? 'tabla_simulacion.csv' : (isAmort ? 'tabla_amortizacion.csv' : 'tabla_capitalizacion.csv'));
            toolbar.querySelector('.btn-export-csv').addEventListener('click', () => {
                exportTableToCSV(table, csvName);
            });
            const copyTableBtn = toolbar.querySelector('.btn-copy-table');
            copyTableBtn.addEventListener('click', () => {
                copyTableAsTSV(table, copyTableBtn);
            });
            toolbar.querySelector('.btn-print-table').addEventListener('click', () => {
                window.print();
            });

            table.parentElement.insertBefore(toolbar, table);
        });
    }

    const activeCharts = new WeakMap();
    const chartTablesSet = new Set();

    function parseMoneyCell(text) {
        if (!text) return NaN;
        const raw = String(text).trim();
        const sciMatch = raw.match(/([+-]?\d+(?:\.\d+)?)\s*(?:×|x|\*)\s*10\^([+-]?\d+)/i);
        if (sciMatch) {
            const num = Number(`${sciMatch[1]}e${sciMatch[2]}`);
            return Number.isFinite(num) ? num : NaN;
        }
        const cleaned = raw.replace(/[^0-9.\-eE+]/g, '');
        const num = parseFloat(cleaned);
        return Number.isFinite(num) ? num : NaN;
    }

    function renderScheduleChartForTable(table) {
        if (!table || typeof Chart === 'undefined') return;
        const tbody = table.querySelector('tbody');
        if (!tbody) return;

        const tid = (table.id || '').toLowerCase();
        const bid = (tbody.id || '').toLowerCase();
        const headerBoxTxt = (document.querySelector('#calculator-section .header-box')?.textContent || '').toLowerCase();
        const isFund = tid.includes('fund') || bid.includes('fund') || headerBoxTxt.includes('fondo');
        const isSim = tid.includes('simulation') || bid === 'simulation-body';
        const headerCells = Array.from(table.querySelectorAll('thead th')).map((th) => (th.textContent || '').toLowerCase());
        let interestIdx = headerCells.findIndex((h) => h.includes('inter'));
        if (interestIdx < 0) interestIdx = isSim ? 1 : 2;

        const labels = [];
        const balanceData = [];
        const interestData = [];

        tbody.querySelectorAll('tr:not(.table-note-row)').forEach((tr, rowIdx) => {
            const tds = tr.querySelectorAll('td');
            if (isSim) {
                if (tds.length < 3) return;
                const balVal = parseMoneyCell(tds[tds.length - 1].textContent);
                const intVal = tds[interestIdx] ? parseMoneyCell(tds[interestIdx].textContent) : NaN;
                if (!Number.isFinite(balVal) || Math.abs(balVal) >= 1e100) return;
                labels.push('P' + (rowIdx + 1));
                balanceData.push(balVal);
                interestData.push(Number.isFinite(intVal) && Math.abs(intVal) < 1e100 ? intVal : 0);
                return;
            }
            if (tds.length < 4) return;
            const periodTxt = (tds[0].textContent || '').trim();
            const balVal = parseMoneyCell(tds[tds.length - 1].textContent);
            const intVal = tds[interestIdx] ? parseMoneyCell(tds[interestIdx].textContent) : NaN;
            if (!periodTxt || !Number.isFinite(balVal) || Math.abs(balVal) >= 1e100) return;
            labels.push('P' + periodTxt);
            balanceData.push(balVal);
            interestData.push(Number.isFinite(intVal) && Math.abs(intVal) < 1e100 ? intVal : 0);
        });

        const hostWrapper = table.closest('.calc-table-scroll') || table.parentElement;
        if (!hostWrapper || !hostWrapper.parentElement) return;

        let chartCard = hostWrapper.parentElement.querySelector('.calc-chart-card[data-for-table="' + (table.id || 'sched') + '"]');
        if (labels.length < 2) {
            if (chartCard) chartCard.style.display = 'none';
            return;
        }

        const chartTitle = isFund
            ? 'Evolución del Fondo de Ahorro'
            : (isSim ? 'Evolución del Monto Acumulado e Intereses' : 'Evolución del Saldo Insoluto e Intereses');
        const mainSeriesLabel = isFund
            ? 'Saldo Acumulado'
            : (isSim ? 'Saldo Final' : 'Saldo Insoluto');

        if (!chartCard) {
            chartCard = document.createElement('div');
            chartCard.className = 'calc-chart-card mt-4';
            chartCard.setAttribute('data-for-table', table.id || 'sched');
            chartCard.innerHTML =
                '<div class="calc-chart-header">' +
                '  <i class="fas fa-chart-area me-2"></i>' +
                '  <span>' + chartTitle + '</span>' +
                '</div>' +
                '<div class="calc-chart-body"><canvas></canvas></div>';
            hostWrapper.insertAdjacentElement('afterend', chartCard);
        }
        chartCard.style.display = 'block';

        const canvas = chartCard.querySelector('canvas');
        const prevChart = activeCharts.get(canvas);
        if (prevChart) {
            prevChart.destroy();
        }

        const isDark = document.documentElement.getAttribute('data-theme') === 'oscuro';
        const blueStroke = isDark ? '#5b9bff' : '#002B7A';
        const blueFill = isDark ? 'rgba(91, 155, 255, 0.16)' : 'rgba(0, 43, 122, 0.12)';
        const goldStroke = isDark ? '#f3c867' : '#B78D2D';
        const goldFill = isDark ? 'rgba(243, 200, 103, 0.16)' : 'rgba(183, 141, 45, 0.14)';
        const tickColor = isDark ? '#c8d6ec' : '#475569';
        const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(0, 43, 122, 0.08)';

        const chart = new Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: mainSeriesLabel,
                        data: balanceData,
                        borderColor: blueStroke,
                        backgroundColor: blueFill,
                        borderWidth: 2.5,
                        fill: true,
                        tension: 0.25,
                        pointRadius: labels.length > 36 ? 0 : 3,
                        pointHoverRadius: 5,
                    },
                    {
                        label: 'Interés del periodo',
                        data: interestData,
                        borderColor: goldStroke,
                        backgroundColor: goldFill,
                        borderWidth: 2,
                        fill: false,
                        tension: 0.25,
                        pointRadius: labels.length > 36 ? 0 : 2.5,
                        pointHoverRadius: 5,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { color: tickColor, usePointStyle: true, padding: 14, font: { family: 'Inter, sans-serif', weight: '600' } }
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: tickColor, maxTicksLimit: 12 },
                        grid: { display: false }
                    },
                    y: {
                        ticks: {
                            color: tickColor,
                            callback: (val) => formatCompactCurrency(val)
                        },
                        grid: { color: gridColor }
                    }
                }
            }
        });
        activeCharts.set(canvas, chart);
        chartTablesSet.add(table);
    }

    function attachScheduleCharts() {
        const bodies = document.querySelectorAll('#amortization-table-body, #fund-table-body, #simulation-body');
        bodies.forEach((tbody) => {
            const table = tbody.closest('table');
            if (!table || tbody.dataset.chartObserved === '1') return;
            tbody.dataset.chartObserved = '1';

            let timer = null;
            const scheduleDraw = () => {
                clearTimeout(timer);
                timer = setTimeout(() => renderScheduleChartForTable(table), 60);
            };

            const obs = new MutationObserver(scheduleDraw);
            obs.observe(tbody, { childList: true });
            if (tbody.querySelectorAll('tr').length >= 2) {
                scheduleDraw();
            }
        });

        // Redibujar gráficas activas si el usuario cambia entre modo claro y oscuro
        if (!document.documentElement.dataset.chartThemeWatched) {
            document.documentElement.dataset.chartThemeWatched = '1';
            const themeObs = new MutationObserver(() => {
                chartTablesSet.forEach((tbl) => renderScheduleChartForTable(tbl));
            });
            themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        }
    }

    function wrapResponsiveCalculatorTables() {
        document.querySelectorAll('.calc-shell table.data-table, .calc-shell table.perpetuity-table, .main-container table.data-table').forEach((tbl) => {
            if (tbl.closest('.calc-table-scroll, .calc-data-table-wrap, .table-responsive, #amortization-table-container, #fund-table-container, #simulation-container, #simulation-table-container')) {
                return;
            }
            const wrap = document.createElement('div');
            wrap.className = 'calc-data-table-wrap';
            tbl.parentNode.insertBefore(wrap, tbl);
            wrap.appendChild(tbl);
        });
    }

    function detectCalculatorMeta() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection) return null;

        const headerText = ((calcSection.querySelector('.header-box')?.textContent || '') + ' ' + (document.title || '')).toLowerCase();
        const hasId = (id) => !!document.getElementById(id);

        let moduleKey = 'interes_simple';
        if (hasId('d-input') || hasId('d-converted') || hasId('d-base') || headerText.includes('descuento')) {
            moduleKey = 'descuento';
        } else if (headerText.includes('fondo')) {
            moduleKey = (hasId('ra-input') || hasId('ra-result') || headerText.includes('anticipada')) ? 'fondo_ra' : 'fondo_rv';
        } else if (headerText.includes('amortiz') || hasId('ra-input') || hasId('ra-result') || hasId('rv-input') || hasId('rv-result')) {
            moduleKey = (hasId('ra-input') || hasId('ra-result') || headerText.includes('anticipada')) ? 'amort_ra' : 'amort_rv';
        } else if (headerText.includes('compuesto')) {
            moduleKey = 'interes_compuesto';
        } else if (headerText.includes('simple')) {
            moduleKey = 'interes_simple';
        }

        let target = '';
        if (hasId('p-result') || hasId('c-result')) target = 'P';
        else if (hasId('f-result') || hasId('m-result')) target = (moduleKey === 'descuento') ? 'M' : 'F';
        else if (hasId('ra-result')) target = 'Ra';
        else if (hasId('rv-result') || hasId('r-result')) target = 'Rv';
        else if (hasId('i-result')) target = 'i';
        else if (hasId('d-calc-result') || (hasId('d-result') && !hasId('c-result') && !hasId('m-result'))) target = 'd';
        else if (hasId('n-result')) target = 'n';

        const badges = {
            interes_simple: 'Interés Simple',
            interes_compuesto: 'Interés Compuesto',
            descuento: 'Descuento Bancario',
            amort_ra: 'Amortización · Renta Anticipada',
            amort_rv: 'Amortización · Renta Vencida',
            fondo_ra: 'Fondo · Renta Anticipada',
            fondo_rv: 'Fondo · Renta Vencida',
        };

        return { moduleKey, target, badge: badges[moduleKey] || 'Flujo de Efectivo' };
    }

    function escapeSvgText(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatTimelineMoney(num) {
        const val = Number(num);
        if (!Number.isFinite(val) || val === 0) return '';
        const abs = Math.abs(val);
        if (abs >= 1e6) {
            return formatCompactCurrency(val);
        }
        if (abs >= 10000 && Math.abs(val - Math.round(val)) < 0.005) {
            return (val < 0 ? '-' : '') + '$' + INT_FORMATTER.format(Math.round(abs));
        }
        return formatCurrency(val, 2);
    }

    function readCleanText(id) {
        const el = document.getElementById(id);
        if (!el) return '';
        return (el.textContent || '').trim();
    }

    function isPlaceholderVal(txt) {
        if (!txt) return true;
        const low = txt.trim().toLowerCase();
        return low === '-' || low === '¿?' || low === '?' || low === 'error' || low.startsWith('error');
    }

    function parseMoneyFromText(txt) {
        if (isPlaceholderVal(txt)) return NaN;
        if (txt.includes('× 10^') || txt.includes('e+')) {
            const norm = txt.replace(/[$,\s]/g, '').replace('×10^', 'e+');
            const n = parseFloat(norm);
            return Number.isFinite(n) ? n : NaN;
        }
        const m = txt.match(/-?[\d,]+(?:\.\d+)?/);
        if (!m) return NaN;
        const n = parseFloat(m[0].replace(/,/g, ''));
        return Number.isFinite(n) ? n : NaN;
    }

    function extractTimelineState(meta) {
        const { moduleKey, target } = meta;

        // Read primary result field to know if calculation is active
        const resultEl = document.querySelector('#calculator-section .result-field');
        const resultRaw = resultEl ? (resultEl.textContent || '').trim() : '';
        const isPerpetuity = resultRaw.includes('∞') || readCleanText('n-converted').includes('∞');
        const hasCalc = !isPlaceholderVal(resultRaw) && !resultRaw.toLowerCase().includes('descuento es >=');

        const getInputNum = (ids) => {
            for (const id of ids) {
                const el = document.getElementById(id);
                if (el && el.value.trim() !== '') {
                    const n = parseFormattedNumber(el.value);
                    if (Number.isFinite(n) && n > 0) return n;
                }
            }
            return NaN;
        };

        const getResultNum = (ids) => {
            for (const id of ids) {
                const txt = readCleanText(id);
                if (!isPlaceholderVal(txt)) {
                    const n = parseMoneyFromText(txt);
                    if (Number.isFinite(n)) return n;
                }
            }
            return NaN;
        };

        const P = target === 'P' ? getResultNum(['p-result', 'c-result']) : getInputNum(['p-input', 'c-input']);
        const F = (target === 'F' || target === 'M') ? getResultNum(['f-result', 'm-result']) : getInputNum(['f-input', 'm-input']);
        const R = (target === 'Ra' || target === 'Rv') ? getResultNum(['ra-result', 'rv-result', 'r-result']) : getInputNum(['ra-input', 'rv-input', 'r-input']);
        const D = moduleKey === 'descuento'
            ? getResultNum(target === 'd' ? ['d-calc-result'] : ['d-result'])
            : NaN;

        // Term n
        let nVal = NaN;
        const nConvTxt = readCleanText('n-converted');
        if (!isPlaceholderVal(nConvTxt) && !nConvTxt.includes('∞')) {
            nVal = parseMoneyFromText(nConvTxt);
        } else if (target === 'n' && !isPerpetuity) {
            nVal = getResultNum(['n-result']);
        } else {
            nVal = getInputNum(['n-input']);
        }

        let nUnit = readCleanText('n-period-text');
        if (isPlaceholderVal(nUnit)) {
            const sel = document.getElementById('periodicity-n') || document.getElementById('periodicity-ra') || document.getElementById('periodicity-rv') || document.getElementById('periodicity-r');
            if (sel && sel.value) {
                nUnit = PERIODICITY_UNITS[Number(sel.value)] || '';
            } else {
                nUnit = '';
            }
        }

        // Effective / period rate label
        let rateLabel = '';
        let ratePeriod = '';
        const isDiscount = moduleKey === 'descuento';
        const convRateTxt = readCleanText(isDiscount ? 'd-converted' : 'i-converted');
        const convRatePer = readCleanText(isDiscount ? 'd-period-text' : 'i-period-text');
        const baseRateTxt = readCleanText(isDiscount ? 'd-base' : 'i-base');
        const baseRatePer = readCleanText(isDiscount ? 'd-base-period-text' : 'i-base-period-text');

        if (!isPlaceholderVal(convRateTxt)) {
            if (convRateTxt.includes('%')) {
                rateLabel = convRateTxt;
            } else {
                const rv = parseFloat(convRateTxt);
                rateLabel = Number.isFinite(rv) ? (rv * 100).toFixed(4).replace(/\.?0+$/, '') + '%' : convRateTxt;
            }
            ratePeriod = !isPlaceholderVal(convRatePer) ? convRatePer : '';
        } else if (!isPlaceholderVal(baseRateTxt)) {
            rateLabel = baseRateTxt;
            ratePeriod = !isPlaceholderVal(baseRatePer) ? baseRatePer : '';
        } else if (target === 'i' || target === 'd') {
            const resRate = readCleanText(isDiscount ? 'd-result' : 'i-result');
            if (!isPlaceholderVal(resRate)) {
                rateLabel = resRate.includes('%') ? resRate : resRate + '%';
            }
        }

        // For tasaIS/tasaIC/tasaD, on the timeline itself the periodic rate along each period is the base rate if available, while showing target in meta
        let axisRateLabel = rateLabel;
        let axisRatePeriod = ratePeriod;
        if ((target === 'i' || target === 'd') && !isPlaceholderVal(baseRateTxt) && !isPlaceholderVal(convRateTxt)) {
            axisRateLabel = convRateTxt;
            axisRatePeriod = !isPlaceholderVal(convRatePer) ? convRatePer : '';
        }

        return {
            moduleKey,
            target,
            hasCalc,
            isPerpetuity,
            P,
            F,
            R,
            D,
            nVal,
            nUnit,
            rateLabel: axisRateLabel,
            ratePeriod: axisRatePeriod,
        };
    }

    function buildTimeDiagramSvg(state) {
        const { moduleKey, target, hasCalc, isPerpetuity, P, F, R, D, nVal, nUnit, rateLabel, ratePeriod } = state;
        const isSingle = moduleKey === 'interes_simple' || moduleKey === 'interes_compuesto' || moduleKey === 'descuento';
        const isDiscount = moduleKey === 'descuento';
        const isAnticipada = moduleKey === 'amort_ra' || moduleKey === 'fondo_ra';
        const isAmort = moduleKey === 'amort_ra' || moduleKey === 'amort_rv';
        const isFund = moduleKey === 'fondo_ra' || moduleKey === 'fondo_rv';

        const W = 640;
        const H = 204;
        const boxY = 50;
        const boxH = 44;
        const boxBot = boxY + boxH; // 94
        const arrEndY = 128;
        const dashY = 110;
        const symY = 148;
        const pillY = 180;
        const xL = 56;
        const xR = 584;

        // Excel-faithful TRUNC(n, 0) for period box labels (tolerating IEEE-754 dust like 8.999999999)
        const hasValidN = !isPerpetuity && Number.isFinite(nVal) && nVal > 0;
        const nTrunc = hasValidN ? Math.max(1, Math.trunc(nVal + 1e-6)) : NaN;
        const nBoxLbl = isPerpetuity ? '∞' : (Number.isFinite(nTrunc) ? String(nTrunc) : 'n');
        const nNextLbl = isPerpetuity ? '∞' : (Number.isFinite(nTrunc) ? String(nTrunc + 1) : 'n + 1');

        const parts = [];
        parts.push(`<svg class="mafi-timeline-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama de tiempo financiero fiel al simulador MAFI">`);
        parts.push(`<defs>
            <marker id="tl-arr-flow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" class="tl-flow-head" />
            </marker>
            <marker id="tl-arr-ff" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.8" markerHeight="6.8" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" class="tl-ff-head" />
            </marker>
            <marker id="tl-arr-target" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.8" markerHeight="6.8" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" class="tl-target-head" />
            </marker>
            <marker id="tl-arr-dash" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.8" markerHeight="6.8" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" class="tl-dash-head" />
            </marker>
        </defs>`);

        const drawPill = (cx, cy, text, cls, titleText) => {
            const w = Math.min(235, Math.max(58, text.length * 7.1 + 22));
            const h = 23;
            const safeX = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, cx));
            const titleTag = titleText ? `<title>${escapeSvgText(titleText)}</title>` : '';
            parts.push(`<g class="tl-pill-group">${titleTag}
                <rect x="${safeX - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="11.5" class="${cls}" />
                <text x="${safeX}" y="${cy + 4}" text-anchor="middle" class="${cls}-txt">${escapeSvgText(text)}</text>
            </g>`);
        };

        const drawFF = (cx) => {
            const safeX = Math.max(24, Math.min(W - 24, cx));
            parts.push(`<g class="tl-ff-badge"><title>Fecha Focal (FF)</title>
                <rect x="${safeX - 18}" y="12" width="36" height="22" rx="6" class="tl-ff-bg" />
                <text x="${safeX}" y="27" text-anchor="middle" class="tl-ff-txt">FF</text>
            </g>`);
        };

        const drawPeriodBox = (x, w, label, kind = 'normal', isTargetBox = false) => {
            const cls = kind === 'inactive'
                ? 'tl-pbox tl-pbox-inactive'
                : (kind === 'extra' ? 'tl-pbox tl-pbox-extra' : 'tl-pbox');
            const tCls = isTargetBox ? 'tl-pbox-txt tl-pbox-txt-target' : 'tl-pbox-txt';
            parts.push(`<rect x="${x}" y="${boxY}" width="${w}" height="${boxH}" class="${cls}${isTargetBox ? ' tl-pbox-target' : ''}" />`);
            parts.push(`<text x="${x + w / 2}" y="${boxY + boxH / 2 + 5.5}" text-anchor="middle" class="${tCls}">${escapeSvgText(label)}</text>`);
        };

        const drawDownArrow = (x, style = 'flow', fromFF = false) => {
            const lineCls = style === 'target' ? 'tl-vvec-target' : (style === 'ff' ? 'tl-vvec-ff' : 'tl-vvec-flow');
            const mk = style === 'target' ? 'tl-arr-target' : (style === 'ff' ? 'tl-arr-ff' : 'tl-arr-flow');
            const startY = fromFF ? 35 : boxBot;
            parts.push(`<line x1="${x}" y1="${startY}" x2="${x}" y2="${arrEndY}" class="${lineCls}" marker-end="url(#${mk})" />`);
        };

        const drawDashDir = (xFrom, xTo) => {
            const pad = xTo < xFrom ? 6 : -6;
            parts.push(`<line x1="${xFrom}" y1="${dashY}" x2="${xTo + pad}" y2="${dashY}" class="tl-dash-arrow" marker-end="url(#tl-arr-dash)" />`);
        };

        const drawFlowSym = (x, text, isTarget = false, isAccent = false) => {
            const cls = isTarget ? 'tl-sym-target' : (isAccent ? 'tl-sym-ff' : 'tl-sym-flow');
            parts.push(`<text x="${x}" y="${symY}" text-anchor="middle" class="${cls}">${escapeSvgText(text)}</text>`);
        };

        const drawPairedFrame = (x, leftTxt, rightTxt, leftAccent, rightAccent, leftTarget, rightTarget) => {
            const w = 68;
            const safeX = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
            parts.push(`<rect x="${safeX - w / 2}" y="${symY - 14}" width="${w}" height="22" rx="5" class="tl-pair-frame" />`);
            parts.push(`<line x1="${safeX}" y1="${symY - 10}" x2="${safeX}" y2="${symY + 4}" class="tl-pair-sep" />`);
            const c1 = leftTarget ? 'tl-sym-target' : (leftAccent ? 'tl-sym-ff' : 'tl-sym-flow');
            const c2 = rightTarget ? 'tl-sym-target' : (rightAccent ? 'tl-sym-ff' : 'tl-sym-flow');
            parts.push(`<text x="${safeX - 16}" y="${symY + 2}" text-anchor="middle" class="${c1}">${escapeSvgText(leftTxt)}</text>`);
            parts.push(`<text x="${safeX + 16}" y="${symY + 2}" text-anchor="middle" class="${c2}">${escapeSvgText(rightTxt)}</text>`);
        };

        // Top info chips (rate & term) placed cleanly away from FF badge
        const rateSym = isDiscount ? 'd' : (moduleKey === 'interes_simple' ? 'iₛ' : 'i');
        const rateIsTarget = target === 'i' || target === 'd';
        const nIsTarget = target === 'n';
        let rateChipTxt = rateLabel
            ? `${rateSym} = ${rateLabel}${ratePeriod ? ' ' + ratePeriod : ''}`
            : (rateIsTarget ? `${rateSym} = ¿?` : `${rateSym} (tasa)`);
        if (isDiscount && Number.isFinite(D) && D > 0 && !rateIsTarget) {
            rateChipTxt = `${rateSym} = ${rateLabel || '?'}  ·  D = ${formatTimelineMoney(D)}`;
        }
        const nChipTxt = isPerpetuity
            ? 'n = ∞ (Perpetuidad)'
            : (hasValidN
                ? `n = ${formatPeriodResult(nVal)}${nUnit ? ' ' + nUnit.toLowerCase() : ''}`
                : (nIsTarget ? 'n = ¿?' : `n${nUnit ? ' ' + nUnit.toLowerCase() : ' periodos'}`));

        if (isSingle) {
            // Single-flow UNAM box diagram: [ 1 ] [ ... ] [ n ]
            const pIsTarget = target === 'P';
            const fIsTarget = target === 'F' || target === 'M';
            const ffLeft = pIsTarget || (isDiscount && !fIsTarget);

            // Build period boxes
            if (hasValidN && nTrunc >= 1 && nTrunc <= 4) {
                const bw = (xR - xL) / nTrunc;
                for (let k = 1; k <= nTrunc; k++) {
                    drawPeriodBox(xL + (k - 1) * bw, bw, String(k), 'normal', nIsTarget && k === nTrunc);
                }
            } else {
                drawPeriodBox(xL, 126, '1', 'normal', false);
                drawPeriodBox(xL + 126, 276, '…', 'normal', false);
                drawPeriodBox(xL + 402, 126, nBoxLbl, 'normal', nIsTarget);
            }

            // Top FF & pills
            drawFF(ffLeft ? xL : xR);
            const midCenter = ffLeft ? 344 : 296;
            drawPill(midCenter - 92, 23, nChipTxt, nIsTarget ? 'tl-pill-target' : 'tl-pill-rate', nChipTxt);
            drawPill(midCenter + 96, 23, rateChipTxt, rateIsTarget ? 'tl-pill-target' : 'tl-pill-rate', rateChipTxt);

            // Vertical arrows at start (P) and end (F)
            drawDownArrow(xL, pIsTarget ? 'target' : (ffLeft ? 'ff' : 'flow'), ffLeft);
            drawDownArrow(xR, fIsTarget ? 'target' : (!ffLeft ? 'ff' : 'flow'), !ffLeft);

            // Dashed horizontal arrow towards FF
            if (ffLeft) {
                drawDashDir(xR, xL);
            } else {
                drawDashDir(xL, xR);
            }

            // Symbols & money pills
            drawFlowSym(xL, 'P', pIsTarget, ffLeft);
            drawFlowSym(xR, 'F', fIsTarget, !ffLeft);

            const pText = Number.isFinite(P) ? `P = ${formatTimelineMoney(P)}` : (pIsTarget ? 'P = ¿?' : 'P');
            const fText = Number.isFinite(F) ? `F = ${formatTimelineMoney(F)}` : (fIsTarget ? 'F = ¿?' : 'F');
            drawPill(xL + 58, pillY, pText, pIsTarget ? 'tl-pill-target' : (ffLeft ? 'tl-pill-in' : 'tl-pill-out'), Number.isFinite(P) ? `Valor Presente: ${formatCurrency(P)}` : 'Capital (P)');
            drawPill(xR - 58, pillY, fText, fIsTarget ? 'tl-pill-target' : (!ffLeft ? 'tl-pill-in' : 'tl-pill-out'), Number.isFinite(F) ? `Valor Futuro: ${formatCurrency(F)}` : 'Valor Futuro (F)');
        } else if (isAmort && !isAnticipada) {
            // =================================================================
            // SIMULADOR_P-Rv.xlsm — AMORTIZACIÓN CON RENTA VENCIDA (P-Rv)
            // [ 1 ] [ … ] [ n ] [ n + 1 ] | FF left | P left | Rv at end of 1, n-1, n | ← dashed
            // =================================================================
            const pIsTarget = target === 'P';
            const rIsTarget = target === 'Rv';
            let x1End, xNStart, xNEnd;

            if (isPerpetuity) {
                drawPeriodBox(xL, 128, '1', 'normal', false);
                drawPeriodBox(xL + 128, 260, '…', 'normal', false);
                drawPeriodBox(xL + 388, 140, '∞', 'extra', true);
                x1End = xL + 128;
                xNStart = xL + 388;
                xNEnd = xR;
            } else if (hasValidN && nTrunc === 1) {
                drawPeriodBox(xL, 264, '1', 'normal', nIsTarget);
                drawPeriodBox(xL + 264, 264, '2', 'extra', false);
                x1End = xL + 264;
                xNStart = null;
                xNEnd = xL + 264;
            } else if (hasValidN && nTrunc === 2) {
                drawPeriodBox(xL, 176, '1', 'normal', false);
                drawPeriodBox(xL + 176, 176, '2', 'normal', nIsTarget);
                drawPeriodBox(xL + 352, 176, '3', 'extra', false);
                x1End = xL + 176;
                xNStart = null;
                xNEnd = xL + 352;
            } else {
                const midLbl = (hasValidN && nTrunc === 3) ? '2' : '…';
                drawPeriodBox(xL, 114, '1', 'normal', false);
                drawPeriodBox(xL + 114, 194, midLbl, 'normal', false);
                drawPeriodBox(xL + 308, 112, nBoxLbl, 'normal', nIsTarget);
                drawPeriodBox(xL + 420, 108, nNextLbl, 'extra', false);
                x1End = xL + 114;
                xNStart = xL + 308;
                xNEnd = xL + 420;
            }

            drawFF(xL);
            drawPill(250, 23, nChipTxt, nIsTarget ? 'tl-pill-target' : 'tl-pill-rate', nChipTxt);
            drawPill(452, 23, rateChipTxt, rateIsTarget ? 'tl-pill-target' : 'tl-pill-rate', rateChipTxt);

            // Arrows: P at left edge of 1; Rv at right edge of 1, left edge of n, right edge of n
            drawDownArrow(xL, pIsTarget ? 'target' : 'ff', true);
            drawDownArrow(x1End, rIsTarget ? 'target' : 'flow');
            if (xNStart !== null && xNStart !== x1End) drawDownArrow(xNStart, rIsTarget ? 'target' : 'flow');
            if (xNEnd !== x1End) drawDownArrow(xNEnd, rIsTarget ? 'target' : 'flow');

            // Dashed arrow from last Rv (xNEnd) pointing LEFT to P (xL)
            drawDashDir(xNEnd, xL);

            // Symbols directly matching SIMULADOR_P-Rv.xlsm
            drawFlowSym(xL, 'P', pIsTarget, true);
            drawFlowSym(x1End, 'Rᵥ', rIsTarget, false);
            if (xNStart !== null && xNStart !== x1End) drawFlowSym(xNStart, 'Rᵥ', rIsTarget, false);
            if (xNEnd !== x1End) drawFlowSym(xNEnd, 'Rᵥ', rIsTarget, false);

            // Compact value pills at bottom
            const pText = Number.isFinite(P) ? `P = ${formatTimelineMoney(P)}` : (pIsTarget ? 'P = ¿?' : 'P');
            const rText = Number.isFinite(R) ? `Rᵥ = ${formatTimelineMoney(R)}` : (rIsTarget ? 'Rᵥ = ¿?' : 'Rᵥ vencida');
            drawPill(118, pillY, pText, pIsTarget ? 'tl-pill-target' : 'tl-pill-in', Number.isFinite(P) ? `Valor Presente (P): ${formatCurrency(P)}` : pText);
            drawPill(380, pillY, rText, rIsTarget ? 'tl-pill-target' : 'tl-pill-out', Number.isFinite(R) ? `Renta Vencida (Rᵥ): ${formatCurrency(R)}` : rText);
        } else if (isAmort && isAnticipada) {
            // =================================================================
            // SIMULADOR_P-Ra.xlsm — AMORTIZACIÓN CON RENTA ANTICIPADA (P-Ra)
            // [ 1 ] [ … ] [ n (punteado) ] | FF left | P + Ra at left of 1 | Ra at start of 2, start of n | NO arrow at right of n | ← dashed
            // =================================================================
            const pIsTarget = target === 'P';
            const rIsTarget = target === 'Ra';
            let x1End = null, xNStart = null;

            if (isPerpetuity) {
                drawPeriodBox(xL, 134, '1', 'normal', false);
                drawPeriodBox(xL + 134, 250, '…', 'normal', false);
                drawPeriodBox(xL + 384, 144, '∞', 'inactive', true);
                x1End = xL + 134;
                xNStart = xL + 384;
            } else if (hasValidN && nTrunc === 1) {
                drawPeriodBox(xL, 528, '1', 'inactive', nIsTarget);
            } else if (hasValidN && nTrunc === 2) {
                drawPeriodBox(xL, 264, '1', 'normal', false);
                drawPeriodBox(xL + 264, 264, '2', 'inactive', nIsTarget);
                x1End = xL + 264;
            } else {
                const midLbl = (hasValidN && nTrunc === 3) ? '2' : '…';
                drawPeriodBox(xL, 134, '1', 'normal', false);
                drawPeriodBox(xL + 134, 250, midLbl, 'normal', false);
                drawPeriodBox(xL + 384, 144, nBoxLbl, 'inactive', nIsTarget);
                x1End = xL + 134;
                xNStart = xL + 384;
            }

            drawFF(xL);
            drawPill(250, 23, nChipTxt, nIsTarget ? 'tl-pill-target' : 'tl-pill-rate', nChipTxt);
            drawPill(452, 23, rateChipTxt, rateIsTarget ? 'tl-pill-target' : 'tl-pill-rate', rateChipTxt);

            // Arrows: P + Ra at left edge of 1; Ra at start of 2 and start of n (NO arrow at right edge of n!)
            drawDownArrow(xL, (pIsTarget || rIsTarget) ? 'target' : 'ff', true);
            if (x1End !== null) drawDownArrow(x1End, rIsTarget ? 'target' : 'flow');
            if (xNStart !== null) drawDownArrow(xNStart, rIsTarget ? 'target' : 'flow');

            // Dashed arrow from last Ra pointing LEFT to P + Ra (xL)
            const lastRaX = xNStart !== null ? xNStart : x1End;
            if (lastRaX !== null) {
                drawDashDir(lastRaX, xL);
            }

            // Paired P | Ra frame at xL, and Ra labels under subsequent arrows
            drawPairedFrame(xL, 'P', 'Rₐ', true, false, pIsTarget, rIsTarget);
            if (x1End !== null) drawFlowSym(x1End, 'Rₐ', rIsTarget, false);
            if (xNStart !== null) drawFlowSym(xNStart, 'Rₐ', rIsTarget, false);

            const pText = Number.isFinite(P) ? `P = ${formatTimelineMoney(P)}` : (pIsTarget ? 'P = ¿?' : 'P');
            const rText = Number.isFinite(R) ? `Rₐ = ${formatTimelineMoney(R)}` : (rIsTarget ? 'Rₐ = ¿?' : 'Rₐ anticipada');
            drawPill(118, pillY, pText, pIsTarget ? 'tl-pill-target' : 'tl-pill-in', Number.isFinite(P) ? `Valor Presente (P): ${formatCurrency(P)}` : pText);
            drawPill(380, pillY, rText, rIsTarget ? 'tl-pill-target' : 'tl-pill-out', Number.isFinite(R) ? `Renta Anticipada (Rₐ): ${formatCurrency(R)}` : rText);
        } else if (isFund && !isAnticipada) {
            // =================================================================
            // SIMULADOR_F-Rv.xlsm — FONDO CON RENTA VENCIDA (F-Rv)
            // [ 1 (punteado) ] [ … ] [ n ] [ n + 1 ] | FF at right of n | NO arrow at left of 1 | Rv at right of 1, left of n | Rv + F at right of n | → dashed
            // =================================================================
            const fIsTarget = target === 'F';
            const rIsTarget = target === 'Rv';
            let x1End, xNStart, xNEnd;

            if (hasValidN && nTrunc === 1) {
                drawPeriodBox(xL, 264, '1', 'inactive', nIsTarget);
                drawPeriodBox(xL + 264, 264, '2', 'extra', false);
                x1End = xL + 264;
                xNStart = null;
                xNEnd = xL + 264;
            } else if (hasValidN && nTrunc === 2) {
                drawPeriodBox(xL, 176, '1', 'inactive', false);
                drawPeriodBox(xL + 176, 176, '2', 'normal', nIsTarget);
                drawPeriodBox(xL + 352, 176, '3', 'extra', false);
                x1End = xL + 176;
                xNStart = null;
                xNEnd = xL + 352;
            } else {
                const midLbl = (hasValidN && nTrunc === 3) ? '2' : '…';
                drawPeriodBox(xL, 114, '1', 'inactive', false);
                drawPeriodBox(xL + 114, 194, midLbl, 'normal', false);
                drawPeriodBox(xL + 308, 112, nBoxLbl, 'normal', nIsTarget);
                drawPeriodBox(xL + 420, 108, nNextLbl, 'extra', false);
                x1End = xL + 114;
                xNStart = xL + 308;
                xNEnd = xL + 420;
            }

            drawFF(xNEnd);
            drawPill(154, 23, nChipTxt, nIsTarget ? 'tl-pill-target' : 'tl-pill-rate', nChipTxt);
            drawPill(334, 23, rateChipTxt, rateIsTarget ? 'tl-pill-target' : 'tl-pill-rate', rateChipTxt);

            // NO arrow at xL! Arrows at right edge of 1, left edge of n, and right edge of n (Rv + F at FF)
            if (x1End !== xNEnd) drawDownArrow(x1End, rIsTarget ? 'target' : 'flow');
            if (xNStart !== null && xNStart !== x1End) drawDownArrow(xNStart, rIsTarget ? 'target' : 'flow');
            drawDownArrow(xNEnd, (fIsTarget || rIsTarget) ? 'target' : 'ff', true);

            // Dashed arrow from first Rv (x1End) pointing RIGHT to Rv + F (xNEnd)
            if (x1End !== xNEnd) {
                drawDashDir(x1End, xNEnd);
            }

            if (x1End !== xNEnd) drawFlowSym(x1End, 'Rᵥ', rIsTarget, false);
            if (xNStart !== null && xNStart !== x1End) drawFlowSym(xNStart, 'Rᵥ', rIsTarget, false);
            drawPairedFrame(xNEnd, 'Rᵥ', 'F', false, true, rIsTarget, fIsTarget);

            const rText = Number.isFinite(R) ? `Rᵥ = ${formatTimelineMoney(R)}` : (rIsTarget ? 'Rᵥ = ¿?' : 'Rᵥ vencida');
            const fText = Number.isFinite(F) ? `F = ${formatTimelineMoney(F)}` : (fIsTarget ? 'F = ¿?' : 'F');
            drawPill(218, pillY, rText, rIsTarget ? 'tl-pill-target' : 'tl-pill-out', Number.isFinite(R) ? `Renta Vencida (Rᵥ): ${formatCurrency(R)}` : rText);
            drawPill(492, pillY, fText, fIsTarget ? 'tl-pill-target' : 'tl-pill-in', Number.isFinite(F) ? `Valor Futuro (F): ${formatCurrency(F)}` : fText);
        } else {
            // =================================================================
            // SIMULADOR_F-Ra.xlsm — FONDO CON RENTA ANTICIPADA (F-Ra)
            // [ 1 ] [ … ] [ n ] | FF at right of n | Ra at start of 1, start of 2, start of n | F at right of n | → dashed
            // =================================================================
            const fIsTarget = target === 'F';
            const rIsTarget = target === 'Ra';
            let x1End = null, xNStart = null;

            if (hasValidN && nTrunc === 1) {
                drawPeriodBox(xL, 528, '1', 'normal', nIsTarget);
            } else if (hasValidN && nTrunc === 2) {
                drawPeriodBox(xL, 264, '1', 'normal', false);
                drawPeriodBox(xL + 264, 264, '2', 'normal', nIsTarget);
                x1End = xL + 264;
            } else {
                const midLbl = (hasValidN && nTrunc === 3) ? '2' : '…';
                drawPeriodBox(xL, 134, '1', 'normal', false);
                drawPeriodBox(xL + 134, 250, midLbl, 'normal', false);
                drawPeriodBox(xL + 384, 144, nBoxLbl, 'normal', nIsTarget);
                x1End = xL + 134;
                xNStart = xL + 384;
            }

            drawFF(xR);
            drawPill(178, 23, nChipTxt, nIsTarget ? 'tl-pill-target' : 'tl-pill-rate', nChipTxt);
            drawPill(388, 23, rateChipTxt, rateIsTarget ? 'tl-pill-target' : 'tl-pill-rate', rateChipTxt);

            // Arrows: Ra at left of 1, right of 1, left of n; F at right of n (under FF)
            drawDownArrow(xL, rIsTarget ? 'target' : 'flow');
            if (x1End !== null) drawDownArrow(x1End, rIsTarget ? 'target' : 'flow');
            if (xNStart !== null) drawDownArrow(xNStart, rIsTarget ? 'target' : 'flow');
            drawDownArrow(xR, fIsTarget ? 'target' : 'ff', true);

            // Dashed arrow from first Ra (xL) pointing RIGHT to F (xR)
            drawDashDir(xL, xR);

            drawFlowSym(xL, 'Rₐ', rIsTarget, false);
            if (x1End !== null) drawFlowSym(x1End, 'Rₐ', rIsTarget, false);
            if (xNStart !== null) drawFlowSym(xNStart, 'Rₐ', rIsTarget, false);
            drawFlowSym(xR, 'F', fIsTarget, true);

            const rText = Number.isFinite(R) ? `Rₐ = ${formatTimelineMoney(R)}` : (rIsTarget ? 'Rₐ = ¿?' : 'Rₐ anticipada');
            const fText = Number.isFinite(F) ? `F = ${formatTimelineMoney(F)}` : (fIsTarget ? 'F = ¿?' : 'F');
            drawPill(218, pillY, rText, rIsTarget ? 'tl-pill-target' : 'tl-pill-out', Number.isFinite(R) ? `Renta Anticipada (Rₐ): ${formatCurrency(R)}` : rText);
            drawPill(516, pillY, fText, fIsTarget ? 'tl-pill-target' : 'tl-pill-in', Number.isFinite(F) ? `Valor Futuro (F): ${formatCurrency(F)}` : fText);
        }

        parts.push('</svg>');
        return parts.join('');
    }

    function updateTimeDiagram() {
        const card = document.getElementById('mafi-timeline-card');
        if (!card) return;
        const meta = detectCalculatorMeta();
        if (!meta) return;

        const state = extractTimelineState(meta);
        const svgWrap = document.getElementById('mafi-timeline-svg-wrap');
        const metaWrap = document.getElementById('mafi-timeline-meta');
        const badgeEl = document.getElementById('mafi-timeline-badge');

        if (badgeEl) badgeEl.textContent = meta.badge;
        if (svgWrap) svgWrap.innerHTML = buildTimeDiagramSvg(state);

        if (metaWrap) {
            const ffPos = (meta.moduleKey === 'amort_ra' || meta.moduleKey === 'amort_rv')
                ? 'Inicio (Valor Presente P)'
                : (meta.moduleKey === 'fondo_ra' || meta.moduleKey === 'fondo_rv')
                    ? 'Final (Valor Futuro F)'
                    : (meta.target === 'P' || (meta.moduleKey === 'descuento' && meta.target !== 'M'))
                        ? 'Inicio (Descuento → P)'
                        : 'Final (Capitalización → F)';
            const legendFlow = (meta.moduleKey === 'amort_ra')
                ? 'Rₐ al inicio de cada periodo (descuento ← FF)'
                : (meta.moduleKey === 'amort_rv')
                    ? 'Rᵥ al final de cada periodo (descuento ← FF)'
                    : (meta.moduleKey === 'fondo_ra')
                        ? 'Rₐ al inicio de cada periodo (capitaliza → FF)'
                        : (meta.moduleKey === 'fondo_rv')
                            ? 'Rᵥ al final de cada periodo (capitaliza → FF)'
                            : 'Flujo único entre P y F';
            metaWrap.innerHTML = `<span class="tl-meta-item"><strong>FF:</strong> ${ffPos}</span><span class="tl-meta-legend">${legendFlow} &nbsp;·&nbsp; <span class="tl-legend-dot tl-dot-target"></span>Incógnita</span>`;
        }
    }

    function organizeCalculatorLayout() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection || calcSection.dataset.layoutOrganized === '1') return;
        const mainGrid = calcSection.querySelector('.main-grid');
        if (!mainGrid || mainGrid.children.length < 2) return;

        calcSection.dataset.layoutOrganized = '1';
        const rightCol = mainGrid.children[1];

        let formulaCard = null;
        let resultCard = null;
        rightCol.querySelectorAll(':scope > .data-card').forEach((card) => {
            const title = (card.querySelector('.card-title')?.textContent || '').trim().toLowerCase();
            if (title.startsWith('fórmula') || title.startsWith('formula')) {
                formulaCard = card;
            } else if (title.includes('resultado') || title.includes('sustituci')) {
                resultCard = card;
            }
        });

        // Mantener Fórmula arriba y Sustitución y Resultado justo debajo en la columna derecha (ambos visibles sin scroll)
        if (formulaCard) {
            formulaCard.classList.add('calc-formula-card');
        }
        if (resultCard) {
            resultCard.classList.add('calc-result-card');
        }
    }

    function attachTimeDiagram() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection || document.getElementById('mafi-timeline-card')) return;

        const mainGrid = calcSection.querySelector('.main-grid');
        const rightCol = mainGrid && mainGrid.children.length >= 2 ? mainGrid.children[1] : null;
        if (!rightCol) return;

        const meta = detectCalculatorMeta();
        if (!meta) return;

        const timelineCard = document.createElement('div');
        timelineCard.className = 'data-card mafi-timeline-card';
        timelineCard.id = 'mafi-timeline-card';
        timelineCard.innerHTML =
            '<h3 class="card-title mafi-timeline-header">' +
            '  <span><i class="fas fa-timeline me-2" aria-hidden="true"></i>Diagrama de Tiempo</span>' +
            '  <span class="mafi-timeline-badge" id="mafi-timeline-badge"></span>' +
            '</h3>' +
            '<div class="mafi-timeline-svg-wrap" id="mafi-timeline-svg-wrap"></div>' +
            '<div class="mafi-timeline-meta" id="mafi-timeline-meta"></div>';

        // Insertar el Diagrama debajo de Resultado y botones de acción en la columna derecha
        const actionGrid = rightCol.querySelector(':scope > .button-grid:not(.button-grid-single)');
        if (actionGrid) {
            actionGrid.insertAdjacentElement('afterend', timelineCard);
        } else {
            rightCol.appendChild(timelineCard);
        }

        let rafId = null;
        const scheduleUpdate = () => {
            if (rafId !== null) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => {
                rafId = null;
                updateTimeDiagram();
            });
        };

        // Observe result & conversion cells so ANY calculate() or limpiarFormulario() updates the diagram automatically
        const watchedSelectors = [
            '.result-field',
            '#n-converted', '#n-period-text',
            '#i-converted', '#i-period-text', '#i-base', '#i-base-period-text',
            '#d-converted', '#d-period-text', '#d-base', '#d-base-period-text',
            '#sustitucion_linea2'
        ];
        const obs = new MutationObserver(scheduleUpdate);
        calcSection.querySelectorAll(watchedSelectors.join(', ')).forEach((el) => {
            obs.observe(el, { childList: true, characterData: true, subtree: true });
        });

        // Also hook calculate & clear button clicks (post-handler) for synchronous update safety
        const calcBtn = document.getElementById('btn-calculate');
        if (calcBtn) {
            calcBtn.addEventListener('click', () => {
                setTimeout(updateTimeDiagram, 0);
            });
        }
        calcSection.querySelectorAll('.btn-limpiar').forEach((btn) => {
            btn.addEventListener('click', () => {
                setTimeout(updateTimeDiagram, 0);
            });
        });

        updateTimeDiagram();
    }

    const MODULE_EXAMPLES_LINK = {
        interes_simple: '../Ejemplos/ejemplos_IS.php',
        interes_compuesto: '../Ejemplos/ejemplos_IC.php',
        descuento: '../Ejemplos/ejemplos_D.php',
        amort_ra: '../Ejemplos/ejemplos_amortizacionesra.php',
        amort_rv: '../Ejemplos/ejemplos_amortizacionesrv.php',
        fondo_ra: '../Ejemplos/ejemplos_fondora.php',
        fondo_rv: '../Ejemplos/ejemplos_fondorv.php',
    };

    // Ejemplos reales tomados directamente de la sección Ejemplos de cada tema en MAFI
    const THEME_EXAMPLES = {
        'interes_simple:F': {
            title: 'Ejemplo 2 (Interés Simple)',
            desc: 'Inversión de $15,000 durante 6 bimestres a una tasa del 0.32% quincenal.',
            inputs: { 'c-input': '15,000', 'i-input': '0.32%', 'n-input': '6' },
            selects: { 'periodicity-i': '24', 'periodicity-n': '6' }
        },
        'interes_simple:P': {
            title: 'Ejemplo 3 (Interés Simple)',
            desc: 'Reunir $3,675 en 1 año con una tasa simple del 5% anual.',
            inputs: { 'm-input': '3,675', 'i-input': '5%', 'n-input': '1' },
            selects: { 'periodicity-i': '1', 'periodicity-n': '1' }
        },
        'interes_simple:i': {
            title: 'Ejemplo 7 (Interés Simple)',
            desc: 'Celular de $1,500 de contado o pago único de $1,615.20 a 3 meses (tasa mensual).',
            inputs: { 'm-input': '1,615.20', 'c-input': '1,500', 'n-input': '3' },
            selects: { 'periodicity-i': '12', 'periodicity-n': '12' }
        },
        'interes_simple:n': {
            title: 'Ejemplo 5 (Interés Simple)',
            desc: 'Invertir $17,500 para retirar $19,670 con tasa del 3.1% cuatrimestral.',
            inputs: { 'm-input': '19,670', 'c-input': '17,500', 'i-input': '3.1%' },
            selects: { 'periodicity-i': '3', 'periodicity-n': '3' }
        },
        'interes_compuesto:F': {
            title: 'Ejemplo 2 (Interés Compuesto)',
            desc: 'Préstamo de $150,000 a 1 año con tasa del 5.5% trimestral.',
            inputs: { 'c-input': '150,000', 'i-input': '5.5%', 'n-input': '1' },
            selects: { 'periodicity-i': '4', 'periodicity-n': '1' }
        },
        'interes_compuesto:P': {
            title: 'Ejemplo 3 (Interés Compuesto)',
            desc: 'Retiro de $661.50 tras 4 meses de inversión a una tasa del 5% bimestral.',
            inputs: { 'm-input': '661.50', 'i-input': '5%', 'n-input': '4' },
            selects: { 'periodicity-i': '6', 'periodicity-n': '12' }
        },
        'interes_compuesto:i': {
            title: 'Ejemplo 7 (Interés Compuesto)',
            desc: 'Ayuntamiento: $2,100,000 hoy para obtener $2,308,320 en 6 meses (tasa semestral).',
            inputs: { 'm-input': '2,308,320', 'c-input': '2,100,000', 'n-input': '6' },
            selects: { 'periodicity-i': '2', 'periodicity-n': '12' }
        },
        'interes_compuesto:n': {
            title: 'Ejemplo 6 (Interés Compuesto)',
            desc: 'Reunir $25,000 partiendo de $21,000 al 0.58% quincenal.',
            inputs: { 'm-input': '25,000', 'c-input': '21,000', 'i-input': '0.58%' },
            selects: { 'periodicity-i': '24', 'periodicity-n': '24' }
        },
        'descuento:M': {
            title: 'Ejemplo 5 (Descuento Bancario)',
            desc: 'Préstamo bancario por $45,000 a 1 año con tasa de descuento del 7% semestral.',
            inputs: { 'c-input': '45,000', 'd-input': '7%', 'n-input': '1' },
            selects: { 'periodicity-d': '2', 'periodicity-n': '1' }
        },
        'descuento:P': {
            title: 'Ejemplo 3 (Descuento Bancario)',
            desc: 'Letra de cambio de $35,500 a 5 meses con descuento del 3.8% bimestral.',
            inputs: { 'm-input': '35,500', 'd-input': '3.8%', 'n-input': '5' },
            selects: { 'periodicity-d': '6', 'periodicity-n': '12' }
        },
        'descuento:d': {
            title: 'Ejemplo 8 (Descuento Bancario)',
            desc: 'Documento nominal de $44,520 por el que se recibieron $27,491.10, 9 meses antes (tasa mensual).',
            inputs: { 'm-input': '44,520', 'c-input': '27,491.10', 'n-input': '9' },
            selects: { 'periodicity-d': '12', 'periodicity-n': '12' }
        },
        'descuento:n': {
            title: 'Ejemplo 6 (Descuento Bancario)',
            desc: 'Documento nominal de $250,000 negociado en $238,750 al 18% anual.',
            inputs: { 'm-input': '250,000', 'c-input': '238,750', 'd-input': '18%' },
            selects: { 'periodicity-d': '1', 'periodicity-n': '12' }
        },
        'amort_ra:P': {
            title: 'Ejemplo 1 (Amortización con Renta Anticipada)',
            desc: 'Serie de 3 rentas mensuales anticipadas de $100 c/u al 10% mensual.',
            inputs: { 'ra-input': '100', 'n-input': '3', 'i-input': '10%' },
            selects: { 'periodicity-ra': '12', 'periodicity-n': '12', 'periodicity-i': '12' }
        },
        'amort_ra:Ra': {
            title: 'Ejemplo 12 (Amortización con Renta Anticipada)',
            desc: 'Crédito de plóter ($31,500) a 8 meses con pagos anticipados al 1.35% mensual.',
            inputs: { 'p-input': '31,500', 'n-input': '8', 'i-input': '1.35%' },
            selects: { 'periodicity-ra': '12', 'periodicity-n': '12', 'periodicity-i': '12' }
        },
        'amort_ra:i': {
            title: 'Ejemplo 8 (Amortización con Renta Anticipada)',
            desc: 'Servicio industrial de $44,960 con pagos bimestrales anticipados de $8,510 por 1 año.',
            inputs: { 'p-input': '44,960', 'ra-input': '8,510', 'n-input': '1' },
            selects: { 'periodicity-ra': '6', 'periodicity-n': '1' }
        },
        'amort_ra:n': {
            title: 'Ejemplo 6 (Amortización con Renta Anticipada)',
            desc: 'Préstamo de $750,000 con pagos bimestrales anticipados de $71,259.60 al 2.48% bimestral.',
            inputs: { 'p-input': '750,000', 'ra-input': '71,259.60', 'i-input': '2.48%' },
            selects: { 'periodicity-ra': '6', 'periodicity-i': '6' }
        },
        'amort_rv:P': {
            title: 'Ejemplo 1 (Amortización con Renta Vencida)',
            desc: 'Préstamo con pagos cuatrimestrales vencidos de $42,200 durante 2 años al 15% anual.',
            inputs: { 'rv-input': '42,200', 'n-input': '2', 'i-input': '15%' },
            selects: { 'periodicity-rv': '3', 'periodicity-n': '1', 'periodicity-i': '1' }
        },
        'amort_rv:Rv': {
            title: 'Comprobación Ejemplo 1 (Amortización con Renta Vencida)',
            desc: 'Préstamo de $215,785.99 a 2 años al 15% anual con pagos cuatrimestrales vencidos.',
            inputs: { 'p-input': '215,785.99', 'n-input': '2', 'i-input': '15%' },
            selects: { 'periodicity-rv': '3', 'periodicity-n': '1', 'periodicity-i': '1' }
        },
        'amort_rv:i': {
            title: 'Comprobación Ejemplo 1 (Amortización con Renta Vencida)',
            desc: 'Préstamo de $215,785.99 con pagos cuatrimestrales vencidos de $42,200 durante 2 años.',
            inputs: { 'p-input': '215,785.99', 'rv-input': '42,200', 'n-input': '2' },
            selects: { 'periodicity-rv': '3', 'periodicity-n': '1' }
        },
        'amort_rv:n': {
            title: 'Comprobación Ejemplo 1 (Amortización con Renta Vencida)',
            desc: 'Préstamo de $215,785.99 con pagos cuatrimestrales vencidos de $42,200 al 15% anual.',
            inputs: { 'p-input': '215,785.99', 'rv-input': '42,200', 'i-input': '15%' },
            selects: { 'periodicity-rv': '3', 'periodicity-i': '1' }
        },
        'fondo_ra:F': {
            title: 'Ejemplo 2 (Fondo con Renta Anticipada)',
            desc: 'Municipio invierte $375,000 semestrales anticipados durante 6 años al 7.75% semestral.',
            inputs: { 'ra-input': '375,000', 'n-input': '6', 'i-input': '7.75%' },
            selects: { 'periodicity-ra': '2', 'periodicity-n': '1', 'periodicity-i': '2' }
        },
        'fondo_ra:Ra': {
            title: 'Ejemplo 3 (Fondo con Renta Anticipada)',
            desc: 'Reunir $7,555,211.03 en 6 años con depósitos cuatrimestrales anticipados al 7.75% semestral.',
            inputs: { 'f-input': '7,555,211.03', 'n-input': '6', 'i-input': '7.75%' },
            selects: { 'periodicity-ra': '3', 'periodicity-n': '1', 'periodicity-i': '2' }
        },
        'fondo_ra:i': {
            title: 'Comprobación Ejemplo 2 (Fondo con Renta Anticipada)',
            desc: 'Fondo de $7,555,211.03 con depósitos semestrales anticipados de $375,000 por 6 años.',
            inputs: { 'f-input': '7,555,211.03', 'ra-input': '375,000', 'n-input': '6' },
            selects: { 'periodicity-ra': '2', 'periodicity-n': '1' }
        },
        'fondo_ra:n': {
            title: 'Comprobación Ejemplo 2 (Fondo con Renta Anticipada)',
            desc: 'Meta de $7,555,211.03 con depósitos semestrales anticipados de $375,000 al 7.75% semestral.',
            inputs: { 'f-input': '7,555,211.03', 'ra-input': '375,000', 'i-input': '7.75%' },
            selects: { 'periodicity-ra': '2', 'periodicity-i': '2' }
        },
        'fondo_rv:F': {
            title: 'Ejemplo 9 (Fondo con Renta Vencida)',
            desc: 'Alcaldía deposita $450,000 anuales vencidos durante 20 años al 5% anual.',
            inputs: { 'r-input': '450,000', 'n-input': '20', 'i-input': '5%' },
            selects: { 'periodicity-r': '1', 'periodicity-n': '1', 'periodicity-i': '1' }
        },
        'fondo_rv:Rv': {
            title: 'Ejemplo 5 (Fondo con Renta Vencida)',
            desc: 'Reunir $250,000 en 2 años con depósitos mensuales vencidos al 0.65% semanal.',
            inputs: { 'f-input': '250,000', 'n-input': '2', 'i-input': '0.65%' },
            selects: { 'periodicity-r': '12', 'periodicity-n': '1', 'periodicity-i': '52' }
        },
        'fondo_rv:i': {
            title: 'Ejemplo 8 (Fondo con Renta Vencida)',
            desc: 'Plan de ahorro: $21,190 al final de 1 año depositando $300 semanales.',
            inputs: { 'f-input': '21,190', 'r-input': '300', 'n-input': '1' },
            selects: { 'periodicity-r': '52', 'periodicity-n': '1' }
        },
        'fondo_rv:n': {
            title: 'Ejemplo 7 (Fondo con Renta Vencida)',
            desc: 'Reunir $50,000 ahorrando $4,000 quincenales al 14.58% semestral.',
            inputs: { 'f-input': '50,000', 'r-input': '4,000', 'i-input': '14.58%' },
            selects: { 'periodicity-r': '24', 'periodicity-i': '2' }
        },
    };

    function getFieldFriendlyLabel(el) {
        const row = el.closest('tr');
        const firstCell = row ? row.querySelector('td:first-child') : null;
        const label = firstCell ? firstCell.textContent.replace(/[:=]/g, '').trim() : '';
        if (el.tagName === 'SELECT') {
            return label ? `la periodicidad de ${label}` : 'una periodicidad';
        }
        return label || el.placeholder || 'el campo requerido';
    }

    function attachCalculatorValidation() {
        const calcSection = document.getElementById('calculator-section');
        const calcBtn = document.getElementById('btn-calculate');
        if (!calcSection || !calcBtn || calcBtn.dataset.validationAttached === '1') return;
        calcBtn.dataset.validationAttached = '1';

        const inputCard = calcBtn.closest('.data-card');
        if (!inputCard) return;

        let alertBox = inputCard.querySelector('.calc-validation-alert');
        if (!alertBox) {
            alertBox = document.createElement('div');
            alertBox.className = 'calc-validation-alert';
            alertBox.setAttribute('role', 'alert');
            const actionTop = calcBtn.closest('.calc-action-top') || calcBtn.parentElement;
            actionTop.insertAdjacentElement('afterend', alertBox);
        }

        const clearErrors = () => {
            calcSection.querySelectorAll('.calc-field-invalid').forEach((el) => el.classList.remove('calc-field-invalid'));
            alertBox.classList.remove('show');
            alertBox.innerHTML = '';
        };

        calcSection.querySelectorAll('input, select').forEach((el) => {
            el.addEventListener('input', () => {
                el.classList.remove('calc-field-invalid');
                if (!calcSection.querySelector('.calc-field-invalid')) {
                    alertBox.classList.remove('show');
                }
            });
            el.addEventListener('change', () => {
                el.classList.remove('calc-field-invalid');
                if (!calcSection.querySelector('.calc-field-invalid')) {
                    alertBox.classList.remove('show');
                }
            });
        });

        calcSection.querySelectorAll('.btn-limpiar').forEach((btn) => {
            btn.addEventListener('click', clearErrors);
        });

        // Capture phase: valida antes del cálculo para mostrar feedback claro si falta algo
        calcBtn.addEventListener('click', (e) => {
            clearErrors();
            const problems = [];
            let firstInvalid = null;

            const inputs = Array.from(inputCard.querySelectorAll('input:not([type="hidden"]):not(:disabled)'));
            const selects = Array.from(inputCard.querySelectorAll('select:not(:disabled)'));

            inputs.forEach((inp) => {
                const raw = (inp.value || '').trim();
                const isRate = inp.id === 'i-input' || inp.id === 'd-input' || inp.getAttribute('data-rate-input') === 'true';
                if (raw === '') {
                    inp.classList.add('calc-field-invalid');
                    if (!firstInvalid) firstInvalid = inp;
                    problems.push(`Ingresa <strong>${escapeSvgText(getFieldFriendlyLabel(inp))}</strong>.`);
                    return;
                }
                if (isRate) {
                    const parsed = parseRateDetailed(raw, inp.getAttribute('data-rate-mode') || 'auto');
                    if (!parsed.valid || parsed.rate <= 0) {
                        inp.classList.add('calc-field-invalid');
                        if (!firstInvalid) firstInvalid = inp;
                        problems.push(`<strong>${escapeSvgText(getFieldFriendlyLabel(inp))}</strong> debe ser una tasa válida mayor que 0.`);
                    }
                } else {
                    const num = parseFormattedNumber(raw);
                    if (!Number.isFinite(num) || num <= 0) {
                        inp.classList.add('calc-field-invalid');
                        if (!firstInvalid) firstInvalid = inp;
                        problems.push(`<strong>${escapeSvgText(getFieldFriendlyLabel(inp))}</strong> debe ser un número mayor que 0.`);
                    }
                }
            });

            selects.forEach((sel) => {
                if (!sel.value) {
                    sel.classList.add('calc-field-invalid');
                    if (!firstInvalid) firstInvalid = sel;
                    problems.push(`Selecciona <strong>${escapeSvgText(getFieldFriendlyLabel(sel))}</strong>.`);
                }
            });

            // Validación financiera específica: cuando existen Monto (M/F) y Capital (C/P), M debe ser > C
            const mInp = document.getElementById('m-input');
            const cInp = document.getElementById('c-input');
            if (problems.length === 0 && mInp && cInp) {
                const mVal = parseFormattedNumber(mInp.value);
                const cVal = parseFormattedNumber(cInp.value);
                if (mVal <= cVal) {
                    mInp.classList.add('calc-field-invalid');
                    cInp.classList.add('calc-field-invalid');
                    firstInvalid = mInp;
                    problems.push('El <strong>Monto / Valor Futuro</strong> debe ser mayor que el <strong>Capital / Principal</strong>.');
                }
            }

            if (problems.length > 0) {
                e.stopImmediatePropagation();
                e.preventDefault();
                alertBox.innerHTML =
                    '<i class="fas fa-exclamation-circle mt-1" aria-hidden="true"></i>' +
                    '<div><strong>Revisa los datos antes de calcular:</strong> ' + problems.slice(0, 3).join(' ') + '</div>';
                alertBox.classList.add('show');
                if (firstInvalid) firstInvalid.focus();
            }
        }, true);
    }

    function attachExampleLoader() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection) return;
        const meta = detectCalculatorMeta();
        if (!meta) return;

        const key = `${meta.moduleKey}:${meta.target}`;
        const example = THEME_EXAMPLES[key];
        if (!example) return;

        const inputCard = calcSection.querySelector('.data-card');
        if (!inputCard || inputCard.querySelector('.btn-cargar-ejemplo')) return;
        const titleEl = inputCard.querySelector('.card-title');
        if (!titleEl) return;

        const titleText = titleEl.textContent.trim();
        titleEl.classList.add('calc-input-header');
        titleEl.innerHTML =
            `<span>${escapeSvgText(titleText)}</span>` +
            `<button type="button" class="btn-cargar-ejemplo" title="Cargar un ejemplo real de la sección Ejemplos de este tema">` +
            `<i class="fas fa-lightbulb" aria-hidden="true"></i> Cargar ejemplo</button>`;

        const banner = document.createElement('div');
        banner.className = 'calc-example-banner';
        const exHref = MODULE_EXAMPLES_LINK[meta.moduleKey] || '#';
        banner.innerHTML =
            `<span><strong>${escapeSvgText(example.title)}:</strong> ${escapeSvgText(example.desc)}</span>` +
            `<a href="${exHref}">Ver ejemplos <i class="fas fa-arrow-right ms-1" aria-hidden="true"></i></a>`;
        titleEl.insertAdjacentElement('afterend', banner);

        const loadBtn = titleEl.querySelector('.btn-cargar-ejemplo');
        loadBtn.addEventListener('click', () => {
            Object.entries(example.inputs).forEach(([id, val]) => {
                const el = document.getElementById(id);
                if (el) {
                    el.value = val;
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                }
            });
            Object.entries(example.selects).forEach(([id, val]) => {
                const el = document.getElementById(id);
                if (el) {
                    el.value = val;
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
            banner.classList.add('show');
            const calcBtn = document.getElementById('btn-calculate');
            if (calcBtn) calcBtn.click();
        });

        calcSection.querySelectorAll('.btn-limpiar').forEach((btn) => {
            btn.addEventListener('click', () => banner.classList.remove('show'));
        });
    }

    const MODULE_CALCULATOR_SWITCHER = {
        interes_simple: {
            teoria: '../Teoria/teoria-interes-simple.php',
            ejemplos: '../Ejemplos/ejemplos_IS.php',
            ejercicios: '../Ejercicios/ejercicios-is.php',
            items: [
                { target: 'F', label: 'Valor Final (F)', href: 'valorfinalIS.php', icon: 'fa-arrow-trend-up' },
                { target: 'P', label: 'Principal (P)', href: 'principalIS.php', icon: 'fa-coins' },
                { target: 'n', label: 'Plazo (n)', href: 'plazoIS.php', icon: 'fa-clock' },
                { target: 'i', label: 'Tasa (iₛ)', href: 'tasaIS.php', icon: 'fa-percent' }
            ]
        },
        interes_compuesto: {
            teoria: '../Teoria/teoria-interes-compuesto.php',
            ejemplos: '../Ejemplos/ejemplos_IC.php',
            ejercicios: '../Ejercicios/ejercicios-ic.php',
            items: [
                { target: 'F', label: 'Valor Final (F)', href: 'valorfinalIC.php', icon: 'fa-arrow-trend-up' },
                { target: 'P', label: 'Principal (P)', href: 'principalIC.php', icon: 'fa-coins' },
                { target: 'n', label: 'Plazo (n)', href: 'plazoIC.php', icon: 'fa-clock' },
                { target: 'i', label: 'Tasa (i)', href: 'tasaIC.php', icon: 'fa-percent' }
            ]
        },
        descuento: {
            teoria: '../Teoria/teoria-descuento.php',
            ejemplos: '../Ejemplos/ejemplos_D.php',
            ejercicios: '../Ejercicios/ejercicios-db.php',
            items: [
                { target: 'M', label: 'Valor Final (F)', href: 'valorfinalD.php', icon: 'fa-file-invoice-dollar' },
                { target: 'P', label: 'Principal (P)', href: 'principalD.php', icon: 'fa-coins' },
                { target: 'n', label: 'Plazo (n)', href: 'plazoD.php', icon: 'fa-clock' },
                { target: 'd', label: 'Tasa (d)', href: 'tasaD.php', icon: 'fa-percent' }
            ]
        },
        amort_ra: {
            teoria: '../Teoria/teoria-anualidadA.php',
            ejemplos: '../Ejemplos/ejemplos_amortizacionesra.php',
            ejercicios: '../Ejercicios/ejercicios-aA.php',
            items: [
                { target: 'P', label: 'Valor Presente (P)', href: 'valorpresenteRA.php', icon: 'fa-landmark' },
                { target: 'Ra', label: 'Renta Anticipada (Rₐ)', href: 'rentaanticipadaA.php', icon: 'fa-money-bill-wave' },
                { target: 'n', label: 'Plazo (n)', href: 'plazoRA.php', icon: 'fa-clock' },
                { target: 'i', label: 'Tasa (i)', href: 'tasaRA.php', icon: 'fa-percent' }
            ]
        },
        amort_rv: {
            teoria: '../Teoria/teoria-anualidadV.php',
            ejemplos: '../Ejemplos/ejemplos_amortizacionesrv.php',
            ejercicios: '../Ejercicios/ejercicios-aV.php',
            items: [
                { target: 'P', label: 'Valor Presente (P)', href: 'valorpresenteRV.php', icon: 'fa-landmark' },
                { target: 'Rv', label: 'Renta Vencida (Rᵥ)', href: 'rentavencidaA.php', icon: 'fa-money-bill-wave' },
                { target: 'n', label: 'Plazo (n)', href: 'plazoRV.php', icon: 'fa-clock' },
                { target: 'i', label: 'Tasa (i)', href: 'tasaRV.php', icon: 'fa-percent' }
            ]
        },
        fondo_ra: {
            teoria: '../Teoria/teoria-fondora.php',
            ejemplos: '../Ejemplos/ejemplos_fondora.php',
            ejercicios: '../Ejercicios/ejercicios-Fa.php',
            items: [
                { target: 'F', label: 'Valor Futuro (F)', href: 'valorfuturoRA.php', icon: 'fa-piggy-bank' },
                { target: 'Ra', label: 'Renta Anticipada (Rₐ)', href: 'rentaanticipadaF.php', icon: 'fa-money-bill-wave' },
                { target: 'n', label: 'Plazo (n)', href: 'plazoRA.php', icon: 'fa-clock' },
                { target: 'i', label: 'Tasa (i)', href: 'tasaRA.php', icon: 'fa-percent' }
            ]
        },
        fondo_rv: {
            teoria: '../Teoria/teoria-fondorv.php',
            ejemplos: '../Ejemplos/ejemplos_fondorv.php',
            ejercicios: '../Ejercicios/ejercicios-Fv.php',
            items: [
                { target: 'F', label: 'Valor Futuro (F)', href: 'valorfuturoRV.php', icon: 'fa-piggy-bank' },
                { target: 'Rv', label: 'Renta Vencida (Rᵥ)', href: 'rentavencidaF.php', icon: 'fa-money-bill-wave' },
                { target: 'n', label: 'Plazo (n)', href: 'plazoRV.php', icon: 'fa-clock' },
                { target: 'i', label: 'Tasa (i)', href: 'tasaRV.php', icon: 'fa-percent' }
            ]
        }
    };

    function attachVariableSwitcher() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection || document.getElementById('mafi-var-switcher')) return;

        const meta = detectCalculatorMeta();
        if (!meta) return;
        const cfg = MODULE_CALCULATOR_SWITCHER[meta.moduleKey];
        if (!cfg) return;

        const headerBox = calcSection.querySelector('.header-box');
        if (!headerBox) return;

        const currentFile = (window.location.pathname || '').split('/').pop().toLowerCase();
        const tabsHtml = cfg.items.map((item) => {
            const isActive = (currentFile && currentFile === item.href.toLowerCase()) || (!currentFile.endsWith('.php') && item.target === meta.target);
            const activeCls = isActive ? ' active" aria-current="page' : '';
            return `<a href="${item.href}" class="calc-var-pill${activeCls}"><i class="fas ${item.icon}" aria-hidden="true"></i><span>${item.label}</span></a>`;
        }).join('');

        const bar = document.createElement('nav');
        bar.id = 'mafi-var-switcher';
        bar.className = 'calc-var-switcher is-integrated';
        bar.setAttribute('aria-label', 'Cambiar variable a calcular');
        bar.innerHTML =
            '<div class="calc-var-switcher-main">' +
            '  <span class="calc-var-switcher-label"><i class="fas fa-sliders me-1" aria-hidden="true"></i>Calcular:</span>' +
            '  <div class="calc-var-pills">' + tabsHtml + '</div>' +
            '</div>' +
            '<div class="calc-var-quick-links">' +
            `  <a href="${cfg.teoria}" title="Ver Teoría del tema"><i class="fas fa-book-open" aria-hidden="true"></i><span>Teoría</span></a>` +
            `  <a href="${cfg.ejemplos}" title="Ver Ejemplos resueltos"><i class="fas fa-lightbulb" aria-hidden="true"></i><span>Ejemplos</span></a>` +
            `  <a href="${cfg.ejercicios}" title="Practicar Ejercicios"><i class="fas fa-list-check" aria-hidden="true"></i><span>Ejercicios</span></a>` +
            '</div>';

        headerBox.classList.add('calc-header-unified');
        headerBox.appendChild(bar);
    }

    function initCommonCalculators() {
        applyThousandFormatting();
        document.querySelectorAll('#i-input, #d-input, [data-rate-input="true"]').forEach((el) => {
            attachRateHelper(el);
        });
        wrapResponsiveCalculatorTables();
        organizeCalculatorLayout();
        attachVariableSwitcher();
        attachExampleLoader();
        attachCalculatorValidation();
        attachTimeDiagram();
        attachEnterToCalculate();
        attachCalculatorNav();
        attachCopyResultButton();
        attachTableEnhancements();
        attachScheduleCharts();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCommonCalculators);
    } else {
        initCommonCalculators();
    }

    global.showSection = showSection;
    global.limpiarFormulario = resetCalculator;

    global.MAFICalc = {
        parseRateDetailed,
        readRateFromInput,
        updateRateHelper,
        attachRateHelper,
        formatNumber,
        formatCurrency,
        formatCompactCurrency,
        currencyFormatter: SAFE_CURRENCY_FORMATTER,
        MAX_TABLE_ROWS,
        tableLimitNoticeRow,
        bindPeriodicitySelectors,
        syncPeriodicityLabels,
        formatPeriodResult,
        resolvePeriodCount,
        buildPeriodConversionLatex,
        parseFormattedNumber,
        applyThousandFormatting,
        typesetMath,
        showSection,
        updateRateBanner,
        resetCalculator,
        renderSimpleSimulationTable,
        renderCompoundSimulationTable,
        renderFundRATable,
        renderFundRVTable,
        clearFundRVCache,
        exportTableToCSV,
        updateTimeDiagram,
        PERIODICITY_SINGULAR,
        PERIODICITY_UNITS,
        PERIODICITY_UNIT_SINGULAR,
        periodUnitText
    };
})(window);
