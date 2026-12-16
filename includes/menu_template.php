<?php
require_once __DIR__ . '/layout.php';

if (!function_exists('render_module_hub')) {
    /**
     * Renderiza el menú profesional de cada tema con el mismo sistema visual
     * que los Simuladores (tarjetas 2×2 simétricas, modo claro/oscuro y ruta de estudio).
     */
    function render_module_hub(array $config): void
    {
        $pageTitle   = (string) ($config['title'] ?? 'Sistema MAFI');
        $eyebrow     = (string) ($config['eyebrow'] ?? 'Módulo temático · UNAM FES Cuautitlán');
        $heading     = (string) ($config['heading'] ?? '');
        $subtitle    = (string) ($config['subtitle'] ?? '');
        $sectionLbl  = (string) ($config['sectionLabel'] ?? 'Selecciona una sección del tema');
        $buttons     = $config['buttons'] ?? [];
        $returnHref  = (string) ($config['returnHref'] ?? '../temas.php');
        $returnLabel = (string) ($config['returnLabel'] ?? 'Regresar a Temas');

        $btnCount  = count($buttons);
        $gridClass = 'sim-card-grid';
        if (!empty($config['singleColumn']) || $btnCount === 1) {
            $gridClass .= ' is-cols-1';
        } elseif ($btnCount === 3) {
            $gridClass .= ' is-cols-3';
        }

        // Ruta sugerida a partir de las etiquetas disponibles
        $routeSteps = [];
        foreach ($buttons as $b) {
            if (!empty($b['label'])) {
                $routeSteps[] = (string) $b['label'];
            }
        }
        $routeHint = count($routeSteps) > 1 ? implode(' → ', $routeSteps) : '';

        mafi_page_start($pageTitle);
        ?>
<div class="module-shell sim-hub-shell">
    <section class="module-panel sim-hub-panel" aria-labelledby="module-hub-title">
        <header class="module-header-banner sim-hub-banner">
            <span class="sim-hub-eyebrow">
                <i class="fas fa-graduation-cap" aria-hidden="true"></i>
                <?php echo e($eyebrow); ?>
            </span>
            <h1 id="module-hub-title"><?php echo e($heading); ?></h1>
            <?php if ($subtitle !== ''): ?>
                <p><?php echo e($subtitle); ?></p>
            <?php endif; ?>
        </header>

        <main>
            <div class="sim-hub-section-label">
                <i class="fas fa-compass" aria-hidden="true"></i>
                <span><?php echo e($sectionLbl); ?></span>
            </div>

            <div class="<?php echo e($gridClass); ?>">
                <?php foreach ($buttons as $index => $btn): ?>
                    <?php
                    $href     = (string) ($btn['href'] ?? '#');
                    $label    = (string) ($btn['label'] ?? '');
                    $extraCls = trim((string) ($btn['class'] ?? ''));
                    $cardCls  = 'sim-calc-card' . ($extraCls !== '' ? ' ' . $extraCls : '');
                    $icon     = trim((string) ($btn['icon'] ?? 'fas fa-book-open'));
                    $symbol   = trim((string) ($btn['symbol'] ?? sprintf('%02d', $index + 1)));
                    $desc     = trim((string) ($btn['desc'] ?? ''));
                    ?>
                    <a href="<?php echo e($href); ?>" class="<?php echo e($cardCls); ?>">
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

                <?php if ($routeHint !== ''): ?>
                    <div class="sim-route-hint" aria-label="Ruta sugerida de estudio">
                        <i class="fas fa-route" aria-hidden="true"></i>
                        <span>Ruta sugerida: <strong><?php echo e($routeHint); ?></strong></span>
                    </div>
                <?php endif; ?>
            </footer>
        </main>
    </section>
</div>
<?php
        mafi_page_end();
    }
}

if (!function_exists('render_module_menu')) {
    function render_module_menu(array $config): void
    {
        render_module_hub($config);
    }
}
