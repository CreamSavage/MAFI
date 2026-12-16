<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/menu_template.php';

render_module_menu([
    'title'      => 'Fondo de Amortización con Renta Vencida - MAFI',
    'heading'    => 'Fondo con Renta Vencida',
    'subtitle'   => 'Valor futuro, depósitos al final de cada periodo y tablas de capitalización',
    'buttons'    => [
        [
            'href'   => '../Teoria/teoria-fondorv.php',
            'label'  => 'Teoría',
            'symbol' => '01',
            'desc'   => 'Formación de fondos con depósitos vencidos y sus fórmulas.',
            'icon'   => 'fas fa-book-open',
        ],
        [
            'href'   => '../Ejemplos/ejemplos_fondorv.php',
            'label'  => 'Ejemplos',
            'symbol' => '02',
            'desc'   => 'Problemas resueltos paso a paso con tablas del fondo.',
            'icon'   => 'fas fa-lightbulb',
        ],
        [
            'href'   => '../Ejercicios/ejercicios-Fv.php',
            'label'  => 'Ejercicios',
            'symbol' => '03',
            'desc'   => 'Ejercicios propuestos para practicar fondos vencidos.',
            'icon'   => 'fas fa-list-check',
        ],
        [
            'href'   => '../Simuladores/simulador_Frv.php',
            'label'  => 'Simulador',
            'symbol' => '04',
            'desc'   => 'Calculadoras de F, Rᵥ, n e i con tabla de capitalización.',
            'icon'   => 'fas fa-calculator',
            'class'  => 'is-gold',
        ],
    ],
    'returnHref' => '../temas.php',
]);
