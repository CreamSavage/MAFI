<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/simulador_template.php';

render_simulador_hub([
    'title'      => 'Simulador: Fondo con Renta Vencida - MAFI',
    'heading'    => 'Simulador: Fondo con Renta Vencida',
    'subtitle'   => 'Depósitos al final de cada periodo · Diagrama de tiempo, conversiones y tabla de capitalización',
    'buttons'    => [
        [
            'href'   => '../Fondo_RV/valorfuturoRV.php',
            'label'  => 'Valor Futuro',
            'symbol' => 'F',
            'desc'   => 'Calcula el fondo acumulado al final del plazo.',
            'icon'   => 'fas fa-piggy-bank',
        ],
        [
            'href'   => '../Fondo_RV/rentavencidaF.php',
            'label'  => 'Renta Vencida',
            'symbol' => 'Rᵥ',
            'desc'   => 'Determina el depósito al final de cada periodo.',
            'icon'   => 'fas fa-money-bill-wave',
        ],
        [
            'href'   => '../Fondo_RV/plazoRV.php',
            'label'  => 'Plazo',
            'symbol' => 'n',
            'desc'   => 'Calcula cuántos depósitos se requieren para la meta.',
            'icon'   => 'fas fa-clock',
        ],
        [
            'href'   => '../Fondo_RV/tasaRV.php',
            'label'  => 'Tasa',
            'symbol' => 'i',
            'desc'   => 'Encuentra la tasa efectiva que genera el fondo.',
            'icon'   => 'fas fa-percent',
        ],
    ],
    'studyLinks' => [
        ['href' => '../Teoria/teoria-fondorv.php', 'label' => 'Teoría', 'icon' => 'fas fa-book-open'],
        ['href' => '../Ejemplos/ejemplos_fondorv.php', 'label' => 'Ejemplos', 'icon' => 'fas fa-lightbulb'],
        ['href' => '../Ejercicios/ejercicios-Fv.php', 'label' => 'Ejercicios', 'icon' => 'fas fa-list-check'],
    ],
    'returnHref' => '../Menus/fondo_rv.php',
]);
