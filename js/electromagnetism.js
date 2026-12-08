
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 02 - ELECTROMAGNETISM
// ============================================================
//
// Estudiante: Maria Alessandra Zevallos Rocano
// Curso: Electricidad y Magnetismo
// Facultad de Ciencias Fisicas - UNMSM
//
// Campo magnetico vectorial mediante la ley de Biot-Savart.
// Todas las magnitudes fisicas se expresan en unidades SI.
//
// ============================================================

import {

    CONSTANTS,
    NUMERICAL

} from "./parameters.js";


const MU0 = CONSTANTS.MU0;

const FACTOR = MU0 / (4 * Math.PI);


// ============================================================
// 1. OPERACIONES VECTORIALES
// ============================================================

export function vectorAdd(a, b) {

    return [

        a[0] + b[0],
        a[1] + b[1],
        a[2] + b[2]

    ];

}


export function vectorSubtract(a, b) {

    return [

        a[0] - b[0],
        a[1] - b[1],
        a[2] - b[2]

    ];

}


export function vectorScale(v, scalar) {

    return [

        scalar * v[0],
        scalar * v[1],
        scalar * v[2]

    ];

}


export function dotProduct(a, b) {

    return (

        a[0] * b[0] +

        a[1] * b[1] +

        a[2] * b[2]

    );

}


export function crossProduct(a, b) {

    return [

        a[1] * b[2] - a[2] * b[1],

        a[2] * b[0] - a[0] * b[2],

        a[0] * b[1] - a[1] * b[0]

    ];

}


export function magnitude(v) {

    return Math.hypot(
        v[0], v[1], v[2]
    );

}


export function normalize(v) {

    const norm = magnitude(v);

    if (!Number.isFinite(norm)) {

        return [NaN, NaN, NaN];

    }

    if (norm === 0) {

        return [0, 0, 0];

    }

    return vectorScale(v, 1 / norm);

}


// ============================================================
// 2. VALIDACION GEOMETRICA
// ============================================================

export function validateCoil(coil) {

    if (

        !Number.isInteger(coil.turns) ||

        coil.turns < 1 ||

        !Number.isFinite(coil.radius) ||

        coil.radius <= 0 ||

        !Number.isFinite(coil.length) ||

        coil.length <= 0 ||

        !Number.isFinite(coil.current)

    ) {

        throw new Error(
            "Parametros de la bobina no validos"
        );

    }

    if (

        !coil.position ||

        ![
            coil.position.x,
            coil.position.y,
            coil.position.z
        ].every(Number.isFinite)

    ) {

        throw new Error(
            "Posicion de la bobina no valida"
        );

    }

    // Modelo actual: bobinas con eje comun Z.

    if (

        coil.axis &&

        (
            coil.axis[0] !== 0 ||
            coil.axis[1] !== 0 ||
            coil.axis[2] !== 1
        )

    ) {

        throw new Error(
            "Esta version utiliza bobinas orientadas sobre Z"
        );

    }

}


// ============================================================
// 3. DISCRETIZACION DE LAS ESPIRAS
// ============================================================
//
// Cada espira circular se divide en elementos diferenciales.
//
// r(phi) = (R cos(phi), R sin(phi), z)
//
// dl = R (-sin(phi), cos(phi), 0) dphi
//
// ============================================================

export function discretizeCoil(

    coil,

    options = NUMERICAL

) {

    validateCoil(coil);

    const N = coil.turns;

    const R = coil.radius;

    const L = coil.length;

    const center = coil.position;

    const axialSamples = Math.min(

        N,

        options.axialSamples

    );

    const angularSamples =

        options.angularSamples;

    if (

        !Number.isInteger(axialSamples) ||

        axialSamples < 1 ||

        !Number.isInteger(angularSamples) ||

        angularSamples < 8

    ) {

        throw new Error(
            "Discretizacion numerica no valida"
        );

    }

    const dPhi =

        2 * Math.PI / angularSamples;

    // Ponderacion de las espiras.
    // Permite representar hasta 3000 espiras
    // sin calcular individualmente cada una.

    const weight = N / axialSamples;

    const total =

        axialSamples * angularSamples;

    // Almacenamiento eficiente para calculo interactivo.

    const px = new Float64Array(total);

    const py = new Float64Array(total);

    const pz = new Float64Array(total);

    const dlx = new Float64Array(total);

    const dly = new Float64Array(total);

    let index = 0;

    for (let j = 0; j < axialSamples; j++) {

        const z = center.z - L / 2 +

            L * (j + 0.5) / axialSamples;

        for (let k = 0; k < angularSamples; k++) {

            const phi = (k + 0.5) * dPhi;

            const c = Math.cos(phi);

            const s = Math.sin(phi);

            px[index] = center.x + R * c;

            py[index] = center.y + R * s;

            pz[index] = z;

            dlx[index] = -R * s * dPhi * weight;

            dly[index] = R * c * dPhi * weight;

            index++;

        }

    }

    return {

        px,

        py,

        pz,

        dlx,

        dly,

        total,

        axialSamples,

        angularSamples,

        weight

    };

}


// ============================================================
// 4. MEMORIA CACHE DE LAS BOBINAS
// ============================================================
//
// La geometria solamente se recalcula cuando cambian:
//
// - Numero de espiras.
// - Radio.
// - Longitud.
// - Posicion espacial.
// - Resolucion numerica.
//
// Cambiar la corriente no requiere discretizar nuevamente.
//
// ============================================================

const coilCache = new WeakMap();


function geometrySignature(coil, options) {

    return [

        coil.turns,

        coil.radius,

        coil.length,

        coil.position.x,

        coil.position.y,

        coil.position.z,

        options.axialSamples,

        options.angularSamples

    ].join("|");

}


export function getCoilElements(

    coil,

    options = NUMERICAL

) {

    validateCoil(coil);

    const signature = geometrySignature(

        coil,

        options

    );

    const cached = coilCache.get(coil);

    if (

        cached &&

        cached.signature === signature

    ) {

        return cached.elements;

    }

    const elements = discretizeCoil(

        coil,

        options

    );

    coilCache.set(coil, {

        signature,

        elements

    });

    return elements;

}


// ============================================================
// 5. REGION DE EXCLUSION DEL CONDUCTOR
// ============================================================
//
// El modelo considera filamentos ideales.
// No se evalua el campo sobre el propio conductor.
//
// Se excluye conservadoramente una pequena region
// alrededor de la superficie del bobinado.
//
// ============================================================

export function nearConductor(

    point,

    coil,

    options = NUMERICAL

) {

    const x = point[0] - coil.position.x;

    const y = point[1] - coil.position.y;

    const z = point[2] - coil.position.z;

    const radial = Math.hypot(x, y);

    const clearance = Math.max(

        options.conductorClearance,

        (coil.wireDiameter || 0) / 2

    );

    return (

        Math.abs(radial - coil.radius) <= clearance

        &&

        Math.abs(z) <= coil.length / 2 + clearance

    );

}


// ============================================================
// 6. LEY DE BIOT-SAVART
// ============================================================
//
// B = (mu0 I / 4pi) integral(dl x r / |r|^3)
//
// Resultado: vector magnetico [Bx, By, Bz] en teslas.
//
// ============================================================

export function coilMagneticField(

    point,

    coil,

    options = NUMERICAL

) {

    if (!point.every(Number.isFinite)) {

        return [NaN, NaN, NaN];

    }

    if (!coil.enabled || coil.current === 0) {

        return [0, 0, 0];

    }

    validateCoil(coil);

    if (nearConductor(point, coil, options)) {

        return [NaN, NaN, NaN];

    }

    const elements = getCoilElements(

        coil,

        options

    );

    const {

        px,

        py,

        pz,

        dlx,

        dly,

        total

    } = elements;

    let Bx = 0;

    let By = 0;

    let Bz = 0;

    for (let j = 0; j < total; j++) {

        // Vector desde el elemento conductor
        // hasta el punto de observacion.

        const rx = point[0] - px[j];

        const ry = point[1] - py[j];

        const rz = point[2] - pz[j];

        const r2 =

            rx * rx +

            ry * ry +

            rz * rz;

        if (r2 === 0) {

            return [NaN, NaN, NaN];

        }

        const inverseR3 =

            1 / (r2 * Math.sqrt(r2));

        // Producto vectorial dl x r.
        // Para las espiras XY, dlz = 0.

        Bx +=

            dly[j] * rz * inverseR3;

        By +=

            -dlx[j] * rz * inverseR3;

        Bz +=

            (
                dlx[j] * ry -
                dly[j] * rx
            ) * inverseR3;

    }

    const coefficient =

        FACTOR * coil.current;

    return [

        coefficient * Bx,

        coefficient * By,

        coefficient * Bz

    ];

}


// ============================================================
// 7. PRINCIPIO DE SUPERPOSICION
// ============================================================
//
// B_total = B_1 + B_2 + ... + B_n
//
// El modulo admite multiples bobinas, aunque la primera
// version del phantom utiliza un par de electroimanes.
//
// ============================================================

export function totalMagneticField(

    point,

    system,

    options = NUMERICAL

) {

    if (!system.enabled) {

        return [0, 0, 0];

    }

    let total = [0, 0, 0];

    for (const coil of system.coils) {

        if (!coil.enabled) continue;

        const B = coilMagneticField(

            point,

            coil,

            options

        );

        total = vectorAdd(total, B);

    }

    return total;

}


// ============================================================
// 8. CAMPO ANALITICO DE UNA ESPIRA CIRCULAR
// ============================================================
//
// Bz(z) = mu0 I R² / [2(R²+z²)^(3/2)]
//
// ============================================================

export function circularLoopField(

    z,

    radius,

    current,

    turns = 1

) {

    return (

        MU0 *

        turns *

        current *

        radius ** 2

    ) / (

        2 *

        (radius ** 2 + z ** 2) ** 1.5

    );

}


// ============================================================
// 9. CAMPO ANALITICO DE UN SOLENOIDE FINITO
// ============================================================
//
// Solucion axial para una distribucion continua
// y uniforme de espiras.
//
// ============================================================

export function finiteSolenoidField(z, coil) {

    if (!coil.enabled) return 0;

    validateCoil(coil);

    const N = coil.turns;

    const I = coil.current;

    const R = coil.radius;

    const L = coil.length;

    const relativeZ = z - coil.position.z;

    const a = relativeZ + L / 2;

    const b = relativeZ - L / 2;

    return (

        MU0 * N * I / (2 * L)

    ) * (

        a / Math.hypot(R, a) -

        b / Math.hypot(R, b)

    );

}


// ============================================================
// 10. CAMPO AXIAL DE ESPIRAS DISCRETAS
// ============================================================
//
// Esta expresion permite verificar directamente
// la cuadratura numerica de Biot-Savart.
//
// weighted = true:
// Utiliza las mismas muestras axiales de la cuadratura.
//
// weighted = false:
// Utiliza todas las espiras ideales individualmente.
//
// ============================================================

export function discreteAxialField(

    z,

    coil,

    options = NUMERICAL,

    weighted = true

) {

    if (!coil.enabled) return 0;

    validateCoil(coil);

    const samples = weighted

        ? Math.min(
            coil.turns,
            options.axialSamples
        )

        : coil.turns;

    const weight = coil.turns / samples;

    let Bz = 0;

    for (let j = 0; j < samples; j++) {

        const zj =

            coil.position.z -

            coil.length / 2 +

            coil.length * (j + 0.5) / samples;

        Bz += circularLoopField(

            z - zj,

            coil.radius,

            coil.current,

            weight

        );

    }

    return Bz;

}


// ============================================================
// 11. CONFIGURACION IDEAL DE HELMHOLTZ
// ============================================================
//
// Dos bobinas delgadas, identicas y separadas
// una distancia igual a su radio.
//
// No debe confundirse con dos solenoides largos.
//
// ============================================================

export function idealHelmholtzField(

    turns,

    current,

    radius

) {

    return (

        Math.pow(4 / 5, 1.5) *

        MU0 *

        turns *

        current / radius

    );

}


// ============================================================
// 12. CAMPO MAGNETICO EN EL CENTRO DEL PHANTOM
// ============================================================

export function centralMagneticField(state) {

    return totalMagneticField(

        [0, 0, 0],

        state.electromagnetism,

        state.numerical

    );

}


// ============================================================
// 13. CAMPO LOCAL SOBRE LA MICROBOBINA
// ============================================================
//
// X: posicion longitudinal.
//
// Y: desplazamiento vertical.
//
// Z: deformacion transversal fisica.
//
// No se utilizan deformaciones graficas amplificadas.
//
// ============================================================

export function fieldAtCatheter(state) {

    const point = [

        state.catheter.position,

        0,

        state.catheter.deflection

    ];

    return totalMagneticField(

        point,

        state.electromagnetism,

        state.numerical

    );

}


// ============================================================
// 14. PERFIL LONGITUDINAL DEL CAMPO MAGNETICO
// ============================================================
//
// Se calculan Bx, By, Bz y |B| durante todo el
// recorrido recto del cateter.
//
// Los resultados se utilizaran en las graficas
// interactivas de la interfaz web.
//
// ============================================================

export function longitudinalFieldProfile(

    state,

    samples = state.numerical.longitudinalSamples

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error(
            "Se requieren al menos dos muestras"
        );

    }

    const length = state.vessel.length;

    const profile = [];

    for (let j = 0; j < samples; j++) {

        const x =

            -length / 2 +

            length * j / (samples - 1);

        const B = totalMagneticField(

            [x, 0, 0],

            state.electromagnetism,

            state.numerical

        );

        profile.push({

            x,

            x_cm: x * 100,

            Bx: B[0],

            By: B[1],

            Bz: B[2],

            B: magnitude(B),

            B_mT: magnitude(B) * 1000

        });

    }

    return profile;

}


// ============================================================
// 15. INTERPOLACION DEL PERFIL LONGITUDINAL
// ============================================================
//
// Util para la animacion en tiempo real sobre el eje X.
//
// Fuera del intervalo calculado se devuelve null.
//
// ============================================================

export function interpolateFieldProfile(

    profile,

    x

) {

    if (profile.length < 2) return null;

    const first = profile[0];

    const last = profile[profile.length - 1];

    if (x < first.x || x > last.x) {

        return null;

    }

    const u = (

        (x - first.x) /

        (last.x - first.x)

    ) * (profile.length - 1);

    const index = Math.min(

        Math.floor(u),

        profile.length - 2

    );

    const fraction = u - index;

    const a = profile[index];

    const b = profile[index + 1];

    return [

        a.Bx + fraction * (b.Bx - a.Bx),

        a.By + fraction * (b.By - a.By),

        a.Bz + fraction * (b.Bz - a.Bz)

    ];

}


// ============================================================
// 16. MAPA BIDIMENSIONAL DEL CAMPO MAGNETICO
// ============================================================
//
// Plano XZ con Y = 0.
//
// Se utilizara para generar mapas de colores,
// regiones de mayor campo y diagramas vectoriales.
//
// ============================================================

export function magneticFieldMap(

    state,

    xMin = -0.15,

    xMax = 0.15,

    zMin = -0.15,

    zMax = 0.15,

    nx = 41,

    nz = 41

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

    for (let j = 0; j < nz; j++) {

        const z =

            zMin +

            (zMax - zMin) * j / (nz - 1);

        for (let i = 0; i < nx; i++) {

            const x =

                xMin +

                (xMax - xMin) * i / (nx - 1);

            const B = totalMagneticField(

                [x, 0, z],

                state.electromagnetism,

                state.numerical

            );

            result.push({

                x,

                y: 0,

                z,

                Bx: B[0],

                By: B[1],

                Bz: B[2],

                magnitude: magnitude(B),

                valid: B.every(Number.isFinite)

            });

        }

    }

    return result;

}


// ============================================================
// 17. MALLA VECTORIAL TRIDIMENSIONAL
// ============================================================

export function magneticVectorGrid(

    state,

    pointsPerAxis = 7

) {

    if (

        !Number.isInteger(pointsPerAxis) ||

        pointsPerAxis < 2 ||

        pointsPerAxis > 20

    ) {

        throw new Error(
            "Resolucion de malla no valida"
        );

    }

    const maxRadius = Math.max(

        ...state.electromagnetism.coils.map(

            coil => coil.radius

        )

    );

    const extentZ = Math.max(

        ...state.electromagnetism.coils.map(

            coil =>

                Math.abs(coil.position.z) +

                coil.length / 2

        )

    ) + maxRadius / 2;

    const extentXY = 1.4 * maxRadius;

    const grid = [];

    for (let i = 0; i < pointsPerAxis; i++) {

        for (let j = 0; j < pointsPerAxis; j++) {

            for (let k = 0; k < pointsPerAxis; k++) {

                const x = extentXY * (

                    2 * i / (pointsPerAxis - 1) - 1

                );

                const y = extentXY * (

                    2 * j / (pointsPerAxis - 1) - 1

                );

                const z = extentZ * (

                    2 * k / (pointsPerAxis - 1) - 1

                );

                const point = [x, y, z];

                const B = totalMagneticField(

                    point,

                    state.electromagnetism,

                    state.numerical

                );

                if (!B.every(Number.isFinite)) {

                    continue;

                }

                grid.push({

                    position: point,

                    field: B,

                    direction: normalize(B),

                    magnitude: magnitude(B)

                });

            }

        }

    }

    return grid;

}


// ============================================================
// 18. LINEAS DE CAMPO MAGNETICO
// ============================================================
//
// Ecuacion diferencial geometrica:
//
// dr/ds = B(r) / |B(r)|
//
// Integracion numerica Runge-Kutta de cuarto orden.
//
// s representa longitud de arco, no tiempo fisico.
//
// ============================================================

export function traceFieldLine(

    seed,

    state,

    {

        step = 0.002,

        maxSteps = 250,

        direction = 1,

        maxDistance = 1

    } = {}

) {

    if (

        step <= 0 ||

        maxSteps < 1 ||

        maxDistance <= 0 ||

        ![1, -1].includes(direction)

    ) {

        throw new Error(
            "Parametros de integracion no validos"
        );

    }

    const points = [[...seed]];

    let position = [...seed];

    function tangent(p) {

        const B = totalMagneticField(

            p,

            state.electromagnetism,

            state.numerical

        );

        const norm = magnitude(B);

        if (

            !Number.isFinite(norm) ||

            norm < state.numerical.tolerance

        ) {

            return null;

        }

        return vectorScale(

            B,

            direction / norm

        );

    }

    for (let j = 0; j < maxSteps; j++) {

        const k1 = tangent(position);

        if (!k1) break;

        const k2 = tangent(

            vectorAdd(

                position,

                vectorScale(k1, step / 2)

            )

        );

        if (!k2) break;

        const k3 = tangent(

            vectorAdd(

                position,

                vectorScale(k2, step / 2)

            )

        );

        if (!k3) break;

        const k4 = tangent(

            vectorAdd(

                position,

                vectorScale(k3, step)

            )

        );

        if (!k4) break;

        const increment = [0, 1, 2].map(

            i => step / 6 * (

                k1[i] +

                2 * k2[i] +

                2 * k3[i] +

                k4[i]

            )

        );

        const next = vectorAdd(

            position,

            increment

        );

        if (

            magnitude(next) > maxDistance ||

            !tangent(next)

        ) {

            break;

        }

        position = next;

        points.push([...position]);

    }

    return points;

}


// Integracion en ambos sentidos de una linea de campo.

export function completeFieldLine(seed, state, options = {}) {

    const backward = traceFieldLine(

        seed,

        state,

        {
            ...options,
            direction: -1
        }

    );

    const forward = traceFieldLine(

        seed,

        state,

        {
            ...options,
            direction: 1
        }

    );

    return [

        ...backward.slice(1).reverse(),

        ...forward

    ];

}


// ============================================================
// 19. ENERGIA Y DENSIDAD MAGNETICA
// ============================================================
//
// Densidad de energia en el vacio:
//
// u_B = B² / (2 mu0)
//
// ============================================================

export function magneticEnergyDensity(B) {

    return dotProduct(B, B) / (2 * MU0);

}


// ============================================================
// 20. VALIDACION NUMERICA
// ============================================================
//
// Se comparan tres resultados:
//
// 1. Integracion tridimensional de Biot-Savart.
// 2. Solucion axial de espiras discretas.
// 3. Solucion continua del solenoide finito.
//
// ============================================================

export function validateMagneticField(

    state,

    samples = 21

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error(
            "Numero de muestras no valido"
        );

    }

    const system = state.electromagnetism;

    const coils = system.enabled

        ? system.coils.filter(c => c.enabled)

        : [];

    const maxZ = Math.max(

        0.05,

        ...coils.map(

            coil =>

                Math.abs(coil.position.z) +

                coil.length / 2

        )

    );

    const comparison = [];

    let maxError = 0;

    let maxReference = 0;

    let maxSamplingError = 0;

    let maxContinuumDifference = 0;

    for (let j = 0; j < samples; j++) {

        const z = maxZ * (

            2 * j / (samples - 1) - 1

        );

        const numerical = totalMagneticField(

            [0, 0, z],

            system,

            state.numerical

        );

        const weighted = coils.reduce(

            (sum, coil) =>

                sum + discreteAxialField(

                    z,

                    coil,

                    state.numerical,

                    true

                ),

            0

        );

        const discrete = coils.reduce(

            (sum, coil) =>

                sum + discreteAxialField(

                    z,

                    coil,

                    state.numerical,

                    false

                ),

            0

        );

        const continuous = coils.reduce(

            (sum, coil) =>

                sum + finiteSolenoidField(z, coil),

            0

        );

        // Error de integracion angular.

        const error = magnitude([

            numerical[0],

            numerical[1],

            numerical[2] - weighted

        ]);

        maxError = Math.max(maxError, error);

        maxReference = Math.max(

            maxReference,

            Math.abs(discrete),

            Math.abs(weighted)

        );

        // Error asociado a reducir el numero
        // de muestras axiales.

        maxSamplingError = Math.max(

            maxSamplingError,

            Math.abs(weighted - discrete)

        );

        maxContinuumDifference = Math.max(

            maxContinuumDifference,

            Math.abs(discrete - continuous)

        );

        comparison.push({

            z,

            numerical,

            weighted,

            discrete,

            continuous,

            error

        });

    }

    return {

        samples,

        comparison,

        maxError_T: maxError,

        maxSamplingError_T: maxSamplingError,

        maxContinuumDifference_T:

            maxContinuumDifference,

        relativeErrorPercent:

            maxReference > 0

                ? 100 * maxError / maxReference

                : null,

        centralField_T:

            magnitude(centralMagneticField(state))

    };

}


// ============================================================
// 21. ACTUALIZACION DEL ESTADO ELECTROMAGNETICO
// ============================================================

export function updateElectromagnetism(state) {

    const B = fieldAtCatheter(state);

    state.results.magneticField = B;

    state.results.magneticFieldMagnitude =

        magnitude(B);

    state.results.magneticEnergyDensity =

        magneticEnergyDensity(B);

    return {

        B,

        Bx: B[0],

        By: B[1],

        Bz: B[2],

        magnitude: magnitude(B),

        magnitude_mT: magnitude(B) * 1000,

        energyDensity: magneticEnergyDensity(B),

        valid: B.every(Number.isFinite)

    };

}


// ============================================================
// 22. EXPORTACION DEL PERFIL MAGNETICO
// ============================================================

export function magneticProfileToCSV(profile) {

    const header =

        "x_m,x_cm,Bx_T,By_T,Bz_T,B_T,B_mT";

    const rows = profile.map(

        p => [

            p.x,

            p.x_cm,

            p.Bx,

            p.By,

            p.Bz,

            p.B,

            p.B_mT

        ].join(",")

    );

    return [

        header,

        ...rows

    ].join("\n");

}


// ============================================================
// FIN DEL MODULO ELECTROMAGNETICO
// ============================================================
