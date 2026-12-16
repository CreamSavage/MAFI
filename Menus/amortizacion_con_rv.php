<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'      => 'Amortización con Renta Vencida - MAFI',
    'heading'    => 'Amortización con Renta Vencida',
    'subtitle'   => 'Valor presente, pagos al final de cada periodo y tablas de amortización',
    'buttons'    => [
        [
            'href'   => '../Teoria/teoria-anualidadV.php',
            'label'  => 'Teoría',
            'symbol' => '01',
            'desc'   => 'Estructura de anualidades vencidas, fórmulas y diagramas.',
            'icon'   => 'fas fa-book-open',
        ],
        [
            'href'   => '../Ejemplos/ejemplos_amortizacionesrv.php',
            'label'  => 'Ejemplos',
            'symbol' => '02',
            'desc'   => 'Casos resueltos de préstamos y tablas de amortización.',
            'icon'   => 'fas fa-lightbulb',
        ],
        [
            'href'   => '../Ejercicios/ejercicios-aV.php',
            'label'  => 'Ejercicios',
            'symbol' => '03',
            'desc'   => 'Problemas prácticos de amortización vencida.',
            'icon'   => 'fas fa-list-check',
        ],
        [
            'href'   => '../Simuladores/simulador_rv.php',
            'label'  => 'Simulador',
            'symbol' => '04',
            'desc'   => 'Calculadoras de P, Rᵥ, n e i con tabla de amortización.',
            'icon'   => 'fas fa-calculator',
            'class'  => 'is-gold',
        ],
    ],
    'returnHref' => '../temas.php',
]);
