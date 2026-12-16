<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/simulador_template.php';

render_simulador_hub([
    'title'      => 'Simulador: Descuento Bancario - MAFI',
    'heading'    => 'Simulador: Descuento Bancario',
    'subtitle'   => 'Cálculo de descuento comercial anticipado · Diagrama de tiempo y desglose paso a paso',
    'buttons'    => [
        [
            'href'   => '../Descuento_Bancario/valorfinalD.php',
            'label'  => 'Valor Final',
            'symbol' => 'F',
            'desc'   => 'Calcula el valor nominal o monto al vencimiento.',
            'icon'   => 'fas fa-file-invoice-dollar',
        ],
        [
            'href'   => '../Descuento_Bancario/principalD.php',
            'label'  => 'Principal',
            'symbol' => 'P',
            'desc'   => 'Determina el valor descontado recibido hoy.',
            'icon'   => 'fas fa-coins',
        ],
        [
            'href'   => '../Descuento_Bancario/plazoD.php',
            'label'  => 'Plazo',
            'symbol' => 'n',
            'desc'   => 'Encuentra el tiempo de anticipación del documento.',
            'icon'   => 'fas fa-clock',
        ],
        [
            'href'   => '../Descuento_Bancario/tasaD.php',
            'label'  => 'Tasa',
            'symbol' => 'd',
            'desc'   => 'Calcula la tasa de descuento bancario aplicada.',
            'icon'   => 'fas fa-percent',
        ],
    ],
    'studyLinks' => [
        ['href' => '../Teoria/teoria-descuento.php', 'label' => 'Teoría', 'icon' => 'fas fa-book-open'],
        ['href' => '../Ejemplos/ejemplos_D.php', 'label' => 'Ejemplos', 'icon' => 'fas fa-lightbulb'],
        ['href' => '../Ejercicios/ejercicios-db.php', 'label' => 'Ejercicios', 'icon' => 'fas fa-list-check'],
    ],
    'returnHref' => '../Menus/descuento_bancario.php',
]);
