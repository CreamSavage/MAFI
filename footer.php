<?php
require_once __DIR__ . '/includes/bootstrap.php';
?>
<footer class="site-footer">
    <div class="footer-minimal-inner">
        <div class="footer-minimal-top">
            <div class="footer-minimal-brand">
                <img src="<?php echo e(app_path('img/logo_fes_blanco.png?v=' . (defined('MAFI_ASSET_VERSION') ? MAFI_ASSET_VERSION : '20261216l'))); ?>" alt="UNAM FES Cuautitlán" class="footer-minimal-logo">
                <div class="footer-minimal-titles">
                    <span class="footer-minimal-title">Sistema MAFI</span>
                    <span class="footer-minimal-sub">UNAM · Facultad de Estudios Superiores Cuautitlán</span>
                </div>
            </div>

            <nav class="footer-minimal-links" aria-label="Enlaces del pie de página">
                <a href="mailto:sistemamafi@gmail.com">sistemamafi@gmail.com</a>
                <a href="<?php echo e(app_path('Login/aviso_privacidad.php')); ?>">Aviso de Privacidad</a>
                <a href="<?php echo e(app_path('creditos.php')); ?>">Créditos</a>
            </nav>
        </div>

        <div class="footer-minimal-bottom">
            <span>© <?php echo date('Y'); ?> Sistema MAFI · Todos los derechos reservados.</span>
        </div>
    </div>
</footer>
