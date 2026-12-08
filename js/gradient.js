
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 03 - MAGNETIC FIELD GRADIENT AND FORCE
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
// ============================================================

import {
    NUMERICAL,
    magneticDipoleMoment
} from "./parameters.js";

import {
    totalMagneticField,
    magnitude,
    dotProduct,
    normalize,
    vectorScale
} from "./electromagnetism.js";


// ============================================================
// 1. OPERACIONES MATRICIALES
// ============================================================

export function zeroMatrix() {

    return [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0]
    ];

}


export function transposeMatrix(A) {

    return [
        [A[0][0], A[1][0], A[2][0]],
        [A[0][1], A[1][1], A[2][1]],
        [A[0][2], A[1][2], A[2][2]]
    ];

}


export function matrixVectorProduct(A, v) {

    return [
        dotProduct(A[0], v),
        dotProduct(A[1], v),
        dotProduct(A[2], v)
    ];

}


export function matrixNorm(A) {

    let sum = 0;

    for (let i = 0; i < 3; i++) {

        for (let j = 0; j < 3; j++) {

            sum += A[i][j] ** 2;

        }

    }

    return Math.sqrt(sum);

}


function validMatrix(A) {

    return A.every(

        row => row.every(Number.isFinite)

    );

}


// ============================================================
// 2. TENSOR DE GRADIENTES MAGNETICOS
// ============================================================
//
// G_ij = dB_i / dx_j
//
// Diferencias finitas centrales:
//
// dB_i/dx_j = [B_i(r+h) - B_i(r-h)] / (2h)
//
// Unidades: T/m.
//
// ============================================================

export function magneticFieldGradient(

    point,

    system,

    options = NUMERICAL,

    h = options.gradientStep

) {

    if (!Number.isFinite(h) || h <= 0) {

        throw new Error(
            "Paso de derivacion no valido"
        );

    }

    const G = zeroMatrix();

    for (let j = 0; j < 3; j++) {

        const positivePoint = [...point];

        const negativePoint = [...point];

        positivePoint[j] += h;

        negativePoint[j] -= h;

        const Bpositive = totalMagneticField(

            positivePoint,

            system,

            options

        );

        const Bnegative = totalMagneticField(

            negativePoint,

            system,

            options

        );

        for (let i = 0; i < 3; i++) {

            G[i][j] = (

                Bpositive[i] -
                Bnegative[i]

            ) / (2 * h);

        }

    }

    return G;

}


// ============================================================
// 3. DIVERGENCIA DEL CAMPO MAGNETICO
// ============================================================
//
// div(B) = dBx/dx + dBy/dy + dBz/dz
//
// Segun las ecuaciones de Maxwell:
//
// div(B) = 0
//
// ============================================================

export function magneticDivergence(G) {

    return (

        G[0][0] +

        G[1][1] +

        G[2][2]

    );

}


// ============================================================
// 4. ROTACIONAL DEL CAMPO MAGNETICO
// ============================================================
//
// curl(B) = (
//
// dBz/dy - dBy/dz,
// dBx/dz - dBz/dx,
// dBy/dx - dBx/dy
//
// )
//
// En una region libre de corrientes estacionarias:
//
// curl(B) = 0
//
// ============================================================

export function magneticCurl(G) {

    return [

        G[2][1] - G[1][2],

        G[0][2] - G[2][0],

        G[1][0] - G[0][1]

    ];

}


// ============================================================
// 5. GRADIENTE DEL MODULO DEL CAMPO
// ============================================================
//
// grad(|B|) = G^T B / |B|
//
// No debe confundirse con el tensor de gradientes.
//
// ============================================================

export function fieldMagnitudeGradient(B, G) {

    const norm = magnitude(B);

    if (!Number.isFinite(norm) || norm < 1e-15) {

        return [NaN, NaN, NaN];

    }

    const GT = transposeMatrix(G);

    const result = matrixVectorProduct(GT, B);

    return vectorScale(result, 1 / norm);

}


// ============================================================
// 6. FUERZA MAGNETICA SOBRE UN DIPOLO
// ============================================================
//
// F = grad(m . B)
//
// F_j = sum_i m_i * dB_i/dx_j
//
// F = G^T m
//
// Momento magnetico: A m².
// Gradiente magnetico: T/m.
// Fuerza magnetica: N.
//
// ============================================================

export function magneticForce(moment, G) {

    const GT = transposeMatrix(G);

    return matrixVectorProduct(

        GT,

        moment

    );

}


// ============================================================
// 7. MOMENTO MAGNETICO DEL CATETER
// ============================================================
//
// El cateter esta orientado inicialmente sobre X.
//
// La flexion ocurre en el plano XZ.
//
// m = m (cos(phi), 0, sin(phi))
//
// ============================================================

export function catheterMagneticMoment(state) {

    const microcoil = {

        ...state.microcoil

    };

    // Inversion automatica de polaridad.

    if (microcoil.automaticPolarity) {

        const interval = microcoil.polarityInterval;

        if (interval > 0) {

            const polarity = Math.floor(

                state.time / interval

            ) % 2 === 0 ? 1 : -1;

            microcoil.current *= polarity;

        }

    }

    const m = magneticDipoleMoment(microcoil);

    const phi = state.catheter.angle || 0;

    const direction = [

        Math.cos(phi),

        0,

        Math.sin(phi)

    ];

    return vectorScale(direction, m);

}


// ============================================================
// 8. FUERZA LOCAL SOBRE LA MICROBOBINA
// ============================================================
//
// Utiliza la posicion y deformacion FISICAS.
//
// No utiliza el factor de ampliacion grafica.
//
// ============================================================

export function forceAtCatheter(

    state,

    moment = catheterMagneticMoment(state)

) {

    const point = [

        state.catheter.position,

        0,

        state.catheter.deflection

    ];

    const B = totalMagneticField(

        point,

        state.electromagnetism,

        state.numerical

    );

    const G = magneticFieldGradient(

        point,

        state.electromagnetism,

        state.numerical

    );

    const force = magneticForce(

        moment,

        G

    );

    const valid = (

        validMatrix(G) &&

        B.every(Number.isFinite) &&

        force.every(Number.isFinite)

    );

    return {

        position: point,

        magneticField: B,

        magneticMoment: moment,

        gradientTensor: G,

        gradientMagnitude: matrixNorm(G),

        magnitudeGradient:

            fieldMagnitudeGradient(B, G),

        force,

        Fx: force[0],

        Fy: force[1],

        Fz: force[2],

        magnitude: magnitude(force),

        magnitude_nN: magnitude(force) * 1e9,

        longitudinalForce: force[0],

        transverseForce: Math.hypot(

            force[1],

            force[2]

        ),

        divergence: magneticDivergence(G),

        curl: magneticCurl(G),

        valid

    };

}


// ============================================================
// 9. ENERGIA POTENCIAL MAGNETICA
// ============================================================
//
// U = -m . B
//
// Unidades: Joules.
//
// ============================================================

export function magneticPotentialEnergy(

    moment,

    field

) {

    return -dotProduct(

        moment,

        field

    );

}


// ============================================================
// 10. FUERZA MEDIANTE GRADIENTE DE ENERGIA
// ============================================================
//
// F = -grad(U)
//
// Metodo independiente para comprobar G^T m.
//
// El momento se mantiene fijo durante la derivacion.
//
// ============================================================

export function forceFromEnergy(

    point,

    moment,

    system,

    options = NUMERICAL,

    h = options.gradientStep

) {

    if (!Number.isFinite(h) || h <= 0) {

        throw new Error("Paso numerico no valido");

    }

    const force = [0, 0, 0];

    for (let j = 0; j < 3; j++) {

        const positivePoint = [...point];

        const negativePoint = [...point];

        positivePoint[j] += h;

        negativePoint[j] -= h;

        const Bpositive = totalMagneticField(

            positivePoint,

            system,

            options

        );

        const Bnegative = totalMagneticField(

            negativePoint,

            system,

            options

        );

        const Upositive = magneticPotentialEnergy(

            moment,

            Bpositive

        );

        const Unegative = magneticPotentialEnergy(

            moment,

            Bnegative

        );

        force[j] = -(

            Upositive - Unegative

        ) / (2 * h);

    }

    return force;

}


// ============================================================
// 11. PERFIL LONGITUDINAL DE FUERZA MAGNETICA
// ============================================================
//
// Calcula la fuerza a lo largo del conducto recto.
//
// Se mantiene fija la orientacion del dipolo.
//
// Permite identificar regiones donde la fuerza:
//
// - Favorece el avance.
// - Se opone al avance.
// - Produce una desviacion transversal.
//
// ============================================================

export function longitudinalForceProfile(

    state,

    samples = 121

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error(
            "Numero de muestras no valido"
        );

    }

    const length = state.vessel.length;

    const moment = catheterMagneticMoment(state);

    const result = [];

    for (let j = 0; j < samples; j++) {

        const x =

            -length / 2 +

            length * j / (samples - 1);

        const point = [x, 0, 0];

        const B = totalMagneticField(

            point,

            state.electromagnetism,

            state.numerical

        );

        const G = magneticFieldGradient(

            point,

            state.electromagnetism,

            state.numerical

        );

        const F = magneticForce(moment, G);

        result.push({

            x,

            x_cm: x * 100,

            B_mT: magnitude(B) * 1e3,

            Fx: F[0],

            Fy: F[1],

            Fz: F[2],

            Fx_nN: F[0] * 1e9,

            Fy_nN: F[1] * 1e9,

            Fz_nN: F[2] * 1e9,

            F_nN: magnitude(F) * 1e9,

            gradient: matrixNorm(G),

            potentialEnergy:

                magneticPotentialEnergy(moment, B),

            valid: F.every(Number.isFinite)

        });

    }

    return result;

}


// ============================================================
// 12. MAPA BIDIMENSIONAL DE GRADIENTES
// ============================================================
//
// Plano XZ, con Y = 0.
//
// Debe calcularse cuando cambian las condiciones
// electromagneticas, no en cada fotograma.
//
// ============================================================

export function magneticGradientMap(

    state,

    {

        xMin = -0.10,

        xMax = 0.10,

        zMin = -0.10,

        zMax = 0.10,

        nx = 25,

        nz = 25

    } = {}

) {

    if (

        !Number.isInteger(nx) ||

        !Number.isInteger(nz) ||

        nx < 2 ||

        nz < 2

    ) {

        throw new Error(
            "Resolucion del mapa no valida"
        );

    }

    const result = [];

    const moment = catheterMagneticMoment(state);

    for (let j = 0; j < nz; j++) {

        const z =

            zMin +

            (zMax - zMin) * j / (nz - 1);

        for (let i = 0; i < nx; i++) {

            const x =

                xMin +

                (xMax - xMin) * i / (nx - 1);

            const point = [x, 0, z];

            const G = magneticFieldGradient(

                point,

                state.electromagnetism,

                state.numerical

            );

            const F = magneticForce(moment, G);

            result.push({

                x,

                z,

                x_cm: x * 100,

                z_cm: z * 100,

                gradientMagnitude: matrixNorm(G),

                Fx: F[0],

                Fy: F[1],

                Fz: F[2],

                forceMagnitude: magnitude(F),

                force_nN: magnitude(F) * 1e9,

                direction: normalize(F),

                divergence: magneticDivergence(G),

                valid: validMatrix(G)

            });

        }

    }

    return result;

}


// ============================================================
// 13. IDENTIFICACION DE REGIONES DE FUERZA MAXIMA
// ============================================================

export function findMaximumForce(profile) {

    const valid = profile.filter(

        p => p.valid && Number.isFinite(p.F_nN)

    );

    if (valid.length === 0) return null;

    return valid.reduce(

        (best, current) =>

            current.F_nN > best.F_nN

                ? current : best

    );

}


export function findMaximumLongitudinalForce(profile) {

    const valid = profile.filter(

        p => p.valid && Number.isFinite(p.Fx)

    );

    if (valid.length === 0) return null;

    return valid.reduce(

        (best, current) =>

            Math.abs(current.Fx) > Math.abs(best.Fx)

                ? current : best

    );

}


// ============================================================
// 14. VALIDACION NUMERICA DE LA FUERZA
// ============================================================
//
// Comparacion de:
//
// F = G^T m
//
// y
//
// F = -grad(U)
//
// Adicionalmente se evalua la divergencia
// y el rotacional del campo.
//
// ============================================================

export function validateMagneticForce(state) {

    const result = forceAtCatheter(state);

    const energyForce = forceFromEnergy(

        result.position,

        result.magneticMoment,

        state.electromagnetism,

        state.numerical

    );

    const difference = [

        result.force[0] - energyForce[0],

        result.force[1] - energyForce[1],

        result.force[2] - energyForce[2]

    ];

    const absoluteError = magnitude(difference);

    const reference = magnitude(energyForce);

    const relativeError = reference > 1e-15

        ? 100 * absoluteError / reference

        : null;

    return {

        tensorForce: result.force,

        energyForce,

        absoluteError_N: absoluteError,

        relativeErrorPercent: relativeError,

        divergence_T_m: result.divergence,

        curl_T_m: result.curl,

        curlMagnitude_T_m: magnitude(result.curl),

        valid: result.valid &&

            energyForce.every(Number.isFinite)

    };

}


// ============================================================
// 15. ESTUDIO DE CONVERGENCIA NUMERICA
// ============================================================
//
// Permite comprobar la dependencia del resultado
// respecto al paso de diferencias finitas h.
//
// ============================================================

export function gradientConvergence(state) {

    const point = [

        state.catheter.position,

        0,

        state.catheter.deflection

    ];

    const moment = catheterMagneticMoment(state);

    const steps = [

        1e-3,

        5e-4,

        1e-4,

        5e-5,

        1e-5

    ];

    return steps.map(h => {

        const G = magneticFieldGradient(

            point,

            state.electromagnetism,

            state.numerical,

            h

        );

        const F = magneticForce(moment, G);

        return {

            step_m: h,

            step_mm: h * 1000,

            gradientMagnitude: matrixNorm(G),

            divergence: magneticDivergence(G),

            curlMagnitude: magnitude(

                magneticCurl(G)

            ),

            force_N: magnitude(F),

            force_nN: magnitude(F) * 1e9,

            valid: validMatrix(G)

        };

    });

}


// ============================================================
// 16. COMPARACION CON FUERZAS HIDRODINAMICAS
// ============================================================
//
// F_drag = 0.5 rho Cd A v_rel²
//
// Estimacion preliminar. El coeficiente de arrastre
// debe caracterizarse experimentalmente.
//
// ============================================================

export function estimateDragMagnitude(

    density,

    dragCoefficient,

    projectedArea,

    relativeVelocity

) {

    return (

        0.5 *

        density *

        dragCoefficient *

        projectedArea *

        relativeVelocity ** 2

    );

}


export function magneticToDragRatio(

    magneticForceMagnitude,

    dragForceMagnitude

) {

    if (

        !Number.isFinite(magneticForceMagnitude) ||

        !Number.isFinite(dragForceMagnitude) ||

        dragForceMagnitude <= 0

    ) {

        return null;

    }

    return (

        magneticForceMagnitude /

        dragForceMagnitude

    );

}


// ============================================================
// 17. ACTUALIZACION DEL ESTADO DE LA SIMULACION
// ============================================================

export function updateMagneticGradient(state) {

    const result = forceAtCatheter(state);

    state.results.gradientTensor =

        result.gradientTensor;

    state.results.gradientMagnitude =

        result.gradientMagnitude;

    state.results.magneticForce =

        result.force;

    state.results.magneticForceMagnitude =

        result.magnitude;

    state.results.longitudinalMagneticForce =

        result.longitudinalForce;

    state.results.transverseMagneticForce =

        result.transverseForce;

    state.results.magneticDivergence =

        result.divergence;

    state.results.magneticCurl =

        result.curl;

    state.results.magneticPotentialEnergy =

        magneticPotentialEnergy(

            result.magneticMoment,

            result.magneticField

        );

    state.results.gradientValid = result.valid;

    return result;

}


// ============================================================
// 18. EXPORTACION DE RESULTADOS CSV
// ============================================================

export function forceProfileToCSV(profile) {

    const header = [

        "x_m",

        "x_cm",

        "B_mT",

        "Fx_N",

        "Fy_N",

        "Fz_N",

        "Fx_nN",

        "Fy_nN",

        "Fz_nN",

        "F_total_nN",

        "gradient_T_m",

        "potential_energy_J",

        "valid"

    ].join(",");

    const rows = profile.map(p => [

        p.x,

        p.x_cm,

        p.B_mT,

        p.Fx,

        p.Fy,

        p.Fz,

        p.Fx_nN,

        p.Fy_nN,

        p.Fz_nN,

        p.F_nN,

        p.gradient,

        p.potentialEnergy,

        p.valid

    ].join(","));

    return [

        header,

        ...rows

    ].join("\n");

}


// ============================================================
// FIN DEL MODULO DE GRADIENTES Y FUERZAS MAGNETICAS
// ============================================================
