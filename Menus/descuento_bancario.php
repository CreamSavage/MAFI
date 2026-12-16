<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'      => 'Descuento Bancario - MAFI',
    'heading'    => 'Descuento Bancario',
    'subtitle'   => 'Cálculo y análisis de descuento comercial anticipado sobre documentos',
    'buttons'    => [
        [
            'href'   => '../Teoria/teoria-descuento.php',
            'label'  => 'Teoría',
            'symbol' => '01',
            'desc'   => 'Valor nominal, valor descontado y tasa de descuento bancario.',
            'icon'   => 'fas fa-book-open',
        ],
        [
            'href'   => '../Ejemplos/ejemplos_D.php',
            'label'  => 'Ejemplos',
            'symbol' => '02',
            'desc'   => 'Problemas resueltos paso a paso de letras y pagarés.',
            'icon'   => 'fas fa-lightbulb',
        ],
        [
            'href'   => '../Ejercicios/ejercicios-db.php',
            'label'  => 'Ejercicios',
            'symbol' => '03',
            'desc'   => 'Práctica guiada con respuestas para verificar tu dominio.',
            'icon'   => 'fas fa-list-check',
        ],
        [
            'href'   => '../Simuladores/simulador_db.php',
            'label'  => 'Simulador',
            'symbol' => '04',
            'desc'   => 'Calculadoras interactivas, diagrama de tiempo y desglose.',
            'icon'   => 'fas fa-calculator',
            'class'  => 'is-gold',
        ],
    ],
    'returnHref' => '../temas.php',
]);
