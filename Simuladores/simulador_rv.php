<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/simulador_template.php';

render_simulador_hub([
    'title'      => 'Simulador: Amortización con Renta Vencida - MAFI',
    'heading'    => 'Simulador: Amortización con Renta Vencida',
    'subtitle'   => 'Pagos al final de cada periodo · Diagrama de tiempo, conversiones y tabla de amortización',
    'buttons'    => [
        [
            'href'   => '../Amortizacion_con_RV/valorpresenteRV.php',
            'label'  => 'Valor Presente',
            'symbol' => 'P',
            'desc'   => 'Calcula el monto del préstamo o deuda inicial.',
            'icon'   => 'fas fa-landmark',
        ],
        [
            'href'   => '../Amortizacion_con_RV/rentavencidaA.php',
            'label'  => 'Renta Vencida',
            'symbol' => 'Rᵥ',
            'desc'   => 'Determina el pago periódico al final de cada periodo.',
            'icon'   => 'fas fa-money-bill-wave',
        ],
        [
            'href'   => '../Amortizacion_con_RV/plazoRV.php',
            'label'  => 'Plazo',
            'symbol' => 'n',
            'desc'   => 'Calcula el número de pagos necesarios o perpetuidad.',
            'icon'   => 'fas fa-clock',
        ],
        [
            'href'   => '../Amortizacion_con_RV/tasaRV.php',
            'label'  => 'Tasa',
            'symbol' => 'i',
            'desc'   => 'Encuentra la tasa efectiva periódica de la deuda.',
            'icon'   => 'fas fa-percent',
        ],
    ],
    'studyLinks' => [
        ['href' => '../Teoria/teoria-anualidadV.php', 'label' => 'Teoría', 'icon' => 'fas fa-book-open'],
        ['href' => '../Ejemplos/ejemplos_amortizacionesrv.php', 'label' => 'Ejemplos', 'icon' => 'fas fa-lightbulb'],
        ['href' => '../Ejercicios/ejercicios-aV.php', 'label' => 'Ejercicios', 'icon' => 'fas fa-list-check'],
    ],
    'returnHref' => '../Menus/amortizacion_con_rv.php',
]);
