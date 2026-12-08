
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 09 - ANIMATION AND TIME EVOLUTION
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
// Motor temporal e integracion de modelos fisicos.
//
// ============================================================

import {
    CONTROL_LIMITS,
    updateCoilGeometry,
    applyCoilPreset
} from "./parameters.js";

import {
    updateElectromagnetism
} from "./electromagnetism.js";

import {
    updateMagneticGradient
} from "./gradient.js";

import {
    updateMagneticTorque
} from "./torque.js";

import {
    updateCatheterMechanics
} from "./mechanics.js";

import {
    createFluidParticles,
    updateFluidParticles,
    updateFluidDynamics
} from "./fluid.js";

import {
    initializeThermalState,
    resetThermalState,
    updateThermalAnalysis
} from "./thermal.js";

import {
    updateGeometry,
    updatePumpGeometry,
    renderScene
} from "./geometry.js";


// ============================================================
// 1. CONFIGURACION DEL MOTOR TEMPORAL
// ============================================================

export const ANIMATION_DEFAULTS = Object.freeze({

    playbackSpeed: 1,

    minimumSpeed: 0.25,

    maximumSpeed: 4,

    physicsStep: 1 / 30,

    maximumSubsteps: 12,

    historyInterval: 0.1,

    maximumHistoryPoints: 3600,

    interfaceInterval: 0.1,

    automaticDirection: 1

});


// ============================================================
// 2. FUNCIONES AUXILIARES
// ============================================================

function clamp(x, min, max) {

    return Math.max(min, Math.min(max, x));

}


function finiteOrNull(value) {

    return Number.isFinite(value)
        ? value
        : null;

}


// ============================================================
// 3. LIMITES DEL MOVIMIENTO LONGITUDINAL
// ============================================================
//
// Se considera la longitud del phantom,
// la longitud flexible y la microbobina.
//
// ============================================================

export function catheterMotionLimits(state) {

    const halfLength = state.vessel.length / 2;

    const flexibleLength =
        state.catheter.flexibleLength;

    const coilHalfLength =
        state.microcoil.length / 2;

    const minimum = Math.max(

        CONTROL_LIMITS.catheterPosition.min,

        -halfLength + flexibleLength

    );

    const maximum = Math.min(

        CONTROL_LIMITS.catheterPosition.max,

        halfLength - coilHalfLength

    );

    return {

        minimum,

        maximum,

        minimum_cm: minimum * 100,

        maximum_cm: maximum * 100,

        valid: maximum > minimum

    };

}


// ============================================================
// 4. MOVIMIENTO MANUAL DEL CATETER
// ============================================================
//
// El movimiento longitudinal se impone mediante
// los controles de la interfaz.
//
// ============================================================

export function setCatheterPosition(

    state,

    positionMeters

) {

    if (!Number.isFinite(positionMeters)) {

        throw new Error(
            "Posicion del cateter no valida"
        );

    }

    const limits = catheterMotionLimits(state);

    if (!limits.valid) return false;

    state.catheter.position = clamp(

        positionMeters,

        limits.minimum,

        limits.maximum

    );

    state.catheter.velocity = 0;

    state.catheter.automaticMotion = false;

    return true;

}


export function setCatheterPositionCM(

    state,

    positionCM

) {

    return setCatheterPosition(

        state,

        positionCM / 100

    );

}


// ============================================================
// 5. VELOCIDAD DE AVANCE
// ============================================================

export function setCatheterSpeed(

    state,

    centimetersPerSecond

) {

    if (

        !Number.isFinite(centimetersPerSecond) ||

        centimetersPerSecond < 0

    ) {

        throw new Error(
            "Velocidad de avance no valida"
        );

    }

    state.catheter.advanceSpeed = clamp(

        centimetersPerSecond / 100,

        0,

        CONTROL_LIMITS.advanceSpeed.max

    );

}


// ============================================================
// 6. MOVIMIENTO AUTOMATICO
// ============================================================
//
// Trayectoria de avance y retroceso.
//
// No representa propulsion magnetica autonoma.
//
// ============================================================

export function updateCatheterMotion(

    state,

    engine,

    dt

) {

    const catheter = state.catheter;

    const limits = catheterMotionLimits(state);

    if (!limits.valid) {

        catheter.velocity = 0;

        return;

    }

    catheter.position = clamp(

        catheter.position,

        limits.minimum,

        limits.maximum

    );

    if (!catheter.automaticMotion) {

        catheter.velocity = 0;

        return;

    }

    const speed = Math.max(

        0,

        catheter.advanceSpeed

    );

    let position = catheter.position +

        engine.direction * speed * dt;

    // Reflexion en los extremos del recorrido.

    const width = limits.maximum - limits.minimum;

    if (width <= 0) {

        catheter.velocity = 0;

        return;

    }

    // Trayectoria triangular periodica.

    const period = 2 * width;

    let phase = engine.direction > 0

        ? catheter.position - limits.minimum

        : period - (
            catheter.position - limits.minimum
        );

    phase = (

        (phase + speed * dt) % period +

        period

    ) % period;

    if (phase < width) {

        position = limits.minimum + phase;

        engine.direction = 1;

    } else {

        position = limits.maximum -

            (phase - width);

        engine.direction = -1;

    }

    catheter.position = clamp(

        position,

        limits.minimum,

        limits.maximum

    );

    catheter.velocity = engine.direction * speed;

}


// ============================================================
// 7. ACTIVACION DEL MOVIMIENTO AUTOMATICO
// ============================================================

export function setAutomaticMotion(

    state,

    enabled

) {

    state.catheter.automaticMotion =

        Boolean(enabled);

    if (!enabled) {

        state.catheter.velocity = 0;

    }

}


// ============================================================
// 8. FIRMA DE LAS PARTICULAS
// ============================================================
//
// Regenera los trazadores cuando cambia
// la geometria del conducto.
//
// ============================================================

function particleSignature(state) {

    return JSON.stringify({

        length: state.vessel.length,

        diameter: state.vessel.innerDiameter,

        count: state.visual.particleCount

    });

}


function synchronizeParticles(engine) {

    const signature = particleSignature(

        engine.state

    );

    if (signature === engine.particleSignature) {

        return;

    }

    engine.particles = createFluidParticles(

        engine.state

    );

    engine.particleSignature = signature;

}


// ============================================================
// 9. FIRMA DE LOS PARAMETROS FISICOS
// ============================================================
//
// Detecta cambios realizados desde los controles.
//
// No incluye variables de resultados ni el tiempo.
//
// ============================================================

function physicsSignature(state) {

    return JSON.stringify({

        electromagnetism: state.electromagnetism,

        microcoil: state.microcoil,

        vessel: state.vessel,

        pump: state.pump,

        numerical: state.numerical,

        catheter: {

            position: state.catheter.position,

            youngModulus:

                state.catheter.youngModulus,

            flexibleLength:

                state.catheter.flexibleLength,

            outerDiameter:

                state.catheter.outerDiameter,

            innerDiameter:

                state.catheter.innerDiameter,

            advanceSpeed:

                state.catheter.advanceSpeed,

            automaticMotion:

                state.catheter.automaticMotion

        }

    });

}


// ============================================================
// 10. EVALUACION DE LOS MODELOS FISICOS
// ============================================================
//
// Orden:
//
// 1. Geometria electromagnetica.
// 2. Equilibrio mecanico.
// 3. Campo magnetico local.
// 4. Gradiente y fuerza.
// 5. Torque magnetico.
// 6. Dinamica de fluidos.
// 7. Analisis termico.
//
// ============================================================

export function evaluatePhysics(

    state,

    dt = 0

) {

    updateCoilGeometry(state);

    const mechanics = updateCatheterMechanics(

        state

    );

    // Si no existe una solucion mecanica calculable,
    // se evita reutilizar una deformacion anterior.

    if (!mechanics.nonlinear) {

        state.catheter.angle = 0;

        state.catheter.deflection = 0;

        state.results.deflection = null;

        state.results.bendingAngle = null;

        state.results.wallCollision = false;

    }

    const electromagnetism =

        updateElectromagnetism(state);

    const gradient = updateMagneticGradient(

        state

    );

    const torque = updateMagneticTorque(

        state

    );

    const fluid = updateFluidDynamics(state);

    const thermal = updateThermalAnalysis(

        state,

        dt

    );

    return {

        time: state.time,

        mechanics,

        electromagnetism,

        gradient,

        torque,

        fluid,

        thermal

    };

}


// ============================================================
// 11. REGISTRO DE RESULTADOS
// ============================================================
//
// Unidades:
//
// Campo magnetico: mT.
// Fuerza magnetica: nN.
// Torque: nN m.
// Deflexion: micrometros.
// Velocidad: cm/s.
// Presion: Pa.
// Temperatura: grados Celsius.
//
// ============================================================

export function createSimulationSnapshot(state) {

    const r = state.results;

    const B = r.magneticField || [];

    const F = r.magneticForce || [];

    const tau = r.magneticTorque || [];

    const thermal = r.thermalResults || [];

    const coil1 = thermal.find(

        c => c.coilId === 1

    );

    const coil2 = thermal.find(

        c => c.coilId === 2

    );

    return {

        time_s: state.time,

        position_cm:

            finiteOrNull(
                state.catheter.position * 100
            ),

        catheterVelocity_cm_s:

            finiteOrNull(
                state.catheter.velocity * 100
            ),

        Bx_mT: finiteOrNull(B[0] * 1000),

        By_mT: finiteOrNull(B[1] * 1000),

        Bz_mT: finiteOrNull(B[2] * 1000),

        B_mT: finiteOrNull(

            r.magneticFieldMagnitude * 1000

        ),

        Fx_nN: finiteOrNull(F[0] * 1e9),

        Fy_nN: finiteOrNull(F[1] * 1e9),

        Fz_nN: finiteOrNull(F[2] * 1e9),

        force_nN: finiteOrNull(

            r.magneticForceMagnitude * 1e9

        ),

        torqueX_nNm:

            finiteOrNull(tau[0] * 1e9),

        torqueY_nNm:

            finiteOrNull(tau[1] * 1e9),

        torqueZ_nNm:

            finiteOrNull(tau[2] * 1e9),

        torque_nNm: finiteOrNull(

            r.magneticTorqueMagnitude * 1e9

        ),

        bendingTorque_nNm: finiteOrNull(

            r.bendingTorque * 1e9

        ),

        gradient_T_m: finiteOrNull(

            r.gradientMagnitude

        ),

        youngModulus_MPa:

            state.catheter.youngModulus / 1e6,

        deflection_um:

            Number.isFinite(r.deflection)

                ? r.deflection * 1e6

                : null,

        angle_deg:

            Number.isFinite(r.bendingAngle)

                ? r.bendingAngle * 180 / Math.PI

                : null,

        flow_L_min: finiteOrNull(

            r.flowRate_L_min

        ),

        fluidVelocity_cm_s: finiteOrNull(

            r.fluidVelocity * 100

        ),

        reynolds: finiteOrNull(

            r.reynoldsNumber

        ),

        womersley: finiteOrNull(

            r.womersleyNumber

        ),

        pressureDrop_Pa: finiteOrNull(

            r.pressureDrop

        ),

        dragForce_uN: finiteOrNull(

            r.dragForceMagnitude * 1e6

        ),

        power_W: finiteOrNull(

            r.electricalPower

        ),

        temperature1_C: finiteOrNull(

            coil1?.temperature_C

        ),

        temperature2_C: finiteOrNull(

            coil2?.temperature_C

        ),

        microcoilCurrent_mA: finiteOrNull(

            r.effectiveMicrocoilCurrent * 1000

        ),

        coil1Turns:

            state.electromagnetism.coils[0].turns,

        coil2Turns:

            state.electromagnetism.coils[1].turns,

        coil1Current_A:

            state.electromagnetism.coils[0].current,

        coil2Current_A:

            state.electromagnetism.coils[1].current,

        pumpEnabled: state.pump.enabled,

        fluid: state.pump.fluid,

        mechanicsValid: Boolean(

            r.mechanicsValid

        ),

        wallCollision: Boolean(

            r.wallCollision

        )

    };

}


// ============================================================
// 12. HISTORIAL TEMPORAL
// ============================================================

export function recordHistory(

    engine,

    force = false

) {

    const state = engine.state;

    const elapsed = state.time -

        engine.lastHistoryTime;

    if (

        !force &&

        elapsed + 1e-9 <

            engine.options.historyInterval

    ) {

        return;

    }

    const snapshot = createSimulationSnapshot(

        state

    );

    const last = engine.history.at(-1);

    if (

        last &&

        Math.abs(last.time_s - snapshot.time_s)

            < 1e-9

    ) {

        engine.history[

            engine.history.length - 1

        ] = snapshot;

    } else {

        engine.history.push(snapshot);

    }

    engine.lastHistoryTime = state.time;

    const excess = engine.history.length -

        engine.options.maximumHistoryPoints;

    if (excess > 0) {

        engine.history.splice(0, excess);

    }

    engine.onSample?.(snapshot, engine);

}


// ============================================================
// 13. EXPORTACION DEL HISTORIAL CSV
// ============================================================

export function historyToCSV(history) {

    if (!history.length) return "";

    const keys = Object.keys(history[0]);

    const rows = history.map(row =>

        keys.map(key => {

            const value = row[key];

            return value === null ||

                   value === undefined

                ? ""

                : String(value);

        }).join(",")

    );

    return [

        keys.join(","),

        ...rows

    ].join("\n");

}


// ============================================================
// 14. DESCARGA DE DATOS
// ============================================================
//
// Funciona directamente desde GitHub Pages.
//
// ============================================================

export function downloadSimulationCSV(

    engine,

    filename = "magnetic_vascular_phantom.csv"

) {

    const csv = historyToCSV(engine.history);

    if (!csv) return false;

    const blob = new Blob(

        [csv],

        {
            type: "text/csv;charset=utf-8;"
        }

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(

        () => URL.revokeObjectURL(url),

        1000

    );

    return true;

}


// ============================================================
// 15. PASO TEMPORAL DE LA SIMULACION
// ============================================================
//
// Las particulas se actualizan utilizando
// el tiempo al inicio del intervalo.
//
// Luego se incrementa el reloj y se calculan
// las propiedades fisicas del nuevo estado.
//
// ============================================================

export function advanceSimulation(engine, dt) {

    if (!Number.isFinite(dt) || dt <= 0) {

        return null;

    }

    const state = engine.state;

    synchronizeParticles(engine);

    updateCatheterMotion(

        state,

        engine,

        dt

    );

    updateFluidParticles(

        engine.particles,

        state,

        dt

    );

    state.time += dt;

    engine.latestResults = evaluatePhysics(

        state,

        dt

    );

    updatePumpGeometry(

        engine.view,

        state,

        dt

    );

    engine.physicsSignature = physicsSignature(

        state

    );

    recordHistory(engine);

    return engine.latestResults;

}


// ============================================================
// 16. ACTUALIZACION GRAFICA
// ============================================================

export function drawSimulation(engine) {

    updateGeometry(

        engine.view,

        engine.state,

        engine.particles

    );

    renderScene(

        engine.view,

        engine.state

    );

}


// ============================================================
// 17. ACTUALIZACION MANUAL DE LA FISICA
// ============================================================
//
// Permite observar cambios de corriente, espiras,
// modulo de Young y geometria mientras la
// simulacion esta pausada.
//
// No incrementa el tiempo fisico.
//
// ============================================================

export function refreshSimulation(engine) {

    synchronizeParticles(engine);

    engine.latestResults = evaluatePhysics(

        engine.state,

        0

    );

    engine.physicsSignature = physicsSignature(

        engine.state

    );

    recordHistory(engine, true);

    drawSimulation(engine);

    engine.onFrame?.(engine);

    return engine.latestResults;

}


// ============================================================
// 18. BUCLE PRINCIPAL DE ANIMACION
// ============================================================
//
// Reloj grafico: requestAnimationFrame.
//
// Reloj fisico: paso temporal fijo.
//
// La velocidad grafica no altera las ecuaciones.
//
// ============================================================

function animationFrame(engine, timestamp) {

    if (!engine.active) return;

    try {

        let realDt = 0;

        if (engine.lastTimestamp !== null) {

            realDt = Math.max(

                0,

                (timestamp -

                    engine.lastTimestamp) / 1000

            );

        }

        engine.lastTimestamp = timestamp;

        // Evita saltos grandes si el usuario
        // cambia de pestana o minimiza la ventana.

        const maximumFrameTime =

            engine.state.numerical.maxFrameTime;

        realDt = Math.min(

            realDt,

            maximumFrameTime

        );

        synchronizeParticles(engine);

        if (engine.state.running) {

            engine.accumulator +=

                realDt * engine.playbackSpeed;

            const h = engine.options.physicsStep;

            let substeps = 0;

            while (

                engine.accumulator >= h &&

                substeps <

                    engine.options.maximumSubsteps

            ) {

                advanceSimulation(engine, h);

                engine.accumulator -= h;

                substeps++;

            }

            // Limita la acumulacion de calculos
            // cuando el navegador pierde rendimiento.

            if (

                substeps >=

                    engine.options.maximumSubsteps

            ) {

                engine.accumulator = Math.min(

                    engine.accumulator,

                    h

                );

            }

        } else {

            engine.accumulator = 0;

        }

        // Detectar controles modificados aun en pausa.

        const signature = physicsSignature(

            engine.state

        );

        if (

            signature !== engine.physicsSignature

        ) {

            engine.latestResults = evaluatePhysics(

                engine.state,

                0

            );

            engine.physicsSignature =

                physicsSignature(engine.state);

            recordHistory(engine, true);

        }

        drawSimulation(engine);

        // Actualiza las cifras y las graficas
        // a una frecuencia menor que el renderizado.

        if (

            timestamp - engine.lastInterfaceUpdate

                >=

            engine.options.interfaceInterval * 1000

        ) {

            engine.onFrame?.(engine);

            engine.lastInterfaceUpdate = timestamp;

        }

        engine.frameCount++;

        engine.fpsElapsed += realDt;

        if (engine.fpsElapsed >= 1) {

            engine.fps = engine.frameCount /

                engine.fpsElapsed;

            engine.frameCount = 0;

            engine.fpsElapsed = 0;

        }

        engine.frameId = requestAnimationFrame(

            t => animationFrame(engine, t)

        );

    } catch (error) {

        engine.active = false;

        engine.state.running = false;

        engine.frameId = null;

        console.error(

            "Error en la simulacion:",

            error

        );

        engine.onError?.(error, engine);

    }

}


// ============================================================
// 19. CREACION DEL MOTOR DE ANIMACION
// ============================================================

export function createAnimationEngine(

    state,

    view,

    callbacks = {}

) {

    initializeThermalState(state);

    const engine = {

        state,

        view,

        options: {

            ...ANIMATION_DEFAULTS

        },

        playbackSpeed:

            ANIMATION_DEFAULTS.playbackSpeed,

        direction:

            ANIMATION_DEFAULTS.automaticDirection,

        active: false,

        frameId: null,

        lastTimestamp: null,

        accumulator: 0,

        lastInterfaceUpdate: 0,

        lastHistoryTime: -Infinity,

        physicsSignature: null,

        particleSignature: null,

        particles: [],

        history: [],

        latestResults: null,

        fps: 0,

        frameCount: 0,

        fpsElapsed: 0,

        onFrame: callbacks.onFrame || null,

        onSample: callbacks.onSample || null,

        onError: callbacks.onError || null

    };

    synchronizeParticles(engine);

    refreshSimulation(engine);

    return engine;

}


// ============================================================
// 20. INICIAR EL MOTOR
// ============================================================

export function startAnimation(engine) {

    if (engine.active) return;

    engine.active = true;

    engine.lastTimestamp = null;

    engine.accumulator = 0;

    engine.frameId = requestAnimationFrame(

        t => animationFrame(engine, t)

    );

}


// ============================================================
// 21. REPRODUCIR
// ============================================================

export function playSimulation(engine) {

    engine.state.running = true;

    engine.lastTimestamp = null;

    startAnimation(engine);

}


// ============================================================
// 22. PAUSAR
// ============================================================
//
// Se mantiene el renderizado para permitir
// rotar la camara y modificar los parametros.
//
// ============================================================

export function pauseSimulation(engine) {

    engine.state.running = false;

    engine.accumulator = 0;

}


// ============================================================
// 23. DETENER COMPLETAMENTE EL MOTOR
// ============================================================

export function stopAnimation(engine) {

    engine.active = false;

    engine.state.running = false;

    if (engine.frameId !== null) {

        cancelAnimationFrame(

            engine.frameId

        );

    }

    engine.frameId = null;

    engine.lastTimestamp = null;

    engine.accumulator = 0;

}


// ============================================================
// 24. CAMBIAR VELOCIDAD DE REPRODUCCION
// ============================================================

export function setPlaybackSpeed(engine, speed) {

    if (!Number.isFinite(speed)) {

        throw new Error(

            "Velocidad de reproduccion no valida"

        );

    }

    engine.playbackSpeed = clamp(

        speed,

        engine.options.minimumSpeed,

        engine.options.maximumSpeed

    );

    return engine.playbackSpeed;

}


// ============================================================
// 25. AVANCE TEMPORAL INDIVIDUAL
// ============================================================
//
// Util para pruebas cientificas en modo pausa.
//
// ============================================================

export function stepSimulation(engine) {

    pauseSimulation(engine);

    const result = advanceSimulation(

        engine,

        engine.options.physicsStep

    );

    drawSimulation(engine);

    engine.onFrame?.(engine);

    return result;

}


// ============================================================
// 26. INVERTIR SENTIDO DEL MOVIMIENTO
// ============================================================

export function reverseCatheterDirection(

    engine

) {

    engine.direction *= -1;

    return engine.direction;

}


// ============================================================
// 27. REINICIAR EL HISTORIAL
// ============================================================

export function clearSimulationHistory(engine) {

    engine.history.length = 0;

    engine.lastHistoryTime = -Infinity;

    recordHistory(engine, true);

}


// ============================================================
// 28. REINICIO DE LA SIMULACION
// ============================================================
//
// Conserva los parametros configurados
// por el usuario.
//
// Reinicia tiempo, posicion, temperatura,
// deformacion y trazadores.
//
// ============================================================

export function resetSimulation(engine) {

    const state = engine.state;

    pauseSimulation(engine);

    state.time = 0;

    const limits = catheterMotionLimits(state);

    state.catheter.position = limits.valid

        ? clamp(

            state.catheter.initialPosition,

            limits.minimum,

            limits.maximum

        )

        : 0;

    state.catheter.angle = 0;

    state.catheter.deflection = 0;

    state.catheter.velocity = 0;

    engine.direction = 1;

    engine.accumulator = 0;

    engine.lastTimestamp = null;

    engine.lastHistoryTime = -Infinity;

    engine.history.length = 0;

    engine.physicsSignature = null;

    engine.particleSignature = null;

    resetThermalState(state);

    synchronizeParticles(engine);

    if (engine.view.pumpRotor) {

        engine.view.pumpRotor.rotation.z = 0;

    }

    return refreshSimulation(engine);

}


// ============================================================
// 29. CAMBIO DE CONFIGURACION DE BOBINAS
// ============================================================

export function changeSimulationPreset(

    engine,

    preset

) {

    applyCoilPreset(

        engine.state,

        preset

    );

    resetThermalState(

        engine.state

    );

    engine.physicsSignature = null;

    return refreshSimulation(engine);

}


// ============================================================
// 30. ESTADISTICAS DE LA SIMULACION
// ============================================================

export function simulationStatistics(engine) {

    const history = engine.history;

    function maximum(key) {

        let best = null;

        for (const row of history) {

            const value = row[key];

            if (!Number.isFinite(value)) continue;

            if (best === null || value > best) {

                best = value;

            }

        }

        return best;

    }

    function maximumAbsolute(key) {

        let best = null;

        for (const row of history) {

            const value = row[key];

            if (!Number.isFinite(value)) continue;

            const absolute = Math.abs(value);

            if (best === null || absolute > best) {

                best = absolute;

            }

        }

        return best;

    }

    function mean(key) {

        let sum = 0;
        let count = 0;

        for (const row of history) {

            if (!Number.isFinite(row[key])) {

                continue;

            }

            sum += row[key];
            count++;

        }

        return count ? sum / count : null;

    }

    return {

        simulatedTime_s: engine.state.time,

        samples: history.length,

        fps: engine.fps,

        playbackSpeed: engine.playbackSpeed,

        maximumField_mT: maximum("B_mT"),

        maximumForce_nN: maximum("force_nN"),

        maximumTorque_nNm: maximum(

            "torque_nNm"

        ),

        maximumDeflection_um:

            maximumAbsolute("deflection_um"),

        maximumAngle_deg:

            maximumAbsolute("angle_deg"),

        meanFlow_L_min: mean("flow_L_min"),

        meanVelocity_cm_s: mean(

            "fluidVelocity_cm_s"

        ),

        maximumReynolds: maximum("reynolds"),

        maximumTemperature1_C:

            maximum("temperature1_C"),

        maximumTemperature2_C:

            maximum("temperature2_C"),

        meanElectricalPower_W:

            mean("power_W")

    };

}


// ============================================================
// 31. ELIMINACION DEL MOTOR
// ============================================================

export function disposeAnimation(engine) {

    stopAnimation(engine);

    engine.history.length = 0;

    engine.particles.length = 0;

    engine.onFrame = null;

    engine.onSample = null;

    engine.onError = null;

}


// ============================================================
// FIN DEL MODULO DE ANIMACION Y EVOLUCION TEMPORAL
// ============================================================

