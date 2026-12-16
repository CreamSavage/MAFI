<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'        => 'Fundamentos - MAFI',
    'heading'      => 'Fundamentos',
    'subtitle'     => 'Base conceptual, notación financiera y principios esenciales de MAFI',
    'singleColumn' => true,
    'buttons'      => [
        [
            'href'   => '../Teoria/teoria-fundamentos.php',
            'label'  => 'Teoría',
            'symbol' => '01',
            'desc'   => 'Valor del dinero en el tiempo, redondeo, tasas y uso de memoria.',
            'icon'   => 'fas fa-book-open',
        ],
    ],
    'returnHref'   => '../temas.php',
]);
