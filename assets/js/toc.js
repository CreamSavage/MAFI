/**
 * Sistema MAFI - Utilidades de páginas de estudio (Teoría, Ejemplos y Ejercicios):
 *  - Generador automático de Tabla de Contenidos (TOC) con ScrollSpy
 *  - Barra de navegación cruzada del módulo (Teoría · Ejemplos · Ejercicios · Simulador)
 *  - Ejercicios interactivos (checklist de avance en localStorage + spoiler de respuestas)
 *  - Barra de progreso de lectura + botón flotante Volver Arriba
 */
document.addEventListener('DOMContentLoaded', () => {
    const STUDY_MODULES = [
        {
            id: 'interes_simple',
            teoria: '../Teoria/teoria-interes-simple.php',
            ejemplos: '../Ejemplos/ejemplos_IS.php',
            ejercicios: '../Ejercicios/ejercicios-is.php',
            simulador: '../Simuladores/simulador_is.php',
            menu: '../Menus/interes_simple.php'
        },
        {
            id: 'interes_compuesto',
            teoria: '../Teoria/teoria-interes-compuesto.php',
            ejemplos: '../Ejemplos/ejemplos_IC.php',
            ejercicios: '../Ejercicios/ejercicios-ic.php',
            simulador: '../Simuladores/simulador_ic.php',
            menu: '../Menus/interes_compuesto.php'
        },
        {
            id: 'descuento',
            teoria: '../Teoria/teoria-descuento.php',
            ejemplos: '../Ejemplos/ejemplos_D.php',
            ejercicios: '../Ejercicios/ejercicios-db.php',
            simulador: '../Simuladores/simulador_db.php',
            menu: '../Menus/descuento_bancario.php'
        },
        {
            id: 'amort_ra',
            teoria: '../Teoria/teoria-anualidadA.php',
            ejemplos: '../Ejemplos/ejemplos_amortizacionesra.php',
            ejercicios: '../Ejercicios/ejercicios-aA.php',
            simulador: '../Simuladores/simulador_ra.php',
            menu: '../Menus/amortizacion_con_ra.php'
        },
        {
            id: 'amort_rv',
            teoria: '../Teoria/teoria-anualidadV.php',
            ejemplos: '../Ejemplos/ejemplos_amortizacionesrv.php',
            ejercicios: '../Ejercicios/ejercicios-aV.php',
            simulador: '../Simuladores/simulador_rv.php',
            menu: '../Menus/amortizacion_con_rv.php'
        },
        {
            id: 'fondo_ra',
            teoria: '../Teoria/teoria-fondora.php',
            ejemplos: '../Ejemplos/ejemplos_fondora.php',
            ejercicios: '../Ejercicios/ejercicios-Fa.php',
            simulador: '../Simuladores/simulador_Fra.php',
            menu: '../Menus/fondo_ra.php'
        },
        {
            id: 'fondo_rv',
            teoria: '../Teoria/teoria-fondorv.php',
            ejemplos: '../Ejemplos/ejemplos_fondorv.php',
            ejercicios: '../Ejercicios/ejercicios-Fv.php',
            simulador: '../Simuladores/simulador_Frv.php',
            menu: '../Menus/fondo_rv.php'
        },
        {
            id: 'progresiones',
            teoria: '../Teoria/teoria-progresiones.php',
            ejemplos: '../Ejemplos/ejemplos_progresiones.php',
            ejercicios: '../Ejercicios/ejercicios-progresiones.php',
            simulador: null,
            menu: '../Menus/progresiones.php'
        },
        {
            id: 'fundamentos',
            teoria: '../Teoria/teoria-fundamentos.php',
            ejemplos: null,
            ejercicios: null,
            simulador: null,
            menu: '../Menus/fundamentos.php'
        }
    ];

    function attachStudyCrossNav() {
        const headerBox = document.querySelector('.main-container > .header-box, .main-container header.header-box');
        if (!headerBox || document.querySelector('.mafi-study-nav')) return;

        const path = (window.location.pathname || '').toLowerCase();
        const fileName = path.split('/').pop() || '';
        if (!fileName) return;

        let activeMod = null;
        let activeTab = '';
        for (const mod of STUDY_MODULES) {
            for (const key of ['teoria', 'ejemplos', 'ejercicios']) {
                if (mod[key] && mod[key].toLowerCase().endsWith('/' + fileName)) {
                    activeMod = mod;
                    activeTab = key;
                    break;
                }
            }
            if (activeMod) break;
        }
        if (!activeMod) return;

        const tabs = [];
        if (activeMod.menu) {
            tabs.push(`<a class="mafi-study-tab" href="${activeMod.menu}" title="Menú del módulo"><i class="fas fa-arrow-left" aria-hidden="true"></i> Módulo</a>`);
        }
        if (activeMod.teoria) {
            tabs.push(`<a class="mafi-study-tab${activeTab === 'teoria' ? ' active' : ''}" href="${activeMod.teoria}"><i class="fas fa-book-open" aria-hidden="true"></i> Teoría</a>`);
        }
        if (activeMod.ejemplos) {
            tabs.push(`<a class="mafi-study-tab${activeTab === 'ejemplos' ? ' active' : ''}" href="${activeMod.ejemplos}"><i class="fas fa-lightbulb" aria-hidden="true"></i> Ejemplos</a>`);
        }
        if (activeMod.ejercicios) {
            tabs.push(`<a class="mafi-study-tab${activeTab === 'ejercicios' ? ' active' : ''}" href="${activeMod.ejercicios}"><i class="fas fa-list-check" aria-hidden="true"></i> Ejercicios</a>`);
        }

        const simBtn = activeMod.simulador
            ? `<a class="mafi-study-sim-btn" href="${activeMod.simulador}"><i class="fas fa-calculator" aria-hidden="true"></i> Abrir Simulador</a>`
            : '';

        const nav = document.createElement('nav');
        nav.className = 'mafi-study-nav';
        nav.setAttribute('aria-label', 'Navegación rápida del tema');
        nav.innerHTML = `<div class="mafi-study-tabs">${tabs.join('')}</div>${simBtn}`;
        headerBox.insertAdjacentElement('afterend', nav);
    }

    function attachInteractiveExercises() {
        const container = document.getElementById('ejercicios-contenido');
        if (!container) return;

        // 1. Envolver secciones o bloques de Respuestas en un acordeón colapsable (<details>)
        const answerTargets = [];
        container.querySelectorAll('section[id*="respuesta" i], div.definition-block[id*="respuesta" i]').forEach((el) => {
            if (!answerTargets.some((existing) => existing.contains(el))) {
                answerTargets.push(el);
            }
        });

        answerTargets.forEach((sec) => {
            if (sec.querySelector(':scope > details.ej-answers-spoiler')) return;
            const heading = sec.querySelector(':scope > h2, :scope > h3');
            const summaryTitle = heading ? heading.textContent.trim() : 'Respuestas de los ejercicios';

            const details = document.createElement('details');
            details.className = 'ej-answers-spoiler';
            const summary = document.createElement('summary');
            summary.innerHTML = `<span><i class="fas fa-key me-2" aria-hidden="true"></i>${summaryTitle}</span>`;
            const body = document.createElement('div');
            body.className = 'ej-answers-body';

            const children = Array.from(sec.childNodes);
            children.forEach((node) => {
                if (node === heading) return;
                body.appendChild(node);
            });

            if (heading) heading.remove();
            details.appendChild(summary);
            details.appendChild(body);
            sec.appendChild(details);
        });

        // 2. Checklist de ejercicios resueltos + barra de progreso guardada en localStorage
        const exerciseBlocks = Array.from(container.querySelectorAll('.definition-block')).filter((blk) => {
            if (blk.closest('.ej-answers-spoiler') || (blk.id || '').toLowerCase().includes('respuesta')) return false;
            const h = blk.querySelector('h3, h4');
            if (!h) return false;
            const txt = (h.textContent || '').trim().toLowerCase();
            return !txt.startsWith('respuesta');
        });

        if (exerciseBlocks.length === 0) return;

        const pageKey = 'mafi_ej_progress:' + ((window.location.pathname || 'ejercicios').split('/').pop() || 'ejercicios');
        let saved = {};
        try {
            saved = JSON.parse(localStorage.getItem(pageKey) || '{}') || {};
        } catch (e) {
            saved = {};
        }

        const progressCard = document.createElement('div');
        progressCard.className = 'ej-progress-card';
        progressCard.innerHTML =
            '<div class="ej-progress-info" id="ej-progress-info"></div>' +
            '<div class="ej-progress-track" aria-hidden="true"><div class="ej-progress-fill" id="ej-progress-fill"></div></div>' +
            '<button type="button" class="ej-reset-btn" id="ej-reset-btn"><i class="fas fa-rotate-left me-1" aria-hidden="true"></i>Reiniciar</button>';
        container.prepend(progressCard);

        const updateProgress = () => {
            const total = exerciseBlocks.length;
            const done = exerciseBlocks.filter((_, i) => !!saved[i]).length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const infoEl = document.getElementById('ej-progress-info');
            const fillEl = document.getElementById('ej-progress-fill');
            if (infoEl) infoEl.innerHTML = `<i class="fas fa-tasks me-2" aria-hidden="true"></i>Avance: ${done} / ${total} ejercicios resueltos (${pct}%)`;
            if (fillEl) fillEl.style.width = `${pct}%`;
            try {
                localStorage.setItem(pageKey, JSON.stringify(saved));
            } catch (e) {}
        };

        exerciseBlocks.forEach((blk, idx) => {
            const heading = blk.querySelector('h3, h4');
            if (!heading) return;

            const toolbar = document.createElement('div');
            toolbar.className = 'ej-block-toolbar';
            heading.parentNode.insertBefore(toolbar, heading);
            toolbar.appendChild(heading);

            const label = document.createElement('label');
            label.className = 'ej-check-label';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = !!saved[idx];
            if (cb.checked) blk.classList.add('ej-completed');
            const span = document.createElement('span');
            span.textContent = cb.checked ? 'Resuelto' : 'Marcar resuelto';
            label.appendChild(cb);
            label.appendChild(span);
            toolbar.appendChild(label);

            cb.addEventListener('change', () => {
                saved[idx] = cb.checked;
                blk.classList.toggle('ej-completed', cb.checked);
                span.textContent = cb.checked ? 'Resuelto' : 'Marcar resuelto';
                updateProgress();
            });
        });

        const resetBtn = document.getElementById('ej-reset-btn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                saved = {};
                exerciseBlocks.forEach((blk) => {
                    blk.classList.remove('ej-completed');
                    const cb = blk.querySelector('.ej-check-label input[type="checkbox"]');
                    const sp = blk.querySelector('.ej-check-label span');
                    if (cb) cb.checked = false;
                    if (sp) sp.textContent = 'Marcar resuelto';
                });
                updateProgress();
            });
        }

        updateProgress();
    }

    function attachReadingProgressAndBackToTop() {
        if (!document.querySelector('.mafi-read-progress')) {
            const bar = document.createElement('div');
            bar.className = 'mafi-read-progress';
            bar.setAttribute('aria-hidden', 'true');
            document.body.prepend(bar);

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'mafi-back-to-top';
            btn.setAttribute('aria-label', 'Volver arriba');
            btn.title = 'Volver arriba';
            btn.innerHTML = '<i class="fas fa-arrow-up" aria-hidden="true"></i>';
            document.body.appendChild(btn);

            btn.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });

            const onScroll = () => {
                const docH = document.documentElement.scrollHeight - window.innerHeight;
                const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
                bar.style.width = `${pct}%`;
                btn.classList.toggle('visible', window.scrollY > 320);
            };
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        }
    }

    attachStudyCrossNav();
    attachInteractiveExercises();
    attachReadingProgressAndBackToTop();

    const scrollWithOffset = (target, id) => {
        const y = target.getBoundingClientRect().top + window.scrollY - 95;
        window.scrollTo({ top: y, behavior: 'smooth' });
        history.replaceState(null, '', `#${id}`);
    };

    const attachSpy = (links) => {
        if (links.length === 0) return;

        const targets = [];
        const byId = {};
        links.forEach((a) => {
            const href = a.getAttribute('href') || '';
            if (!href.startsWith('#')) return;
            const id = href.slice(1);
            const el = document.getElementById(id);
            if (!el) return;
            byId[id] = a;
            targets.push(el);
            a.addEventListener('click', (e) => {
                e.preventDefault();
                scrollWithOffset(el, id);
            });
        });

        if (targets.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const link = byId[entry.target.id];
                    if (link && entry.isIntersecting) {
                        links.forEach((l) => l.classList.remove('active'));
                        link.classList.add('active');
                    }
                });
            },
            { rootMargin: '-35% 0px -55% 0px', threshold: 0.01 }
        );

        targets.forEach((el) => observer.observe(el));
    };

    const content =
        document.querySelector('[data-toc-content]') ||
        document.getElementById('teoria-contenido') ||
        document.getElementById('ejemplos-contenido') ||
        document.getElementById('ejercicios-contenido');
    const tocList = document.getElementById('toc-list');

    // Modo manual: índice estático pre-construido (.toc-tree / .toc-nav)
    if (!content || !tocList) {
        const manualLinks = [...document.querySelectorAll('.toc-sidebar a[href^="#"]')];
        attachSpy(manualLinks);
        return;
    }

    const selector =
        content.getAttribute('data-toc-levels') ||
        (content.id === 'ejemplos-contenido' ? 'h2' : 'h2, h3');
    const headings = content.querySelectorAll(selector);
    const usedIds = new Set();

    const slugify = (text) =>
        text
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') || 'seccion';

    headings.forEach((h) => {
        const level = h.tagName.toLowerCase();
        let id = h.id || slugify(h.textContent.trim());
        const base = id;
        let suffix = 2;
        while (usedIds.has(id) || (document.getElementById(id) && document.getElementById(id) !== h)) {
            id = `${base}-${suffix++}`;
        }
        usedIds.add(id);
        h.id = id;

        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `#${id}`;
        a.textContent = h.textContent.trim();
        if (level === 'h3' && selector.includes('h3')) {
            a.classList.add('toc-h3');
        }

        li.appendChild(a);
        tocList.appendChild(li);
    });

    attachSpy([...tocList.querySelectorAll('a')]);
});
