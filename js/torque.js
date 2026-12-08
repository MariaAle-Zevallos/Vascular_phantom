
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 04 - MAGNETIC TORQUE AND DIPOLE MOMENT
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
// Todas las magnitudes se expresan en unidades SI.
//
// ============================================================

import {
    magneticDipoleMoment,
    flexuralRigidity
} from "./parameters.js";

import {
    totalMagneticField,
    fieldAtCatheter,
    crossProduct,
    dotProduct,
    magnitude,
    normalize,
    vectorScale
} from "./electromagnetism.js";

import {
    catheterMagneticMoment,
    magneticPotentialEnergy
} from "./gradient.js";


// ============================================================
// 1. FUNCIONES AUXILIARES
// ============================================================

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function validVector(v) {

    return (
        v.length === 3 &&
        v.every(Number.isFinite)
    );

}


// ============================================================
// 2. CORRIENTE EFECTIVA DE LA MICROBOBINA
// ============================================================
//
// Permite controlar:
// - Encendido y apagado.
// - Polaridad positiva y negativa.
// - Inversion periodica de corriente.
//
// ============================================================

export function effectiveMicrocoilCurrent(state) {

    const coil = state.microcoil;

    if (!coil.enabled) return 0;

    let current = coil.current;

    if (
        coil.automaticPolarity &&
        coil.polarityInterval > 0
    ) {

        const polarity = Math.floor(
            state.time / coil.polarityInterval
        ) % 2 === 0 ? 1 : -1;

        current *= polarity;

    }

    return current;

}


// ============================================================
// 3. MOMENTO DIPOLAR MAGNETICO ESCALAR
// ============================================================
//
// m = N I pi R²
//
// Unidades: A m².
//
// El signo representa la polaridad electrica.
// ============================================================

export function dipoleMomentScalar(state) {

    return magneticDipoleMoment({

        ...state.microcoil,

        current: effectiveMicrocoilCurrent(state)

    });

}


// ============================================================
// 4. ORIENTACION DEL CATETER
// ============================================================
//
// El movimiento de flexion ocurre en el plano XZ.
//
// n = (cos(phi), 0, sin(phi))
//
// ============================================================

export function catheterDirection(angle) {

    return [

        Math.cos(angle),

        0,

        Math.sin(angle)

    ];

}


// ============================================================
// 5. MOMENTO MAGNETICO VECTORIAL
// ============================================================

export function dipoleMomentVector(

    state,

    angle = state.catheter.angle

) {

    if (angle === state.catheter.angle) {

        return catheterMagneticMoment(state);

    }

    const m = dipoleMomentScalar(state);

    return vectorScale(

        catheterDirection(angle),

        m

    );

}


// ============================================================
// 6. ANGULO ENTRE DOS VECTORES
// ============================================================
//
// cos(theta) = (a . b) / (|a| |b|)
//
// ============================================================

export function angleBetweenVectors(a, b) {

    const normA = magnitude(a);

    const normB = magnitude(b);

    if (

        !Number.isFinite(normA) ||

        !Number.isFinite(normB) ||

        normA === 0 ||

        normB === 0

    ) {

        return null;

    }

    const cosine = clamp(

        dotProduct(a, b) / (normA * normB),

        -1,

        1

    );

    return Math.acos(cosine);

}


// ============================================================
// 7. TORQUE MAGNETICO VECTORIAL
// ============================================================
//
// tau = m x B
//
// Unidades: N m.
//
// ============================================================

export function magneticTorque(moment, field) {

    return crossProduct(moment, field);

}


// ============================================================
// 8. TORQUE MAGNETICO ESCALAR
// ============================================================
//
// |tau| = |m| |B| sin(theta)
//
// ============================================================

export function magneticTorqueMagnitude(

    momentMagnitude,

    fieldMagnitude,

    angle

) {

    return (

        Math.abs(momentMagnitude) *

        Math.abs(fieldMagnitude) *

        Math.abs(Math.sin(angle))

    );

}


// ============================================================
// 9. TORQUE MAXIMO
// ============================================================
//
// tau_max = |m| |B|
//
// Ocurre para un angulo de 90 grados.
// ============================================================

export function maximumMagneticTorque(

    moment,

    field

) {

    return magnitude(moment) *

        magnitude(field);

}


// ============================================================
// 10. TORQUE DE FLEXION DEL CATETER
// ============================================================
//
// Convencion:
//
// Una rotacion negativa alrededor de Y produce
// una flexion positiva hacia Z.
//
// M_bending = -tau_y
//
// ============================================================

export function bendingTorque(moment, field) {

    const torque = magneticTorque(moment, field);

    return -torque[1];

}


// ============================================================
// 11. TORQUE EN FUNCION DEL ANGULO
// ============================================================
//
// m = m (cos(phi), 0, sin(phi))
//
// B = (Bx, By, Bz)
//
// M_bending = m (Bz cos(phi) - Bx sin(phi))
//
// ============================================================

export function angularBendingTorque(

    momentScalar,

    field,

    angle

) {

    return momentScalar * (

        field[2] * Math.cos(angle) -

        field[0] * Math.sin(angle)

    );

}


// ============================================================
// 12. ENERGIA POTENCIAL MAGNETICA
// ============================================================
//
// U = -m . B
//
// Unidades: J.
//
// ============================================================

export function dipoleEnergy(moment, field) {

    return magneticPotentialEnergy(

        moment,

        field

    );

}


// ============================================================
// 13. ENERGIA EN FUNCION DEL ANGULO
// ============================================================

export function angularMagneticEnergy(

    momentScalar,

    field,

    angle

) {

    return -momentScalar * (

        field[0] * Math.cos(angle) +

        field[2] * Math.sin(angle)

    );

}


// ============================================================
// 14. DIRECCION DE ALINEAMIENTO MAGNETICO
// ============================================================
//
// Determina la orientacion de minima energia
// dentro del plano XZ para un dipolo libre.
//
// No considera todavia la rigidez del cateter.
// ============================================================

export function preferredMagneticAngle(

    momentScalar,

    field

) {

    if (

        !Number.isFinite(momentScalar) ||

        !validVector(field) ||

        momentScalar === 0 ||

        Math.hypot(field[0], field[2]) === 0

    ) {

        return null;

    }

    const sign = Math.sign(momentScalar);

    return Math.atan2(

        sign * field[2],

        sign * field[0]

    );

}


// ============================================================
// 15. RIGIDEZ ROTACIONAL EQUIVALENTE
// ============================================================
//
// k_theta = E Ig / L
//
// Unidades: N m/rad.
//
// Modelo ideal de viga bajo un momento terminal.
// ============================================================

export function rotationalStiffness(catheter) {

    if (catheter.flexibleLength <= 0) {

        throw new Error(
            "Longitud flexible no valida"
        );

    }

    return flexuralRigidity(catheter) /

        catheter.flexibleLength;

}


// ============================================================
// 16. TORQUE RESTAURADOR ELASTICO
// ============================================================
//
// M_elastic = -k_theta phi
//
// Se opone a la deformacion del cateter.
// ============================================================

export function elasticRestoringTorque(

    catheter,

    angle = catheter.angle

) {

    return -rotationalStiffness(catheter) *

        angle;

}


// ============================================================
// 17. TORQUE NETO
// ============================================================
//
// M_net = M_magnetic + M_elastic
//
// No incluye amortiguamiento ni contacto.
// ============================================================

export function netBendingTorque(

    state,

    field,

    angle = state.catheter.angle

) {

    const m = dipoleMomentScalar(state);

    const magnetic = angularBendingTorque(

        m,

        field,

        angle

    );

    const elastic = elasticRestoringTorque(

        state.catheter,

        angle

    );

    return {

        magnetic,

        elastic,

        net: magnetic + elastic

    };

}


// ============================================================
// 18. ENERGIA ELASTICA
// ============================================================
//
// U_elastic = 1/2 k_theta phi²
//
// ============================================================

export function elasticEnergy(

    catheter,

    angle = catheter.angle

) {

    return 0.5 *

        rotationalStiffness(catheter) *

        angle ** 2;

}


// ============================================================
// 19. ENERGIA TOTAL MAGNETOMECANICA
// ============================================================
//
// U_total = U_elastic + U_magnetic
//
// ============================================================

export function totalAngularEnergy(

    state,

    field,

    angle = state.catheter.angle

) {

    const m = dipoleMomentScalar(state);

    return (

        elasticEnergy(state.catheter, angle) +

        angularMagneticEnergy(m, field, angle)

    );

}


// ============================================================
// 20. TORQUE LOCAL SOBRE LA MICROBOBINA
// ============================================================
//
// Calculado en la posicion fisica de la punta.
//
// La deformacion grafica ampliada no interviene
// en el calculo del campo ni del torque.
// ============================================================

export function torqueAtCatheter(state) {

    const field = fieldAtCatheter(state);

    const moment = dipoleMomentVector(state);

    const torque = magneticTorque(

        moment,

        field

    );

    const angle = angleBetweenVectors(

        moment,

        field

    );

    const maxTorque = maximumMagneticTorque(

        moment,

        field

    );

    const bending = -torque[1];

    const elastic = elasticRestoringTorque(

        state.catheter

    );

    const efficiency = maxTorque > 0

        ? magnitude(torque) / maxTorque

        : null;

    return {

        position: [

            state.catheter.position,

            0,

            state.catheter.deflection

        ],

        magneticField: field,

        magneticMoment: moment,

        momentMagnitude: magnitude(moment),

        effectiveCurrent:

            effectiveMicrocoilCurrent(state),

        torque,

        torqueX: torque[0],

        torqueY: torque[1],

        torqueZ: torque[2],

        torqueMagnitude: magnitude(torque),

        torque_nNm: magnitude(torque) * 1e9,

        bendingTorque: bending,

        bendingTorque_nNm: bending * 1e9,

        maximumTorque: maxTorque,

        elasticTorque: elastic,

        netTorque: bending + elastic,

        angle,

        angle_deg: angle === null

            ? null

            : angle * 180 / Math.PI,

        angularEfficiency: efficiency,

        magneticEnergy:

            dipoleEnergy(moment, field),

        elasticEnergy:

            elasticEnergy(state.catheter),

        totalEnergy:

            dipoleEnergy(moment, field) +

            elasticEnergy(state.catheter),

        torqueDirection: normalize(torque),

        valid:

            validVector(moment) &&

            validVector(field) &&

            validVector(torque)

    };

}


// ============================================================
// 21. PERFIL ANGULAR DEL TORQUE
// ============================================================
//
// Barrido del angulo de orientacion del cateter.
//
// El campo se mantiene fijo durante el barrido.
//
// ============================================================

export function angularTorqueProfile(

    state,

    samples = 181

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error(
            "Numero de muestras no valido"
        );

    }

    const field = fieldAtCatheter(state);

    const m = dipoleMomentScalar(state);

    const result = [];

    for (let j = 0; j < samples; j++) {

        const phi = -Math.PI +

            2 * Math.PI * j / (samples - 1);

        const moment = vectorScale(

            catheterDirection(phi),

            m

        );

        const torque = magneticTorque(

            moment,

            field

        );

        const magnetic = angularBendingTorque(

            m,

            field,

            phi

        );

        const elastic = elasticRestoringTorque(

            state.catheter,

            phi

        );

        result.push({

            angle_rad: phi,

            angle_deg: phi * 180 / Math.PI,

            torque_Nm: magnitude(torque),

            torque_nNm: magnitude(torque) * 1e9,

            bending_nNm: magnetic * 1e9,

            elastic_nNm: elastic * 1e9,

            net_nNm: (magnetic + elastic) * 1e9,

            magneticEnergy_J:

                angularMagneticEnergy(m, field, phi),

            elasticEnergy_J:

                elasticEnergy(state.catheter, phi),

            totalEnergy_J:

                totalAngularEnergy(state, field, phi)

        });

    }

    return result;

}


// ============================================================
// 22. PERFIL LONGITUDINAL DEL TORQUE
// ============================================================
//
// Calcula el torque durante el recorrido recto.
//
// La orientacion del dipolo se mantiene fija.
//
// ============================================================

export function longitudinalTorqueProfile(

    state,

    samples = 121

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error(
            "Numero de muestras no valido"
        );

    }

    const length = state.vessel.length;

    const moment = dipoleMomentVector(state);

    const profile = [];

    for (let j = 0; j < samples; j++) {

        const x = -length / 2 +

            length * j / (samples - 1);

        const field = totalMagneticField(

            [x, 0, 0],

            state.electromagnetism,

            state.numerical

        );

        const torque = magneticTorque(

            moment,

            field

        );

        profile.push({

            x,

            x_cm: x * 100,

            B_mT: magnitude(field) * 1000,

            torqueX: torque[0],

            torqueY: torque[1],

            torqueZ: torque[2],

            torque_nNm: magnitude(torque) * 1e9,

            bending_nNm: -torque[1] * 1e9,

            energy_J: dipoleEnergy(moment, field),

            valid: validVector(torque)

        });

    }

    return profile;

}


// ============================================================
// 23. TORQUE EN FUNCION DE LA CORRIENTE CENTRAL
// ============================================================
//
// Mantiene constantes el campo y la orientacion.
//
// ============================================================

export function currentTorqueProfile(

    state,

    minimumCurrent = -0.1,

    maximumCurrent = 0.1,

    samples = 101

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error(
            "Numero de muestras no valido"
        );

    }

    const field = fieldAtCatheter(state);

    const direction = catheterDirection(

        state.catheter.angle

    );

    const profile = [];

    for (let j = 0; j < samples; j++) {

        const current = minimumCurrent +

            (maximumCurrent - minimumCurrent) *

            j / (samples - 1);

        const m = magneticDipoleMoment({

            ...state.microcoil,

            current

        });

        const moment = vectorScale(

            direction,

            m

        );

        const torque = magneticTorque(

            moment,

            field

        );

        profile.push({

            current_A: current,

            current_mA: current * 1000,

            moment_Am2: m,

            torque_nNm: magnitude(torque) * 1e9,

            bending_nNm: -torque[1] * 1e9

        });

    }

    return profile;

}


// ============================================================
// 24. MAXIMO TORQUE DURANTE EL RECORRIDO
// ============================================================

export function findMaximumTorque(profile) {

    const valid = profile.filter(

        p => p.valid &&

            Number.isFinite(p.torque_nNm)

    );

    if (valid.length === 0) return null;

    return valid.reduce(

        (best, current) =>

            current.torque_nNm > best.torque_nNm

                ? current

                : best

    );

}


// ============================================================
// 25. INVERSION DE POLARIDAD
// ============================================================

export function reverseMicrocoilPolarity(state) {

    state.microcoil.automaticPolarity = false;

    state.microcoil.current *= -1;

    return state.microcoil.current;

}


export function setAutomaticPolarity(

    state,

    enabled,

    interval = 3

) {

    if (!Number.isFinite(interval) || interval <= 0) {

        throw new Error(
            "Intervalo de polaridad no valido"
        );

    }

    state.microcoil.automaticPolarity =

        Boolean(enabled);

    state.microcoil.polarityInterval = interval;

}


// ============================================================
// 26. VALIDACION DEL TORQUE MAGNETICO
// ============================================================
//
// Compara:
//
// 1. Producto vectorial m x B.
// 2. Expresion escalar m B sin(theta).
// 3. Derivada de la energia respecto al angulo.
//
// ============================================================

export function validateMagneticTorque(state) {

    const result = torqueAtCatheter(state);

    const m = dipoleMomentScalar(state);

    const field = result.magneticField;

    const phi = state.catheter.angle;

    const h = 1e-5;

    const scalarTorque = result.angle === null

        ? 0

        : magneticTorqueMagnitude(

            magnitude(result.magneticMoment),

            magnitude(field),

            result.angle

        );

    const Uplus = angularMagneticEnergy(

        m,

        field,

        phi + h

    );

    const Uminus = angularMagneticEnergy(

        m,

        field,

        phi - h

    );

    const energyTorque = -(Uplus - Uminus) /

        (2 * h);

    const scalarError = Math.abs(

        result.torqueMagnitude - scalarTorque

    );

    const energyError = Math.abs(

        result.bendingTorque - energyTorque

    );

    return {

        vectorTorque: result.torque,

        vectorMagnitude: result.torqueMagnitude,

        scalarTorque,

        bendingTorque: result.bendingTorque,

        energyTorque,

        scalarError_Nm: scalarError,

        energyError_Nm: energyError,

        orthogonalityMoment:

            dotProduct(

                result.torque,

                result.magneticMoment

            ),

        orthogonalityField:

            dotProduct(result.torque, field),

        valid: result.valid

    };

}


// ============================================================
// 27. ACTUALIZACION DEL ESTADO DE LA SIMULACION
// ============================================================

export function updateMagneticTorque(state) {

    const result = torqueAtCatheter(state);

    state.results.magneticMoment =

        result.magneticMoment;

    state.results.magneticMomentMagnitude =

        result.momentMagnitude;

    state.results.magneticTorque =

        result.torque;

    state.results.magneticTorqueMagnitude =

        result.torqueMagnitude;

    state.results.bendingTorque =

        result.bendingTorque;

    state.results.elasticTorque =

        result.elasticTorque;

    state.results.netTorque =

        result.netTorque;

    state.results.maximumTorque =

        result.maximumTorque;

    state.results.magneticPotentialEnergy =

        result.magneticEnergy;

    state.results.elasticEnergy =

        result.elasticEnergy;

    state.results.totalAngularEnergy =

        result.totalEnergy;

    state.results.magneticAngle =

        result.angle;

    state.results.effectiveMicrocoilCurrent =

        result.effectiveCurrent;

    state.results.torqueValid =

        result.valid;

    return result;

}


// ============================================================
// 28. EXPORTACION DE RESULTADOS CSV
// ============================================================

export function torqueProfileToCSV(profile) {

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
// FIN DEL MODULO DE TORQUE MAGNETICO
// ============================================================
torque.js
