
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 01 - PHYSICAL PARAMETERS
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
// 1. INFORMACION DEL PROYECTO
// ============================================================

export const PROJECT = Object.freeze({

    name: "Magnetic Vascular Phantom",

    version: "1.0.0",

    author: "Maria Alessandra Zevallos Rocano",

    university: "Universidad Nacional Mayor de San Marcos",

    faculty: "Facultad de Ciencias Fisicas",

    school: "Escuela Profesional de Fisica",

    course: "Electricidad y Magnetismo",

    type: "Proyecto final",

    year: 2026

});


// ============================================================
// 2. CONSTANTES FISICAS FUNDAMENTALES
// Sistema Internacional de Unidades
// ============================================================

export const CONSTANTS = Object.freeze({

    // Permeabilidad magnetica del vacio [T m/A]

    MU0: 4 * Math.PI * 1e-7,

    // Permitividad electrica del vacio [F/m]

    EPSILON0: 8.8541878128e-12,

    // Aceleracion gravitacional [m/s²]

    GRAVITY: 9.80665,

    // Resistividad electrica del cobre [ohm m]

    COPPER_RESISTIVITY: 1.68e-8,

    // Coeficiente termico del cobre [1/K]

    COPPER_TEMP_COEFFICIENT: 3.93e-3,

    // Densidad del cobre [kg/m³]

    COPPER_DENSITY: 8960,

    // Calor especifico del cobre [J/(kg K)]

    COPPER_SPECIFIC_HEAT: 385,

    // Temperatura ambiente de referencia [°C]

    AMBIENT_TEMPERATURE: 20

});


// ============================================================
// 3. CONVERSION DE UNIDADES
// ============================================================

export const UNITS = Object.freeze({

    cmToM: x => x * 1e-2,

    mToCm: x => x * 1e2,

    mmToM: x => x * 1e-3,

    mToMm: x => x * 1e3,

    mToMicrometers: x => x * 1e6,

    mAToA: x => x * 1e-3,

    AToMA: x => x * 1e3,

    TToMT: x => x * 1e3,

    MTToT: x => x * 1e-3,

    MPaToPa: x => x * 1e6,

    PaToMPa: x => x * 1e-6,

    NmToNanoNm: x => x * 1e9,

    litersMinuteToM3Second: x => x * 1e-3 / 60,

    m3SecondToLitersMinute: x => x * 60 * 1e3,

    degreesToRadians: x => x * Math.PI / 180,

    radiansToDegrees: x => x * 180 / Math.PI,

    bpmToHz: x => x / 60

});


// ============================================================
// 4. CONFIGURACIONES DE LAS BOBINAS EXTERNAS
// ============================================================
//
// Las dimensiones geometricas son provisionales.
//
// Cada bobina puede configurarse de manera independiente.
// Todas las corrientes son parametros de simulacion.
// ============================================================

export const COIL_PRESETS = Object.freeze({

    turns30: Object.freeze({

        name: "Bobina de 30 espiras",

        turns: 30,

        radius: 0.05,

        length: 0.01,

        current: 1.0,

        wireDiameter: 0.0006,

        enabled: true

    }),

    turns50: Object.freeze({

        name: "Bobina de 50 espiras",

        turns: 50,

        radius: 0.05,

        length: 0.01,

        current: 1.0,

        wireDiameter: 0.0006,

        enabled: true

    }),

    turns2000: Object.freeze({

        name: "Solenoide de 2000 espiras",

        turns: 2000,

        radius: 0.075,

        length: 0.30,

        current: 1.0,

        wireDiameter: null,

        enabled: true

    })

});


// ============================================================
// 5. CONFIGURACIONES DEL PAR DE BOBINAS
// ============================================================

export const PAIR_PRESETS = Object.freeze({

    pair30: Object.freeze({

        name: "30 + 30 espiras",

        coil1: "turns30",

        coil2: "turns30",

        gap: 0.04

    }),

    pair50: Object.freeze({

        name: "50 + 50 espiras",

        coil1: "turns50",

        coil2: "turns50",

        gap: 0.04

    }),

    mixed: Object.freeze({

        name: "30 + 50 espiras",

        coil1: "turns30",

        coil2: "turns50",

        gap: 0.04

    }),

    pair2000: Object.freeze({

        name: "2000 + 2000 espiras",

        coil1: "turns2000",

        coil2: "turns2000",

        gap: 0.05

    })

});


// ============================================================
// 6. MICROBOBINA DISTAL
// ============================================================

export const MICROCOIL_DEFAULTS = Object.freeze({

    turns: 15,

    // Radio medio: 0.5 mm

    radius: 0.0005,

    // Longitud: 6 mm

    length: 0.006,

    // Corriente teorica: 100 mA

    current: 0.100,

    enabled: true,

    automaticPolarity: false,

    polarityInterval: 3

});


// ============================================================
// 7. PROPIEDADES MECANICAS DEL CATETER
// ============================================================

export const CATHETER_DEFAULTS = Object.freeze({

    // Diametro exterior: 1.9 mm

    outerDiameter: 0.0019,

    // Diametro interior: 1.2 mm

    innerDiameter: 0.0012,

    // Modulo de Young: 1 MPa

    youngModulus: 1e6,

    // Longitud flexible: 4 cm

    flexibleLength: 0.04,

    // Coeficiente de Poisson provisional

    poissonRatio: 0.45,

    // Posicion inicial respecto al centro del phantom

    initialPosition: 0,

    // Velocidad de avance impuesta: 2 cm/s

    advanceSpeed: 0.02,

    automaticMotion: false

});


// ============================================================
// 8. GEOMETRIA DEL PHANTOM VASCULAR
// ============================================================

export const VASCULAR_DEFAULTS = Object.freeze({

    geometry: "straight",

    bifurcation: false,

    // Longitud experimental: 60 cm

    length: 0.60,

    // Diametro interior supuesto: 2 cm

    innerDiameter: 0.02,

    // Espesor provisional de la pared: 1 mm

    wallThickness: 0.001,

    // Longitud total aproximada del circuito

    circuitLength: 2.0,

    // Capacidad del reservorio: 3 litros

    reservoirVolume: 0.003

});


// ============================================================
// 9. PROPIEDADES DE LOS FLUIDOS
// ============================================================

export const FLUIDS = Object.freeze({

    water: Object.freeze({

        name: "Agua",

        model: "Newtoniano",

        density: 998,

        dynamicViscosity: 0.001,

        temperature: 20,

        color: "#36B9E9",

        particleColor: "#8ADCF5"

    }),

    blood: Object.freeze({

        name: "Modelo simplificado de sangre",

        model: "Newtoniano aproximado",

        density: 1060,

        dynamicViscosity: 0.0035,

        temperature: 37,

        color: "#9B1535",

        particleColor: "#E94C61"

    })

});


// ============================================================
// 10. BOMBA DE RECIRCULACION
// ============================================================

export const PUMP_DEFAULTS = Object.freeze({

    enabled: true,

    mode: "pulsatile",

    // Voltaje nominal de la bomba experimental

    voltage: 12,

    // Caudal medio: 2 L/min, expresado en m³/s

    meanFlow: 2e-3 / 60,

    // Frecuencia cardiaca simulada [BPM]

    heartRate: 75,

    // Amplitud relativa de pulsacion

    amplitude: 0.50,

    // Fase inicial [rad]

    phase: 0,

    fluid: "blood"

});


// ============================================================
// 11. PARAMETROS NUMERICOS
// ============================================================

export const NUMERICAL = Object.freeze({

    // Cuadratura angular de cada espira

    angularSamples: 96,

    // Maximo de muestras axiales ponderadas

    axialSamples: 48,

    // Puntos del perfil longitudinal

    longitudinalSamples: 241,

    // Paso para calcular gradientes magneticos [m]

    gradientStep: 1e-4,

    // Tolerancia numerica

    tolerance: 1e-10,

    // Paso temporal de referencia [s]

    timeStep: 1 / 120,

    maxFrameTime: 0.05,

    // Region de exclusion alrededor del conductor [m]

    conductorClearance: 0.0005

});


// ============================================================
// 12. PARAMETROS DE VISUALIZACION TRIDIMENSIONAL
// ============================================================

export const VISUAL_DEFAULTS = Object.freeze({

    // Conversion de metros fisicos a unidades de escena

    sceneScale: 100,

    background: "#07111D",

    copperColor: "#B87333",

    microcoilColor: "#FFB45A",

    catheterColor: "#E9F2FA",

    vesselColor: "#9DD9EE",

    magneticFieldColor: "#36D8AD",

    torqueColor: "#D982FF",

    momentColor: "#FFCC55",

    vesselOpacity: 0.18,

    fluidOpacity: 0.14,

    particleCount: 350,

    fieldArrowCount: 25,

    maxVisibleTurns: 80,

    // Factor exclusivamente grafico

    deformationScale: 1000,

    showMagneticField: true,

    showMagneticMoment: true,

    showTorque: true,

    showFlow: true,

    showCoils: true,

    showCatheter: true,

    showGrid: true,

    followCatheter: false

});


// ============================================================
// 13. LIMITES DE LOS CONTROLES INTERACTIVOS
// ============================================================
//
// Las unidades corresponden al Sistema Internacional,
// excepto cuando se indica explicitamente lo contrario.
//
// No representan limites de operacion experimental segura.
// ============================================================

const range = (min, max, step, unit) =>

    Object.freeze({ min, max, step, unit });


export const CONTROL_LIMITS = Object.freeze({

    coilTurns: range(1, 3000, 1, "espiras"),

    coilCurrent: range(-5, 5, 0.05, "A"),

    coilRadius: range(0.02, 0.15, 0.005, "m"),

    coilLength: range(0.005, 0.35, 0.005, "m"),

    coilGap: range(0.02, 0.30, 0.005, "m"),

    microcoilTurns: range(1, 100, 1, "espiras"),

    microcoilCurrent: range(-0.1, 0.1, 0.001, "A"),

    microcoilRadius: range(0.0001, 0.001, 0.0001, "m"),

    youngModulus: range(5e4, 1e8, 5e4, "Pa"),

    flexibleLength: range(0.01, 0.10, 0.005, "m"),

    vesselDiameter: range(0.005, 0.03, 0.001, "m"),

    meanFlow: range(0, 10e-3 / 60, 0.1e-3 / 60, "m3/s"),

    heartRate: range(40, 180, 1, "BPM"),

    pulsationAmplitude: range(0, 1, 0.05, ""),

    catheterPosition: range(-0.20, 0.25, 0.001, "m"),

    advanceSpeed: range(0.001, 0.1, 0.001, "m/s"),

    deformationScale: range(1, 10000, 1, "")

});


// ============================================================
// 14. POSICION ESPACIAL DE LAS BOBINAS
// ============================================================
//
// Convencion cartesiana:
//
// X = eje longitudinal del phantom vascular.
// Y = direccion vertical.
// Z = eje electromagnetico comun.
//
// Las caras internas de las bobinas se encuentran
// separadas una distancia gap.
// ============================================================

export function calculateCoilPositions(

    length1,

    length2,

    gap

) {

    return [

        {

            x: 0,

            y: 0,

            z: -(gap + length1) / 2

        },

        {

            x: 0,

            y: 0,

            z: +(gap + length2) / 2

        }

    ];

}


// ============================================================
// 15. CREACION DE UNA CONFIGURACION ELECTROMAGNETICA
// ============================================================

export function createCoilPair(preset = "mixed") {

    const configuration = PAIR_PRESETS[preset];

    if (!configuration) {

        throw new Error(

            `Configuracion desconocida: ${preset}`

        );

    }

    const coil1 = {

        ...COIL_PRESETS[configuration.coil1]

    };

    const coil2 = {

        ...COIL_PRESETS[configuration.coil2]

    };

    const positions = calculateCoilPositions(

        coil1.length,

        coil2.length,

        configuration.gap

    );

    return {

        preset,

        gap: configuration.gap,

        enabled: true,

        coils: [

            {

                ...coil1,

                id: 1,

                position: positions[0],

                axis: [0, 0, 1]

            },

            {

                ...coil2,

                id: 2,

                position: positions[1],

                axis: [0, 0, 1]

            }

        ]

    };

}


// ============================================================
// 16. CREACION DEL ESTADO GENERAL DE LA SIMULACION
// ============================================================
//
// Este objeto sera modificado por los controles
// interactivos de la interfaz web.
// ============================================================

export function createSimulationState(

    preset = "mixed"

) {

    return {

        time: 0,

        running: true,

        electromagnetism: createCoilPair(preset),

        microcoil: {

            ...MICROCOIL_DEFAULTS

        },

        catheter: {

            ...CATHETER_DEFAULTS,

            position: CATHETER_DEFAULTS.initialPosition,

            deflection: 0,

            angle: 0,

            velocity: 0

        },

        vessel: {

            ...VASCULAR_DEFAULTS

        },

        pump: {

            ...PUMP_DEFAULTS

        },

        visual: {

            ...VISUAL_DEFAULTS

        },

        numerical: {

            ...NUMERICAL

        },

        results: {

            magneticField: [0, 0, 0],

            magneticFieldMagnitude: 0,

            magneticMoment: [0, 0, 0],

            magneticTorque: [0, 0, 0],

            magneticForce: [0, 0, 0],

            deflection: 0,

            bendingAngle: 0,

            flowRate: 0,

            fluidVelocity: 0,

            reynoldsNumber: 0,

            electricalPower: null,

            temperature: null

        }

    };

}


// ============================================================
// 17. ACTUALIZACION GEOMETRICA
// ============================================================
//
// Debe ejecutarse cuando cambie la longitud de las bobinas
// o su separacion.
// ============================================================

export function updateCoilGeometry(state) {

    const system = state.electromagnetism;

    const positions = calculateCoilPositions(

        system.coils[0].length,

        system.coils[1].length,

        system.gap

    );

    system.coils[0].position = positions[0];

    system.coils[1].position = positions[1];

    return system;

}


// ============================================================
// 18. CAMBIO DE CONFIGURACION EXPERIMENTAL
// ============================================================

export function applyCoilPreset(state, preset) {

    state.electromagnetism = createCoilPair(preset);

    return state;

}


// ============================================================
// 19. PROPIEDADES GEOMETRICAS AUXILIARES
// ============================================================

// Area circular [m²]

export function circularArea(radius) {

    return Math.PI * radius ** 2;

}


// Segundo momento de area de una seccion tubular [m⁴]

export function secondMomentOfArea(

    outerDiameter,

    innerDiameter

) {

    if (

        outerDiameter <= 0 ||

        innerDiameter < 0 ||

        innerDiameter >= outerDiameter

    ) {

        throw new Error(

            "Dimensiones del cateter no validas"

        );

    }

    return Math.PI / 64 * (

        outerDiameter ** 4 -

        innerDiameter ** 4

    );

}


// Rigidez flexional [N m²]

export function flexuralRigidity(catheter) {

    const Ig = secondMomentOfArea(

        catheter.outerDiameter,

        catheter.innerDiameter

    );

    return catheter.youngModulus * Ig;

}


// Momento dipolar magnetico escalar [A m²]
// El signo indica la polaridad respecto al eje de la bobina.

export function magneticDipoleMoment(microcoil) {

    if (!microcoil.enabled) return 0;

    return (

        microcoil.turns *

        microcoil.current *

        circularArea(microcoil.radius)

    );

}


// ============================================================
// FIN DEL MODULO DE PARAMETROS FISICOS
// ============================================================
