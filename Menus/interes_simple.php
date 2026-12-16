<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'      => 'Interés Simple - MAFI',
    'heading'    => 'Interés Simple',
    'subtitle'   => 'Cálculo de intereses lineales sin capitalización periódica',
    'buttons'    => [
        [
            'href'   => '../Teoria/teoria-interes-simple.php',
            'label'  => 'Teoría',
            'symbol' => '01',
            'desc'   => 'Conceptos fundamentales, fórmulas y convenciones de tiempo.',
            'icon'   => 'fas fa-book-open',
        ],
        [
            'href'   => '../Ejemplos/ejemplos_IS.php',
            'label'  => 'Ejemplos',
            'symbol' => '02',
            'desc'   => 'Casos resueltos paso a paso para F, P, n e iₛ.',
            'icon'   => 'fas fa-lightbulb',
        ],
        [
            'href'   => '../Ejercicios/ejercicios-is.php',
            'label'  => 'Ejercicios',
            'symbol' => '03',
            'desc'   => 'Problemas propuestos para practicar y comprobar resultados.',
            'icon'   => 'fas fa-list-check',
        ],
        [
            'href'   => '../Simuladores/simulador_is.php',
            'label'  => 'Simulador',
            'symbol' => '04',
            'desc'   => 'Calculadoras interactivas, diagrama de tiempo y tabla de simulación.',
            'icon'   => 'fas fa-calculator',
            'class'  => 'is-gold',
        ],
    ],
    'returnHref' => '../temas.php',
]);
