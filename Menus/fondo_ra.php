<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'      => 'Fondo de Amortización con Renta Anticipada - MAFI',
    'heading'    => 'Fondo con Renta Anticipada',
    'subtitle'   => 'Valor futuro, depósitos al inicio de cada periodo y tablas de capitalización',
    'buttons'    => [
        [
            'href'   => '../Teoria/teoria-fondora.php',
            'label'  => 'Teoría',
            'symbol' => '01',
            'desc'   => 'Capitalización de fondos con depósitos anticipados.',
            'icon'   => 'fas fa-book-open',
        ],
        [
            'href'   => '../Ejemplos/ejemplos_fondora.php',
            'label'  => 'Ejemplos',
            'symbol' => '02',
            'desc'   => 'Casos resueltos paso a paso y tablas de evolución.',
            'icon'   => 'fas fa-lightbulb',
        ],
        [
            'href'   => '../Ejercicios/ejercicios-Fa.php',
            'label'  => 'Ejercicios',
            'symbol' => '03',
            'desc'   => 'Práctica guiada de fondos con rentas anticipadas.',
            'icon'   => 'fas fa-list-check',
        ],
        [
            'href'   => '../Simuladores/simulador_Fra.php',
            'label'  => 'Simulador',
            'symbol' => '04',
            'desc'   => 'Calculadoras de F, Rₐ, n e i con tabla de capitalización.',
            'icon'   => 'fas fa-calculator',
            'class'  => 'is-gold',
        ],
    ],
    'returnHref' => '../temas.php',
]);
