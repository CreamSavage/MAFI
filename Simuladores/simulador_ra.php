<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/simulador_template.php';

render_simulador_hub([
    'title'      => 'Simulador: Amortización con Renta Anticipada - MAFI',
    'heading'    => 'Simulador: Amortización con Renta Anticipada',
    'subtitle'   => 'Pagos al inicio de cada periodo · Diagrama de tiempo, conversiones y tabla de amortización',
    'buttons'    => [
        [
            'href'   => '../Amortizacion_con_RA/valorpresenteRA.php',
            'label'  => 'Valor Presente',
            'symbol' => 'P',
            'desc'   => 'Calcula el capital financiado con pagos anticipados.',
            'icon'   => 'fas fa-landmark',
        ],
        [
            'href'   => '../Amortizacion_con_RA/rentaanticipadaA.php',
            'label'  => 'Renta Anticipada',
            'symbol' => 'Rₐ',
            'desc'   => 'Determina el pago periódico al inicio de cada periodo.',
            'icon'   => 'fas fa-money-bill-wave',
        ],
        [
            'href'   => '../Amortizacion_con_RA/plazoRA.php',
            'label'  => 'Plazo',
            'symbol' => 'n',
            'desc'   => 'Calcula el número de pagos anticipados o perpetuidad.',
            'icon'   => 'fas fa-clock',
        ],
        [
            'href'   => '../Amortizacion_con_RA/tasaRA.php',
            'label'  => 'Tasa',
            'symbol' => 'i',
            'desc'   => 'Encuentra la tasa efectiva periódica de la deuda.',
            'icon'   => 'fas fa-percent',
        ],
    ],
    'studyLinks' => [
        ['href' => '../Teoria/teoria-anualidadA.php', 'label' => 'Teoría', 'icon' => 'fas fa-book-open'],
        ['href' => '../Ejemplos/ejemplos_amortizacionesra.php', 'label' => 'Ejemplos', 'icon' => 'fas fa-lightbulb'],
        ['href' => '../Ejercicios/ejercicios-aA.php', 'label' => 'Ejercicios', 'icon' => 'fas fa-list-check'],
    ],
    'returnHref' => '../Menus/amortizacion_con_ra.php',
]);
