<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/simulador_template.php';

render_simulador_hub([
    'title'      => 'Simulador: Interés Compuesto - MAFI',
    'heading'    => 'Simulador: Interés Compuesto',
    'subtitle'   => 'Cálculo con capitalización periódica · Diagrama de tiempo, conversiones y tabla de evolución',
    'buttons'    => [
        [
            'href'   => '../Interes_Compuesto/valorfinalIC.php',
            'label'  => 'Valor Final',
            'symbol' => 'F',
            'desc'   => 'Calcula el monto compuesto al final del plazo.',
            'icon'   => 'fas fa-arrow-trend-up',
        ],
        [
            'href'   => '../Interes_Compuesto/principalIC.php',
            'label'  => 'Principal',
            'symbol' => 'P',
            'desc'   => 'Determina el capital inicial a valor presente.',
            'icon'   => 'fas fa-coins',
        ],
        [
            'href'   => '../Interes_Compuesto/plazoIC.php',
            'label'  => 'Plazo',
            'symbol' => 'n',
            'desc'   => 'Calcula los periodos necesarios para alcanzar la meta.',
            'icon'   => 'fas fa-clock',
        ],
        [
            'href'   => '../Interes_Compuesto/tasaIC.php',
            'label'  => 'Tasa',
            'symbol' => 'i',
            'desc'   => 'Obtén la tasa efectiva periódica y sus conversiones.',
            'icon'   => 'fas fa-percent',
        ],
    ],
    'studyLinks' => [
        ['href' => '../Teoria/teoria-interes-compuesto.php', 'label' => 'Teoría', 'icon' => 'fas fa-book-open'],
        ['href' => '../Ejemplos/ejemplos_IC.php', 'label' => 'Ejemplos', 'icon' => 'fas fa-lightbulb'],
        ['href' => '../Ejercicios/ejercicios-ic.php', 'label' => 'Ejercicios', 'icon' => 'fas fa-list-check'],
    ],
    'returnHref' => '../Menus/interes_compuesto.php',
]);
