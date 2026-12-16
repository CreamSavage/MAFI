<?php
require_once __DIR__ . '/../Login/auth.php';
require_once __DIR__ . '/../includes/layout.php';

$usuarioID = (int) ($_SESSION['id'] ?? 0);
$resultadosBusqueda = [];
$huboBusqueda = false;
$terminoBusqueda = '';
$searchError = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['accion'] ?? '') === 'buscar') {
    if (!verify_csrf()) {
        $searchError = 'Sesión de formulario expirada. Intenta la búsqueda nuevamente.';
    } else {
        $terminoBusqueda = trim((string) ($_POST['busqueda'] ?? ''));
        if (mb_strlen($terminoBusqueda, 'UTF-8') < 2) {
            $searchError = 'Ingresa al menos 2 caracteres para buscar clases por materia, grupo o carrera.';
        } else {
            $huboBusqueda = true;
            $busqueda = '%' . $terminoBusqueda . '%';
            $sqlBuscar = "SELECT C.ClaseID, C.Carrera, C.Grupo, C.Materia, C.Semestre, C.CreadorID,
                                 U.Nombres AS ProfNombres, U.ApellidoPaterno AS ProfApellido
                          FROM clases C
                          JOIN usuarios U ON C.CreadorID = U.UsuarioID
                          WHERE (C.Materia LIKE ? OR C.Grupo LIKE ? OR C.Carrera LIKE ?)
                            AND C.ClaseID NOT IN (SELECT ClaseID FROM inscripciones WHERE UsuarioID = ?)
                          ORDER BY C.Materia ASC, C.Grupo ASC
                          LIMIT 25";
            $stmtBuscar = $conexion->prepare($sqlBuscar);
            $stmtBuscar->bind_param('sssi', $busqueda, $busqueda, $busqueda, $usuarioID);
            $stmtBuscar->execute();
            $resultadosBusqueda = $stmtBuscar->get_result()->fetch_all(MYSQLI_ASSOC);
            $stmtBuscar->close();
        }
    }
}

$sqlMisClases = "SELECT C.ClaseID, C.Materia, C.Grupo, C.Carrera, C.Semestre, C.Dependencia,
                        C.CodigoClase, C.CreadorID, C.ConteoAlumnos, I.EstadoInscripcion,
                        (SELECT COUNT(*)
                         FROM inscripciones IP
                         WHERE IP.ClaseID = C.ClaseID AND IP.EstadoInscripcion = 'pendiente') AS PendientesCount
                 FROM clases C
                 JOIN inscripciones I ON C.ClaseID = I.ClaseID
                 WHERE I.UsuarioID = ?
                 ORDER BY FIELD(I.EstadoInscripcion, 'profesor', 'alumno', 'pendiente'),
                          C.FechaCreacion DESC, C.Materia ASC";
$stmtMisClases = $conexion->prepare($sqlMisClases);
$stmtMisClases->bind_param('i', $usuarioID);
$stmtMisClases->execute();
$misClases = $stmtMisClases->get_result()->fetch_all(MYSQLI_ASSOC);
$stmtMisClases->close();

$totalImpartidas = 0;
$totalInscrito = 0;
$totalPendientes = 0;
$totalSolicitudesPorAprobar = 0;
foreach ($misClases as $c) {
    if ($c['EstadoInscripcion'] === 'profesor') {
        $totalImpartidas++;
        $totalSolicitudesPorAprobar += (int) ($c['PendientesCount'] ?? 0);
    } elseif ($c['EstadoInscripcion'] === 'alumno') {
        $totalInscrito++;
    } else {
        $totalPendientes++;
    }
}

$rolActual = strtolower((string) ($_SESSION['usuario_rol'] ?? 'usuario'));
$mapRolClases = [
    'administrador' => ['bg-warning text-dark', 'Administrador'],
    'profesor'      => ['bg-success text-white', 'Profesor'],
    'alumno'        => ['bg-info text-dark', 'Alumno'],
    'usuario'       => ['bg-secondary text-white', 'Usuario'],
];
[$claseRolBadge, $textoRol] = $mapRolClases[$rolActual] ?? ['bg-secondary text-white', ucfirst($rolActual)];

mafi_page_start('Gestionar Clases - MAFI');
?>
<div class="container my-4 my-md-5 clases-page-wrap">
    <div class="row">
        <div class="col-xl-11 mx-auto">
            <div class="mb-3">
                <a href="<?php echo e(app_path('temas.php')); ?>" class="sim-return-btn">
                    <i class="fas fa-arrow-left" aria-hidden="true"></i>
                    <span>Volver al Inicio</span>
                </a>
            </div>

            <section class="clases-hero mb-4" aria-labelledby="clases-hero-title">
                <div class="clases-hero-top">
                    <div>
                        <span class="sim-hub-eyebrow mb-2">
                            <i class="fas fa-chalkboard-user" aria-hidden="true"></i>
                            Aula Virtual · Sistema MAFI
                        </span>
                        <h1 id="clases-hero-title" class="clases-hero-title">Gestión de Clases</h1>
                        <p class="clases-hero-subtitle mb-0">Administra tus grupos, publica anuncios en el tablón o únete a una clase con su código.</p>
                    </div>
                    <span class="badge <?php echo e($claseRolBadge); ?> clases-role-badge">
                        <i class="fas fa-id-badge me-1" aria-hidden="true"></i>Rol actual: <?php echo e($textoRol); ?>
                    </span>
                </div>

                <div class="clases-hero-stats">
                    <div class="clases-stat-pill">
                        <i class="fas fa-chalkboard" aria-hidden="true"></i>
                        <span><strong><?php echo $totalImpartidas; ?></strong> Impartidas</span>
                    </div>
                    <div class="clases-stat-pill">
                        <i class="fas fa-user-graduate" aria-hidden="true"></i>
                        <span><strong><?php echo $totalInscrito; ?></strong> Inscrito</span>
                    </div>
                    <?php if ($totalPendientes > 0): ?>
                        <div class="clases-stat-pill is-amber">
                            <i class="fas fa-hourglass-half" aria-hidden="true"></i>
                            <span><strong><?php echo $totalPendientes; ?></strong> Solicitud<?php echo $totalPendientes === 1 ? '' : 'es'; ?> enviada<?php echo $totalPendientes === 1 ? '' : 's'; ?></span>
                        </div>
                    <?php endif; ?>
                    <?php if ($totalSolicitudesPorAprobar > 0): ?>
                        <div class="clases-stat-pill is-amber">
                            <i class="fas fa-bell" aria-hidden="true"></i>
                            <span><strong><?php echo $totalSolicitudesPorAprobar; ?></strong> Alumno<?php echo $totalSolicitudesPorAprobar === 1 ? '' : 's'; ?> por aprobar</span>
                        </div>
                    <?php endif; ?>
                </div>
            </section>

            <?php if ($searchError !== null): ?>
                <div class="alert alert-warning d-flex align-items-center gap-2" role="alert">
                    <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
                    <span><?php echo e($searchError); ?></span>
                </div>
            <?php endif; ?>
            <?php if (isset($_GET['error'])): ?>
                <div class="alert alert-danger d-flex align-items-center gap-2" role="alert">
                    <i class="fas fa-circle-exclamation" aria-hidden="true"></i>
                    <span><?php echo e($_GET['error']); ?></span>
                </div>
            <?php endif; ?>
            <?php if (isset($_GET['success'])): ?>
                <div class="alert alert-success d-flex align-items-center gap-2" role="alert">
                    <i class="fas fa-circle-check" aria-hidden="true"></i>
                    <span><?php echo e($_GET['success']); ?></span>
                </div>
            <?php endif; ?>

            <div class="row g-4">
                <div class="col-lg-7">
                    <div class="card card-elevated mb-4 clases-card-panel">
                        <div class="card-header card-header-azul d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <h4 class="mb-0"><i class="fas fa-layer-group me-2" aria-hidden="true"></i>Mis Clases Actuales</h4>
                            <span class="badge clases-header-count rounded-pill"><?php echo count($misClases); ?></span>
                        </div>
                        <div class="card-body">
                            <?php if (!empty($misClases)): ?>
                                <div class="clases-list-stack">
                                    <?php foreach ($misClases as $clase): ?>
                                        <?php
                                        $estado = (string) $clase['EstadoInscripcion'];
                                        $esProf = ($estado === 'profesor');
                                        $esPend = ($estado === 'pendiente');
                                        $pendCount = (int) ($clase['PendientesCount'] ?? 0);
                                        $cardMod = $esProf ? 'is-prof' : ($esPend ? 'is-pend' : 'is-alum');
                                        ?>
                                        <article class="clase-card-modern <?php echo $cardMod; ?>">
                                            <div class="clase-card-head">
                                                <div class="clase-card-info">
                                                    <div class="d-flex align-items-center flex-wrap gap-2">
                                                        <?php if ($esPend): ?>
                                                            <span class="clase-link-pendiente" title="Esperando aprobación del profesor"><?php echo e($clase['Materia']); ?></span>
                                                        <?php else: ?>
                                                            <a href="ver_clase.php?clase_id=<?php echo (int) $clase['ClaseID']; ?>" class="clase-link"><?php echo e($clase['Materia']); ?></a>
                                                        <?php endif; ?>

                                                        <?php if ($esProf): ?>
                                                            <span class="badge bg-primary rounded-pill">Profesor</span>
                                                        <?php elseif ($esPend): ?>
                                                            <span class="badge bg-warning text-dark rounded-pill"><i class="fas fa-clock me-1" aria-hidden="true"></i>Pendiente</span>
                                                        <?php else: ?>
                                                            <span class="badge bg-secondary rounded-pill">Alumno</span>
                                                        <?php endif; ?>
                                                    </div>

                                                    <div class="clase-card-meta">
                                                        <span><i class="fas fa-graduation-cap me-1" aria-hidden="true"></i><?php echo e($clase['Carrera']); ?></span>
                                                        <span>·</span>
                                                        <span><strong>Grupo:</strong> <?php echo e($clase['Grupo']); ?></span>
                                                        <?php if (!empty($clase['Semestre'])): ?>
                                                            <span>·</span>
                                                            <span><strong>Sem.</strong> <?php echo e($clase['Semestre']); ?></span>
                                                        <?php endif; ?>
                                                    </div>
                                                </div>

                                                <?php if ($esProf): ?>
                                                    <div class="d-flex align-items-center flex-wrap gap-1">
                                                        <span class="badge alumnos-count rounded-pill" title="Alumnos inscritos">
                                                            <i class="fas fa-users me-1" aria-hidden="true"></i><?php echo (int) $clase['ConteoAlumnos']; ?>
                                                        </span>
                                                        <?php if ($pendCount > 0): ?>
                                                            <a href="gestionar_alumnos.php?clase_id=<?php echo (int) $clase['ClaseID']; ?>" class="badge bg-warning text-dark rounded-pill text-decoration-none" title="Solicitudes pendientes de aprobación">
                                                                <i class="fas fa-bell me-1" aria-hidden="true"></i><?php echo $pendCount; ?> pendiente<?php echo $pendCount === 1 ? '' : 's'; ?>
                                                            </a>
                                                        <?php endif; ?>
                                                    </div>
                                                <?php endif; ?>
                                            </div>

                                            <?php if ($esProf): ?>
                                                <div class="clase-code-bar">
                                                    <span class="clase-code-label">Código de acceso:</span>
                                                    <span class="codigo-clase"><?php echo e($clase['CodigoClase']); ?></span>
                                                    <button type="button" class="btn-copy-code" data-copy-code="<?php echo e($clase['CodigoClase']); ?>" title="Copiar código al portapapeles">
                                                        <i class="fas fa-copy" aria-hidden="true"></i>
                                                        <span>Copiar</span>
                                                    </button>
                                                </div>
                                            <?php endif; ?>

                                            <div class="clase-actions-bar">
                                                <?php if ($esProf): ?>
                                                    <a href="ver_clase.php?clase_id=<?php echo (int) $clase['ClaseID']; ?>" class="btn btn-sm btn-unam-primary btn-sm-custom">
                                                        <i class="fas fa-comments me-1" aria-hidden="true"></i>Abrir Tablón
                                                    </a>
                                                    <a href="gestionar_alumnos.php?clase_id=<?php echo (int) $clase['ClaseID']; ?>" class="btn btn-sm btn-outline-primary btn-sm-custom">
                                                        <i class="fas fa-users-cog me-1" aria-hidden="true"></i>Gestionar Alumnos
                                                    </a>
                                                    <form action="procesar_clase.php" method="POST" class="d-inline ms-auto" data-confirm="¿Estás seguro de eliminar esta clase? Se borrarán todos los anuncios, comentarios y alumnos inscritos. Esta acción no se puede deshacer." data-confirm-title="Eliminar Clase">
                                                        <?php echo csrf_field(); ?>
                                                        <input type="hidden" name="accion" value="eliminar_clase">
                                                        <input type="hidden" name="clase_id" value="<?php echo (int) $clase['ClaseID']; ?>">
                                                        <button type="submit" class="btn btn-sm btn-outline-danger btn-sm-custom" title="Eliminar Clase">
                                                            <i class="fas fa-trash me-1" aria-hidden="true"></i>Eliminar
                                                        </button>
                                                    </form>
                                                <?php elseif (!$esPend): ?>
                                                    <a href="ver_clase.php?clase_id=<?php echo (int) $clase['ClaseID']; ?>" class="btn btn-sm btn-unam-primary btn-sm-custom">
                                                        <i class="fas fa-comments me-1" aria-hidden="true"></i>Abrir Tablón
                                                    </a>
                                                    <form action="procesar_clase.php" method="POST" class="d-inline ms-auto" data-confirm="¿Estás seguro de que quieres salir de esta clase?" data-confirm-title="Salir de la Clase">
                                                        <?php echo csrf_field(); ?>
                                                        <input type="hidden" name="accion" value="salir_clase">
                                                        <input type="hidden" name="clase_id" value="<?php echo (int) $clase['ClaseID']; ?>">
                                                        <button type="submit" class="btn btn-sm btn-outline-danger btn-sm-custom">
                                                            <i class="fas fa-right-from-bracket me-1" aria-hidden="true"></i>Salir
                                                        </button>
                                                    </form>
                                                <?php else: ?>
                                                    <span class="small text-muted"><i class="fas fa-info-circle me-1" aria-hidden="true"></i>Esperando aprobación del profesor (o ingresa el código).</span>
                                                    <form action="procesar_clase.php" method="POST" class="d-inline ms-auto" data-confirm="¿Deseas cancelar tu solicitud de ingreso a esta clase?" data-confirm-title="Cancelar Solicitud">
                                                        <?php echo csrf_field(); ?>
                                                        <input type="hidden" name="accion" value="salir_clase">
                                                        <input type="hidden" name="clase_id" value="<?php echo (int) $clase['ClaseID']; ?>">
                                                        <button type="submit" class="btn btn-sm btn-outline-danger btn-sm-custom">
                                                            <i class="fas fa-xmark me-1" aria-hidden="true"></i>Cancelar solicitud
                                                        </button>
                                                    </form>
                                                <?php endif; ?>
                                            </div>
                                        </article>
                                    <?php endforeach; ?>
                                </div>
                            <?php else: ?>
                                <div class="clases-empty-state">
                                    <i class="fas fa-chalkboard-user" aria-hidden="true"></i>
                                    <p class="fw-semibold mb-1">Aún no participas en ninguna clase</p>
                                    <small class="text-muted">Únete con el código de tu profesor o crea una nueva clase abajo.</small>
                                </div>
                            <?php endif; ?>
                        </div>
                    </div>

                    <div class="card card-elevated clases-card-panel">
                        <div class="card-header card-header-azul">
                            <h4 class="mb-0"><i class="fas fa-plus-circle me-2" aria-hidden="true"></i>Crear una Nueva Clase</h4>
                        </div>
                        <div class="card-body">
                            <form action="procesar_clase.php" method="POST">
                                <?php echo csrf_field(); ?>
                                <input type="hidden" name="accion" value="crear">
                                <div class="mb-3">
                                    <label for="materia" class="form-label">Nombre de la Materia</label>
                                    <input type="text" class="form-control" id="materia" name="materia" maxlength="150" placeholder="Ej. Matemáticas Financieras" required>
                                </div>
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label for="carrera" class="form-label">Carrera</label>
                                        <input type="text" class="form-control" id="carrera" name="carrera" maxlength="150" placeholder="Ej. Contaduría / Administración" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label for="grupo" class="form-label">Grupo</label>
                                        <input type="text" class="form-control" id="grupo" name="grupo" maxlength="50" placeholder="Ej. 1101" required>
                                    </div>
                                </div>
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label for="semestre" class="form-label">Semestre</label>
                                        <input type="number" class="form-control" id="semestre" name="semestre" min="1" max="15" placeholder="1 - 15" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label for="dependencia" class="form-label">Dependencia</label>
                                        <input type="text" class="form-control" id="dependencia" name="dependencia" maxlength="150" value="FES Cuautitlán">
                                    </div>
                                </div>
                                <button type="submit" class="btn btn-unam-primary w-100">
                                    <i class="fas fa-check-circle me-2" aria-hidden="true"></i>Crear Clase
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                <div class="col-lg-5">
                    <div class="card card-elevated clases-card-panel">
                        <div class="card-header card-header-oro">
                            <h4 class="mb-0"><i class="fas fa-key me-2" aria-hidden="true"></i>Unirse a una Clase</h4>
                        </div>
                        <div class="card-body">
                            <form action="procesar_clase.php" method="POST">
                                <?php echo csrf_field(); ?>
                                <input type="hidden" name="accion" value="unirse_por_codigo">
                                <div class="mb-3">
                                    <label for="codigo_clase" class="form-label">Ingresa el Código de la Clase</label>
                                    <input type="text" class="form-control text-uppercase" id="codigo_clase" name="codigo_clase" maxlength="20" placeholder="Ej. A4B-C9X" autocomplete="off" required>
                                    <small class="text-muted">Si ya habías enviado solicitud, el código la aprueba al instante.</small>
                                </div>
                                <button type="submit" class="btn btn-gold w-100">
                                    <i class="fas fa-right-to-bracket me-2" aria-hidden="true"></i>Unirse con Código
                                </button>
                            </form>

                            <hr class="my-4">

                            <form action="gestion_clases.php" method="POST">
                                <?php echo csrf_field(); ?>
                                <input type="hidden" name="accion" value="buscar">
                                <div class="mb-3">
                                    <label for="busqueda" class="form-label">O buscar por Materia, Grupo o Carrera</label>
                                    <input type="text" class="form-control" id="busqueda" name="busqueda" minlength="2" maxlength="100" value="<?php echo e($terminoBusqueda); ?>" placeholder="Ej. Financieras, 1101, Contaduría" required>
                                </div>
                                <button type="submit" class="btn btn-outline-secondary w-100">
                                    <i class="fas fa-search me-2" aria-hidden="true"></i>Buscar Clases
                                </button>
                            </form>

                            <?php if ($huboBusqueda): ?>
                                <hr class="my-4">
                                <div class="d-flex align-items-center justify-content-between mb-3">
                                    <h5 class="mb-0">Resultados</h5>
                                    <span class="badge bg-secondary rounded-pill"><?php echo count($resultadosBusqueda); ?></span>
                                </div>
                                <?php if (!empty($resultadosBusqueda)): ?>
                                    <div class="clases-search-list">
                                        <?php foreach ($resultadosBusqueda as $clase): ?>
                                            <div class="clase-search-item">
                                                <div class="min-w-0">
                                                    <strong class="d-block text-break"><?php echo e($clase['Materia']); ?></strong>
                                                    <small class="text-muted d-block">
                                                        <?php echo e($clase['Carrera']); ?> · Gpo: <?php echo e($clase['Grupo']); ?>
                                                    </small>
                                                    <small class="text-muted d-block">
                                                        <i class="fas fa-user-tie me-1" aria-hidden="true"></i>Prof. <?php echo e(trim($clase['ProfNombres'] . ' ' . $clase['ProfApellido'])); ?>
                                                    </small>
                                                </div>
                                                <form action="procesar_clase.php" method="POST" class="flex-shrink-0">
                                                    <?php echo csrf_field(); ?>
                                                    <input type="hidden" name="accion" value="solicitar_unirse">
                                                    <input type="hidden" name="clase_id" value="<?php echo (int) $clase['ClaseID']; ?>">
                                                    <button type="submit" class="btn btn-sm btn-unam-primary btn-sm-custom">
                                                        <i class="fas fa-paper-plane me-1" aria-hidden="true"></i>Solicitar
                                                    </button>
                                                </form>
                                            </div>
                                        <?php endforeach; ?>
                                    </div>
                                <?php else: ?>
                                    <p class="text-center text-muted mb-0 small">No se encontraron clases disponibles con ese criterio (o ya estás inscrito/pendiente).</p>
                                <?php endif; ?>
                            <?php endif; ?>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
<?php mafi_page_end(); ?>
