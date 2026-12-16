<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'      => 'Amortización con Renta Anticipada - MAFI',
    'heading'    => 'Amortización con Renta Anticipada',
    'subtitle'   => 'Valor presente, pagos al inicio de cada periodo y tablas de amortización',
    'buttons'    => [
        [
            'href'   => '../Teoria/teoria-anualidadA.php',
            'label'  => 'Teoría',
            'symbol' => '01',
            'desc'   => 'Anualidades anticipadas, fórmulas clave y diagramas de flujo.',
            'icon'   => 'fas fa-book-open',
        ],
        [
            'href'   => '../Ejemplos/ejemplos_amortizacionesra.php',
            'label'  => 'Ejemplos',
            'symbol' => '02',
            'desc'   => 'Ejemplos resueltos paso a paso con tablas detalladas.',
            'icon'   => 'fas fa-lightbulb',
        ],
        [
            'href'   => '../Ejercicios/ejercicios-aA.php',
            'label'  => 'Ejercicios',
            'symbol' => '03',
            'desc'   => 'Actividades de práctica para dominar rentas anticipadas.',
            'icon'   => 'fas fa-list-check',
        ],
        [
            'href'   => '../Simuladores/simulador_ra.php',
            'label'  => 'Simulador',
            'symbol' => '04',
            'desc'   => 'Calculadoras de P, Rₐ, n e i con tabla de amortización.',
            'icon'   => 'fas fa-calculator',
            'class'  => 'is-gold',
        ],
    ],
    'returnHref' => '../temas.php',
]);
