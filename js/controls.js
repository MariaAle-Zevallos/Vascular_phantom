
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 11 - INTERACTIVE CONTROL PANEL
// ============================================================
//
// Estudiante: Maria Alessandra Zevallos Rocano
// Curso: Electricidad y Magnetismo
// Proyecto final
//
// Universidad Nacional Mayor de San Marcos
// Facultad de Ciencias Fisicas
// Escuela Profesional de Fisica
//
// Lima, Peru - 2026
//
// ============================================================

import { PAIR_PRESETS } from "./parameters.js";

import {
    reverseMicrocoilPolarity,
    setAutomaticPolarity
} from "./torque.js";

import {
    setFluid,
    setPumpEnabled,
    setPumpMode,
    setMeanFlow,
    setHeartRate
} from "./fluid.js";

import {
    initializeThermalState,
    resetThermalState
} from "./thermal.js";

import {
    resetCamera,
    topView,
    frontView,
    sideView,
    setFieldLinesVisible
} from "./geometry.js";

import {
    catheterMotionLimits,
    setCatheterPositionCM,
    setCatheterSpeed,
    setAutomaticMotion,
    setPlaybackSpeed,
    playSimulation,
    pauseSimulation,
    resetSimulation,
    stepSimulation,
    reverseCatheterDirection,
    refreshSimulation,
    changeSimulationPreset,
    clearSimulationHistory,
    downloadSimulationCSV
} from "./animation.js";

import {
    CHART_CATALOG,
    selectChart,
    refreshCharts,
    downloadChartPNG,
    downloadChartSVG,
    downloadChartCSV
} from "./charts.js";


// ============================================================
// 1. FUNCIONES AUXILIARES
// ============================================================

function element(tag, className = "", text = "") {

    const node = document.createElement(tag);

    if (className) node.className = className;

    if (text !== "") node.textContent = text;

    return node;

}

function formatNumber(value, digits = 2) {

    return Number.isFinite(value)
        ? value.toFixed(digits)
        : "No disponible";

}

function clamp(value, min, max) {

    return Math.max(min, Math.min(max, value));

}

function scaledValue(value, factor) {

    return Number.isFinite(value)
        ? value * factor
        : null;

}

function resolveContainer(value) {

    return typeof value === "string"
        ? document.getElementById(value)
        : value || null;

}


// ============================================================
// 2. MENSAJES Y GESTION DE ERRORES
// ============================================================

function showMessage(panel, message, type = "info") {

    panel.status.textContent = message;

    panel.status.dataset.type = type;

}

function executeAction(panel, action) {

    try {

        const result = action();

        if (result instanceof Promise) {

            result.catch(error => {

                console.error(error);

                showMessage(
                    panel,
                    error.message,
                    "error"
                );

            });

        }

        return result;

    } catch (error) {

        console.error(error);

        showMessage(
            panel,
            error.message,
            "error"
        );

        return null;

    }

}


// ============================================================
// 3. ACTUALIZACION DE PARAMETROS
// ============================================================

function parameterChanged(panel) {

    panel.dirty = true;

    const engine = panel.engine;

    // Si la simulacion esta corriendo, el motor
    // temporal actualiza los modelos fisicos.

    if (engine.active && engine.state.running) {

        return;

    }

    // Permite actualizar parametros estando en pausa.

    if (panel.refreshFrame !== null) return;

    panel.refreshFrame = requestAnimationFrame(() => {

        panel.refreshFrame = null;

        if (panel.disposed) return;

        executeAction(panel, () => {

            refreshSimulation(engine);

            updateControls(panel);

        });

    });

}


// ============================================================
// 4. CONSTRUCCION DE SECCIONES
// ============================================================

function createSection(panel, title, open = false) {

    const section = element(
        "details",
        "control-section"
    );

    section.open = open;

    const summary = element(
        "summary",
        "control-section-title",
        title
    );

    const content = element(
        "div",
        "control-section-content"
    );

    section.append(summary, content);

    panel.container.appendChild(section);

    return content;

}

function createSubtitle(parent, title) {

    const heading = element(
        "h4",
        "control-subtitle",
        title
    );

    parent.appendChild(heading);

    return heading;

}

function createNote(parent, message) {

    const note = element(
        "p",
        "control-note",
        message
    );

    parent.appendChild(note);

    return note;

}


// ============================================================
// 5. CONTROLES DESLIZANTES
// ============================================================

function createSlider(panel, parent, config) {

    const wrapper = element(
        "div",
        "control-field"
    );

    const label = element(
        "label",
        "control-label"
    );

    const name = element(
        "span",
        "",
        config.label
    );

    const output = element(
        "output",
        "control-value"
    );

    const input = element(
        "input",
        "control-range"
    );

    input.type = "range";

    input.min = config.min;

    input.max = config.max;

    input.step = config.step;

    input.setAttribute(
        "aria-label",
        config.label
    );

    label.append(name, output);

    function synchronize() {

        if (config.dynamicLimits) {

            const limits = config.dynamicLimits();

            input.min = limits.min;

            input.max = limits.max;

            input.disabled = limits.valid === false;

        }

        const value = config.get();

        if (Number.isFinite(value)) {

            if (document.activeElement !== input) {

                input.value = clamp(
                    value,
                    Number(input.min),
                    Number(input.max)
                );

            }

        }

        output.textContent =
            formatNumber(value, config.digits ?? 2) +
            (config.unit ? ` ${config.unit}` : "");

    }

    input.addEventListener("input", () => {

        executeAction(panel, () => {

            config.set(Number(input.value));

            synchronize();

            parameterChanged(panel);

        });

    });

    input.addEventListener("blur", synchronize);

    wrapper.append(label, input);

    parent.appendChild(wrapper);

    panel.bindings.push(synchronize);

    synchronize();

    return input;

}


// ============================================================
// 6. CAMPOS NUMERICOS
// ============================================================

function createNumberInput(panel, parent, config) {

    const wrapper = element(
        "div",
        "control-field"
    );

    const label = element(
        "label",
        "control-label",
        config.label
    );

    const input = element(
        "input",
        "control-number"
    );

    input.type = "number";

    input.min = config.min ?? 0;

    input.max = config.max ?? 100000;

    input.step = config.step ?? "any";

    input.placeholder = "Sin medir";

    input.setAttribute(
        "aria-label",
        config.label
    );

    function synchronize() {

        if (document.activeElement === input) return;

        const value = config.get();

        input.value = Number.isFinite(value)
            ? String(value)
            : "";

    }

    input.addEventListener("change", () => {

        executeAction(panel, () => {

            if (input.value.trim() === "") {

                config.set(null);

            } else {

                const value = Number(input.value);

                if (
                    !Number.isFinite(value) ||
                    value < Number(input.min) ||
                    value > Number(input.max)
                ) {

                    throw new Error(
                        "Valor numerico fuera del intervalo"
                    );

                }

                config.set(value);

            }

            parameterChanged(panel);

        });

    });

    input.addEventListener("blur", synchronize);

    wrapper.append(label, input);

    parent.appendChild(wrapper);

    panel.bindings.push(synchronize);

    synchronize();

    return input;

}


// ============================================================
// 7. INTERRUPTORES
// ============================================================

function createCheckbox(panel, parent, config) {

    const label = element(
        "label",
        "control-checkbox"
    );

    const input = document.createElement("input");

    input.type = "checkbox";

    const text = element(
        "span",
        "",
        config.label
    );

    label.append(input, text);

    parent.appendChild(label);

    function synchronize() {

        input.checked = Boolean(config.get());

    }

    input.addEventListener("change", () => {

        executeAction(panel, () => {

            config.set(input.checked);

            parameterChanged(panel);

        });

    });

    panel.bindings.push(synchronize);

    synchronize();

    return input;

}


// ============================================================
// 8. SELECTORES
// ============================================================

function createSelect(panel, parent, config) {

    const wrapper = element(
        "div",
        "control-field"
    );

    const label = element(
        "label",
        "control-label",
        config.label
    );

    const select = element(
        "select",
        "control-select"
    );

    select.setAttribute(
        "aria-label",
        config.label
    );

    for (const option of config.options) {

        const item = document.createElement("option");

        item.value = option.value;

        item.textContent = option.label;

        select.appendChild(item);

    }

    function synchronize() {

        select.value = String(config.get());

    }

    select.addEventListener("change", () => {

        executeAction(panel, async () => {

            await config.set(select.value);

            parameterChanged(panel);

            updateControls(panel);

        });

    });

    wrapper.append(label, select);

    parent.appendChild(wrapper);

    panel.bindings.push(synchronize);

    synchronize();

    return select;

}


// ============================================================
// 9. BOTONES
// ============================================================

function createButton(
    panel,
    parent,
    label,
    action,
    primary = false
) {

    const button = element(

        "button",

        primary
            ? "control-button primary"
            : "control-button",

        label

    );

    button.type = "button";

    button.addEventListener("click", () => {

        executeAction(panel, action);

    });

    parent.appendChild(button);

    return button;

}

function createButtonRow(parent) {

    const row = element(
        "div",
        "control-button-row"
    );

    parent.appendChild(row);

    return row;

}


// ============================================================
// 10. GENERADOR SIMPLIFICADO DE SLIDERS
// ============================================================

function addSlider(
    panel,
    parent,
    label,
    min,
    max,
    step,
    unit,
    get,
    set,
    digits = 2
) {

    return createSlider(panel, parent, {

        label,

        min,

        max,

        step,

        unit,

        get,

        set,

        digits

    });

}


// ============================================================
// 11. CONTROLES ELECTROMAGNETICOS
// ============================================================

function buildElectromagneticControls(panel) {

    const state = panel.engine.state;

    const section = createSection(
        panel,
        "01 · Electromagnetismo",
        true
    );

    createCheckbox(panel, section, {

        label: "Activar campo magnetico externo",

        get: () => state.electromagnetism.enabled,

        set: value => {

            state.electromagnetism.enabled = value;

        }

    });

    createSelect(panel, section, {

        label: "Configuracion de bobinas",

        options: [

            ...Object.entries(PAIR_PRESETS).map(
                ([value, preset]) => ({
                    value,
                    label: preset.name
                })
            ),

            {
                value: "custom",
                label: "Configuracion personalizada"
            }

        ],

        get: () => state.electromagnetism.preset,

        set: value => {

            if (value === "custom") {

                state.electromagnetism.preset = value;

                return;

            }

            changeSimulationPreset(
                panel.engine,
                value
            );

        }

    });

    addSlider(
        panel, section,
        "Separacion libre entre bobinas",
        2, 30, 0.5, "cm",

        () => state.electromagnetism.gap * 100,

        value => {

            state.electromagnetism.gap = value / 100;

            state.electromagnetism.preset = "custom";

        },

        1
    );

    // Parametros independientes para cada bobina.

    for (let index = 0; index < 2; index++) {

        createSubtitle(
            section,
            `Bobina externa ${index + 1}`
        );

        const coil = () =>
            state.electromagnetism.coils[index];

        function markCustom() {

            state.electromagnetism.preset = "custom";

        }

        function changeGeometry(key, value) {

            coil()[key] = value;

            coil().measuredResistance20C = null;

            markCustom();

        }

        createCheckbox(panel, section, {

            label: `Activar bobina ${index + 1}`,

            get: () => coil().enabled,

            set: value => {

                coil().enabled = value;

                markCustom();

            }

        });

        addSlider(
            panel, section,
            "Numero de espiras",
            1, 3000, 1, "espiras",

            () => coil().turns,

            value => changeGeometry(
                "turns",
                Math.round(value)
            ),

            0
        );

        addSlider(
            panel, section,
            "Corriente electrica",
            -5, 5, 0.05, "A",

            () => coil().current,

            value => {

                coil().current = value;

            }
        );

        addSlider(
            panel, section,
            "Radio medio",
            2, 15, 0.5, "cm",

            () => coil().radius * 100,

            value => changeGeometry(
                "radius",
                value / 100
            ),

            1
        );

        addSlider(
            panel, section,
            "Longitud del bobinado",
            0.5, 35, 0.5, "cm",

            () => coil().length * 100,

            value => changeGeometry(
                "length",
                value / 100
            ),

            1
        );

        createNumberInput(panel, section, {

            label: "Diametro del cobre (mm)",

            min: 0.01,

            max: 10,

            step: 0.01,

            get: () => scaledValue(
                coil().wireDiameter,
                1000
            ),

            set: value => {

                coil().wireDiameter =
                    value === null
                        ? null
                        : value / 1000;

                coil().measuredResistance20C = null;

            }

        });

        createNumberInput(panel, section, {

            label: "Resistencia medida a 20 C (ohm)",

            min: 0.001,

            max: 100000,

            step: 0.001,

            get: () => coil().measuredResistance20C,

            set: value => {

                coil().measuredResistance20C = value;

            }

        });

        createButton(

            panel,

            section,

            `Invertir polaridad de bobina ${index + 1}`,

            () => {

                coil().current *= -1;

                parameterChanged(panel);

                updateControls(panel);

            }

        );

    }

    createNote(

        section,

        "Las corrientes y espiras son parametros " +
        "teoricos. No representan limites seguros " +
        "del montaje experimental."

    );

}


// ============================================================
// 12. CONTROLES DE LA MICROBOBINA
// ============================================================

function buildMicrocoilControls(panel) {

    const state = panel.engine.state;

    const section = createSection(
        panel,
        "02 · Microbobina distal",
        true
    );

    createCheckbox(panel, section, {

        label: "Activar microbobina",

        get: () => state.microcoil.enabled,

        set: value => {

            state.microcoil.enabled = value;

        }

    });

    addSlider(
        panel, section,
        "Numero de espiras centrales",
        1, 100, 1, "espiras",

        () => state.microcoil.turns,

        value => {

            state.microcoil.turns = Math.round(value);

        },

        0
    );

    addSlider(
        panel, section,
        "Corriente central",
        -100, 100, 1, "mA",

        () => state.microcoil.current * 1000,

        value => {

            state.microcoil.current = value / 1000;

        },

        0
    );

    addSlider(
        panel, section,
        "Radio de la microbobina",
        0.1, 1, 0.05, "mm",

        () => state.microcoil.radius * 1000,

        value => {

            state.microcoil.radius = value / 1000;

        }
    );

    addSlider(
        panel, section,
        "Longitud de la microbobina",
        1, 15, 0.5, "mm",

        () => state.microcoil.length * 1000,

        value => {

            state.microcoil.length = value / 1000;

        },

        1
    );

    createCheckbox(panel, section, {

        label: "Inversion automatica de polaridad",

        get: () => state.microcoil.automaticPolarity,

        set: value => {

            setAutomaticPolarity(
                state,
                value,
                state.microcoil.polarityInterval
            );

        }

    });

    addSlider(
        panel, section,
        "Intervalo de inversion",
        0.5, 10, 0.5, "s",

        () => state.microcoil.polarityInterval,

        value => {

            setAutomaticPolarity(
                state,
                state.microcoil.automaticPolarity,
                value
            );

        },

        1
    );

    createButton(
        panel,
        section,
        "Invertir polaridad central",

        () => {

            reverseMicrocoilPolarity(state);

            parameterChanged(panel);

            updateControls(panel);

        }
    );

    createNote(
        section,
        "La corriente central es un parametro simulado. " +
        "Su valor experimental requiere caracterizacion termica."
    );

}


// ============================================================
// 13. CONTROLES MECANICOS
// ============================================================

function buildMechanicalControls(panel) {

    const state = panel.engine.state;

    const section = createSection(
        panel,
        "03 · Mecanica del cateter"
    );

    addSlider(
        panel, section,
        "Modulo de Young",
        0.05, 100, 0.05, "MPa",

        () => state.catheter.youngModulus / 1e6,

        value => {

            state.catheter.youngModulus = value * 1e6;

        }
    );

    const materials = createButtonRow(section);

    const presets = [

        ["Flexible", 0.05],

        ["Referencia", 1],

        ["Rigido", 10],

        ["Muy rigido", 100]

    ];

    for (const [name, value] of presets) {

        createButton(
            panel,
            materials,
            name,

            () => {

                state.catheter.youngModulus =
                    value * 1e6;

                parameterChanged(panel);

                updateControls(panel);

            }
        );

    }

    addSlider(
        panel, section,
        "Longitud flexible",
        1, 10, 0.5, "cm",

        () => state.catheter.flexibleLength * 100,

        value => {

            state.catheter.flexibleLength = value / 100;

            const limits = catheterMotionLimits(state);

            if (limits.valid) {

                state.catheter.position = clamp(
                    state.catheter.position,
                    limits.minimum,
                    limits.maximum
                );

            }

        },

        1
    );

    addSlider(
        panel, section,
        "Diametro exterior",
        0.5, 4, 0.05, "mm",

        () => state.catheter.outerDiameter * 1000,

        value => {

            const diameter = value / 1000;

            state.catheter.outerDiameter = diameter;

            if (
                state.catheter.innerDiameter >= diameter
            ) {

                state.catheter.innerDiameter =
                    Math.max(0, diameter - 0.00005);

            }

        }
    );

    createSlider(panel, section, {

        label: "Diametro interior",

        min: 0,

        max: 3.95,

        step: 0.05,

        unit: "mm",

        dynamicLimits: () => ({

            min: 0,

            max: Math.max(
                0,
                state.catheter.outerDiameter * 1000 - 0.05
            ),

            valid: true

        }),

        get: () => state.catheter.innerDiameter * 1000,

        set: value => {

            state.catheter.innerDiameter = Math.min(
                value / 1000,
                state.catheter.outerDiameter - 0.00005
            );

        }

    });

    createSlider(panel, section, {

        label: "Posicion longitudinal",

        min: -20,

        max: 25,

        step: 0.1,

        unit: "cm",

        digits: 1,

        dynamicLimits: () => {

            const limits = catheterMotionLimits(state);

            return {

                min: limits.minimum_cm,

                max: limits.maximum_cm,

                valid: limits.valid

            };

        },

        get: () => state.catheter.position * 100,

        set: value => {

            setCatheterPositionCM(state, value);

        }

    });

    addSlider(
        panel, section,
        "Velocidad de avance impuesta",
        0, 10, 0.1, "cm/s",

        () => state.catheter.advanceSpeed * 100,

        value => setCatheterSpeed(state, value),

        1
    );

    createCheckbox(panel, section, {

        label: "Movimiento automatico",

        get: () => state.catheter.automaticMotion,

        set: value => setAutomaticMotion(state, value)

    });

    createButton(
        panel,
        section,
        "Invertir sentido de avance",

        () => {

            reverseCatheterDirection(panel.engine);

        }
    );

    createNote(
        section,
        "El movimiento longitudinal es impuesto. " +
        "La flexion se calcula mediante equilibrio " +
        "magnetomecanico."
    );

}


// ============================================================
// 14. DINAMICA DE FLUIDOS
// ============================================================

function buildFluidControls(panel) {

    const state = panel.engine.state;

    const section = createSection(
        panel,
        "04 · Dinamica de fluidos"
    );

    createCheckbox(panel, section, {

        label: "Activar bomba de recirculacion",

        get: () => state.pump.enabled,

        set: value => setPumpEnabled(state, value)

    });

    createSelect(panel, section, {

        label: "Fluido de trabajo",

        options: [

            {
                value: "water",
                label: "Agua"
            },

            {
                value: "blood",
                label: "Sangre - modelo aproximado"
            }

        ],

        get: () => state.pump.fluid,

        set: value => setFluid(state, value)

    });

    createSelect(panel, section, {

        label: "Modo de bombeo",

        options: [

            {
                value: "continuous",
                label: "Flujo continuo"
            },

            {
                value: "pulsatile",
                label: "Flujo pulsatil"
            }

        ],

        get: () => state.pump.mode,

        set: value => setPumpMode(state, value)

    });

    addSlider(
        panel, section,
        "Caudal medio",
        0, 10, 0.1, "L/min",

        () => state.pump.meanFlow * 60000,

        value => setMeanFlow(state, value),

        1
    );

    addSlider(
        panel, section,
        "Frecuencia cardiaca",
        40, 180, 1, "BPM",

        () => state.pump.heartRate,

        value => setHeartRate(state, value),

        0
    );

    addSlider(
        panel, section,
        "Amplitud de pulsacion",
        0, 100, 5, "%",

        () => state.pump.amplitude * 100,

        value => {

            state.pump.amplitude = value / 100;

        },

        0
    );

    createSubtitle(
        section,
        "Geometria vascular"
    );

    addSlider(
        panel, section,
        "Longitud del phantom",
        30, 100, 1, "cm",

        () => state.vessel.length * 100,

        value => {

            state.vessel.length = value / 100;

            const limits = catheterMotionLimits(state);

            if (limits.valid) {

                state.catheter.position = clamp(
                    state.catheter.position,
                    limits.minimum,
                    limits.maximum
                );

            }

        },

        0
    );

    addSlider(
        panel, section,
        "Diametro interior vascular",
        0.5, 3, 0.1, "cm",

        () => state.vessel.innerDiameter * 100,

        value => {

            state.vessel.innerDiameter = value / 100;

        },

        1
    );

    addSlider(
        panel, section,
        "Espesor de pared",
        0.5, 3, 0.1, "mm",

        () => state.vessel.wallThickness * 1000,

        value => {

            state.vessel.wallThickness = value / 1000;

        },

        1
    );

    createNote(
        section,
        "Phantom recto con modelo hidrodinamico reducido. " +
        "No corresponde a una solucion CFD completa."
    );

}


// ============================================================
// 15. CONTROLES TERMICOS
// ============================================================

function buildThermalControls(panel) {

    const state = panel.engine.state;

    const section = createSection(
        panel,
        "05 · Electricidad y temperatura"
    );

    const thermal = () =>
        initializeThermalState(state);

    createCheckbox(panel, section, {

        label: "Activar evolucion termica",

        get: () => thermal().enabled,

        set: value => {

            thermal().enabled = value;

        }

    });

    addSlider(
        panel, section,
        "Temperatura ambiente",
        10, 40, 0.5, "°C",

        () => thermal().ambientTemperature,

        value => {

            thermal().ambientTemperature = value;

        },

        1
    );

    addSlider(
        panel, section,
        "Conductancia termica efectiva",
        0, 5, 0.05, "W/K",

        () => thermal().heatConductance,

        value => {

            thermal().heatConductance = value;

        }
    );

    createButton(
        panel,
        section,
        "Reiniciar temperaturas",

        () => {

            resetThermalState(state);

            refreshSimulation(panel.engine);

            updateControls(panel);

        }
    );

    createNote(
        section,
        "H = 0 representa el caso adiabatico ideal. " +
        "El modelo no certifica la seguridad termica " +
        "de las bobinas reales."
    );

}


// ============================================================
// 16. VISUALIZACION TRIDIMENSIONAL
// ============================================================

function buildVisualControls(panel) {

    const state = panel.engine.state;

    const view = panel.engine.view;

    const section = createSection(
        panel,
        "06 · Visualizacion tridimensional"
    );

    const toggles = [

        ["showCoils", "Mostrar bobinas externas"],

        ["showCatheter", "Mostrar cateter"],

        ["showFlow", "Mostrar particulas del fluido"],

        ["showMagneticField", "Mostrar campo magnetico"],

        ["showGrid", "Mostrar cuadricula y ejes"],

        ["followCatheter", "Seguimiento del cateter"]

    ];

    for (const [key, label] of toggles) {

        createCheckbox(panel, section, {

            label,

            get: () => state.visual[key],

            set: value => {

                state.visual[key] = value;

            }

        });

    }

    createCheckbox(panel, section, {

        label: "Mostrar lineas de campo RK4",

        get: () => view.showFieldLines,

        set: value => {

            setFieldLinesVisible(
                view,
                state,
                value
            );

        }

    });

    addSlider(
        panel, section,
        "Amplificacion visual de flexion",
        1, 10000, 1, "x",

        () => state.visual.deformationScale,

        value => {

            state.visual.deformationScale = value;

        },

        0
    );

    const scales = createButtonRow(section);

    for (const value of [1, 100, 1000]) {

        createButton(
            panel,
            scales,
            `x${value}`,

            () => {

                state.visual.deformationScale = value;

                parameterChanged(panel);

                updateControls(panel);

            }
        );

    }

    addSlider(
        panel, section,
        "Numero de particulas",
        50, 1500, 50, "",

        () => state.visual.particleCount,

        value => {

            state.visual.particleCount = Math.round(value);

        },

        0
    );

    createSubtitle(
        section,
        "Vistas de camara"
    );

    const cameraButtons = createButtonRow(section);

    const views = [

        ["Perspectiva", resetCamera],

        ["Superior", topView],

        ["Frontal", frontView],

        ["Lateral", sideView]

    ];

    for (const [name, action] of views) {

        createButton(
            panel,
            cameraButtons,
            name,

            () => {

                state.visual.followCatheter = false;

                action(view);

                parameterChanged(panel);

                updateControls(panel);

            }
        );

    }

    createNote(
        section,
        "La amplificacion afecta solamente a la imagen. " +
        "Los valores numericos conservan sus unidades fisicas."
    );

}


// ============================================================
// 17. CONTROL TEMPORAL
// ============================================================

function buildTimeControls(panel) {

    const engine = panel.engine;

    const section = createSection(
        panel,
        "07 · Control temporal",
        true
    );

    const row = createButtonRow(section);

    const playButton = createButton(
        panel,
        row,
        "Reproducir",

        () => {

            if (engine.state.running) {

                pauseSimulation(engine);

            } else {

                playSimulation(engine);

            }

            updateControls(panel);

        },

        true
    );

    panel.bindings.push(() => {

        playButton.textContent = engine.state.running

            ? "Pausar"

            : "Reproducir";

    });

    createButton(
        panel,
        row,
        "Paso",

        () => {

            stepSimulation(engine);

            updateControls(panel);

        }
    );

    createButton(
        panel,
        row,
        "Reiniciar",

        () => {

            resetSimulation(engine);

            updateControls(panel);

        }
    );

    createSelect(panel, section, {

        label: "Velocidad de reproduccion",

        options: [

            {value: "0.25", label: "0.25x"},

            {value: "0.5", label: "0.5x"},

            {value: "1", label: "1x"},

            {value: "2", label: "2x"},

            {value: "4", label: "4x"}

        ],

        get: () => engine.playbackSpeed,

        set: value => {

            setPlaybackSpeed(
                engine,
                Number(value)
            );

        }

    });

    createButton(
        panel,
        section,
        "Descargar historial CSV",

        () => {

            const ok = downloadSimulationCSV(engine);

            showMessage(

                panel,

                ok
                    ? "Exportacion solicitada."
                    : "No hay datos registrados.",

                ok ? "info" : "warning"

            );

        }
    );

    createButton(
        panel,
        section,
        "Limpiar historial",

        () => {

            clearSimulationHistory(engine);

            updateControls(panel);

        }
    );

}


// ============================================================
// 18. GRAFICAS CIENTIFICAS
// ============================================================

function buildChartControls(panel) {

    const section = createSection(
        panel,
        "08 · Graficas cientificas",
        true
    );

    if (!panel.charts) {

        createNote(
            section,
            "Sistema de graficas no disponible."
        );

        return;

    }

    const charts = panel.charts;

    createSelect(panel, section, {

        label: "Seleccionar variable",

        options: Object.entries(CHART_CATALOG).map(
            ([value, label]) => ({
                value,
                label
            })
        ),

        get: () => charts.type,

        set: value => selectChart(charts, value)

    });

    createButton(
        panel,
        section,
        "Actualizar grafica",

        async () => {

            await refreshCharts(charts);

            showMessage(
                panel,
                "Grafica actualizada."
            );

        },

        true
    );

    const row = createButtonRow(section);

    const downloads = [

        ["PNG", downloadChartPNG],

        ["SVG", downloadChartSVG],

        ["CSV", downloadChartCSV]

    ];

    for (const [name, action] of downloads) {

        createButton(
            panel,
            row,
            name,

            async () => {

                const ok = await action(charts);

                showMessage(

                    panel,

                    ok
                        ? `Exportacion ${name} solicitada.`
                        : "Grafica no disponible.",

                    ok ? "info" : "warning"

                );

            }
        );

    }

    createNote(
        section,
        "Las graficas temporales se actualizan " +
        "automaticamente. Las demas requieren " +
        "actualizacion manual."
    );

}


// ============================================================
// 19. TARJETAS DE RESULTADOS
// ============================================================

function createMetric(panel, parent, config) {

    const box = element(
        "div",
        "metric-card"
    );

    const title = element(
        "span",
        "metric-label",
        config.label
    );

    const value = element(
        "strong",
        "metric-value"
    );

    const unit = element(
        "span",
        "metric-unit",
        config.unit || ""
    );

    box.append(title, value, unit);

    parent.appendChild(box);

    function synchronize() {

        const result = config.get();

        value.textContent =
            typeof result === "string"
                ? result
                : formatNumber(
                    result,
                    config.digits ?? 2
                );

    }

    panel.metrics.push(synchronize);

    synchronize();

    return box;

}


// ============================================================
// 20. PANEL DE RESULTADOS CIENTIFICOS
// ============================================================

export function createResultsPanel(panel, container) {

    if (!container) return;

    container.replaceChildren();

    panel.metrics.length = 0;

    const state = panel.engine.state;

    const engine = panel.engine;

    const r = () => state.results;

    const metrics = [

        {
            label: "Tiempo simulado",
            unit: "s",
            get: () => state.time
        },

        {
            label: "Campo magnetico",
            unit: "mT",
            digits: 4,
            get: () => scaledValue(
                r().magneticFieldMagnitude,
                1000
            )
        },

        {
            label: "Gradiente magnetico",
            unit: "T/m",
            digits: 5,
            get: () => r().gradientMagnitude
        },

        {
            label: "Fuerza magnetica",
            unit: "nN",
            digits: 4,
            get: () => scaledValue(
                r().magneticForceMagnitude,
                1e9
            )
        },

        {
            label: "Torque magnetico",
            unit: "nN·m",
            digits: 4,
            get: () => scaledValue(
                r().magneticTorqueMagnitude,
                1e9
            )
        },

        {
            label: "Deflexion fisica",
            unit: "µm",
            digits: 3,
            get: () => scaledValue(
                r().deflection,
                1e6
            )
        },

        {
            label: "Angulo de flexion",
            unit: "°",
            digits: 4,
            get: () => scaledValue(
                r().bendingAngle,
                180 / Math.PI
            )
        },

        {
            label: "Modulo de Young",
            unit: "MPa",
            get: () => state.catheter.youngModulus / 1e6
        },

        {
            label: "Caudal instantaneo",
            unit: "L/min",
            get: () => r().flowRate_L_min
        },

        {
            label: "Velocidad media del fluido",
            unit: "cm/s",
            get: () => scaledValue(
                r().fluidVelocity,
                100
            )
        },

        {
            label: "Numero de Reynolds",
            digits: 1,
            get: () => r().reynoldsNumber
        },

        {
            label: "Numero de Womersley",
            get: () => r().womersleyNumber
        },

        {
            label: "Regimen de flujo",
            get: () => r().flowRegime || "Sin datos"
        },

        {
            label: "Perdida de presion",
            unit: "Pa",
            digits: 3,
            get: () => r().pressureDrop
        },

        {
            label: "Arrastre estimado",
            unit: "µN",
            digits: 4,
            get: () => scaledValue(
                r().dragForceMagnitude,
                1e6
            )
        },

        {
            label: "Potencia de bobinas externas",
            unit: "W",
            get: () => r().electricalPower
        },

        {
            label: "Temperatura bobina 1",
            unit: "°C",
            get: () => r().thermalResults?.find(
                item => String(item.coilId) === "1"
            )?.temperature_C
        },

        {
            label: "Temperatura bobina 2",
            unit: "°C",
            get: () => r().thermalResults?.find(
                item => String(item.coilId) === "2"
            )?.temperature_C
        },

        {
            label: "Posicion del cateter",
            unit: "cm",
            get: () => state.catheter.position * 100
        },

        {
            label: "Muestras registradas",
            digits: 0,
            get: () => engine.history.length
        }

    ];

    for (const config of metrics) {

        createMetric(
            panel,
            container,
            config
        );

    }

}


// ============================================================
// 21. ADVERTENCIAS CIENTIFICAS
// ============================================================

function updateWarnings(panel) {

    if (!panel.warningContainer) return;

    const results = panel.engine.state.results;

    const warnings = [

        ...(results.mechanicsWarnings || []),

        ...(results.fluidWarnings || []),

        ...(results.thermalWarnings || [])

    ];

    if (results.gradientValid === false) {

        warnings.push(
            "Gradiente magnetico no valido."
        );

    }

    if (results.torqueValid === false) {

        warnings.push(
            "Torque magnetico no valido."
        );

    }

    if (results.mechanicsValid === false) {

        warnings.push(
            "Solucion mecanica no valida."
        );

    }

    if (results.wallCollision) {

        warnings.push(
            "La solucion mecanica libre intersecta " +
            "la pared vascular."
        );

    }

    const unique = [...new Set(warnings)];

    const signature = JSON.stringify(unique);

    if (signature === panel.warningSignature) return;

    panel.warningSignature = signature;

    panel.warningContainer.replaceChildren();

    if (!unique.length) {

        panel.warningContainer.appendChild(

            element(
                "p",
                "warning-info",
                "Sin advertencias numericas activas. " +
                "Esto no certifica seguridad experimental."
            )

        );

        return;

    }

    for (const warning of unique) {

        panel.warningContainer.appendChild(

            element(
                "div",
                "warning-item",
                warning
            )

        );

    }

}


// ============================================================
// 22. CONSTRUCCION DEL PANEL PRINCIPAL
// ============================================================

export function createControls(

    container,

    engine,

    charts = null,

    options = {}

) {

    const root = resolveContainer(container);

    if (!root) {

        throw new Error(
            "Contenedor de controles no encontrado"
        );

    }

    root.replaceChildren();

    const panel = {

        container: root,

        engine,

        charts,

        bindings: [],

        metrics: [],

        dirty: false,

        disposed: false,

        refreshFrame: null,

        warningSignature: null,

        warningContainer:
            resolveContainer(options.warnings),

        resultsContainer:
            resolveContainer(options.results),

        status: element(
            "div",
            "control-status",
            "Laboratorio preparado."
        )

    };

    const heading = element(
        "h3",
        "control-panel-heading",
        "Panel de control"
    );

    root.appendChild(heading);

    root.appendChild(panel.status);

    buildTimeControls(panel);

    buildElectromagneticControls(panel);

    buildMicrocoilControls(panel);

    buildMechanicalControls(panel);

    buildFluidControls(panel);

    buildThermalControls(panel);

    buildVisualControls(panel);

    buildChartControls(panel);

    createResultsPanel(
        panel,
        panel.resultsContainer
    );

    updateControls(panel);

    return panel;

}


// ============================================================
// 23. ACTUALIZACION DEL PANEL
// ============================================================

export function updateControls(panel) {

    if (!panel || panel.disposed) return;

    for (const synchronize of panel.bindings) {

        synchronize();

    }

    for (const synchronize of panel.metrics) {

        synchronize();

    }

    updateWarnings(panel);

    panel.dirty = false;

}


// ============================================================
// 24. ACTUALIZACION COMPLETA
// ============================================================

export async function refreshControlPanel(panel) {

    if (!panel || panel.disposed) return;

    refreshSimulation(panel.engine);

    updateControls(panel);

    if (panel.charts) {

        await refreshCharts(panel.charts);

    }

}


// ============================================================
// 25. LIBERACION DE RECURSOS
// ============================================================

export function disposeControls(panel) {

    if (!panel || panel.disposed) return;

    panel.disposed = true;

    if (panel.refreshFrame !== null) {

        cancelAnimationFrame(panel.refreshFrame);

    }

    panel.container.replaceChildren();

    panel.resultsContainer?.replaceChildren();

    panel.warningContainer?.replaceChildren();

    panel.bindings.length = 0;

    panel.metrics.length = 0;

}


// ============================================================
// FIN DEL MODULO CONTROLS.JS
// ============================================================
