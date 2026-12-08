
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 07 - ELECTRICAL AND THERMAL ANALYSIS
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
// Todas las magnitudes se expresan en unidades SI.
//
// ============================================================

import {
    CONSTANTS
} from "./parameters.js";


// ============================================================
// 1. CONSTANTES DEL COBRE
// ============================================================

const RHO = CONSTANTS.COPPER_RESISTIVITY;

const ALPHA = CONSTANTS.COPPER_TEMP_COEFFICIENT;

const DENSITY = CONSTANTS.COPPER_DENSITY;

const CP = CONSTANTS.COPPER_SPECIFIC_HEAT;

const T0 = CONSTANTS.AMBIENT_TEMPERATURE;

const MU0 = CONSTANTS.MU0;


// ============================================================
// 2. CONFIGURACION TERMICA
// ============================================================
//
// H = 0 representa un escenario adiabatico ideal.
//
// No representa la temperatura real del electroiman.
//
// La conductancia termica debe determinarse
// experimentalmente para modelar la disipacion.
//
// ============================================================

export const THERMAL_DEFAULTS = Object.freeze({

    ambientTemperature: 20,

    heatConductance: 0,

    enabled: true,

    modelTemperatureLimit: 100,

    model: "lumped-thermal"

});


// ============================================================
// 3. FUENTES DE ALIMENTACION DISPONIBLES
// ============================================================
//
// Valores nominales de las fuentes.
//
// No implican que las bobinas puedan operar
// continuamente con dichas corrientes.
//
// ============================================================

export const POWER_SUPPLIES = Object.freeze({

    supply12V: Object.freeze({

        name: "Fuente DC 12 V - 3 A",

        voltage: 12,

        currentLimit: 3,

        maximumPower: 36

    }),

    supply30V: Object.freeze({

        name: "Fuente DC 30 V - 5 A",

        voltage: 30,

        currentLimit: 5,

        maximumPower: 150

    })

});


// ============================================================
// 4. FUNCIONES AUXILIARES
// ============================================================

function positive(value) {

    return Number.isFinite(value) && value > 0;

}

function nonNegative(value) {

    return Number.isFinite(value) && value >= 0;

}


// ============================================================
// 5. LONGITUD DEL ALAMBRE DE COBRE
// ============================================================
//
// L = 2 pi R N
//
// Se utiliza el radio medio del bobinado.
// No incluye terminales ni cables de conexion.
//
// ============================================================

export function copperWireLength(coil) {

    if (
        !positive(coil.radius) ||
        !positive(coil.turns)
    ) {

        return null;

    }

    return 2 * Math.PI *

        coil.radius *

        coil.turns;

}


// ============================================================
// 6. AREA TRANSVERSAL DEL CONDUCTOR
// ============================================================
//
// A = pi d² / 4
//
// d corresponde al diametro del cobre sin esmalte.
//
// ============================================================

export function copperWireArea(diameter) {

    if (!positive(diameter)) return null;

    return Math.PI * diameter ** 2 / 4;

}


// ============================================================
// 7. VOLUMEN DEL COBRE
// ============================================================

export function copperVolume(coil) {

    const length = copperWireLength(coil);

    const area = copperWireArea(coil.wireDiameter);

    if (length === null || area === null) {

        return null;

    }

    return length * area;

}


// ============================================================
// 8. MASA DEL BOBINADO
// ============================================================
//
// m = rho_material V
//
// No incluye nucleo, carcasa ni aislamiento.
//
// ============================================================

export function copperMass(coil) {

    const volume = copperVolume(coil);

    if (volume === null) return null;

    return DENSITY * volume;

}


// ============================================================
// 9. RESISTENCIA ELECTRICA A 20 °C
// ============================================================
//
// Prioridad:
//
// 1. Resistencia medida a 20 °C.
// 2. Resistencia calculada geometricamente.
//
// ============================================================

export function referenceResistance(coil) {

    if (positive(coil.measuredResistance20C)) {

        return coil.measuredResistance20C;

    }

    const length = copperWireLength(coil);

    const area = copperWireArea(

        coil.wireDiameter

    );

    if (length === null || area === null) {

        return null;

    }

    return RHO * length / area;

}


// ============================================================
// 10. RESISTENCIA DEPENDIENTE DE TEMPERATURA
// ============================================================
//
// R(T) = R0 [1 + alpha (T - T0)]
//
// ============================================================

export function temperatureResistance(

    resistance,

    temperature

) {

    if (
        !positive(resistance) ||
        !Number.isFinite(temperature)
    ) {

        return null;

    }

    const factor = 1 + ALPHA *

        (temperature - T0);

    if (factor <= 0) return null;

    return resistance * factor;

}


// ============================================================
// 11. DENSIDAD DE CORRIENTE ELECTRICA
// ============================================================
//
// J = I/A
//
// Unidades: A/m².
//
// ============================================================

export function currentDensity(

    current,

    diameter

) {

    const area = copperWireArea(diameter);

    if (area === null) return null;

    return Math.abs(current) / area;

}


// ============================================================
// 12. LEY DE OHM
// ============================================================

export function requiredVoltage(

    current,

    resistance

) {

    if (!positive(resistance)) return null;

    return Math.abs(current) * resistance;

}


export function ohmicCurrent(

    voltage,

    resistance

) {

    if (!positive(resistance)) return null;

    return voltage / resistance;

}


// ============================================================
// 13. FUENTE IDEAL CON LIMITACION DE CORRIENTE
// ============================================================
//
// Aproximacion para una fuente regulada CV/CC.
//
// I = min(V/R, I_limite)
//
// No todos los adaptadores reales presentan
// este comportamiento.
//
// ============================================================

export function limitedSupplyCurrent(

    voltage,

    resistance,

    currentLimit

) {

    if (

        !positive(resistance) ||

        !nonNegative(voltage) ||

        !nonNegative(currentLimit)

    ) {

        return null;

    }

    return Math.min(

        voltage / resistance,

        currentLimit

    );

}


// ============================================================
// 14. POTENCIA ELECTRICA
// ============================================================
//
// P = I² R
//
// ============================================================

export function joulePower(

    current,

    resistance

) {

    if (!Number.isFinite(current)) return null;

    if (current === 0) return 0;

    if (!positive(resistance)) return null;

    return current ** 2 * resistance;

}


// ============================================================
// 15. CAPACIDAD TERMICA
// ============================================================
//
// Cth = m cp
//
// Unidades: J/K.
//
// ============================================================

export function thermalCapacity(coil) {

    const mass = copperMass(coil);

    if (mass === null) return null;

    return mass * CP;

}


// ============================================================
// 16. INDUCTANCIA APROXIMADA
// ============================================================
//
// L = mu0 N² A / longitud
//
// Aproximacion de solenoide largo con nucleo de aire.
//
// No es precisa para bobinas cortas de Helmholtz.
//
// ============================================================

export function approximateInductance(coil) {

    if (

        !positive(coil.radius) ||

        !positive(coil.turns) ||

        !positive(coil.length)

    ) {

        return null;

    }

    const area = Math.PI * coil.radius ** 2;

    const inductance =

        MU0 *

        coil.turns ** 2 *

        area /

        coil.length;

    return {

        inductance_H: inductance,

        inductance_mH: inductance * 1000,

        lengthRadiusRatio:

            coil.length / coil.radius,

        longSolenoidApproximation:

            coil.length / coil.radius >= 10

    };

}


// ============================================================
// 17. ENERGIA MAGNETICA ALMACENADA
// ============================================================
//
// U = 1/2 L I²
//
// Ignora inductancia mutua entre bobinas.
//
// ============================================================

export function storedMagneticEnergy(

    inductance,

    current

) {

    if (!nonNegative(inductance)) return null;

    return 0.5 * inductance * current ** 2;

}


// ============================================================
// 18. CONSTANTE TEMPORAL TERMICA
// ============================================================
//
// tau_th = Cth / H
//
// Corresponde al enfriamiento sin corriente.
//
// ============================================================

export function thermalTimeConstant(

    capacity,

    conductance

) {

    if (!positive(capacity)) return null;

    if (!nonNegative(conductance)) return null;

    if (conductance === 0) return Infinity;

    return capacity / conductance;

}


// ============================================================
// 19. VELOCIDAD DE CALENTAMIENTO
// ============================================================
//
// Cth dT/dt = I² R(T) - H(T - Tamb)
//
// ============================================================

export function temperatureDerivative({

    temperature,

    current,

    resistance20C,

    capacity,

    ambientTemperature = 20,

    heatConductance = 0

}) {

    const resistance = temperatureResistance(

        resistance20C,

        temperature

    );

    if (

        resistance === null ||

        !positive(capacity) ||

        !nonNegative(heatConductance)

    ) {

        return null;

    }

    const generatedHeat = current ** 2 *

        resistance;

    const dissipatedHeat = heatConductance *

        (temperature - ambientTemperature);

    return (

        generatedHeat - dissipatedHeat

    ) / capacity;

}


// ============================================================
// 20. EVOLUCION TEMPORAL DE LA TEMPERATURA
// ============================================================
//
// Solucion analitica de la ecuacion diferencial
// durante un intervalo dt con corriente fija.
//
// d(theta)/dt = a + b theta
//
// theta = T - Tamb
//
// Evita inestabilidades del metodo de Euler explicito.
//
// ============================================================

export function advanceTemperature({

    temperature,

    current,

    resistance20C,

    capacity,

    ambientTemperature = 20,

    heatConductance = 0,

    dt

}) {

    if (

        !Number.isFinite(temperature) ||

        !Number.isFinite(current) ||

        !positive(resistance20C) ||

        !positive(capacity) ||

        !nonNegative(heatConductance) ||

        !nonNegative(dt)

    ) {

        return null;

    }

    const Rambient = temperatureResistance(

        resistance20C,

        ambientTemperature

    );

    if (Rambient === null) return null;

    const theta =

        temperature - ambientTemperature;

    const a =

        current ** 2 *

        Rambient / capacity;

    const b = (

        current ** 2 *

        resistance20C *

        ALPHA -

        heatConductance

    ) / capacity;

    let nextTheta;

    if (Math.abs(b * dt) < 1e-10) {

        nextTheta = theta +

            (a + b * theta) * dt;

    } else {

        nextTheta = theta * Math.exp(b * dt) +

            a * Math.expm1(b * dt) / b;

    }

    const nextTemperature =

        ambientTemperature + nextTheta;

    return Number.isFinite(nextTemperature)

        ? nextTemperature

        : null;

}


// ============================================================
// 21. TEMPERATURA ESTACIONARIA
// ============================================================
//
// Para corriente constante:
//
// theta_eq = I² R(Tamb) / (H - I² R0 alpha)
//
// Solo existe un equilibrio estable en este modelo
// si el denominador es positivo.
//
// ============================================================

export function equilibriumTemperature({

    current,

    resistance20C,

    ambientTemperature = 20,

    heatConductance = 0

}) {

    if (!positive(resistance20C)) return null;

    if (!nonNegative(heatConductance)) return null;

    const resistance = temperatureResistance(

        resistance20C,

        ambientTemperature

    );

    const denominator =

        heatConductance -

        current ** 2 *

        resistance20C * ALPHA;

    if (denominator <= 0) return null;

    return ambientTemperature +

        current ** 2 *

        resistance / denominator;

}


// ============================================================
// 22. ANALISIS ELECTRICO DE UNA BOBINA
// ============================================================

export function coilElectricalProperties(

    coil,

    temperature = 20

) {

    const current = coil.enabled === false

        ? 0

        : coil.current;

    const resistance20C = referenceResistance(coil);

    const resistance = temperatureResistance(

        resistance20C,

        temperature

    );

    const length = copperWireLength(coil);

    const mass = copperMass(coil);

    const area = copperWireArea(coil.wireDiameter);

    const voltage = requiredVoltage(

        current,

        resistance

    );

    const power = joulePower(

        current,

        resistance

    );

    const density = currentDensity(

        current,

        coil.wireDiameter

    );

    const inductance = approximateInductance(coil);

    return {

        turns: coil.turns,

        current_A: current,

        radius_m: coil.radius,

        wireDiameter_m: coil.wireDiameter,

        wireLength_m: length,

        wireArea_m2: area,

        copperMass_kg: mass,

        copperMass_g:

            mass === null ? null : mass * 1000,

        resistance20C_ohm: resistance20C,

        resistance_ohm: resistance,

        requiredVoltage_V: voltage,

        electricalPower_W: power,

        currentDensity_A_m2: density,

        currentDensity_A_mm2:

            density === null

                ? null

                : density / 1e6,

        temperature_C: temperature,

        thermalCapacity_J_K:

            thermalCapacity(coil),

        inductance,

        magneticEnergy_J:

            inductance === null

                ? null

                : storedMagneticEnergy(

                    inductance.inductance_H,

                    current

                )

    };

}


// ============================================================
// 23. COMPARACION CON LA FUENTE DE ALIMENTACION
// ============================================================

export function checkPowerSupply(

    coil,

    supply,

    temperature = 20

) {

    const electrical = coilElectricalProperties(

        coil,

        temperature

    );

    const resistance = electrical.resistance_ohm;

    const voltage = electrical.requiredVoltage_V;

    const current = Math.abs(electrical.current_A);

    const power = electrical.electricalPower_W;

    const currentExceedsLimit =

        current > supply.currentLimit;

    const voltageExceedsLimit = voltage === null

        ? null

        : voltage > supply.voltage;

    const powerExceedsLimit = power === null

        ? null

        : power > supply.maximumPower;

    return {

        supply: supply.name,

        requestedCurrent_A: current,

        estimatedCVCCCurrent_A:

            limitedSupplyCurrent(

                supply.voltage,

                resistance,

                supply.currentLimit

            ),

        requiredVoltage_V: voltage,

        requiredPower_W: power,

        currentExceedsLimit,

        voltageExceedsLimit,

        powerExceedsLimit,

        withinNominalLimits:

            resistance === null

                ? null

                : !currentExceedsLimit &&

                  !voltageExceedsLimit &&

                  !powerExceedsLimit,

        safeOperationVerified: false

    };

}


// ============================================================
// 24. ESTADO TERMICO DE LA SIMULACION
// ============================================================

export function initializeThermalState(state) {

    if (state.thermal) return state.thermal;

    state.thermal = {

        ...THERMAL_DEFAULTS,

        temperatures: {},

        configurations: {},

        outOfRange: {},

        coilConductances: {}

    };

    return state.thermal;

}


// ============================================================
// 25. IDENTIFICADOR GEOMETRICO
// ============================================================
//
// Cambiar la corriente no reinicia la temperatura.
//
// Cambiar la geometria representa otra bobina ideal
// y reinicia su estado termico.
//
// ============================================================

function thermalSignature(coil) {

    return [

        coil.turns,

        coil.radius,

        coil.length,

        coil.wireDiameter,

        coil.measuredResistance20C

    ].join("|");

}


// ============================================================
// 26. REINICIAR TEMPERATURAS
// ============================================================

export function resetThermalState(state) {

    const thermal = initializeThermalState(state);

    thermal.temperatures = {};

    thermal.configurations = {};

    thermal.outOfRange = {};

    return thermal;

}


// ============================================================
// 27. ANALISIS TERMICO INDIVIDUAL
// ============================================================

export function updateCoilTemperature(

    coil,

    thermal,

    dt

) {

    const id = String(coil.id);

    const signature = thermalSignature(coil);

    if (

        thermal.configurations[id] !== signature

    ) {

        thermal.temperatures[id] =

            thermal.ambientTemperature;

        thermal.configurations[id] = signature;

        thermal.outOfRange[id] = false;

    }

    const resistance20C =

        referenceResistance(coil);

    const capacity = thermalCapacity(coil);

    const heatConductance =

        thermal.coilConductances[id] ??

        thermal.heatConductance;

    const current = coil.enabled === false

        ? 0

        : coil.current;

    let temperature = thermal.temperatures[id];

    const warnings = [];

    if (

        resistance20C === null ||

        capacity === null

    ) {

        warnings.push(

            "Faltan propiedades medidas " +

            "o geometricas del conductor."

        );

    } else if (

        thermal.enabled &&

        !thermal.outOfRange[id]

    ) {

        const nextTemperature = advanceTemperature({

            temperature,

            current,

            resistance20C,

            capacity,

            ambientTemperature:

                thermal.ambientTemperature,

            heatConductance,

            dt

        });

        if (

            nextTemperature === null ||

            nextTemperature >

                thermal.modelTemperatureLimit

        ) {

            thermal.outOfRange[id] = true;

        } else {

            temperature = nextTemperature;

            thermal.temperatures[id] = temperature;

        }

    }

    if (thermal.outOfRange[id]) {

        warnings.push(

            "Se excedio el intervalo del modelo. " +

            "La prediccion termica se ha detenido."

        );

    }

    if (heatConductance === 0) {

        warnings.push(

            "Escenario adiabatico ideal: " +

            "sin disipacion hacia el ambiente."

        );

    }

    if (!positive(coil.wireDiameter)) {

        warnings.push(

            "Diametro del conductor desconocido."

        );

    }

    const temperatureAvailable =

        resistance20C !== null &&

        capacity !== null &&

        !thermal.outOfRange[id];

    const electrical = coilElectricalProperties(

        coil,

        temperatureAvailable

            ? temperature

            : thermal.ambientTemperature

    );

    return {

        coilId: coil.id,

        ...electrical,

        electricalReferenceOnly:

            !temperatureAvailable,

        temperature_C:

            temperatureAvailable

                ? temperature

                : null,

        temperatureRise_C:

            temperatureAvailable

                ? temperature -

                    thermal.ambientTemperature

                : null,

        temperatureAvailable,

        heatConductance_W_K: heatConductance,

        equilibriumTemperature_C:

            equilibriumTemperature({

                current,

                resistance20C,

                ambientTemperature:

                    thermal.ambientTemperature,

                heatConductance

            }),

        modelOutOfRange:

            Boolean(thermal.outOfRange[id]),

        warnings

    };

}


// ============================================================
// 28. ACTUALIZACION TERMICA GLOBAL
// ============================================================
//
// No modifica automaticamente la corriente magnetica.
//
// El usuario controla la corriente de simulacion.
//
// ============================================================

export function updateThermalAnalysis(

    state,

    dt = 0

) {

    if (!nonNegative(dt)) {

        throw new Error("Paso temporal no valido");

    }

    const thermal = initializeThermalState(state);

    const coils = state.electromagnetism.coils;

    const results = coils.map(coil => {

        const effectiveCoil = {

            ...coil,

            enabled:

                state.electromagnetism.enabled &&

                coil.enabled

        };

        return updateCoilTemperature(

            effectiveCoil,

            thermal,

            dt

        );

    });

    const allPowersAvailable = results.every(

        result =>

            Number.isFinite(result.electricalPower_W)

    );

    const totalPower = allPowersAvailable

        ? results.reduce(

            (sum, result) =>

                sum + result.electricalPower_W,

            0

        )

        : null;

    const temperatures = results

        .map(result => result.temperature_C)

        .filter(Number.isFinite);

    const maxTemperature = temperatures.length

        ? Math.max(...temperatures)

        : null;

    state.results.electricalPower = totalPower;

    state.results.temperature = maxTemperature;

    state.results.thermalResults = results;

    state.results.thermalComplete =

        results.every(

            result => result.temperatureAvailable

        );

    state.results.thermalWarnings = results.flatMap(

        result => result.warnings.map(

            warning =>

                `Bobina ${result.coilId}: ${warning}`

        )

    );

    return {

        coils: results,

        totalPower_W: totalPower,

        maximumKnownTemperature_C: maxTemperature,

        complete: state.results.thermalComplete,

        warnings: state.results.thermalWarnings

    };

}


// ============================================================
// 29. PERFIL TEMPORAL DE CALENTAMIENTO
// ============================================================
//
// Genera datos para las graficas sin modificar
// el estado actual de la simulacion.
//
// ============================================================

export function temperatureProfile(

    coil,

    {

        duration = 60,

        samples = 301,

        ambientTemperature = 20,

        heatConductance = 0,

        modelTemperatureLimit = 100

    } = {}

) {

    if (

        !positive(duration) ||

        !Number.isInteger(samples) ||

        samples < 2 ||

        !nonNegative(heatConductance)

    ) {

        throw new Error(

            "Configuracion temporal no valida"

        );

    }

    const resistance20C = referenceResistance(coil);

    const capacity = thermalCapacity(coil);

    if (

        resistance20C === null ||

        capacity === null

    ) {

        return [];

    }

    const current = coil.enabled === false

        ? 0

        : coil.current;

    const profile = [];

    for (let j = 0; j < samples; j++) {

        const time = duration *

            j / (samples - 1);

        const temperature = advanceTemperature({

            temperature: ambientTemperature,

            current,

            resistance20C,

            capacity,

            ambientTemperature,

            heatConductance,

            dt: time

        });

        if (

            temperature === null ||

            temperature > modelTemperatureLimit

        ) {

            break;

        }

        const resistance = temperatureResistance(

            resistance20C,

            temperature

        );

        profile.push({

            time_s: time,

            temperature_C: temperature,

            temperatureRise_C:

                temperature - ambientTemperature,

            resistance_ohm: resistance,

            power_W:

                joulePower(current, resistance)

        });

    }

    return profile;

}


// ============================================================
// 30. BARRIDO DE CORRIENTE ELECTRICA
// ============================================================

export function currentPowerProfile(

    coil,

    maximumCurrent = 5,

    samples = 101

) {

    if (

        !nonNegative(maximumCurrent) ||

        !Number.isInteger(samples) ||

        samples < 2

    ) {

        throw new Error("Intervalo no valido");

    }

    const resistance = referenceResistance(coil);

    if (resistance === null) return [];

    const profile = [];

    for (let j = 0; j < samples; j++) {

        const current = maximumCurrent *

            j / (samples - 1);

        const density = currentDensity(

            current,

            coil.wireDiameter

        );

        profile.push({

            current_A: current,

            voltage_V:

                requiredVoltage(current, resistance),

            power_W:

                joulePower(current, resistance),

            currentDensity_A_mm2:

                density === null

                    ? null

                    : density / 1e6

        });

    }

    return profile;

}


// ============================================================
// 31. COMPARACION DEL NUMERO DE ESPIRAS
// ============================================================

export function turnsElectricalProfile(

    referenceCoil,

    turnsList = [30, 50, 150, 500, 1000, 2000]

) {

    return turnsList.map(turns => {

        const coil = {

            ...referenceCoil,

            turns,

            measuredResistance20C: null

        };

        const result = coilElectricalProperties(coil);

        return {

            turns,

            wireLength_m:

                result.wireLength_m,

            resistance_ohm:

                result.resistance_ohm,

            mass_g:

                result.copperMass_g,

            requiredVoltage_V:

                result.requiredVoltage_V,

            power_W:

                result.electricalPower_W

        };

    });

}


// ============================================================
// 32. ANALISIS DE LA MICROBOBINA
// ============================================================
//
// Su resistencia y temperatura solo se calculan
// cuando se conozca el diametro real del hilo.
//
// ============================================================

export function microcoilElectricalAnalysis(state) {

    const coil = {

        ...state.microcoil,

        id: "microcoil",

        wireDiameter:

            state.microcoil.wireDiameter ?? null

    };

    return coilElectricalProperties(coil);

}


// ============================================================
// 33. VALIDACION ELECTRICA Y TERMICA
// ============================================================
//
// Comprueba:
//
// P = I²R = VI
//
// Enfriamiento exponencial sin corriente.
//
// ============================================================

export function validateThermalModel(coil) {

    const properties = coilElectricalProperties(coil);

    const power = properties.electricalPower_W;

    const voltage = properties.requiredVoltage_V;

    const resistance = properties.resistance20C_ohm;

    const capacity = properties.thermalCapacity_J_K;

    if (

        resistance === null ||

        capacity === null

    ) {

        return {

            valid: false,

            reason: "Datos insuficientes"

        };

    }

    const powerVI = voltage *

        Math.abs(properties.current_A);

    // Caso artificial de prueba numerica.
    // H = 0.1 W/K no es un dato experimental.

    const H = 0.1;

    const duration = 10;

    const coolingNumerical = advanceTemperature({

        temperature: 40,

        current: 0,

        resistance20C: resistance,

        capacity,

        ambientTemperature: 20,

        heatConductance: H,

        dt: duration

    });

    const coolingAnalytical = 20 +

        20 * Math.exp(

            -H * duration / capacity

        );

    return {

        joulePower_W: power,

        voltageCurrentPower_W: powerVI,

        powerError_W:

            Math.abs(power - powerVI),

        coolingNumerical_C: coolingNumerical,

        coolingAnalytical_C: coolingAnalytical,

        coolingError_C:

            Math.abs(

                coolingNumerical -

                coolingAnalytical

            ),

        valid:

            Number.isFinite(coolingNumerical)

    };

}


// ============================================================
// 34. EXPORTACION CSV
// ============================================================

export function thermalProfileToCSV(profile) {

    if (profile.length === 0) return "";

    const keys = Object.keys(profile[0]);

    const header = keys.join(",");

    const rows = profile.map(

        row => keys.map(

            key => row[key]

        ).join(",")

    );

    return [

        header,

        ...rows

    ].join("\n");

}


// ============================================================
// FIN DEL MODULO ELECTRICO Y TERMICO
// ============================================================
