<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/simulador_template.php';

render_simulador_hub([
    'title'      => 'Simulador: Fondo con Renta Anticipada - MAFI',
    'heading'    => 'Simulador: Fondo con Renta Anticipada',
    'subtitle'   => 'Depósitos al inicio de cada periodo · Diagrama de tiempo, conversiones y tabla de capitalización',
    'buttons'    => [
        [
            'href'   => '../Fondo_RA/valorfuturoRA.php',
            'label'  => 'Valor Futuro',
            'symbol' => 'F',
            'desc'   => 'Calcula el monto acumulado con depósitos anticipados.',
            'icon'   => 'fas fa-piggy-bank',
        ],
        [
            'href'   => '../Fondo_RA/rentaanticipadaF.php',
            'label'  => 'Renta Anticipada',
            'symbol' => 'Rₐ',
            'desc'   => 'Determina el depósito al inicio de cada periodo.',
            'icon'   => 'fas fa-money-bill-wave',
        ],
        [
            'href'   => '../Fondo_RA/plazoRA.php',
            'label'  => 'Plazo',
            'symbol' => 'n',
            'desc'   => 'Calcula cuántos depósitos anticipados exige la meta.',
            'icon'   => 'fas fa-clock',
        ],
        [
            'href'   => '../Fondo_RA/tasaRA.php',
            'label'  => 'Tasa',
            'symbol' => 'i',
            'desc'   => 'Encuentra la tasa efectiva periódica del fondo.',
            'icon'   => 'fas fa-percent',
        ],
    ],
    'studyLinks' => [
        ['href' => '../Teoria/teoria-fondora.php', 'label' => 'Teoría', 'icon' => 'fas fa-book-open'],
        ['href' => '../Ejemplos/ejemplos_fondora.php', 'label' => 'Ejemplos', 'icon' => 'fas fa-lightbulb'],
        ['href' => '../Ejercicios/ejercicios-Fa.php', 'label' => 'Ejercicios', 'icon' => 'fas fa-list-check'],
    ],
    'returnHref' => '../Menus/fondo_ra.php',
]);
