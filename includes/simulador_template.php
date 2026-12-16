<?php
require_once __DIR__ . '/layout.php';

if (!function_exists('render_simulador_hub')) {
    /**
     * Renderiza el hub profesional de calculadoras para cada Simulador.
     * Mantiene orden, símbolos, etiquetas e iconos 100% sincronizados con el
     * selector rápido interno de cada calculadora (MODULE_CALCULATOR_SWITCHER).
     */
    function render_simulador_hub(array $config): void
    {
        $pageTitle   = (string) ($config['title'] ?? 'Simulador - Sistema MAFI');
        $eyebrow     = (string) ($config['eyebrow'] ?? 'Simulador interactivo · UNAM FES Cuautitlán');
        $heading     = (string) ($config['heading'] ?? 'Simulador Financiero');
        $subtitle    = (string) ($config['subtitle'] ?? 'Selecciona la variable que deseas calcular.');
        $buttons     = $config['buttons'] ?? [];
        $studyLinks  = $config['studyLinks'] ?? [];
        $returnHref  = (string) ($config['returnHref'] ?? '../temas.php');
        $returnLabel = (string) ($config['returnLabel'] ?? 'Regresar al tema');

        mafi_page_start($pageTitle);
        ?>
<div class="module-shell sim-hub-shell">
    <section class="module-panel sim-hub-panel" aria-labelledby="sim-hub-title">
        <header class="module-header-banner sim-hub-banner">
            <span class="sim-hub-eyebrow">
                <i class="fas fa-calculator" aria-hidden="true"></i>
                <?php echo e($eyebrow); ?>
            </span>
            <h1 id="sim-hub-title"><?php echo e($heading); ?></h1>
            <?php if ($subtitle !== ''): ?>
                <p><?php echo e($subtitle); ?></p>
            <?php endif; ?>
        </header>

        <main>
            <div class="sim-hub-section-label">
                <i class="fas fa-sliders" aria-hidden="true"></i>
                <span>¿Qué variable deseas calcular?</span>
            </div>

            <div class="sim-card-grid">
                <?php foreach ($buttons as $btn): ?>
                    <?php
                    $href   = (string) ($btn['href'] ?? '#');
                    $label  = (string) ($btn['label'] ?? '');
                    $symbol = trim((string) ($btn['symbol'] ?? ''));
                    $desc   = trim((string) ($btn['desc'] ?? ''));
                    $icon   = trim((string) ($btn['icon'] ?? 'fas fa-calculator'));
                    ?>
                    <a href="<?php echo e($href); ?>" class="sim-calc-card">
                        <span class="sim-calc-icon" aria-hidden="true">
                            <i class="<?php echo e($icon); ?>"></i>
                        </span>
                        <span class="sim-calc-body">
                            <span class="sim-calc-title-row">
                                <span class="sim-calc-title"><?php echo e($label); ?></span>
                                <?php if ($symbol !== ''): ?>
                                    <span class="sim-calc-symbol"><?php echo e($symbol); ?></span>
                                <?php endif; ?>
                            </span>
                            <?php if ($desc !== ''): ?>
                                <span class="sim-calc-desc"><?php echo e($desc); ?></span>
                            <?php endif; ?>
                        </span>
                        <span class="sim-calc-arrow" aria-hidden="true">
                            <i class="fas fa-chevron-right"></i>
                        </span>
                    </a>
                <?php endforeach; ?>
            </div>

            <footer class="sim-hub-footer">
                <a href="<?php echo e($returnHref); ?>" class="sim-return-btn">
                    <i class="fas fa-arrow-left" aria-hidden="true"></i>
                    <span><?php echo e($returnLabel); ?></span>
                </a>

                <?php if (!empty($studyLinks)): ?>
                    <nav class="sim-study-links" aria-label="Recursos del tema">
                        <?php foreach ($studyLinks as $link): ?>
                            <a href="<?php echo e((string) $link['href']); ?>" class="sim-study-pill">
                                <i class="<?php echo e((string) ($link['icon'] ?? 'fas fa-book-open')); ?>" aria-hidden="true"></i>
                                <span><?php echo e((string) $link['label']); ?></span>
                            </a>
                        <?php endforeach; ?>
                    </nav>
                <?php endif; ?>
            </footer>
        </main>
    </section>
</div>
<?php
        mafi_page_end();
    }
}
