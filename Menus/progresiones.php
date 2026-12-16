<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'      => 'Progresiones - MAFI',
    'heading'    => 'Progresiones',
    'subtitle'   => 'Sucesiones aritméticas y geométricas aplicadas a matemáticas financieras',
    'buttons'    => [
        [
            'href'   => '../Teoria/teoria-progresiones.php',
            'label'  => 'Teoría',
            'desc'   => 'Término general, razón y suma de progresiones.',
            'icon'   => 'fas fa-book-open',
        ],
        [
            'href'   => '../Ejemplos/ejemplos_progresiones.php',
            'label'  => 'Ejemplos',
            'desc'   => 'Problemas resueltos paso a paso de ambos tipos.',
            'icon'   => 'fas fa-lightbulb',
        ],
        [
            'href'   => '../Ejercicios/ejercicios-progresiones.php',
            'label'  => 'Ejercicios',
            'desc'   => 'Actividades de práctica para consolidar el tema.',
            'icon'   => 'fas fa-list-check',
        ],
    ],
    'returnHref' => '../temas.php',
]);
