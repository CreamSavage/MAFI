<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/simulador_template.php';

render_simulador_hub([
    'title'      => 'Simulador: Interés Simple - MAFI',
    'heading'    => 'Simulador: Interés Simple',
    'subtitle'   => 'Cálculo de operaciones lineales sin capitalización · Diagrama de tiempo y tabla de simulación',
    'buttons'    => [
        [
            'href'   => '../Interes_Simple/valorfinalIS.php',
            'label'  => 'Valor Final',
            'symbol' => 'F',
            'desc'   => 'Calcula el monto acumulado al finalizar el plazo.',
            'icon'   => 'fas fa-arrow-trend-up',
        ],
        [
            'href'   => '../Interes_Simple/principalIS.php',
            'label'  => 'Principal',
            'symbol' => 'P',
            'desc'   => 'Determina el capital inicial necesario hoy.',
            'icon'   => 'fas fa-coins',
        ],
        [
            'href'   => '../Interes_Simple/plazoIS.php',
            'label'  => 'Plazo',
            'symbol' => 'n',
            'desc'   => 'Encuentra el número de periodos de la operación.',
            'icon'   => 'fas fa-clock',
        ],
        [
            'href'   => '../Interes_Simple/tasaIS.php',
            'label'  => 'Tasa',
            'symbol' => 'iₛ',
            'desc'   => 'Obtén la tasa de interés simple y sus equivalencias.',
            'icon'   => 'fas fa-percent',
        ],
    ],
    'studyLinks' => [
        ['href' => '../Teoria/teoria-interes-simple.php', 'label' => 'Teoría', 'icon' => 'fas fa-book-open'],
        ['href' => '../Ejemplos/ejemplos_IS.php', 'label' => 'Ejemplos', 'icon' => 'fas fa-lightbulb'],
        ['href' => '../Ejercicios/ejercicios-is.php', 'label' => 'Ejercicios', 'icon' => 'fas fa-list-check'],
    ],
    'returnHref' => '../Menus/interes_simple.php',
]);
