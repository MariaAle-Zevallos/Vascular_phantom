
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 11 - INTERACTIVE CONTROL PANEL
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

import {
    PAIR_PRESETS,
    CONTROL_LIMITS
} from "./parameters.js";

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


// ============================================================
// 2. MENSAJES DEL PANEL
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
//
// El motor temporal detecta los cambios cuando esta activo.
//
// Si el motor esta detenido, se solicita una
// actualizacion manual sin avanzar el tiempo.
//
// ============================================================

function parameterChanged(panel) {

    panel.dirty = true;

    if (panel.engine.active) return;

    if (panel.refreshFrame !== null) return;

    panel.refreshFrame = requestAnimationFrame(() => {

        panel.refreshFrame = null;

        if (panel.disposed) return;

        executeAction(panel, () => {

            refreshSimulation(panel.engine);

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
// 5. CONTROL DESLIZANTE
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

    label.append(name, output);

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

    function synchronize() {

        if (config.dynamicLimits) {

            const limits = config.dynamicLimits();

            input.min = limits.min;

            input.max = limits.max;

            input.disabled = limits.valid === false;

        }

        const value = config.get();

        if (Number.isFinite(value)) {

            input.value = clamp(
                value,
                Number(input.min),
                Number(input.max)
            );

        }

        output.textContent =

            formatNumber(
                value,
                config.digits ?? 2
            ) +

            (config.unit ? ` ${config.unit}` : "");

    }

    input.addEventListener("input", () => {

        executeAction(panel, () => {

            const value = Number(input.value);

            config.set(value);

            synchronize();

            parameterChanged(panel);

        });

    });

    wrapper.append(label, input);

    parent.appendChild(wrapper);

    panel.bindings.push(synchronize);

    synchronize();

    return input;

}


// ============================================================
// 6. CONTROL NUMERICO OPCIONAL
// ============================================================
//
// Permite introducir datos experimentales medidos.
// Un campo vacio se interpreta como dato desconocido.
//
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

                    synchronize();

                    throw new Error(
                        "Valor numerico fuera del intervalo"
                    );

                }

                config.set(value);

            }

            parameterChanged(panel);

        });

    });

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

    config.options.forEach(option => {

        const item = document.createElement("option");

        item.value = option.value;

        item.textContent = option.label;

        select.appendChild(item);

    });

    function synchronize() {

        select.value = String(config.get());

    }

    select.addEventListener("change", () => {

        executeAction(panel, () => {

            const result = config.set(select.value);

            if (result instanceof Promise) {

                result.catch(error => {

                    showMessage(
                        panel,
                        error.message,
                        "error"
                    );

                });

            }

            parameterChanged(panel);

        });

    });

    wrapper.append(label, select);

    parent.appendChild(wrapper);

    panel.bindings.push(synchronize);

    synchronize();

    return select;

}


// ============================================================
// 9. BOTONES DE ACCION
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
// 10. INDICADORES NUMERICOS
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
// 11. CONFIGURACION ELECTROMAGNETICA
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

                state.electromagnetism.preset = "custom";

                return;

            }

            changeSimulationPreset(
                panel.engine,
                value
            );

            updateControls(panel);

        }

    });

    // Separacion libre entre las caras internas.

    createSlider(panel, section, {

        label: "Separacion entre bobinas",

        min: 2,

        max: 30,

        step: 0.5,

        unit: "cm",

        digits: 1,

        get: () => state.electromagnetism.gap * 100,

        set: value => {

            state.electromagnetism.gap = value / 100;

            state.electromagnetism.preset = "custom";

        }

    });

    // Controles independientes para cada electroiman.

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

        createCheckbox(panel, section, {

            label: `Activar bobina ${index + 1}`,

            get: () => coil().enabled,

            set: value => {

                coil().enabled = value;

                markCustom();

            }

        });

        createSlider(panel, section, {

            label: "Numero de espiras",

            min: 1,

            max: 3000,

            step: 1,

            unit: "N",

            digits: 0,

            get: () => coil().turns,

            set: value => {

                coil().turns = Math.round(value);

                coil().measuredResistance20C = null;

                markCustom();

            }

        });

        createSlider(panel, section, {

            label: "Corriente electrica",

            min: -5,

            max: 5,

            step: 0.05,

            unit: "A",

            get: () => coil().current,

            set: value => {

                coil().current = value;

            }

        });

        createSlider(panel, section, {

            label: "Radio medio",

            min: 2,

            max: 15,

            step: 0.5,

            unit: "cm",

            digits: 1,

            get: () => coil().radius * 100,

            set: value => {

                coil().radius = value / 100;

                coil().measuredResistance20C = null;

                markCustom();

            }

        });

        createSlider(panel, section, {

            label: "Longitud del bobinado",

            min: 0.5,

            max: 35,

            step: 0.5,

            unit: "cm",

            digits: 1,

            get: () => coil().length * 100,

            set: value => {

                coil().length = value / 100;

                coil().measuredResistance20C = null;

                markCustom();

            }

        });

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

        "Las corrientes son parametros teoricos. " +

        "No representan limites experimentales seguros."

    );

}


// ============================================================
// 12. CONTROL DE LA MICROBOBINA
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

    createSlider(panel, section, {

        label: "Numero de espiras centrales",

        min: 1,

        max: 100,

        step: 1,

        digits: 0,

        get: () => state.microcoil.turns,

        set: value => {

            state.microcoil.turns = Math.round(value);

        }

    });

    createSlider(panel, section, {

        label: "Corriente central",

        min: -100,

        max: 100,

        step: 1,

        unit: "mA",

        digits: 0,

        get: () => state.microcoil.current * 1000,

        set: value => {

            state.microcoil.current = value / 1000;

        }

    });

    createSlider(panel, section, {

        label: "Radio de la microbobina",

        min: 0.1,

        max: 1,

        step: 0.05,

        unit: "mm",

        get: () => state.microcoil.radius * 1000,

        set: value => {

            state.microcoil.radius = value / 1000;

        }

    });

    createSlider(panel, section, {

        label: "Longitud de la microbobina",

        min: 1,

        max: 15,

        step: 0.5,

        unit: "mm",

        digits: 1,

        get: () => state.microcoil.length * 1000,

        set: value => {

            state.microcoil.length = value / 1000;

        }

    });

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

    createSlider(panel, section, {

        label: "Intervalo de inversion",

        min: 0.5,

        max: 10,

        step: 0.5,

        unit: "s",

        digits: 1,

        get: () => state.microcoil.polarityInterval,

        set: value => {

            setAutomaticPolarity(

                state,

                state.microcoil.automaticPolarity,

                value

            );

        }

    });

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

        "Corriente de referencia simulada: 100 mA. " +

        "Debe verificarse la capacidad termica real."

    );

}


// ============================================================
// 13. PROPIEDADES MECANICAS DEL CATETER
// ============================================================

function buildMechanicalControls(panel) {

    const state = panel.engine.state;

    const section = createSection(

        panel,

        "03 · Mecanica del cateter"

    );

    createSlider(panel, section, {

        label: "Modulo de Young",

        min: 0.05,

        max: 100,

        step: 0.05,

        unit: "MPa",

        get: () => state.catheter.youngModulus / 1e6,

        set: value => {

            state.catheter.youngModulus = value * 1e6;

        }

    });

    const materials = createButtonRow(section);

    for (const [name, value] of [

        ["Flexible", 0.05],

        ["Referencia", 1],

        ["Rigido", 10],

        ["Muy rigido", 100]

    ]) {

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

    createSlider(panel, section, {

        label: "Longitud flexible",

        min: 1,

        max: 10,

        step: 0.5,

        unit: "cm",

        digits: 1,

        get: () => state.catheter.flexibleLength * 100,

        set: value => {

            state.catheter.flexibleLength = value / 100;

        }

    });

    createSlider(panel, section, {

        label: "Diametro exterior",

        min: 0.5,

        max: 4,

        step: 0.05,

        unit: "mm",

        get: () => state.catheter.outerDiameter * 1000,

        set: value => {

            const diameter = value / 1000;

            state.catheter.outerDiameter = diameter;

            if (

                state.catheter.innerDiameter >= diameter

            ) {

                state.catheter.innerDiameter =

                    Math.max(0, diameter - 0.00005);

            }

        }

    });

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

            state.catheter.innerDiameter =

                Math.min(

                    value / 1000,

                    state.catheter.outerDiameter - 0.00005

                );

        }

    });

    createSlider(panel, section, {

        label: "Posicion longitudinal del cateter",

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

    createSlider(panel, section, {

        label: "Velocidad de avance impuesta",

        min: 0,

        max: 10,

        step: 0.1,

        unit: "cm/s",

        digits: 1,

        get: () => state.catheter.advanceSpeed * 100,

        set: value => {

            setCatheterSpeed(state, value);

        }

    });

    createCheckbox(panel, section, {

        label: "Movimiento automatico",

        get: () => state.catheter.automaticMotion,

        set: value => {

            setAutomaticMotion(state, value);

        }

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

        "El avance longitudinal es impuesto. " +

        "La flexion procede del modelo magnetomecanico."

    );

}


// ============================================================
// 14. CONTROLES DEL PHANTOM Y DEL FLUIDO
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

        set: value => {

            setPumpEnabled(state, value);

        }

    });

    createSelect(panel, section, {

        label: "Fluido de trabajo",

        options: [

            { value: "water", label: "Agua" },

            {

                value: "blood",

                label: "Sangre - modelo aproximado"

            }

        ],

        get: () => state.pump.fluid,

        set: value => {

            setFluid(state, value);

        }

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

        set: value => {

            setPumpMode(state, value);

        }

    });

    createSlider(panel, section, {

        label: "Caudal medio",

        min: 0,

        max: 10,

        step: 0.1,

        unit: "L/min",

        digits: 1,

        get: () => state.pump.meanFlow * 60000,

        set: value => {

            setMeanFlow(state, value);

        }

    });

    createSlider(panel, section, {

        label: "Frecuencia cardiaca",

        min: 40,

        max: 180,

        step: 1,

        unit: "BPM",

        digits: 0,

        get: () => state.pump.heartRate,

        set: value => {

            setHeartRate(state, value);

        }

    });

    createSlider(panel, section, {

        label: "Amplitud de pulsacion",

        min: 0,

        max: 100,

        step: 5,

        unit: "%",

        digits: 0,

        get: () => state.pump.amplitude * 100,

        set: value => {

            state.pump.amplitude = value / 100;

        }

    });

    createSubtitle(section, "Geometria vascular");

    createSlider(panel, section, {

        label: "Longitud del phantom",

        min: 30,

        max: 100,

        step: 1,

        unit: "cm",

        digits: 0,

        get: () => state.vessel.length * 100,

        set: value => {

            state.vessel.length = value / 100;

            const limits = catheterMotionLimits(state);

            if (limits.valid) {

                state.catheter.position = clamp(

                    state.catheter.position,

                    limits.minimum,

                    limits.maximum

                );

            }

        }

    });

    createSlider(panel, section, {

        label: "Diametro interior vascular",

        min: 0.5,

        max: 3,

        step: 0.1,

        unit: "cm",

        digits: 1,

        get: () => state.vessel.innerDiameter * 100,

        set: value => {

            state.vessel.innerDiameter = value / 100;

        }

    });

    createSlider(panel, section, {

        label: "Espesor de pared",

        min: 0.5,

        max: 3,

        step: 0.1,

        unit: "mm",

        digits: 1,

        get: () => state.vessel.wallThickness * 1000,

        set: value => {

            state.vessel.wallThickness = value / 1000;

        }

    });

    createNote(

        section,

        "Phantom recto. Modelo hidrodinamico reducido, " +

        "sin solucion CFD ni interaccion fluido-estructura."

    );

}


// ============================================================
// 15. CONTROLES ELECTRICOS Y TERMICOS
// ============================================================

function buildThermalControls(panel) {

    const state = panel.engine.state;

    const section = createSection(

        panel,

        "05 · Electricidad y temperatura"

    );

    const thermal = () => initializeThermalState(state);

    createCheckbox(panel, section, {

        label: "Activar evolucion termica",

        get: () => thermal().enabled,

        set: value => {

            thermal().enabled = value;

        }

    });

    createSlider(panel, section, {

        label: "Temperatura ambiente",

        min: 10,

        max: 40,

        step: 0.5,

        unit: "°C",

        digits: 1,

        get: () => thermal().ambientTemperature,

        set: value => {

            thermal().ambientTemperature = value;

        }

    });

    createSlider(panel, section, {

        label: "Conductancia termica efectiva",

        min: 0,

        max: 5,

        step: 0.05,

        unit: "W/K",

        get: () => thermal().heatConductance,

        set: value => {

            thermal().heatConductance = value;

        }

    });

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

        "H = 0 corresponde al caso adiabatico ideal. " +

        "La temperatura calculada no certifica " +

        "la seguridad del montaje."

    );

}


// ============================================================
// 16. CONTROLES DE VISUALIZACION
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

    createSlider(panel, section, {

        label: "Amplificacion visual de flexion",

        min: 1,

        max: 10000,

        step: 1,

        digits: 0,

        unit: "x",

        get: () => state.visual.deformationScale,

        set: value => {

            state.visual.deformationScale = value;

        }

    });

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

    createSlider(panel, section, {

        label: "Numero de particulas",

        min: 50,

        max: 1500,

        step: 50,

        digits: 0,

        get: () => state.visual.particleCount,

        set: value => {

            state.visual.particleCount = Math.round(value);

        }

    });

    createSubtitle(section, "Vistas de camara");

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

        "La amplificacion solo afecta a la imagen. " +

        "Los resultados numericos conservan su valor fisico."

    );

}


// ============================================================
// 17. CONTROLES TEMPORALES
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

            { value: "0.25", label: "0.25x" },

            { value: "0.5", label: "0.5x" },

            { value: "1", label: "1x" },

            { value: "2", label: "2x" },

            { value: "4", label: "4x" }

        ],

        get: () => engine.playbackSpeed,

        set: value => {

            setPlaybackSpeed(engine, Number(value));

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
// 18. CONTROLES DE GRAFICAS CIENTIFICAS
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

                        : "La grafica aun no esta disponible.",

                    ok ? "info" : "warning"

                );

            }

        );

    }

    createNote(

        section,

        "Las graficas temporales se actualizan " +

        "automaticamente. Las demas deben actualizarse " +

        "cuando se modifiquen los parametros."

    );

}


// ============================================================
// 19. PANEL DE RESULTADOS CIENTIFICOS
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

                item => item.coilId === 1

            )?.temperature_C

        },

        {

            label: "Temperatura bobina 2",

            unit: "°C",

            get: () => r().thermalResults?.find(

                item => item.coilId === 2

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
// 20. PANEL DE ADVERTENCIAS FISICAS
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

            "Gradiente no valido en la posicion actual."

        );

    }

    if (results.torqueValid === false) {

        warnings.push(

            "Torque magnetico no valido."

        );

    }

    if (results.wallCollision) {

        warnings.push(

            "La solucion mecanica libre intersecta " +

            "la pared del phantom."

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
// 21. CREACION DEL PANEL PRINCIPAL
// ============================================================
//
// container: contenedor HTML de controles.
//
// engine: motor creado por animation.js.
//
// charts: sistema creado por charts.js.
//
// options: contenedores opcionales para resultados
// y advertencias.
//
// ============================================================

export function createControls(

    container,

    engine,

    charts = null,

    options = {}

) {

    const root = typeof container === "string"

        ? document.getElementById(container)

        : container;

    if (!root) {

        throw new Error(

            "Contenedor de controles no encontrado"

        );

    }

    function resolveContainer(value) {

        return typeof value === "string"

            ? document.getElementById(value)

            : value || null;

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
// 22. ACTUALIZACION DE LA INTERFAZ
// ============================================================
//
// Se llama desde el motor de animacion.
//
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
// 23. ACTUALIZACION MANUAL COMPLETA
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
// 24. LIBERACION DEL PANEL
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
// FIN DEL MODULO DE CONTROLES INTERACTIVOS
// ============================================================
