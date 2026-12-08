
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 05 - CATHETER MECHANICS AND ELASTIC DEFORMATION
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
// Modelo elastico lineal y magnetomecanico no lineal.
// Todas las magnitudes fisicas se expresan en unidades SI.
//
// ============================================================

import {
    secondMomentOfArea,
    flexuralRigidity
} from "./parameters.js";

import {
    totalMagneticField,
    magnitude
} from "./electromagnetism.js";

import {
    dipoleMomentScalar,
    angularBendingTorque,
    rotationalStiffness,
    catheterDirection
} from "./torque.js";


// ============================================================
// 1. FUNCIONES AUXILIARES
// ============================================================

function clamp(x, min, max) {
    return Math.max(min, Math.min(max, x));
}

function sinc(x) {

    if (Math.abs(x) < 1e-6) {

        return 1 - x ** 2 / 6 + x ** 4 / 120;

    }

    return Math.sin(x) / x;

}

function cosc(x) {

    if (Math.abs(x) < 1e-6) {

        return x / 2 - x ** 3 / 24;

    }

    return 2 * Math.sin(x / 2) ** 2 / x;

}


// ============================================================
// 2. VALIDACION DE PROPIEDADES MECANICAS
// ============================================================

export function validateCatheter(catheter) {

    const values = [

        catheter.youngModulus,
        catheter.flexibleLength,
        catheter.outerDiameter,
        catheter.innerDiameter

    ];

    if (!values.every(Number.isFinite)) {

        throw new Error(
            "Propiedades mecanicas no validas"
        );

    }

    if (
        catheter.youngModulus <= 0 ||
        catheter.flexibleLength <= 0 ||
        catheter.outerDiameter <= 0 ||
        catheter.innerDiameter < 0 ||
        catheter.innerDiameter >= catheter.outerDiameter
    ) {

        throw new Error(
            "Geometria o propiedades elasticas no validas"
        );

    }

    return true;

}


// ============================================================
// 3. AREA TRANSVERSAL DEL CATETER
// ============================================================
//
// A = pi/4 (De² - Di²)
//
// Unidades: m².
//
// ============================================================

export function catheterArea(catheter) {

    validateCatheter(catheter);

    return Math.PI / 4 * (

        catheter.outerDiameter ** 2 -

        catheter.innerDiameter ** 2

    );

}


// ============================================================
// 4. SEGUNDO MOMENTO DE AREA
// ============================================================
//
// Ig = pi/64 (De^4 - Di^4)
//
// Unidades: m^4.
//
// ============================================================

export function catheterSecondMoment(catheter) {

    validateCatheter(catheter);

    return secondMomentOfArea(

        catheter.outerDiameter,

        catheter.innerDiameter

    );

}


// ============================================================
// 5. PROPIEDADES ELASTICAS
// ============================================================

export function mechanicalProperties(catheter) {

    validateCatheter(catheter);

    const E = catheter.youngModulus;

    const Ig = catheterSecondMoment(catheter);

    const EI = flexuralRigidity(catheter);

    const L = catheter.flexibleLength;

    const k = rotationalStiffness(catheter);

    return {

        youngModulus: E,

        youngModulus_MPa: E / 1e6,

        flexibleLength: L,

        area: catheterArea(catheter),

        secondMoment: Ig,

        flexuralRigidity: EI,

        rotationalStiffness: k

    };

}


// ============================================================
// 6. MODELO LINEAL DE EULER-BERNOULLI
// ============================================================
//
// delta = M L² / (2 E Ig)
//
// phi = M L / (E Ig)
//
// M representa el momento de flexion con signo.
//
// ============================================================

export function linearDeformation(torque, catheter) {

    const properties = mechanicalProperties(catheter);

    const L = properties.flexibleLength;

    const EI = properties.flexuralRigidity;

    const curvature = torque / EI;

    const angle = curvature * L;

    const deflection = curvature * L ** 2 / 2;

    return {

        torque,

        angle,

        angle_deg: angle * 180 / Math.PI,

        deflection,

        deflection_um: deflection * 1e6,

        curvature,

        radiusOfCurvature:

            curvature === 0

                ? Infinity

                : 1 / Math.abs(curvature),

        smallAngleValid: Math.abs(angle) <= 0.1

    };

}


// ============================================================
// 7. DISTRIBUCION DE LA DEFORMACION LINEAL
// ============================================================
//
// w(s) = M s² / (2 E Ig)
//
// 0 <= s <= L
//
// ============================================================

export function linearBeamProfile(

    torque,

    catheter,

    samples = 100

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error(
            "Numero de muestras no valido"
        );

    }

    const EI = flexuralRigidity(catheter);

    const L = catheter.flexibleLength;

    const profile = [];

    for (let j = 0; j < samples; j++) {

        const s = L * j / (samples - 1);

        const w = torque * s ** 2 / (2 * EI);

        const slope = torque * s / EI;

        profile.push({

            s,

            x: s,

            y: 0,

            z: w,

            slope,

            angle: Math.atan(slope)

        });

    }

    return profile;

}


// ============================================================
// 8. ENERGIA MAGNETOMECANICA
// ============================================================
//
// U(phi) = 1/2 k phi²
//          - m (Bx cos(phi) + Bz sin(phi))
//
// Se supone un campo magnetico local fijo.
//
// ============================================================

export function magnetomechanicalEnergy(

    angle,

    moment,

    field,

    stiffness

) {

    const elasticEnergy =

        0.5 * stiffness * angle ** 2;

    const magneticEnergy =

        -moment * (

            field[0] * Math.cos(angle) +

            field[2] * Math.sin(angle)

        );

    return elasticEnergy + magneticEnergy;

}


// ============================================================
// 9. ECUACION DE EQUILIBRIO NO LINEAL
// ============================================================
//
// f(phi) = k phi
//          - m (Bz cos(phi) - Bx sin(phi))
//
// El equilibrio satisface:
//
// f(phi) = 0
//
// ============================================================

export function equilibriumFunction(

    angle,

    moment,

    field,

    stiffness

) {

    return stiffness * angle -

        angularBendingTorque(

            moment,

            field,

            angle

        );

}


// Derivada de la ecuacion de equilibrio.
// Equivale a la segunda derivada de la energia.

export function equilibriumDerivative(

    angle,

    moment,

    field,

    stiffness

) {

    return stiffness + moment * (

        field[0] * Math.cos(angle) +

        field[2] * Math.sin(angle)

    );

}


// ============================================================
// 10. METODO NUMERICO DE BISECCION
// ============================================================

export function bisection(

    fn,

    lower,

    upper,

    tolerance = 1e-12,

    maxIterations = 100

) {

    let a = lower;

    let b = upper;

    let fa = fn(a);

    let fb = fn(b);

    if (
        !Number.isFinite(fa) ||
        !Number.isFinite(fb)
    ) {

        return null;

    }

    if (fa === 0) return a;

    if (fb === 0) return b;

    if (Math.sign(fa) === Math.sign(fb)) {

        return null;

    }

    for (let j = 0; j < maxIterations; j++) {

        const middle = (a + b) / 2;

        const fm = fn(middle);

        if (!Number.isFinite(fm)) return null;

        if (
            fm === 0 ||
            Math.abs(b - a) <= tolerance
        ) {

            return middle;

        }

        if (Math.sign(fa) !== Math.sign(fm)) {

            b = middle;

            fb = fm;

        } else {

            a = middle;

            fa = fm;

        }

    }

    return (a + b) / 2;

}


// ============================================================
// 11. EQUILIBRIO ANGULAR MAGNETOMECANICO
// ============================================================
//
// Se buscan los puntos estacionarios de la energia
// y se selecciona el equilibrio de menor energia.
//
// No incluye contacto con las paredes ni histeresis.
//
// ============================================================

export function solveAngularEquilibrium(

    moment,

    field,

    catheter,

    previousAngle = 0

) {

    const properties = mechanicalProperties(catheter);

    const k = properties.rotationalStiffness;

    if (
        !Number.isFinite(moment) ||
        !field.every(Number.isFinite)
    ) {

        return {

            angle: NaN,

            converged: false,

            stable: false,

            residual: NaN

        };

    }

    const planarField = Math.hypot(

        field[0],

        field[2]

    );

    // Sin actuacion magnetica, el equilibrio es recto.

    if (moment === 0 || planarField === 0) {

        return {

            angle: 0,

            converged: true,

            stable: true,

            residual: 0,

            energy: 0,

            iterations: 0

        };

    }

    const fn = angle => equilibriumFunction(

        angle,

        moment,

        field,

        k

    );

    // Cota angular deducida de k |phi| <= |m| |B|.
    // El minimo global puede buscarse dentro de [-pi, pi].

    const limit = Math.min(

        Math.PI,

        Math.abs(moment) * planarField / k

    );

    const samples = 256;

    const candidates = [-limit, 0, limit];

    let a = -limit;

    let fa = fn(a);

    for (let j = 1; j <= samples; j++) {

        const b = -limit +

            2 * limit * j / samples;

        const fb = fn(b);

        if (fb === 0) {

            candidates.push(b);

        } else if (

            Math.sign(fa) !== Math.sign(fb)

        ) {

            const root = bisection(fn, a, b);

            if (root !== null) {

                candidates.push(root);

            }

        }

        a = b;

        fa = fb;

    }

    // Seleccion por energia minima.

    const energy = angle => magnetomechanicalEnergy(

        angle,

        moment,

        field,

        k

    );

    const energyTolerance =

        1e-12 * Math.max(

            Math.abs(moment) * planarField,

            k * limit ** 2,

            Number.MIN_VALUE

        );

    let best = candidates[0];

    let bestEnergy = energy(best);

    for (const candidate of candidates) {

        const candidateEnergy = energy(candidate);

        const lowerEnergy =

            candidateEnergy < bestEnergy - energyTolerance;

        const equivalentEnergy =

            Math.abs(candidateEnergy - bestEnergy)

                <= energyTolerance;

        const closerToPrevious =

            Math.abs(candidate - previousAngle)

                < Math.abs(best - previousAngle);

        if (

            lowerEnergy ||

            (equivalentEnergy && closerToPrevious)

        ) {

            best = candidate;

            bestEnergy = candidateEnergy;

        }

    }

    const residual = fn(best);

    const derivative = equilibriumDerivative(

        best,

        moment,

        field,

        k

    );

    const residualTolerance = Math.max(

        1e-20,

        1e-8 * Math.abs(moment) * planarField

    );

    return {

        angle: best,

        angle_deg: best * 180 / Math.PI,

        converged:

            Math.abs(residual) <= residualTolerance,

        stable: derivative > 0,

        residual,

        energy: bestEnergy,

        effectiveStiffness: derivative,

        candidates: candidates.length

    };

}


// ============================================================
// 12. MODELO DE CURVATURA CONSTANTE
// ============================================================
//
// Para un momento terminal puro:
//
// curvature = phi / L
//
// x(s) = sin(curvature s) / curvature
//
// z(s) = [1 - cos(curvature s)] / curvature
//
// Se utilizan expresiones numericamente estables
// para angulos cercanos a cero.
//
// ============================================================

export function constantCurvaturePoint(

    s,

    length,

    angle

) {

    if (length <= 0) {

        throw new Error("Longitud no valida");

    }

    const arc = clamp(s, 0, length);

    const theta = angle * arc / length;

    return [

        arc * sinc(theta),

        0,

        arc * cosc(theta)

    ];

}


// ============================================================
// 13. DESPLAZAMIENTO DE LA PUNTA
// ============================================================

export function nonlinearTipDeformation(

    angle,

    catheter

) {

    const L = catheter.flexibleLength;

    const tip = constantCurvaturePoint(

        L,

        L,

        angle

    );

    const curvature = angle / L;

    return {

        angle,

        angle_deg: angle * 180 / Math.PI,

        tip,

        axialProjection: tip[0],

        axialRetraction: L - tip[0],

        deflection: tip[2],

        deflection_mm: tip[2] * 1e3,

        deflection_um: tip[2] * 1e6,

        curvature,

        radiusOfCurvature:

            curvature === 0

                ? Infinity

                : 1 / Math.abs(curvature),

        direction: catheterDirection(angle)

    };

}


// ============================================================
// 14. COORDENADAS TRIDIMENSIONALES DEL CATETER
// ============================================================
//
// state.catheter.position representa la coordenada X
// impuesta de la punta.
//
// La raiz del segmento flexible se ajusta para mantener
// dicha posicion y conservar la longitud de arco.
//
// ============================================================

export function catheterCenterline(

    state,

    samples = 100,

    visual = false

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error("Muestras no validas");

    }

    const L = state.catheter.flexibleLength;

    const phi = state.catheter.angle;

    const tip = nonlinearTipDeformation(

        phi,

        state.catheter

    );

    const rootX = state.catheter.position -

        tip.axialProjection;

    const scale = visual

        ? state.visual.deformationScale

        : 1;

    const points = [];

    for (let j = 0; j < samples; j++) {

        const s = L * j / (samples - 1);

        const p = constantCurvaturePoint(

            s,

            L,

            phi

        );

        points.push([

            rootX + p[0],

            0,

            scale * p[2]

        ]);

    }

    return points;

}


// ============================================================
// 15. ESFUERZO Y DEFORMACION UNITARIA
// ============================================================
//
// epsilon_max = curvature * De/2
//
// sigma_max = E * epsilon_max
//
// Valido para el modelo elastico lineal.
//
// ============================================================

export function bendingStress(angle, catheter) {

    const curvature = angle /

        catheter.flexibleLength;

    const outerRadius = catheter.outerDiameter / 2;

    const strain = Math.abs(curvature) *

        outerRadius;

    const stress = catheter.youngModulus *

        strain;

    return {

        curvature,

        maximumStrain: strain,

        strainPercent: strain * 100,

        maximumStress_Pa: stress,

        maximumStress_kPa: stress / 1000,

        maximumStress_MPa: stress / 1e6

    };

}


// ============================================================
// 16. COMPROBACION GEOMETRICA DEL CONDUCTO
// ============================================================
//
// Se detecta si la solucion libre atraviesa la pared.
//
// No es un modelo de fuerzas de contacto.
//
// ============================================================

export function checkVascularClearance(

    state,

    deformation = state.catheter.deflection

) {

    const vesselRadius =

        state.vessel.innerDiameter / 2;

    const deviceRadius = Math.max(

        state.catheter.outerDiameter / 2,

        state.microcoil.radius

    );

    const clearance = vesselRadius - deviceRadius;

    const displacement = Math.abs(deformation);

    const collision =

        clearance < 0 ||

        displacement > clearance;

    return {

        vesselRadius,

        deviceRadius,

        clearance,

        clearance_mm: clearance * 1000,

        displacement,

        remainingClearance:

            clearance - displacement,

        collision,

        fitsInsideVessel: !collision

    };

}


// ============================================================
// 17. AMPLIACION EXCLUSIVAMENTE GRAFICA
// ============================================================
//
// La deformacion fisica no se modifica.
//
// La representacion visual se limita al espacio
// disponible dentro del conducto.
//
// ============================================================

export function visualDeformation(state) {

    const clearance = checkVascularClearance(state);

    const physical = state.catheter.deflection;

    const requested = physical *

        state.visual.deformationScale;

    const maximum = Math.max(

        0,

        clearance.clearance * 0.95

    );

    const displayed = clamp(

        requested,

        -maximum,

        maximum

    );

    return {

        physical,

        requested,

        displayed,

        scale: state.visual.deformationScale,

        limited: Math.abs(requested) > maximum,

        physicalCollision: clearance.collision

    };

}


// ============================================================
// 18. SOLUCION MAGNETOMECANICA COMPLETA
// ============================================================
//
// El campo se evalua inicialmente sobre el eje vascular
// en la coordenada longitudinal actual del cateter.
//
// Se mantiene fijo durante el equilibrio angular.
//
// No constituye una solucion acoplada completa de
// fuerzas magneticas, arrastre y contacto.
//
// ============================================================

export function solveCatheterMechanics(state) {

    const catheter = state.catheter;

    const properties = mechanicalProperties(catheter);

    const point = [

        catheter.position,

        0,

        0

    ];

    const field = totalMagneticField(

        point,

        state.electromagnetism,

        state.numerical

    );

    const moment = dipoleMomentScalar(state);

    if (!field.every(Number.isFinite)) {

        return {

            valid: false,

            reason: "Campo magnetico no valido",

            field

        };

    }

    const initialTorque = angularBendingTorque(

        moment,

        field,

        0

    );

    const linear = linearDeformation(

        initialTorque,

        catheter

    );

    const equilibrium = solveAngularEquilibrium(

        moment,

        field,

        catheter,

        catheter.angle

    );

    const nonlinear = nonlinearTipDeformation(

        equilibrium.angle,

        catheter

    );

    const stress = bendingStress(

        equilibrium.angle,

        catheter

    );

    const clearance = checkVascularClearance(

        state,

        nonlinear.deflection

    );

    const finalTorque = angularBendingTorque(

        moment,

        field,

        equilibrium.angle

    );

    const warnings = [];

    if (!equilibrium.converged) {

        warnings.push(
            "El equilibrio angular no convergio."
        );

    }

    if (!equilibrium.stable) {

        warnings.push(
            "El equilibrio encontrado no es estable."
        );

    }

    if (clearance.collision) {

        warnings.push(

            "La solucion libre excede el conducto. " +

            "Se requiere un modelo de contacto."

        );

    }

    if (!linear.smallAngleValid) {

        warnings.push(

            "La aproximacion de pequenas rotaciones " +

            "puede perder validez."

        );

    }

    if (stress.maximumStrain > 0.05) {

        warnings.push(

            "Deformacion unitaria elevada: " +

            "verificar el modelo constitutivo del material."

        );

    }

    // Comprobacion de la variacion del campo
    // entre el eje vascular y la punta deformada.

    let relativeFieldVariation = null;

    if (!clearance.collision) {

        const tipField = totalMagneticField(

            [

                catheter.position,

                0,

                nonlinear.deflection

            ],

            state.electromagnetism,

            state.numerical

        );

        const baseMagnitude = magnitude(field);

        if (

            tipField.every(Number.isFinite) &&

            baseMagnitude > 1e-12

        ) {

            relativeFieldVariation = magnitude(

                tipField.map(

                    (b, j) => b - field[j]

                )

            ) / baseMagnitude;

            if (relativeFieldVariation > 0.05) {

                warnings.push(

                    "El campo varia significativamente " +

                    "durante la flexion. Se requiere " +

                    "un modelo magnetomecanico acoplado."

                );

            }

        }

    }

    return {

        valid:

            equilibrium.converged &&

            equilibrium.stable &&

            !clearance.collision,

        field,

        fieldMagnitude: magnitude(field),

        moment,

        initialTorque,

        finalTorque,

        properties,

        linear,

        equilibrium,

        nonlinear,

        stress,

        clearance,

        relativeFieldVariation,

        warnings

    };

}


// ============================================================
// 19. ACTUALIZACION DEL ESTADO GLOBAL
// ============================================================

export function updateCatheterMechanics(state) {

    const result = solveCatheterMechanics(state);

    if (!result.nonlinear) {

        state.results.mechanicsValid = false;

        state.results.mechanicsWarnings = [

            result.reason || "Solucion mecanica no valida"

        ];

        return result;

    }

    // Conserva la solucion libre calculada.
    // No debe interpretarse como contacto resuelto.

    state.catheter.angle =

        result.nonlinear.angle;

    state.catheter.deflection =

        result.nonlinear.deflection;

    state.results.deflection =

        result.nonlinear.deflection;

    state.results.bendingAngle =

        result.nonlinear.angle;

    state.results.curvature =

        result.nonlinear.curvature;

    state.results.radiusOfCurvature =

        result.nonlinear.radiusOfCurvature;

    state.results.flexuralRigidity =

        result.properties.flexuralRigidity;

    state.results.rotationalStiffness =

        result.properties.rotationalStiffness;

    state.results.maximumStress =

        result.stress.maximumStress_Pa;

    state.results.maximumStrain =

        result.stress.maximumStrain;

    state.results.linearDeflection =

        result.linear.deflection;

    state.results.mechanicalEquilibriumResidual =

        result.equilibrium.residual;

    state.results.mechanicalEquilibriumField =

        result.field;

    state.results.mechanicsValid = result.valid;

    state.results.mechanicsWarnings =

        result.warnings;

    state.results.wallCollision =

        result.clearance.collision;

    state.results.visualDeflection =

        visualDeformation(state).displayed;

    return result;

}


// ============================================================
// 20. PERFIL DEL MODULO DE YOUNG
// ============================================================
//
// Barrido logaritmico del modulo de Young.
//
// Permite generar graficas cientificas interactivas.
//
// ============================================================

export function youngModulusProfile(

    state,

    minimum = 0.05e6,

    maximum = 100e6,

    samples = 100

) {

    if (

        minimum <= 0 ||

        maximum <= minimum ||

        !Number.isInteger(samples) ||

        samples < 2

    ) {

        throw new Error(
            "Intervalo del modulo de Young no valido"
        );

    }

    const field = totalMagneticField(

        [state.catheter.position, 0, 0],

        state.electromagnetism,

        state.numerical

    );

    const m = dipoleMomentScalar(state);

    const initialTorque =

        angularBendingTorque(m, field, 0);

    const profile = [];

    for (let j = 0; j < samples; j++) {

        const fraction = j / (samples - 1);

        const E = minimum *

            (maximum / minimum) ** fraction;

        const catheter = {

            ...state.catheter,

            youngModulus: E

        };

        const linear = linearDeformation(

            initialTorque,

            catheter

        );

        const equilibrium = solveAngularEquilibrium(

            m,

            field,

            catheter,

            0

        );

        const nonlinear = nonlinearTipDeformation(

            equilibrium.angle,

            catheter

        );

        const clearance = checkVascularClearance(

            state,

            nonlinear.deflection

        );

        profile.push({

            E_Pa: E,

            E_MPa: E / 1e6,

            linear_um: linear.deflection * 1e6,

            nonlinear_um: nonlinear.deflection * 1e6,

            angle_deg: nonlinear.angle_deg,

            curvature_m_inverse: nonlinear.curvature,

            collision: clearance.collision,

            valid:

                equilibrium.converged &&

                equilibrium.stable &&

                !clearance.collision

        });

    }

    return profile;

}


// ============================================================
// 21. PERFIL DE LONGITUD FLEXIBLE
// ============================================================
//
// Estudia la influencia de L sobre la deformacion.
//
// En el limite lineal:
//
// delta proporcional a L².
//
// ============================================================

export function flexibleLengthProfile(

    state,

    minimum = 0.01,

    maximum = 0.10,

    samples = 100

) {

    if (

        minimum <= 0 ||

        maximum <= minimum ||

        !Number.isInteger(samples) ||

        samples < 2

    ) {

        throw new Error("Intervalo no valido");

    }

    const field = totalMagneticField(

        [state.catheter.position, 0, 0],

        state.electromagnetism,

        state.numerical

    );

    const m = dipoleMomentScalar(state);

    const torque = angularBendingTorque(m, field, 0);

    const result = [];

    for (let j = 0; j < samples; j++) {

        const L = minimum +

            (maximum - minimum) * j / (samples - 1);

        const catheter = {

            ...state.catheter,

            flexibleLength: L

        };

        const linear = linearDeformation(

            torque,

            catheter

        );

        const equilibrium = solveAngularEquilibrium(

            m,

            field,

            catheter

        );

        const nonlinear = nonlinearTipDeformation(

            equilibrium.angle,

            catheter

        );

        const clearance = checkVascularClearance(

            state,

            nonlinear.deflection

        );

        result.push({

            length_m: L,

            length_cm: L * 100,

            linear_um: linear.deflection * 1e6,

            nonlinear_um: nonlinear.deflection * 1e6,

            angle_deg: nonlinear.angle_deg,

            valid:

                equilibrium.converged &&

                equilibrium.stable &&

                !clearance.collision

        });

    }

    return result;

}


// ============================================================
// 22. VALIDACION NUMERICA
// ============================================================
//
// Compara el modelo lineal y no lineal.
//
// La diferencia entre ambos debe disminuir
// cuando la rotacion es pequena.
//
// ============================================================

export function validateMechanicalModel(state) {

    const result = solveCatheterMechanics(state);

    if (!result.nonlinear) {

        return {

            valid: false,

            reason: result.reason

        };

    }

    const linear = result.linear.deflection;

    const nonlinear = result.nonlinear.deflection;

    const difference = Math.abs(

        nonlinear - linear

    );

    const relativeError =

        Math.abs(nonlinear) > 1e-12

            ? 100 * difference / Math.abs(nonlinear)

            : null;

    return {

        linearDeflection_m: linear,

        nonlinearDeflection_m: nonlinear,

        absoluteDifference_m: difference,

        relativeDifferencePercent: relativeError,

        equilibriumResidual_Nm:

            result.equilibrium.residual,

        equilibriumStable:

            result.equilibrium.stable,

        equilibriumConverged:

            result.equilibrium.converged,

        fieldVariation:

            result.relativeFieldVariation,

        valid: result.valid

    };

}


// ============================================================
// 23. EXPORTACION DE RESULTADOS CSV
// ============================================================

export function mechanicsProfileToCSV(profile) {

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
// FIN DEL MODULO DE MECANICA DEL CATETER
// ============================================================
