<?php
require_once '../Login/auth.php';
require_once '../includes/layout.php';
require_once '../includes/calc_helpers.php';

mafi_page_start('Interés Simple - Plazo (n)', [
    'mathjax' => true,
    'calcJs' => true,
]);
?>
    <div class="main-container calc-shell">
        <div id="calculator-section">
            <div class="header-box">
                <h1>INTERÉS SIMPLE</h1>
                <p>PLAZO (n)</p>
            </div>
            <div class="main-grid">
                <div>
                    <div class="data-card">
                        <h3 class="card-title">Datos de Entrada</h3>
                        <table class="data-table">
                            <tbody>
                                <tr><td>Monto (F) =</td><td colspan="3"><input type="text" inputmode="decimal" data-format-number="true" id="m-input" placeholder="Valor Futuro"></td></tr>
                                <tr><td>Capital (P) =</td><td colspan="3"><input type="text" inputmode="decimal" data-format-number="true" id="c-input" placeholder="Valor Presente"></td></tr>
                                <tr>
                                    <td>Tasa (iₛ) =</td>
                                    <td><input type="text" id="i-input" placeholder="Ej: 5%, 0.05 o 5/12" inputmode="decimal"></td>
                                    <td class="unit-cell">%/dec</td>
                                    <td>
                                        <select id="periodicity-i">
                                            <?php generar_opciones($opciones_periodicidad); ?>
                                        </select>
                                    </td>
                                </tr>
                                <tr>
                                    <td>Plazo (n) =</td>
                                    <td class="result-field" colspan="2" id="n-result">¿?</td>
                                    <td>
                                        <select id="periodicity-n">
                                            <?php generar_opciones($opciones_periodicidad_plural); ?>
                                        </select>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                        <div class="calc-action-top">
                            <button id="btn-calculate" class="btn btn-calcular">CALCULAR</button>
                        </div>
                    </div>
                     <div class="data-card">
                        <h3 class="card-title">Conversiones</h3>
                         <table class="data-table">
                             <tbody>
                                 <tr>
                                     <td>Tasa (iₛ) convertida =</td>
                                     <td id="i-converted">-</td>
                                     <td id="i-period-text">-</td>
                                 </tr>
                                 <tr>
                                     <td>Plazo equivalente (n) =</td>
                                     <td id="n-converted">-</td>
                                     <td id="n-period-text">-</td>
                                 </tr>
                             </tbody>
                         </table>
                    </div>
                </div>
                <div>
                    <div class="data-card">
                        <h3 class="card-title">Fórmula</h3>
                        <p class="formula-content formula-main">\[ n = \frac{\frac{F}{P} - 1}{i_s} \]</p>
                    </div>
                    <div class="data-card">
                        <h3 class="card-title">Sustitución y Resultado</h3>
                        <p class="substitution-text" id="sustitucion_linea1">-</p>
                        <h2 id="sustitucion_linea2" class="output-final">-</h2>
                    </div>
                    
                    <div class="button-grid">
                        <button class="btn btn-limpiar" onclick="limpiarFormulario()">LIMPIAR</button>
                        <button class="btn btn-navegacion" onclick="showSection('conversions-section')">VER EXPLICACIÓN</button>
                        <button class="btn btn-navegacion" onclick="showSection('simulation-section')">CUADRO SIMULACIÓN</button>
                    </div>
                    <div class="button-grid button-grid-single">
                        <a href="../Simuladores/simulador_is.php" class="btn btn-secondary">REGRESAR</a>
                    </div>
                </div>
            </div>
        </div>

        <div id="conversions-section">
            <div class="header-box">
                <h1>EXPLICACIÓN DE CÁLCULOS</h1>
            </div>
            <div class="data-card">
                <h3 class="card-title">1. Conversión de Tasa</h3>
                <p class="formula-content">\[ i_e = i\left(\frac{p}{m}\right) \]</p>
                <p class="substitution-text" id="rate-substitution-c">-</p>
            </div>
            <div class="data-card">
                <h3 class="card-title">2. Desglose de Fórmula</h3>
                <ul class="procedure-list">
                    <li id="breakdown-step1">Paso 1: -</li>
                    <li id="breakdown-step2">Paso 2: -</li>
                    <li id="breakdown-step3">Paso 3: -</li>
                </ul>
            </div>
            <div class="button-grid button-grid-single">
                <a href="#" class="btn btn-navegacion" onclick="showSection('calculator-section'); return false;">REGRESAR AL CÁLCULO</a>
            </div>
        </div>

<div id="simulation-section">
            <div class="header-box">
                <h1>CUADRO DE SIMULACIÓN</h1>
            </div>
            <div id="rate-info" class="rate-info-box">
                <strong>Tasa i = </strong> <span id="display-rate">-</span> % <span id="display-rate-period">-</span>
            </div>
            <div id="simulation-container" class="calc-table-scroll">
                <table class="data-table" id="simulation-table">
                    <thead>
                        <tr>
                            <th>Saldo Inicial</th>
                            <th>Interés</th>
                            <th>Saldo Final</th>
                        </tr>
                    </thead>
                    <tbody id="simulation-body"></tbody>
                </table>
            </div>
            <div class="button-grid button-grid-single">
                 <button class="btn btn-navegacion" onclick="showSection('calculator-section')">REGRESAR AL CÁLCULO</button>
            </div>
        </div>
    </div>
<?php
$inlineJs = <<<'JS'
const formatter = MAFICalc.currencyFormatter;
        const periodicityText = MAFICalc.PERIODICITY_SINGULAR;
        const periodicityTextPlural = MAFICalc.PERIODICITY_UNITS;
        let currentCalculations = {};

        function setupEventListeners() {
            document.getElementById('btn-calculate').addEventListener('click', calculate);
        }

        
        function showSection(sectionId) {
            MAFICalc.showSection(sectionId, {
                'conversions-section': populateConversionsPage,
                'simulation-section': generateSimulationTable
            });
        }

        function calculate() {
            const M = MAFICalc.parseFormattedNumber(document.getElementById('m-input').value) || 0;
            const C = MAFICalc.parseFormattedNumber(document.getElementById('c-input').value) || 0;
            const i_original = MAFICalc.readRateFromInput('i-input') || 0;

            const m_i = parseFloat(document.getElementById('periodicity-i').value);
            const m_n_target = parseFloat(document.getElementById('periodicity-n').value);

            if (!M || !C || !i_original || isNaN(m_i) || isNaN(m_n_target)) {
                limpiarFormulario(true);
                return;
            }

            // 1. Convertir la tasa a la periodicidad del plazo deseado
            const i_conv = i_original * (m_i / m_n_target);
            
            // 2. Calcular n usando la tasa convertida
            let n_final = NaN;
            if (i_conv > 0 && C > 0 && M > C) {
                n_final = ((M / C) - 1) / i_conv;
            }
            
            currentCalculations = { C, M, i_original, n_final, m_i, m_n_target, i_conv };

            const n_display = isNaN(n_final) ? null : MAFICalc.resolvePeriodCount(n_final);
            document.getElementById('n-result').textContent = n_display === null ? "Error" : n_display;
            document.getElementById('i-converted').textContent = (i_conv * 100).toFixed(4) + '%';
            document.getElementById('i-period-text').textContent = periodicityText[m_n_target];
            document.getElementById('n-converted').textContent = isNaN(n_final) ? '-' : MAFICalc.formatPeriodResult(n_final);
            document.getElementById('n-period-text').textContent = periodicityTextPlural[m_n_target] || periodicityText[m_n_target];

            document.getElementById('sustitucion_linea1').textContent = `n = ((${formatter.format(M)} / ${formatter.format(C)}) - 1) / ${i_conv}`;
            document.getElementById('sustitucion_linea2').textContent = n_display === null ? "Error" : `n = ${n_display} ${periodicityTextPlural[m_n_target].toLowerCase()}`;
            populateConversionsPage();
        }

        function generateSimulationTable() {
            const { C, n_final, i_conv, m_n_target } = currentCalculations;
            MAFICalc.renderSimpleSimulationTable({ C, n: n_final, i: i_conv, m: m_n_target, ceilN: true });
        }
        
        function populateConversionsPage(){
            const { M, C, i_original, m_i, m_n_target, i_conv, n_final } = currentCalculations;
            if(!i_original || !C || !M){
                document.getElementById('rate-substitution-c').textContent = '-';
                document.getElementById('breakdown-step1').textContent = 'Paso 1: -';
                document.getElementById('breakdown-step2').textContent = 'Paso 2: -';
                document.getElementById('breakdown-step3').textContent = 'Paso 3: -';
                return;
            }

            document.getElementById('rate-substitution-c').textContent = `iₑ = ${i_original.toFixed(4)} * (${m_i} / ${m_n_target}) = ${i_conv.toFixed(4)}`;
            
            const step1_result = M / C;
            const step2_result = step1_result - 1;
            const step3_result = (i_conv !== 0) ? step2_result / i_conv : NaN;

            document.getElementById('breakdown-step1').textContent = `F / P = ${formatter.format(M)} / ${formatter.format(C)} = ${step1_result.toFixed(4)}`;
            document.getElementById('breakdown-step2').textContent = `${step1_result.toFixed(4)} - 1 = ${step2_result.toFixed(4)}`;
            document.getElementById('breakdown-step3').textContent = `${step2_result.toFixed(4)} / ${i_conv.toFixed(4)} = ${isNaN(step3_result) ? 'Error' : MAFICalc.resolvePeriodCount(step3_result)}`;
        }

        function limpiarFormulario(partial = false) {
            currentCalculations = {};
            MAFICalc.resetCalculator(partial);
        }

        window.onload = function() {
            setupEventListeners();
            limpiarFormulario();
        };
    
JS;
mafi_page_end(['inlineJs' => $inlineJs]);
?>
