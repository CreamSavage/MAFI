<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'      => 'Fundamentos - MAFI',
    'heading'    => 'Fundamentos',
    'subtitle'   => 'Base conceptual, notación financiera, tasas y acceso directo a Progresiones',
    'buttons'    => [
        [
            'href'   => '../Teoria/teoria-fundamentos.php',
            'label'  => 'Teoría de Fundamentos',
            'symbol' => '01',
            'desc'   => 'Valor del dinero en el tiempo, redondeo, tasas y uso de memoria.',
            'icon'   => 'fas fa-book-open',
        ],
        [
            'href'   => 'progresiones.php',
            'label'  => 'Progresiones',
            'symbol' => '02',
            'desc'   => 'Sucesiones aritméticas y geométricas: teoría, ejemplos y ejercicios.',
            'icon'   => 'fas fa-arrow-up-right-dots',
            'class'  => 'is-gold',
        ],
    ],
    'returnHref' => '../temas.php',
]);
