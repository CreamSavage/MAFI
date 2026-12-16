<?php
require_once __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/layout.php';

$pageTitle = $pageTitle ?? 'MAFI Admin - Panel de Administración';
$currentPage = basename($_SERVER['PHP_SELF'] ?? '');
$nombreAdmin = trim((string) ($_SESSION['nombre_completo'] ?? ($_SESSION['nombre'] ?? 'Admin')));
$correoAdmin = (string) ($_SESSION['usuario_correo'] ?? ($_SESSION['correo'] ?? ''));
$appearance = function_exists('mafi_get_user_appearance') ? mafi_get_user_appearance() : ['tema' => 'claro', 'tamano_fuente' => 'normal'];

$partesAdmin = preg_split('/\s+/', $nombreAdmin);
$primerNombreAdmin = !empty($partesAdmin[0]) ? $partesAdmin[0] : 'Admin';
$inicialesAdmin = '';
if (!empty($partesAdmin[0])) $inicialesAdmin .= mb_strtoupper(mb_substr($partesAdmin[0], 0, 1));
if (!empty($partesAdmin[1])) $inicialesAdmin .= mb_strtoupper(mb_substr($partesAdmin[1], 0, 1));
if ($inicialesAdmin === '') $inicialesAdmin = 'A';
?>
<!DOCTYPE html>
<html lang="es" data-theme="<?php echo e($appearance['tema']); ?>" data-font-size="<?php echo e($appearance['tamano_fuente']); ?>">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#002B7A">
    <title><?php echo e($pageTitle); ?></title>
    <link rel="icon" type="image/png" href="<?php echo e(app_path('img/logo_fes.png?v=' . MAFI_ASSET_VERSION)); ?>">
    <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
    <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" integrity="sha384-QWTKZyjpPEjISv5WaRU9OFeRpok6YctnYmDr5pNlyT2bRjXh0JMhjY6hW+ALEwIH" crossorigin="anonymous">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
    <link rel="stylesheet" href="<?php echo e(app_path('assets/css/mafi.css?v=' . MAFI_ASSET_VERSION)); ?>">
</head>
<body>
<header class="header-wrapper">
    <nav class="navbar navbar-expand-lg navbar-dark navbar-fixed">
        <div class="container-fluid px-3 px-lg-4">
            <a class="navbar-brand d-flex align-items-center" href="<?php echo e(app_path('admin/dashboard.php')); ?>">
                <img src="<?php echo e(app_path('img/logo_fes_blanco.png?v=' . MAFI_ASSET_VERSION)); ?>" alt="UNAM FES Cuautitlán" class="header-logo-fesc">
                <div class="header-brand-text d-flex flex-column align-items-start">
                    <span class="header-brand-fac">Sistema MAFI</span>
                    <span class="header-brand-inst">Panel de Administración</span>
                </div>
            </a>

            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Alternar navegación">
                <span class="navbar-toggler-icon"></span>
            </button>

            <div class="collapse navbar-collapse justify-content-end" id="navbarNav">
                <ul class="navbar-nav align-items-lg-center">
                    <li class="nav-item">
                        <a class="nav-link <?php echo $currentPage === 'dashboard.php' ? 'active' : ''; ?>" href="dashboard.php">Dashboard</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link <?php echo $currentPage === 'gestion_accesos.php' ? 'active' : ''; ?>" href="gestion_accesos.php">Códigos</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link <?php echo $currentPage === 'gestion_usuarios2.php' ? 'active' : ''; ?>" href="gestion_usuarios2.php">Usuarios</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link <?php echo $currentPage === 'gestion_clases.php' ? 'active' : ''; ?>" href="gestion_clases.php">Clases</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="<?php echo e(app_path('temas.php')); ?>" title="Volver al sistema principal MAFI">Ir a MAFI</a>
                    </li>

                    <li class="nav-item d-none d-lg-block" aria-hidden="true">
                        <span class="header-nav-sep"></span>
                    </li>

                    <li class="nav-item d-flex align-items-center">
                        <button type="button"
                                class="nav-link btn btn-link nav-theme-toggle header-icon-btn"
                                data-theme-toggle
                                data-endpoint="<?php echo e(app_path('Perfil/toggle_tema.php')); ?>"
                                data-csrf="<?php echo e(csrf_token()); ?>"
                                title="Cambiar entre modo claro y oscuro"
                                aria-label="Cambiar entre modo claro y oscuro">
                            <i class="fas fa-moon"></i>
                        </button>
                    </li>

                    <li class="nav-item dropdown">
                        <a class="nav-link dropdown-toggle header-user-trigger d-flex align-items-center" href="#" id="navbarDropdownMenuLink" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                            <span class="mafi-user-avatar me-2"><?php echo e($inicialesAdmin); ?></span>
                            <span class="d-none d-sm-inline"><?php echo e($primerNombreAdmin); ?></span>
                        </a>
                        <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="navbarDropdownMenuLink">
                            <li class="px-3 py-2 text-muted small border-bottom">
                                <strong><?php echo e($correoAdmin); ?></strong><br>
                                <span class="badge bg-warning text-dark mt-1">Administrador</span>
                            </li>
                            <li><a class="dropdown-item" href="<?php echo e(app_path('Perfil/mi_perfil.php')); ?>"><i class="fas fa-user"></i> Mi Perfil</a></li>
                            <li><a class="dropdown-item" href="<?php echo e(app_path('Perfil/configuracion.php')); ?>"><i class="fas fa-cog"></i> Configuración</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item text-danger" href="<?php echo e(app_path('Login/logout.php')); ?>"><i class="fas fa-sign-out-alt"></i> Cerrar Sesión</a></li>
                        </ul>
                    </li>
                </ul>
            </div>
        </div>
    </nav>
</header>
<div class="page-content-wrapper">
