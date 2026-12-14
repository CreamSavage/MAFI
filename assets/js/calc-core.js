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

    function parseRate(rawValue, forceMode) {
        return parseRateDetailed(rawValue, forceMode || 'auto').rate;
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

    function renderTimeline(options) {
        const {
            containerId = 'diagram-container',
            nValue = 0,
            paymentText = '',
            initialText = '',
            finalText = '',
            mode = 'vencida'
        } = options || {};

        const container = document.getElementById(containerId);
        if (!container) return;

        if (!isFinite(nValue) || nValue <= 0) {
            container.innerHTML = '';
            return;
        }

        const maxVisible = 6;
        let html = '';

        if (initialText) {
            html += `<div class="diagram-box">${initialText}</div>`;
        }

        if (nValue <= maxVisible) {
            const count = Math.max(1, Math.round(nValue));
            for (let k = 0; k < count; k++) {
                const marker = mode === 'anticipada' ? (k === 0 ? paymentText : '↑') : '↑';
                html += `<div class="diagram-box">${paymentText || marker}</div>`;
            }
        } else {
            html += `<div class="diagram-box">${paymentText}</div>`;
            html += `<div class="diagram-box">${paymentText}</div>`;
            html += '<div class="diagram-ellipsis">...</div>';
            html += `<div class="diagram-box">${paymentText}</div>`;
        }

        if (finalText) {
            html += `<div class="diagram-box">${finalText}</div>`;
        }

        container.innerHTML = html;
    }

    function showSection(sectionId, onShowMap) {
        const knownIds = [
            'calculator-section',
            'table-section',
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

    const PERIODICITY_PLURAL = {
        1: 'Anuales',
        2: 'Semestrales',
        3: 'Cuatrimestrales',
        4: 'Trimestrales',
        6: 'Bimestrales',
        12: 'Mensuales',
        24: 'Quincenales',
        52: 'Semanales',
        360: 'Diarios'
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

    function periodLabel(freq, plural) {
        const key = Number(freq);
        if (plural) {
            return PERIODICITY_PLURAL[key] || (freq + ' veces al año');
        }
        return PERIODICITY_SINGULAR[key] || (freq + ' veces al año');
    }

    function periodUnitText(freq, quantity) {
        const key = Number(freq);
        const singular = PERIODICITY_UNIT_SINGULAR[key] || '';
        const plural = (PERIODICITY_UNITS[key] || (singular ? singular + 's' : '')).toLowerCase();
        return Number(quantity) === 1 ? singular : plural;
    }

    function renderPeriodDiagram(n, options) {
        const {
            containerId = 'diagram-container',
            start = 1,
            perpetuity = false
        } = options || {};

        const container = document.getElementById(containerId);
        if (!container) return;

        if (perpetuity) {
            container.innerHTML = '<div class="diagram-box">∞</div>';
            return;
        }

        const nInt = Math.round(n);
        if (!isFinite(nInt) || nInt <= 0) {
            container.innerHTML = '';
            return;
        }

        const boxes = [];
        if (nInt <= 5) {
            for (let k = 0; k < nInt; k++) {
                boxes.push(`<div class="diagram-box">${start + k}</div>`);
            }
        } else if (start === 0) {
            boxes.push(
                '<div class="diagram-box">0</div>',
                '<div class="diagram-box">1</div>',
                '<div class="diagram-ellipsis">...</div>',
                `<div class="diagram-box">${nInt - 1}</div>`
            );
        } else {
            boxes.push(
                '<div class="diagram-box">1</div>',
                '<div class="diagram-ellipsis">...</div>',
                `<div class="diagram-box">${nInt - 1}</div>`,
                `<div class="diagram-box">${nInt}</div>`
            );
        }
        container.innerHTML = boxes.join('');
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
        topNav.className = 'calc-top-nav';
        topNav.innerHTML = `
            <a href="${backHref}" class="calc-back-btn">
                <i class="fas fa-arrow-left me-1"></i> ${backLabel}
            </a>
            <nav class="calc-breadcrumbs" aria-label="Ruta de navegación">
                <a href="../temas.php" class="calc-crumb-link"><i class="fas fa-home me-1"></i>Inicio</a>
                <span class="calc-crumb-sep">/</span>
                <a href="../Menus/${meta.menu}" class="calc-crumb-link">${meta.name}</a>
                ${simCrumb}
                <span class="calc-crumb-sep">/</span>
                <span class="calc-crumb-current">${calcTitle}</span>
            </nav>
        `;
        const headerBox = calcSection.querySelector('.header-box') || calcSection.firstElementChild;
        if (headerBox) {
            calcSection.insertBefore(topNav, headerBox);
        } else {
            calcSection.prepend(topNav);
        }
    }

    function limpiarFormulario() {
        const calcSection = document.getElementById('calculator-section') || document;
        calcSection.querySelectorAll('input[type="text"]').forEach((inp) => {
            inp.value = '';
            inp.classList.remove('is-invalid', 'is-valid');
        });
        calcSection.querySelectorAll('select').forEach((sel) => {
            sel.selectedIndex = 0;
            sel.dispatchEvent(new Event('change', { bubbles: true }));
        });
        calcSection.querySelectorAll('.result-field, .output-final').forEach((el) => {
            el.textContent = '¿?';
            el.classList.remove('calc-result-pop');
        });
        calcSection.querySelectorAll('.substitution-text, [id^="sustitucion_"]').forEach((el) => {
            el.textContent = '-';
        });
        calcSection.querySelectorAll('[id$="-converted"], [id$="-period-text"]').forEach((el) => {
            el.textContent = '-';
        });
        calcSection.querySelectorAll('[id^="freq-"]').forEach((el) => {
            el.textContent = '?';
        });
        const tContainer = document.getElementById('diagram-container');
        if (tContainer) tContainer.innerHTML = '';

        const amortBody = document.getElementById('amortization-table-body');
        if (amortBody) amortBody.innerHTML = '';
        const capBody = document.getElementById('capitalization-table-body');
        if (capBody) capBody.innerHTML = '';
        const simBody = document.getElementById('simulation-table-body');
        if (simBody) simBody.innerHTML = '';

        const summaryBar = calcSection.querySelector('.calc-table-summary-bar');
        if (summaryBar) summaryBar.style.display = 'none';

        const firstInput = calcSection.querySelector('input[type="text"]');
        if (firstInput) firstInput.focus();
    }

    function buildAmortizationSchedule(options) {
        const {
            principal = 0,
            payment = 0,
            rate = 0,
            periods = 0,
            mode = 'vencida',
            tableBodyId = 'amortization-table-body'
        } = options || {};

        const tableBody = document.getElementById(tableBodyId);
        if (!tableBody) return [];

        if (principal <= 0 || payment <= 0 || periods <= 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">Ingrese datos válidos para generar la tabla</td></tr>';
            return [];
        }

        const nInt = Math.round(periods);
        const loopLimit = Math.min(nInt, MAX_TABLE_ROWS);
        const rows = [];
        let saldoInicial = principal;

        if (mode === 'anticipada') {
            for (let k = 1; k <= loopLimit; k++) {
                const saldoConRenta = saldoInicial - payment;
                const interes = Math.max(0, saldoConRenta * rate);
                const amortizacion = payment - interes;
                let saldoFinal = saldoConRenta + interes;
                if (k === nInt || Math.abs(saldoFinal) < 0.05) saldoFinal = 0;

                rows.push(`<tr>
                    <td>${k}</td>
                    <td>${formatCurrency(saldoInicial)}</td>
                    <td>${formatCurrency(payment)}</td>
                    <td>${formatCurrency(saldoConRenta)}</td>
                    <td>${formatCurrency(interes)}</td>
                    <td>${formatCurrency(amortizacion)}</td>
                    <td>${formatCurrency(saldoFinal)}</td>
                </tr>`);
                saldoInicial = saldoFinal;
            }
        } else {
            for (let k = 1; k <= loopLimit; k++) {
                const interes = saldoInicial * rate;
                const amortizacion = payment - interes;
                let saldoFinal = saldoInicial - amortizacion;
                if (k === nInt || Math.abs(saldoFinal) < 0.05) saldoFinal = 0;

                rows.push(`<tr>
                    <td>${k}</td>
                    <td>${formatCurrency(saldoInicial)}</td>
                    <td>${formatCurrency(interes)}</td>
                    <td>${formatCurrency(payment)}</td>
                    <td>${formatCurrency(amortizacion)}</td>
                    <td>${formatCurrency(saldoFinal)}</td>
                </tr>`);
                saldoInicial = saldoFinal;
            }
        }

        if (nInt > MAX_TABLE_ROWS) {
            const limitNotice = tableLimitNoticeRow(mode === 'anticipada' ? 7 : 6, nInt);
            if (limitNotice) rows.push(limitNotice);
        }

        tableBody.innerHTML = rows.join('');
        return rows;
    }

    function buildFundSchedule(options) {
        const {
            futureValue = 0,
            payment = 0,
            rate = 0,
            periods = 0,
            mode = 'vencida',
            tableBodyId = 'capitalization-table-body'
        } = options || {};

        const tableBody = document.getElementById(tableBodyId);
        if (!tableBody) return [];

        if (payment <= 0 || periods <= 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">Ingrese datos válidos para generar la tabla</td></tr>';
            return [];
        }

        const nInt = Math.round(periods);
        const loopLimit = Math.min(nInt, MAX_TABLE_ROWS);
        const rows = [];
        let saldoInicial = 0;

        for (let k = 1; k <= loopLimit; k++) {
            let interes = 0;
            let saldoFinal = 0;
            if (mode === 'anticipada') {
                const saldoConRenta = saldoInicial + payment;
                interes = saldoConRenta * rate;
                saldoFinal = saldoConRenta + interes;
                if (k === nInt && futureValue > 0 && Math.abs(saldoFinal - futureValue) < 1) saldoFinal = futureValue;
                rows.push(`<tr>
                    <td>${k}</td>
                    <td>${formatCurrency(saldoInicial)}</td>
                    <td>${formatCurrency(payment)}</td>
                    <td>${formatCurrency(saldoConRenta)}</td>
                    <td>${formatCurrency(interes)}</td>
                    <td>${formatCurrency(payment + interes)}</td>
                    <td>${formatCurrency(saldoFinal)}</td>
                </tr>`);
            } else {
                interes = saldoInicial * rate;
                saldoFinal = saldoInicial + interes + payment;
                if (k === nInt && futureValue > 0 && Math.abs(saldoFinal - futureValue) < 1) saldoFinal = futureValue;
                rows.push(`<tr>
                    <td>${k}</td>
                    <td>${formatCurrency(saldoInicial)}</td>
                    <td>${formatCurrency(interes)}</td>
                    <td>${formatCurrency(payment)}</td>
                    <td>${formatCurrency(interes + payment)}</td>
                    <td>${formatCurrency(saldoFinal)}</td>
                </tr>`);
            }
            saldoInicial = saldoFinal;
        }

        if (nInt > MAX_TABLE_ROWS) {
            const limitNotice = tableLimitNoticeRow(mode === 'anticipada' ? 7 : 6, nInt);
            if (limitNotice) rows.push(limitNotice);
        }

        tableBody.innerHTML = rows.join('');
        return rows;
    }

    function attachCopyResultButton() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection || calcSection.querySelector('.btn-copiar-resultado')) return;

        const outputEl = calcSection.querySelector('.output-final') || document.getElementById('sustitucion_linea2');
        if (!outputEl) return;
        const targetCard = outputEl.closest('.data-card') || outputEl.parentElement;
        if (!targetCard) return;

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'btn btn-sm btn-copiar-resultado mt-2';
        copyBtn.title = 'Copiar resultado al portapapeles';
        copyBtn.innerHTML = '<i class="far fa-copy me-1"></i> Copiar resultado';

        copyBtn.addEventListener('click', async () => {
            const textToCopy = outputEl.textContent.trim();
            if (!textToCopy || textToCopy === '-' || textToCopy === '¿?') return;
            try {
                await navigator.clipboard.writeText(textToCopy);
                copyBtn.innerHTML = '<i class="fas fa-check text-success me-1"></i> ¡Copiado!';
                setTimeout(() => {
                    copyBtn.innerHTML = '<i class="far fa-copy me-1"></i> Copiar resultado';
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
                    copyBtn.innerHTML = '<i class="far fa-copy me-1"></i> Copiar resultado';
                }, 2000);
            }
        });

        targetCard.appendChild(copyBtn);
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
        const tableEls = document.querySelectorAll('#amortization-table, #capitalization-table, #simulation-table, table.amortization-table');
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
            const isAmort = (table.id || '').includes('amortization') || table.classList.contains('amortization-table');
            const isSim = (table.id || '').includes('simulation');
            const csvName = isSim ? 'tabla_simulacion.csv' : (isAmort ? 'tabla_amortizacion.csv' : 'tabla_fondo_ahorro.csv');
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

        const isFund = (table.id || '').includes('capitalization') || (tbody.id || '').includes('capitalization');
        const headerCells = Array.from(table.querySelectorAll('thead th')).map((th) => (th.textContent || '').toLowerCase());
        let interestIdx = headerCells.findIndex((h) => h.includes('inter'));
        if (interestIdx < 0) interestIdx = 2;

        const labels = [];
        const balanceData = [];
        const interestData = [];

        tbody.querySelectorAll('tr:not(.table-note-row)').forEach((tr) => {
            const tds = tr.querySelectorAll('td');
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

        if (!chartCard) {
            chartCard = document.createElement('div');
            chartCard.className = 'calc-chart-card mt-4';
            chartCard.setAttribute('data-for-table', table.id || 'sched');
            chartCard.innerHTML =
                '<div class="calc-chart-header">' +
                '  <i class="fas fa-chart-area me-2"></i>' +
                '  <span>' + (isFund ? 'Evolución del Fondo de Ahorro' : 'Evolución del Saldo Insoluto e Intereses') + '</span>' +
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
                        label: isFund ? 'Saldo Acumulado' : 'Saldo Insoluto',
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
    }

    function attachScheduleCharts() {
        const bodies = document.querySelectorAll('#amortization-table-body, #capitalization-table-body');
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
    }

    function wrapResponsiveCalculatorTables() {
        document.querySelectorAll('.calc-shell table.data-table, .calc-shell table.perpetuity-table, .main-container table.data-table').forEach((tbl) => {
            if (tbl.closest('.calc-table-scroll, .calc-data-table-wrap, .table-responsive, #amortization-table-container, #fund-table-container, #table-container, #simulation-container, #simulation-table-container')) {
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
        const H = 196;
        const axisY = 104;
        const xStart = 70;
        const xEnd = 562;

        const fmtTickN = (val) => {
            if (!Number.isFinite(val) || val <= 0) return 'n';
            const rounded = Math.round(val);
            return Math.abs(val - rounded) < 1e-4 ? String(rounded) : val.toFixed(2);
        };
        const fmtTickNMinus1 = (val) => {
            if (!Number.isFinite(val) || val <= 1) return 'n-1';
            const prev = val - 1;
            const rounded = Math.round(prev);
            return Math.abs(prev - rounded) < 1e-4 ? String(rounded) : prev.toFixed(2);
        };

        // Determine ticks on axis
        const hasExactSmallN = !isPerpetuity && Number.isFinite(nVal) && nVal >= 1 && nVal <= 5 && Math.abs(nVal - Math.round(nVal)) < 1e-4;
        let ticks = [];
        let ellipsisX = null;

        if (isPerpetuity) {
            const xs = [xStart, xStart + 100, xStart + 200, xStart + 300, xEnd];
            ticks = [
                { x: xs[0], label: '0', role: 'zero' },
                { x: xs[1], label: '1', role: 'mid' },
                { x: xs[2], label: '2', role: 'mid' },
                { x: xs[3], label: '3', role: 'mid' },
                { x: xs[4], label: '∞', role: 'last' },
            ];
            ellipsisX = (xs[3] + xs[4]) / 2;
        } else if (hasExactSmallN) {
            const count = Math.round(nVal);
            for (let k = 0; k <= count; k++) {
                const x = xStart + ((xEnd - xStart) * k) / count;
                ticks.push({
                    x,
                    label: String(k),
                    role: k === 0 ? 'zero' : (k === count ? 'last' : (k === count - 1 ? 'prev' : 'mid')),
                });
            }
        } else if (isSingle) {
            const nLbl = (hasCalc || (Number.isFinite(nVal) && nVal > 0)) ? fmtTickN(nVal) : 'n';
            ticks = [
                { x: xStart, label: '0', role: 'zero' },
                { x: xStart + 115, label: '1', role: 'mid' },
                { x: xStart + 230, label: '2', role: 'mid' },
                { x: xEnd, label: nLbl, role: 'last' },
            ];
            ellipsisX = (xStart + 230 + xEnd) / 2;
        } else {
            const nLbl = (hasCalc || (Number.isFinite(nVal) && nVal > 0)) ? fmtTickN(nVal) : 'n';
            const prevLbl = (hasCalc || (Number.isFinite(nVal) && nVal > 1)) ? fmtTickNMinus1(nVal) : 'n-1';
            const xs = [xStart, xStart + 86, xStart + 172, xEnd - 96, xEnd];
            ticks = [
                { x: xs[0], label: '0', role: 'zero' },
                { x: xs[1], label: '1', role: 'mid' },
                { x: xs[2], label: '2', role: 'mid' },
                { x: xs[3], label: prevLbl, role: 'prev' },
                { x: xs[4], label: nLbl, role: 'last' },
            ];
            ellipsisX = (xs[2] + xs[3]) / 2;
        }

        const parts = [];
        parts.push(`<svg class="mafi-timeline-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama de tiempo del cálculo financiero">`);
        parts.push(`<defs>
            <marker id="tl-arr-axis" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" class="tl-axis-head" />
            </marker>
            <marker id="tl-arr-in" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" class="tl-in-head" />
            </marker>
            <marker id="tl-arr-out" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" class="tl-out-head" />
            </marker>
            <marker id="tl-arr-target" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" class="tl-target-head" />
            </marker>
        </defs>`);

        // Main time axis
        parts.push(`<line x1="${xStart - 22}" y1="${axisY}" x2="${xEnd + 28}" y2="${axisY}" class="tl-axis" marker-end="url(#tl-arr-axis)" />`);
        parts.push(`<text x="${xEnd + 34}" y="${axisY + 4}" class="tl-axis-unit">t</text>`);

        // Ellipsis dots on axis
        if (ellipsisX !== null) {
            parts.push(`<rect x="${ellipsisX - 20}" y="${axisY - 8}" width="40" height="16" rx="4" class="tl-ellipsis-bg" />`);
            parts.push(`<text x="${ellipsisX}" y="${axisY + 4}" text-anchor="middle" class="tl-ellipsis-txt">• • •</text>`);
        }

        // Tick marks & period labels
        ticks.forEach((tk) => {
            const isTargetN = target === 'n' && tk.role === 'last';
            parts.push(`<line x1="${tk.x}" y1="${axisY - 6}" x2="${tk.x}" y2="${axisY + 6}" class="tl-tick${isTargetN ? ' tl-tick-target' : ''}" />`);
            parts.push(`<circle cx="${tk.x}" cy="${axisY}" r="3.2" class="tl-dot${isTargetN ? ' tl-dot-target' : ''}" />`);
            // Place period number slightly offset so it never collides with vertical arrows
            const labelY = axisY + 19;
            if (isTargetN) {
                const pillW = Math.max(32, tk.label.length * 8 + 14);
                parts.push(`<rect x="${tk.x - pillW / 2}" y="${axisY + 8}" width="${pillW}" height="18" rx="9" class="tl-pill-target" />`);
                parts.push(`<text x="${tk.x}" y="${axisY + 20.5}" text-anchor="middle" class="tl-pill-target-txt">${escapeSvgText(tk.label)}</text>`);
            } else {
                parts.push(`<text x="${tk.x}" y="${labelY}" text-anchor="middle" class="tl-tick-lbl">${escapeSvgText(tk.label)}</text>`);
            }
        });

        // Helper for labeled pill above/below an arrow
        const drawPill = (cx, cy, text, cls, titleText) => {
            const w = Math.min(235, Math.max(58, text.length * 7.2 + 22));
            const h = 23;
            const safeX = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, cx));
            const titleTag = titleText ? `<title>${escapeSvgText(titleText)}</title>` : '';
            parts.push(`<g class="tl-pill-group">${titleTag}
                <rect x="${safeX - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="11.5" class="${cls}" />
                <text x="${safeX}" y="${cy + 4}" text-anchor="middle" class="${cls}-txt">${escapeSvgText(text)}</text>
            </g>`);
        };

        const zeroTick = ticks[0];
        const lastTick = ticks[ticks.length - 1];

        if (isSingle) {
            const pIsTarget = target === 'P';
            const fIsTarget = target === 'F' || target === 'M';
            const rIsTarget = target === 'i' || target === 'd';

            const pText = Number.isFinite(P) ? `P = ${formatTimelineMoney(P)}` : (pIsTarget ? 'P = ¿?' : 'P');
            const pTitle = Number.isFinite(P) ? `Capital / Valor Presente: ${formatCurrency(P)}` : 'Capital (P)';

            const fSym = isDiscount ? 'M' : 'F';
            const fText = Number.isFinite(F) ? `${fSym} = ${formatTimelineMoney(F)}` : (fIsTarget ? `${fSym} = ¿?` : fSym);
            const fTitle = Number.isFinite(F) ? `Monto / Valor Futuro: ${formatCurrency(F)}` : `Monto (${fSym})`;

            // Arrow at t = 0 (downward capital / valor líquido)
            parts.push(`<line x1="${zeroTick.x}" y1="${axisY + 25}" x2="${zeroTick.x}" y2="${axisY + 60}" class="${pIsTarget ? 'tl-vec-target' : 'tl-vec-out'}" marker-end="url(#${pIsTarget ? 'tl-arr-target' : 'tl-arr-out'})" />`);
            drawPill(zeroTick.x + 28, axisY + 76, pText, pIsTarget ? 'tl-pill-target' : 'tl-pill-out', pTitle);

            // Arrow at t = n (upward future value / nominal)
            parts.push(`<line x1="${lastTick.x}" y1="${axisY - 8}" x2="${lastTick.x}" y2="${axisY - 58}" class="${fIsTarget ? 'tl-vec-target' : 'tl-vec-in'}" marker-end="url(#${fIsTarget ? 'tl-arr-target' : 'tl-arr-in'})" />`);
            drawPill(lastTick.x - 26, axisY - 75, fText, fIsTarget ? 'tl-pill-target' : 'tl-pill-in', fTitle);

            // Curved evolution / discount arc across top
            const midX = (zeroTick.x + lastTick.x) / 2;
            const arcPath = isDiscount
                ? `M ${lastTick.x - 16} ${axisY - 22} Q ${midX} ${axisY - 76} ${zeroTick.x + 12} ${axisY - 22}`
                : `M ${zeroTick.x + 12} ${axisY - 22} Q ${midX} ${axisY - 76} ${lastTick.x - 16} ${axisY - 22}`;
            parts.push(`<path d="${arcPath}" fill="none" class="${rIsTarget ? 'tl-arc-target' : 'tl-arc'}" marker-end="url(#${rIsTarget ? 'tl-arr-target' : 'tl-arr-in'})" />`);

            const rateSym = isDiscount ? 'd' : (moduleKey === 'interes_simple' ? 'iₛ' : 'i');
            let ratePillText = rateLabel
                ? `${rateSym} = ${rateLabel}${ratePeriod ? ' ' + ratePeriod : ''}`
                : (rIsTarget ? `${rateSym} = ¿?` : (isDiscount ? 'Descuento (d)' : `Tasa (${rateSym})`));
            if (isDiscount && Number.isFinite(D) && D > 0 && !rIsTarget) {
                ratePillText = `${rateSym} = ${rateLabel || '?'}  ·  D = ${formatTimelineMoney(D)}`;
            }
            drawPill(midX, axisY - 64, ratePillText, rIsTarget ? 'tl-pill-target' : 'tl-pill-rate', ratePillText);
        } else {
            // Annuities: Amortizacion (P at t=0) or Fondo (F at t=n)
            const rSym = isAnticipada ? 'Rₐ' : 'Rᵥ';
            const pIsTarget = target === 'P';
            const fIsTarget = target === 'F';
            const rIsTarget = target === 'Ra' || target === 'Rv';
            const iIsTarget = target === 'i';

            // 1. Lump sum arrow (P at t=0 for Amortizacion; F at t=n for Fondo)
            if (isAmort) {
                const pText = Number.isFinite(P) ? `P = ${formatTimelineMoney(P)}` : (pIsTarget ? 'P = ¿?' : 'P');
                const pTitle = Number.isFinite(P) ? `Valor Presente / Préstamo: ${formatCurrency(P)}` : 'Valor Presente (P)';
                parts.push(`<line x1="${zeroTick.x}" y1="${axisY - 8}" x2="${zeroTick.x}" y2="${axisY - 58}" class="${pIsTarget ? 'tl-vec-target' : 'tl-vec-in'}" marker-end="url(#${pIsTarget ? 'tl-arr-target' : 'tl-arr-in'})" />`);
                drawPill(zeroTick.x + 34, axisY - 76, pText, pIsTarget ? 'tl-pill-target' : 'tl-pill-in', pTitle);
            } else if (isFund) {
                const fText = Number.isFinite(F) ? `F = ${formatTimelineMoney(F)}` : (fIsTarget ? 'F = ¿?' : 'F');
                const fTitle = Number.isFinite(F) ? `Valor Futuro del Fondo: ${formatCurrency(F)}` : 'Valor Futuro (F)';
                parts.push(`<line x1="${lastTick.x}" y1="${axisY - 8}" x2="${lastTick.x}" y2="${axisY - 58}" class="${fIsTarget ? 'tl-vec-target' : 'tl-vec-in'}" marker-end="url(#${fIsTarget ? 'tl-arr-target' : 'tl-arr-in'})" />`);
                drawPill(lastTick.x - 32, axisY - 76, fText, fIsTarget ? 'tl-pill-target' : 'tl-pill-in', fTitle);
            }

            // Rate pill in upper open area
            const rateX = isAmort ? 372 : 268;
            const ratePillText = rateLabel
                ? `i = ${rateLabel}${ratePeriod ? ' ' + ratePeriod : ''}`
                : (iIsTarget ? 'i = ¿?' : 'Tasa periódica (i)');
            drawPill(rateX, 34, ratePillText, iIsTarget ? 'tl-pill-target' : 'tl-pill-rate', ratePillText);

            // 2. Periodic rent arrows (R_a at 0..n-1; R_v at 1..n)
            const paymentTicks = ticks.filter((tk) => {
                if (isAnticipada) return tk.role !== 'last';
                return tk.role !== 'zero';
            });

            paymentTicks.forEach((tk) => {
                parts.push(`<line x1="${tk.x}" y1="${axisY + 25}" x2="${tk.x}" y2="${axisY + 54}" class="${rIsTarget ? 'tl-vec-target' : 'tl-vec-out'}" marker-end="url(#${rIsTarget ? 'tl-arr-target' : 'tl-arr-out'})" />`);
                parts.push(`<text x="${tk.x + 12}" y="${axisY + 44}" class="${rIsTarget ? 'tl-rent-lbl-target' : 'tl-rent-lbl'}">${rSym}</text>`);
            });

            // Clean bracket under payment arrows with exact rent value
            if (paymentTicks.length >= 1) {
                const bx1 = paymentTicks[0].x;
                const bx2 = paymentTicks[paymentTicks.length - 1].x;
                const bMid = (bx1 + bx2) / 2;
                if (bx2 > bx1) {
                    parts.push(`<path d="M ${bx1} ${axisY + 60} L ${bx1} ${axisY + 66} L ${bx2} ${axisY + 66} L ${bx2} ${axisY + 60}" fill="none" class="${rIsTarget ? 'tl-bracket-target' : 'tl-bracket'}" />`);
                }
                const rentText = Number.isFinite(R)
                    ? `${rSym} = ${formatTimelineMoney(R)}${ratePeriod ? ' (' + ratePeriod + ')' : ''}`
                    : (rIsTarget ? `${rSym} = ¿?` : (isAnticipada ? `Pagos al inicio (${rSym}: 0 a n-1)` : `Pagos al final (${rSym}: 1 a n)`));
                const rentTitle = Number.isFinite(R) ? `Renta periódica: ${formatCurrency(R)}` : rentText;
                drawPill(bMid, axisY + 80, rentText, rIsTarget ? 'tl-pill-target' : 'tl-pill-out', rentTitle);
            }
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
            const nChip = state.isPerpetuity
                ? 'Plazo: <strong>∞ (Perpetuidad)</strong>'
                : (Number.isFinite(state.nVal) && state.nVal > 0
                    ? `Plazo: <strong>${escapeSvgText(formatPeriodResult(state.nVal))}${state.nUnit ? ' ' + escapeSvgText(state.nUnit) : ''}</strong>`
                    : 'Plazo: <strong>n periodos</strong>');
            const legendFlow = (meta.moduleKey === 'amort_ra' || meta.moduleKey === 'fondo_ra')
                ? '<span class="tl-legend-dot tl-dot-in"></span>Monto/Capital &nbsp; <span class="tl-legend-dot tl-dot-out"></span>Renta al inicio (0 a n-1)'
                : (meta.moduleKey === 'amort_rv' || meta.moduleKey === 'fondo_rv')
                    ? '<span class="tl-legend-dot tl-dot-in"></span>Monto/Capital &nbsp; <span class="tl-legend-dot tl-dot-out"></span>Renta al final (1 a n)'
                    : '<span class="tl-legend-dot tl-dot-in"></span>Valor Final &nbsp; <span class="tl-legend-dot tl-dot-out"></span>Capital';
            metaWrap.innerHTML = `<span class="tl-meta-item">${nChip}</span><span class="tl-meta-legend">${legendFlow} &nbsp; <span class="tl-legend-dot tl-dot-target"></span>Incógnita</span>`;
        }
    }

    function attachTimeDiagram() {
        const calcSection = document.getElementById('calculator-section');
        if (!calcSection || document.getElementById('mafi-timeline-card')) return;

        // Locate the Fórmula / Fórmulas / Fórmula Base card in #calculator-section
        const cards = calcSection.querySelectorAll('.data-card');
        let formulaCard = null;
        for (const c of cards) {
            const title = (c.querySelector('.card-title')?.textContent || '').trim().toLowerCase();
            if (title.startsWith('fórmula') || title.startsWith('formula')) {
                formulaCard = c;
                break;
            }
        }
        if (!formulaCard) return;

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

        formulaCard.insertAdjacentElement('beforebegin', timelineCard);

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

    function initCommonCalculators() {
        applyThousandFormatting();
        document.querySelectorAll('#i-input, #d-input, [data-rate-input="true"]').forEach((el) => {
            attachRateHelper(el);
        });
        wrapResponsiveCalculatorTables();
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
    global.limpiarFormulario = limpiarFormulario;

    global.MAFICalc = {
        parseRate,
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
        renderTimeline,
        renderPeriodDiagram,
        showSection,
        limpiarFormulario,
        buildAmortizationSchedule,
        buildFundSchedule,
        exportTableToCSV,
        PERIODICITY_SINGULAR,
        PERIODICITY_PLURAL,
        PERIODICITY_UNITS,
        PERIODICITY_UNIT_SINGULAR,
        periodLabel,
        periodUnitText
    };
})(window);
