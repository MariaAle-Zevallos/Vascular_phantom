
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 12 - MAIN APPLICATION AND MULTIPHYSICS INTEGRATION
// ============================================================
//
// Estudiante: Maria Alessandra Zevallos Rocano
// Curso: Electricidad y Magnetismo
// Trabajo: Proyecto final
//
// Universidad Nacional Mayor de San Marcos
// Facultad de Ciencias Fisicas
// Escuela Profesional de Fisica
//
// Lima, Peru - 2026
//
// ============================================================


// ============================================================
// 1. CONFIGURACION GENERAL
// ============================================================

export const APP_CONFIG = Object.freeze({

    name: "Magnetic Vascular Phantom",

    version: "1.0.0",

    defaultPreset: "mixed",

    defaultChart: "magneticField",

    autoPlay: false,

    chartRefreshInterval: 500,

    containers: {

        scene: "scene-container",

        controls: "control-panel",

        results: "results-panel",

        warnings: "warnings-panel",

        charts: "scientific-chart",

        loading: "loading-screen",

        error: "error-screen",

        status: "simulation-status",

        fps: "fps-counter",

        time: "simulation-time",

        version: "app-version"

    }

});


// ============================================================
// 2. ESTADO GLOBAL DE LA APLICACION
// ============================================================

let application = null;

let initializationPromise = null;


// ============================================================
// 3. FUNCIONES AUXILIARES
// ============================================================

function getElement(id) {

    return document.getElementById(id);

}


function setText(id, value) {

    const node = getElement(id);

    if (node) {

        node.textContent = String(value);

    }

}


function setVisibility(id, visible) {

    const node = getElement(id);

    if (node) {

        node.hidden = !visible;

    }

}


function formatValue(value, digits = 2) {

    return Number.isFinite(value)

        ? value.toFixed(digits)

        : "--";

}


// ============================================================
// 4. ESTADO DE CARGA
// ============================================================

function showLoading(message, progress = 0) {

    const loading = getElement(

        APP_CONFIG.containers.loading

    );

    if (!loading) return;

    loading.hidden = false;

    const label = getElement("loading-message");

    const bar = getElement("loading-progress");

    if (label) {

        label.textContent = message;

    }

    if (bar) {

        bar.style.width =

            `${Math.max(0, Math.min(100, progress))}%`;

    }

}


function hideLoading() {

    setVisibility(

        APP_CONFIG.containers.loading,

        false

    );

}


// ============================================================
// 5. ESTADO DE LA SIMULACION
// ============================================================

function showStatus(message, type = "ready") {

    const status = getElement(

        APP_CONFIG.containers.status

    );

    if (!status) return;

    status.textContent = message;

    status.dataset.status = type;

}


// ============================================================
// 6. SISTEMA DE DIAGNOSTICO
// ============================================================

function showError(error) {

    console.error(

        "[Magnetic Vascular Phantom]",

        error

    );

    hideLoading();

    showStatus(

        "Error de simulacion",

        "error"

    );

    const screen = getElement(

        APP_CONFIG.containers.error

    );

    const message = error instanceof Error

        ? error.message

        : String(error);

    if (screen) {

        screen.hidden = false;

        const target = getElement("error-message");

        if (target) {

            target.textContent = message;

        } else {

            screen.textContent = message;

        }

    } else {

        const fallback = document.createElement("pre");

        fallback.textContent =

            "Error al iniciar el laboratorio:\n" +

            message +

            "\nRevisar la consola del navegador (F12).";

        fallback.style.padding = "20px";

        document.body.appendChild(fallback);

    }

}


// ============================================================
// 7. CARGA DE MODULOS
// ============================================================
//
// La importacion dinamica permite capturar errores
// cuando falta un archivo o una dependencia.
//
// ============================================================

async function loadModules() {

    const paths = [

        ["parameters", "./parameters.js"],

        ["electromagnetism", "./electromagnetism.js"],

        ["gradient", "./gradient.js"],

        ["torque", "./torque.js"],

        ["mechanics", "./mechanics.js"],

        ["fluid", "./fluid.js"],

        ["thermal", "./thermal.js"],

        ["geometry", "./geometry.js"],

        ["animation", "./animation.js"],

        ["charts", "./charts.js"],

        ["controls", "./controls.js"]

    ];

    const modules = {};

    for (let i = 0; i < paths.length; i++) {

        const [name, path] = paths[i];

        showLoading(

            `Cargando ${name}.js...`,

            5 + 45 * i / paths.length

        );

        try {

            modules[name] = await import(path);

        } catch (error) {

            throw new Error(

                `No se pudo cargar ${path}. ` +

                error.message

            );

        }

    }

    return modules;

}


// ============================================================
// 8. VALIDACION DE LA INTERFAZ HTML
// ============================================================

function validateHTML() {

    const required = [

        APP_CONFIG.containers.scene,

        APP_CONFIG.containers.controls,

        APP_CONFIG.containers.results,

        APP_CONFIG.containers.warnings,

        APP_CONFIG.containers.charts

    ];

    const missing = required.filter(

        id => !getElement(id)

    );

    if (missing.length) {

        throw new Error(

            "Faltan contenedores HTML: " +

            missing.join(", ")

        );

    }

    return true;

}


// ============================================================
// 9. COMPROBACION DE WEBGL
// ============================================================

function supportsWebGL() {

    try {

        const canvas = document.createElement("canvas");

        const context = canvas.getContext("webgl2");

        if (!context) return false;

        const extension = context.getExtension(

            "WEBGL_lose_context"

        );

        extension?.loseContext();

        return true;

    } catch {

        return false;

    }

}


// ============================================================
// 10. ACTUALIZACION DE INDICADORES
// ============================================================

function updateIndicators(app) {

    if (!app?.engine) return;

    const engine = app.engine;

    const state = engine.state;

    setText(

        APP_CONFIG.containers.fps,

        `${formatValue(engine.fps, 0)} FPS`

    );

    setText(

        APP_CONFIG.containers.time,

        `${formatValue(state.time, 2)} s`

    );

    setText(

        APP_CONFIG.containers.version,

        `v${APP_CONFIG.version}`

    );

    if (state.running && engine.active) {

        showStatus(

            "Simulacion en ejecucion",

            "running"

        );

    } else if (engine.active) {

        showStatus(

            "Simulacion pausada",

            "paused"

        );

    } else {

        showStatus(

            "Motor detenido",

            "stopped"

        );

    }

}


// ============================================================
// 11. ACTUALIZACION DE LA INTERFAZ
// ============================================================

function updateInterface(app) {

    if (!app || app.disposed) return;

    if (app.controls) {

        app.modules.controls.updateControls(

            app.controls

        );

    }

    updateIndicators(app);

    if (app.charts) {

        Promise.resolve(

            app.modules.charts.updateCharts(

                app.charts

            )

        ).catch(error => {

            console.error(

                "Error al actualizar la grafica:",

                error

            );

        });

    }

}


// ============================================================
// 12. EVENTOS DE LA APLICACION
// ============================================================

function bindEvent(app, target, event, callback) {

    if (!target) return;

    target.addEventListener(event, callback);

    app.listeners.push({

        target,

        event,

        callback

    });

}


function bindButton(app, id, callback) {

    const button = getElement(id);

    if (!button) return;

    bindEvent(app, button, "click", () => {

        try {

            const result = callback();

            if (result instanceof Promise) {

                result.catch(error => {

                    console.error(error);

                    showStatus(

                        error.message,

                        "warning"

                    );

                });

            }

        } catch (error) {

            console.error(error);

            showStatus(

                error.message,

                "warning"

            );

        }

    });

}


// ============================================================
// 13. PANTALLA COMPLETA
// ============================================================

async function toggleFullscreen(app) {

    const container = app.view.container;

    const target = getElement("scene-panel") ||

        container;

    if (document.fullscreenElement) {

        await document.exitFullscreen();

    } else if (target.requestFullscreen) {

        await target.requestFullscreen();

    }

}


// ============================================================
// 14. CAPTURA DE LA SIMULACION 3D
// ============================================================

export function downloadScenePNG(

    app = application

) {

    if (!app?.view || app.disposed) {

        return false;

    }

    const {

        renderer,

        scene,

        camera

    } = app.view;

    // Se renderiza inmediatamente antes de exportar.

    renderer.render(scene, camera);

    const url = renderer.domElement.toDataURL(

        "image/png"

    );

    const link = document.createElement("a");

    link.href = url;

    link.download =

        `phantom_3D_${app.state.time.toFixed(2)}s.png`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    return true;

}


// ============================================================
// 15. CONTROLES RAPIDOS
// ============================================================
//
// Los botones son opcionales.
// Se conectaran si existen en el HTML.
//
// ============================================================

function bindToolbar(app) {

    const {

        animation,

        geometry,

        charts

    } = app.modules;

    const engine = app.engine;

    bindButton(

        app,

        "btn-play",

        () => {

            animation.playSimulation(engine);

            updateInterface(app);

        }

    );

    bindButton(

        app,

        "btn-pause",

        () => {

            animation.pauseSimulation(engine);

            updateInterface(app);

        }

    );

    bindButton(

        app,

        "btn-reset",

        () => {

            animation.resetSimulation(engine);

            updateInterface(app);

        }

    );

    bindButton(

        app,

        "btn-camera",

        () => {

            app.state.visual.followCatheter = false;

            geometry.resetCamera(app.view);

            updateInterface(app);

        }

    );

    bindButton(

        app,

        "btn-fullscreen",

        () => toggleFullscreen(app)

    );

    bindButton(

        app,

        "btn-screenshot",

        () => downloadScenePNG(app)

    );

    bindButton(

        app,

        "btn-export",

        () => animation.downloadSimulationCSV(engine)

    );

    bindButton(

        app,

        "btn-refresh-chart",

        () => {

            if (app.charts) {

                return charts.refreshCharts(

                    app.charts

                );

            }

        }

    );

    bindButton(

        app,

        "btn-chart-png",

        () => {

            if (app.charts) {

                return charts.downloadChartPNG(

                    app.charts

                );

            }

        }

    );

}


// ============================================================
// 16. ATAJOS DE TECLADO
// ============================================================
//
// Espacio: reproducir / pausar.
// R: reiniciar simulacion.
// C: restablecer camara.
// F: pantalla completa.
//
// ============================================================

function bindKeyboard(app) {

    const handler = event => {

        const tag = event.target?.tagName;

        if (

            ["INPUT", "SELECT", "TEXTAREA", "BUTTON"]

                .includes(tag) ||

            event.target?.isContentEditable ||

            event.ctrlKey ||

            event.altKey ||

            event.metaKey ||

            event.repeat

        ) {

            return;

        }

        const engine = app.engine;

        const animation = app.modules.animation;

        const geometry = app.modules.geometry;

        switch (event.key.toLowerCase()) {

            case " ":

                event.preventDefault();

                if (app.state.running) {

                    animation.pauseSimulation(engine);

                } else {

                    animation.playSimulation(engine);

                }

                break;

            case "r":

                animation.resetSimulation(engine);

                break;

            case "c":

                app.state.visual.followCatheter = false;

                geometry.resetCamera(app.view);

                break;

            case "f":

                toggleFullscreen(app).catch(

                    console.error

                );

                break;

            default:

                return;

        }

        updateInterface(app);

    };

    bindEvent(app, document, "keydown", handler);

}


// ============================================================
// 17. PERDIDA DEL CONTEXTO GRAFICO
// ============================================================

function bindGraphicsEvents(app) {

    const canvas = app.view.renderer.domElement;

    bindEvent(

        app,

        canvas,

        "webglcontextlost",

        event => {

            event.preventDefault();

            app.modules.animation.stopAnimation(

                app.engine

            );

            showError(

                new Error(

                    "Se perdio el contexto WebGL. " +

                    "Recarga la pagina para reiniciar."

                )

            );

        }

    );

    bindEvent(

        app,

        document,

        "fullscreenchange",

        () => {

            app.modules.geometry.resizeScene(

                app.view

            );

        }

    );

}


// ============================================================
// 18. VALIDACION CIENTIFICA
// ============================================================
//
// Ejecuta las comprobaciones internas desarrolladas
// en los modulos anteriores.
//
// No sustituye una validacion experimental.
//
// ============================================================

export function runScientificDiagnostics(

    app = application

) {

    if (!app) return null;

    const { modules, state } = app;

    const tests = {

        magnetic: () =>

            modules.electromagnetism

                .validateMagneticField(state),

        force: () =>

            modules.gradient

                .validateMagneticForce(state),

        torque: () =>

            modules.torque

                .validateMagneticTorque(state),

        mechanics: () =>

            modules.mechanics

                .validateMechanicalModel(state),

        fluid: () =>

            modules.fluid

                .validateFlowProfile(state),

        thermal: () =>

            state.electromagnetism.coils.map(

                coil => modules.thermal

                    .validateThermalModel(coil)

            )

    };

    const results = {};

    for (const [name, test] of Object.entries(tests)) {

        try {

            results[name] = test();

        } catch (error) {

            results[name] = {

                valid: false,

                error: error.message

            };

        }

    }

    console.group("Scientific diagnostics");

    console.log(results);

    console.groupEnd();

    return results;

}


// ============================================================
// 19. INICIALIZACION DE LA APLICACION
// ============================================================

async function initializeApplication() {

    setVisibility(

        APP_CONFIG.containers.error,

        false

    );

    showLoading(

        "Inicializando laboratorio virtual...",

        0

    );

    const app = {

        modules: null,

        state: null,

        view: null,

        engine: null,

        charts: null,

        controls: null,

        listeners: [],

        disposed: false

    };

    try {

        validateHTML();

        if (!supportsWebGL()) {

            throw new Error(

                "WebGL 2 no esta disponible. " +

                "Comprueba la aceleracion grafica " +

                "de tu navegador."

            );

        }

        // Carga de todos los modelos.

        app.modules = await loadModules();

        const {

            parameters,

            geometry,

            animation,

            charts,

            controls

        } = app.modules;

        // Creacion del estado fisico.

        showLoading(

            "Configurando parametros fisicos...",

            55

        );

        app.state = parameters.createSimulationState(

            APP_CONFIG.defaultPreset

        );

        app.state.running = APP_CONFIG.autoPlay;

        // Construccion de la escena tridimensional.

        showLoading(

            "Construyendo el phantom vascular 3D...",

            65

        );

        app.view = geometry.createScene(

            getElement(APP_CONFIG.containers.scene),

            app.state

        );

        // Motor temporal.

        showLoading(

            "Inicializando modelos multifisicos...",

            75

        );

        app.engine = animation.createAnimationEngine(

            app.state,

            app.view,

            {

                onFrame: () => {

                    updateInterface(app);

                },

                onError: error => {

                    showError(error);

                }

            }

        );

        // Sistema de graficas.
        // Si Plotly falla, la escena 3D puede continuar.

        showLoading(

            "Preparando graficas cientificas...",

            85

        );

        let chartError = null;

        try {

            app.charts = charts.createCharts(

                getElement(

                    APP_CONFIG.containers.charts

                ),

                app.engine

            );

            app.charts.type = APP_CONFIG.defaultChart;

            app.charts.updateInterval =

                APP_CONFIG.chartRefreshInterval;

            await charts.renderChart(app.charts);

        } catch (error) {

            console.warn(

                "Sistema de graficas no disponible:",

                error

            );

            chartError = error.message;

            if (app.charts) {

                try {

                    charts.disposeCharts(app.charts);

                } catch {

                    // La escena 3D sigue disponible.

                }

            }

            app.charts = null;

            setText(

                APP_CONFIG.containers.charts,

                `Graficas no disponibles: ${chartError}`

            );

        }

        // Panel de controles.

        showLoading(

            "Construyendo panel interactivo...",

            95

        );

        app.controls = controls.createControls(

            getElement(

                APP_CONFIG.containers.controls

            ),

            app.engine,

            app.charts,

            {

                results:

                    APP_CONFIG.containers.results,

                warnings:

                    APP_CONFIG.containers.warnings

            }

        );

        // Eventos de la interfaz.

        bindToolbar(app);

        bindKeyboard(app);

        bindGraphicsEvents(app);

        // Arranque del motor grafico.

        application = app;

        animation.startAnimation(app.engine);

        updateInterface(app);

        showLoading(

            "Laboratorio preparado",

            100

        );

        hideLoading();

        // Redimensionar tras ocultar la pantalla de carga.

        geometry.resizeScene(app.view);

        geometry.renderScene(app.view, app.state);

        // Acceso de depuracion desde la consola.

        globalThis.PhantomLab = {

            app,

            state: app.state,

            engine: app.engine,

            modules: app.modules,

            diagnostics: () =>

                runScientificDiagnostics(app),

            refresh: () =>

                animation.refreshSimulation(app.engine),

            exportCSV: () =>

                animation.downloadSimulationCSV(

                    app.engine

                ),

            screenshot: () =>

                downloadScenePNG(app)

        };

        console.info(

            "Magnetic Vascular Phantom " +

            APP_CONFIG.version +

            " inicializado."

        );

        console.info(

            "Diagnostico: PhantomLab.diagnostics()"

        );

        return app;

    } catch (error) {

        disposeApplication(app);

        throw error;

    }

}


// ============================================================
// 20. INICIAR EL LABORATORIO
// ============================================================

export function initializeLab() {

    if (application && !application.disposed) {

        return Promise.resolve(application);

    }

    if (initializationPromise) {

        return initializationPromise;

    }

    initializationPromise = initializeApplication()

        .catch(error => {

            showError(error);

            return null;

        })

        .finally(() => {

            initializationPromise = null;

        });

    return initializationPromise;

}


// ============================================================
// 21. LIBERACION DE RECURSOS
// ============================================================

function disposeApplication(app) {

    if (!app || app.disposed) return;

    app.disposed = true;

    for (const item of app.listeners) {

        item.target.removeEventListener(

            item.event,

            item.callback

        );

    }

    app.listeners.length = 0;

    const modules = app.modules;

    if (!modules) return;

    const tasks = [

        () => {

            if (app.engine) {

                modules.animation.disposeAnimation(

                    app.engine

                );

            }

        },

        () => {

            if (app.controls) {

                modules.controls.disposeControls(

                    app.controls

                );

            }

        },

        () => {

            if (app.charts) {

                modules.charts.disposeCharts(

                    app.charts

                );

            }

        },

        () => {

            if (app.view) {

                modules.geometry.disposeScene(

                    app.view

                );

            }

        }

    ];

    for (const task of tasks) {

        try {

            task();

        } catch (error) {

            console.warn(

                "Error durante la limpieza:",

                error

            );

        }

    }

    if (application === app) {

        application = null;

        delete globalThis.PhantomLab;

    }

}


// ============================================================
// 22. DETENER EL LABORATORIO
// ============================================================

export function disposeLab() {

    if (application) {

        disposeApplication(application);

    }

}


// ============================================================
// 23. OBTENER ESTADO ACTUAL
// ============================================================

export function getApplication() {

    return application;

}


// ============================================================
// 24. ARRANQUE AUTOMATICO
// ============================================================

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeLab,

        { once: true }

    );

} else {

    initializeLab();

}


// ============================================================
// 25. CIERRE DE LA PAGINA
// ============================================================

window.addEventListener("pagehide", event => {

    if (!event.persisted) {

        disposeLab();

    }

});


// ============================================================
// FIN DEL MODULO PRINCIPAL
// ============================================================
