<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'      => 'Interés Compuesto - MAFI',
    'heading'    => 'Interés Compuesto',
    'subtitle'   => 'Cálculo de intereses con capitalización periódica y tasas equivalentes',
    'buttons'    => [
        [
            'href'   => '../Teoria/teoria-interes-compuesto.php',
            'label'  => 'Teoría',
            'symbol' => '01',
            'desc'   => 'Capitalización, tasas nominales, efectivas y equivalencia.',
            'icon'   => 'fas fa-book-open',
        ],
        [
            'href'   => '../Ejemplos/ejemplos_IC.php',
            'label'  => 'Ejemplos',
            'symbol' => '02',
            'desc'   => 'Ejercicios resueltos paso a paso con tablas y conversiones.',
            'icon'   => 'fas fa-lightbulb',
        ],
        [
            'href'   => '../Ejercicios/ejercicios-ic.php',
            'label'  => 'Ejercicios',
            'symbol' => '03',
            'desc'   => 'Actividades de práctica para reforzar el tema.',
            'icon'   => 'fas fa-list-check',
        ],
        [
            'href'   => '../Simuladores/simulador_ic.php',
            'label'  => 'Simulador',
            'symbol' => '04',
            'desc'   => 'Calculadoras interactivas, diagrama de tiempo y tabla de evolución.',
            'icon'   => 'fas fa-calculator',
            'class'  => 'is-gold',
        ],
    ],
    'returnHref' => '../temas.php',
]);
