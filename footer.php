<?php
require_once __DIR__ . '/includes/bootstrap.php';
?>
<footer class="site-footer">
    <div class="footer-minimal-inner">
        <div class="footer-minimal-top">
            <div class="footer-minimal-brand">
                <img src="<?php echo e(app_path('img/logo_fes_blanco.png?v=' . (defined('MAFI_ASSET_VERSION') ? MAFI_ASSET_VERSION : '20261216m'))); ?>" alt="UNAM FES Cuautitlán" class="footer-minimal-logo">
                <div class="footer-minimal-titles">
                    <span class="footer-minimal-title">Universidad Nacional Autónoma de México</span>
                    <span class="footer-minimal-sub">Facultad de Estudios Superiores Cuautitlán · Sistema MAFI</span>
                </div>
            </div>

            <nav class="footer-minimal-links" aria-label="Enlaces del pie de página">
                <a href="mailto:sistemamafi@gmail.com">sistemamafi@gmail.com</a>
                <a href="<?php echo e(app_path('Login/aviso_privacidad.php')); ?>">Aviso de Privacidad y Términos</a>
                <a href="<?php echo e(app_path('creditos.php')); ?>">Créditos</a>
            </nav>
        </div>

        <div class="footer-minimal-credits">
            <div class="footer-credit-col footer-credit-dev">
                <span class="footer-credit-label">Desarrollo · Synthex</span>
                <p>Canales Salvador Hernan · Cardoso Olguin Laura Andrea · Hernandez Escalona Sergio Ituriel · Lucio Prado Patricio · Montes Lara Eduardo · Murillo Campos Oscar Ulises · Pérez Ahumada Jesús Fernando · Villeda Luna Diana</p>
            </div>
            <div class="footer-credit-col">
                <span class="footer-credit-label">Equipo asesor</span>
                <p>Dr. Hugo Sánchez Nava · Dr. Leonel Gualberto López Salazar · Dr. José Juan Contreras Espinosa · Dr. Valentín Roldán Vázquez</p>
            </div>
            <div class="footer-credit-col">
                <span class="footer-credit-label">Equipo técnico</span>
                <p>Mtro. Gonzalo Iván Hernández Vazquez · Mtro. Iván Nuñez Consuelos · Ing. José Juan Rico Castro</p>
            </div>
        </div>

        <div class="footer-minimal-bottom">
            <span>Sistema MAFI © <?php echo date('Y'); ?>. Todos los derechos reservados.</span>
        </div>
    </div>
</footer>
