
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 06 - FLUID DYNAMICS AND PULSATILE FLOW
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
// Modelo reducido de flujo incompresible y Newtoniano.
// Todas las magnitudes fisicas se expresan en unidades SI.
//
// ============================================================

import {
    FLUIDS,
    circularArea
} from "./parameters.js";

import {
    magnitude,
    vectorScale
} from "./electromagnetism.js";


// ============================================================
// 1. FUNCIONES AUXILIARES
// ============================================================

function clamp(x, min, max) {
    return Math.max(min, Math.min(max, x));
}

const TWO_PI = 2 * Math.PI;


// ============================================================
// 2. PROPIEDADES DEL FLUIDO
// ============================================================

export function getFluidProperties(state) {

    const fluid = FLUIDS[state.pump.fluid];

    if (!fluid) {

        throw new Error(
            "Tipo de fluido no reconocido"
        );

    }

    return {

        ...fluid,

        kinematicViscosity:

            fluid.dynamicViscosity /
            fluid.density

    };

}


// ============================================================
// 3. CAMBIO DEL TIPO DE FLUIDO
// ============================================================

export function setFluid(state, fluidName) {

    if (!FLUIDS[fluidName]) {

        throw new Error(
            "Fluido no disponible"
        );

    }

    state.pump.fluid = fluidName;

    return getFluidProperties(state);

}


// ============================================================
// 4. GEOMETRIA HIDRAULICA
// ============================================================

export function hydraulicGeometry(state) {

    const D = state.vessel.innerDiameter;

    const Dc = state.catheter.outerDiameter;

    if (!Number.isFinite(D) || D <= 0) {

        throw new Error(
            "Diametro vascular no valido"
        );

    }

    const R = D / 2;

    const area = circularArea(R);

    const catheterArea = circularArea(Dc / 2);

    const availableArea = Math.max(

        0,

        area - catheterArea

    );

    return {

        diameter: D,

        radius: R,

        area,

        catheterArea,

        availableArea,

        blockageRatio: catheterArea / area,

        hydraulicDiameter: D,

        length: state.vessel.length,

        circuitLength: state.vessel.circuitLength,

        catheterFits: Dc < D

    };

}


// ============================================================
// 5. FRECUENCIA DE BOMBEO
// ============================================================
//
// f = BPM / 60
//
// omega = 2 pi f
//
// ============================================================

export function pumpFrequency(pump) {

    return Math.max(0, pump.heartRate) / 60;

}


export function pumpAngularFrequency(pump) {

    return TWO_PI * pumpFrequency(pump);

}


export function pumpPeriod(pump) {

    const frequency = pumpFrequency(pump);

    return frequency > 0

        ? 1 / frequency

        : Infinity;

}


// ============================================================
// 6. CAUDAL PULSATIL
// ============================================================
//
// Q(t) = Q0 [1 + alpha sin(omega t + phase)]
//
// Resultado: m³/s.
//
// ============================================================

export function instantaneousFlow(

    pump,

    time

) {

    if (!pump.enabled) return 0;

    const Q0 = Math.max(0, pump.meanFlow);

    if (pump.mode !== "pulsatile") {

        return Q0;

    }

    const alpha = clamp(

        pump.amplitude,

        0,

        1

    );

    const omega = pumpAngularFrequency(pump);

    const phase = pump.phase || 0;

    return Math.max(

        0,

        Q0 * (

            1 + alpha *

            Math.sin(omega * time + phase)

        )

    );

}


// ============================================================
// 7. CAUDAL MAXIMO Y MINIMO
// ============================================================

export function flowExtremes(pump) {

    if (!pump.enabled) {

        return {

            minimum: 0,

            maximum: 0,

            mean: 0

        };

    }

    const alpha = pump.mode === "pulsatile"

        ? clamp(pump.amplitude, 0, 1)

        : 0;

    const Q0 = Math.max(0, pump.meanFlow);

    return {

        minimum: Q0 * (1 - alpha),

        maximum: Q0 * (1 + alpha),

        mean: Q0

    };

}


// ============================================================
// 8. VELOCIDAD MEDIA DEL FLUIDO
// ============================================================
//
// v_mean = Q / A
//
// Se utiliza el area del conducto vacio.
// La perturbacion local por el cateter no se resuelve.
//
// ============================================================

export function meanFluidVelocity(flow, area) {

    if (area <= 0) return NaN;

    return flow / area;

}


// ============================================================
// 9. VELOCIDAD MAXIMA DE POISEUILLE
// ============================================================

export function maximumFluidVelocity(meanVelocity) {

    return 2 * meanVelocity;

}


// ============================================================
// 10. PERFIL RADIAL DE VELOCIDAD
// ============================================================
//
// v(r) = 2 v_mean [1 - (r/R)^2]
//
// Aproximacion laminar cuasiestacionaria.
//
// ============================================================

export function poiseuilleVelocity(

    radius,

    vesselRadius,

    meanVelocity

) {

    if (vesselRadius <= 0) return NaN;

    const r = Math.abs(radius);

    if (r >= vesselRadius) return 0;

    return 2 * meanVelocity * (

        1 - (r / vesselRadius) ** 2

    );

}


// ============================================================
// 11. VELOCIDAD VECTORIAL DEL FLUIDO
// ============================================================
//
// El flujo se orienta sobre el eje X.
//
// ============================================================

export function fluidVelocityAtPoint(

    point,

    state,

    time = state.time

) {

    const geometry = hydraulicGeometry(state);

    const Q = instantaneousFlow(

        state.pump,

        time

    );

    const mean = meanFluidVelocity(

        Q,

        geometry.area

    );

    const radial = Math.hypot(

        point[1],

        point[2]

    );

    const velocity = poiseuilleVelocity(

        radial,

        geometry.radius,

        mean

    );

    return [velocity, 0, 0];

}


// ============================================================
// 12. NUMERO DE REYNOLDS
// ============================================================
//
// Re = rho v D / eta
//
// ============================================================

export function reynoldsNumber(

    density,

    velocity,

    diameter,

    viscosity

) {

    if (viscosity <= 0) return NaN;

    return density *

        Math.abs(velocity) *

        diameter / viscosity;

}


// ============================================================
// 13. REGIMEN DE FLUJO
// ============================================================
//
// Criterios orientativos para conductos rectos.
//
// ============================================================

export function flowRegime(Re) {

    if (!Number.isFinite(Re) || Re < 0) {

        return "No valido";

    }

    if (Re === 0) return "Sin flujo";

    if (Re < 2300) return "Laminar";

    if (Re < 4000) return "Transicion";

    return "Turbulento";

}


// ============================================================
// 14. NUMERO DE WOMERSLEY
// ============================================================
//
// Wo = R sqrt(omega rho / eta)
//
// Mide la importancia de la inercia oscilatoria
// respecto a los efectos viscosos.
//
// Wo elevado indica que el perfil parabolico
// cuasiestacionario puede ser poco representativo.
//
// ============================================================

export function womersleyNumber(

    radius,

    angularFrequency,

    density,

    viscosity

) {

    if (viscosity <= 0) return NaN;

    return radius * Math.sqrt(

        Math.abs(angularFrequency) *

        density / viscosity

    );

}


// ============================================================
// 15. RESISTENCIA HIDRAULICA
// ============================================================
//
// Rh = 8 eta L / (pi R^4)
//
// Unidades: Pa s/m³.
//
// ============================================================

export function hydraulicResistance(

    viscosity,

    length,

    radius

) {

    if (

        viscosity <= 0 ||

        length <= 0 ||

        radius <= 0

    ) {

        return NaN;

    }

    return (

        8 * viscosity * length

    ) / (

        Math.PI * radius ** 4

    );

}


// ============================================================
// 16. PERDIDA DE PRESION DE POISEUILLE
// ============================================================
//
// Delta P = Rh Q
//
// Solo representa la perdida viscosa del tubo ideal.
//
// ============================================================

export function poiseuillePressureDrop(

    flow,

    viscosity,

    length,

    radius

) {

    return hydraulicResistance(

        viscosity,

        length,

        radius

    ) * flow;

}


// ============================================================
// 17. FACTOR DE FRICCION DE DARCY
// ============================================================
//
// Laminar: f = 64/Re
//
// Turbulento: aproximacion de Blasius
// para tubos hidraulicamente lisos.
//
// En transicion se utiliza una interpolacion
// exclusivamente orientativa.
//
// ============================================================

export function darcyFrictionFactor(Re) {

    if (!Number.isFinite(Re) || Re <= 0) {

        return 0;

    }

    if (Re < 2300) {

        return 64 / Re;

    }

    const turbulent = 0.3164 /

        Re ** 0.25;

    if (Re >= 4000) {

        return turbulent;

    }

    const weight = (Re - 2300) /

        (4000 - 2300);

    return (

        (1 - weight) * (64 / Re) +

        weight * turbulent

    );

}


// ============================================================
// 18. ECUACION DE DARCY-WEISBACH
// ============================================================
//
// Delta P = f (L/D) rho v²/2
//
// ============================================================

export function darcyPressureDrop(

    density,

    viscosity,

    velocity,

    diameter,

    length

) {

    if (diameter <= 0 || length <= 0) {

        return NaN;

    }

    const Re = reynoldsNumber(

        density,

        velocity,

        diameter,

        viscosity

    );

    const friction = darcyFrictionFactor(Re);

    return friction *

        length / diameter *

        density * velocity ** 2 / 2;

}


// ============================================================
// 19. ESFUERZO CORTANTE EN LA PARED
// ============================================================
//
// tau_wall = 4 eta v_mean / R
//
// Aproximacion de Poiseuille.
//
// ============================================================

export function wallShearStress(

    viscosity,

    meanVelocity,

    radius

) {

    if (radius <= 0) return NaN;

    return 4 *

        viscosity *

        meanVelocity / radius;

}


// ============================================================
// 20. POTENCIA HIDRAULICA IDEAL
// ============================================================
//
// P = Delta P * Q
//
// No representa la potencia electrica de la bomba.
//
// ============================================================

export function hydraulicPower(

    pressureDrop,

    flow

) {

    return pressureDrop * flow;

}


// ============================================================
// 21. VOLUMEN DEL CONDUCTO
// ============================================================

export function vascularVolume(state) {

    const geometry = hydraulicGeometry(state);

    return geometry.area * geometry.length;

}


// ============================================================
// 22. TIEMPO CARACTERISTICO DE TRANSITO
// ============================================================
//
// t = L / v_mean
//
// ============================================================

export function residenceTime(

    length,

    meanVelocity

) {

    return meanVelocity > 0

        ? length / meanVelocity

        : Infinity;

}


// ============================================================
// 23. FUERZA DE ARRASTRE HIDRODINAMICO
// ============================================================
//
// F_drag = 1/2 rho Cd A v_rel²
//
// Estimacion para un cuerpo equivalente.
// Cd debe determinarse experimentalmente.
//
// No resuelve el arrastre distribuido del cateter.
//
// ============================================================

export function dragForceVector(

    density,

    dragCoefficient,

    projectedArea,

    relativeVelocity

) {

    const speed = magnitude(relativeVelocity);

    if (speed === 0) return [0, 0, 0];

    return vectorScale(

        relativeVelocity,

        0.5 *

        density *

        dragCoefficient *

        projectedArea *

        speed

    );

}


// ============================================================
// 24. ESTIMACION DE ARRASTRE EN LA PUNTA
// ============================================================

export function catheterDrag(

    state,

    dragCoefficient = 1.0

) {

    const fluid = getFluidProperties(state);

    const tip = [

        state.catheter.position,

        0,

        state.catheter.deflection

    ];

    const fluidVelocity = fluidVelocityAtPoint(

        tip,

        state

    );

    const catheterVelocity = [

        state.catheter.velocity || 0,

        0,

        0

    ];

    const relativeVelocity = fluidVelocity.map(

        (v, j) => v - catheterVelocity[j]

    );

    // Area frontal equivalente, no medida.

    const projectedArea = circularArea(

        state.catheter.outerDiameter / 2

    );

    const force = dragForceVector(

        fluid.density,

        dragCoefficient,

        projectedArea,

        relativeVelocity

    );

    return {

        force,

        forceMagnitude: magnitude(force),

        force_uN: magnitude(force) * 1e6,

        relativeVelocity,

        relativeSpeed: magnitude(relativeVelocity),

        dragCoefficient,

        projectedArea,

        approximate: true

    };

}


// ============================================================
// 25. PERFIL RADIAL PARA GRAFICAS
// ============================================================

export function radialVelocityProfile(

    state,

    samples = 81,

    time = state.time

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error("Muestras no validas");

    }

    const geometry = hydraulicGeometry(state);

    const flow = instantaneousFlow(

        state.pump,

        time

    );

    const mean = meanFluidVelocity(

        flow,

        geometry.area

    );

    const profile = [];

    for (let j = 0; j < samples; j++) {

        const r = geometry.radius * (

            2 * j / (samples - 1) - 1

        );

        const v = poiseuilleVelocity(

            r,

            geometry.radius,

            mean

        );

        profile.push({

            radius_m: r,

            radius_mm: r * 1000,

            normalizedRadius:

                r / geometry.radius,

            velocity_m_s: v,

            velocity_cm_s: v * 100

        });

    }

    return profile;

}


// ============================================================
// 26. PERFIL TEMPORAL DEL BOMBEO
// ============================================================

export function pulsatileFlowProfile(

    state,

    duration = 5,

    samples = 251

) {

    if (

        duration <= 0 ||

        !Number.isInteger(samples) ||

        samples < 2

    ) {

        throw new Error(

            "Intervalo temporal no valido"

        );

    }

    const fluid = getFluidProperties(state);

    const geometry = hydraulicGeometry(state);

    const result = [];

    for (let j = 0; j < samples; j++) {

        const time = duration *

            j / (samples - 1);

        const Q = instantaneousFlow(

            state.pump,

            time

        );

        const velocity = meanFluidVelocity(

            Q,

            geometry.area

        );

        const Re = reynoldsNumber(

            fluid.density,

            velocity,

            geometry.diameter,

            fluid.dynamicViscosity

        );

        const pressure = poiseuillePressureDrop(

            Q,

            fluid.dynamicViscosity,

            geometry.length,

            geometry.radius

        );

        result.push({

            time_s: time,

            flow_m3_s: Q,

            flow_L_min: Q * 60000,

            meanVelocity_m_s: velocity,

            meanVelocity_cm_s: velocity * 100,

            maximumVelocity_m_s: 2 * velocity,

            reynolds: Re,

            pressureDrop_Pa: pressure,

            pressureDrop_mmHg: pressure / 133.322

        });

    }

    return result;

}


// ============================================================
// 27. GENERACION DE PARTICULAS TRAZADORAS
// ============================================================
//
// Las particulas representan el transporte del fluido.
// No son globulos rojos modelados individualmente.
//
// ============================================================

export function createFluidParticles(

    state,

    count = state.visual.particleCount

) {

    const geometry = hydraulicGeometry(state);

    const particles = [];

    for (let i = 0; i < count; i++) {

        const radius = 0.97 *

            geometry.radius *

            Math.sqrt(Math.random());

        const angle = TWO_PI *

            Math.random();

        const x = geometry.length * (

            Math.random() - 0.5

        );

        particles.push({

            x,

            y: radius * Math.cos(angle),

            z: radius * Math.sin(angle),

            radius,

            angle,

            velocity: 0

        });

    }

    return particles;

}


// ============================================================
// 28. ACTUALIZACION DE PARTICULAS
// ============================================================
//
// dx/dt = v(r,t)
//
// Integracion temporal mediante regla del punto medio.
// Las particulas que salen se reintroducen al inicio.
//
// ============================================================

export function updateFluidParticles(

    particles,

    state,

    dt

) {

    if (

        !state.pump.enabled ||

        !Number.isFinite(dt) ||

        dt <= 0

    ) {

        return particles;

    }

    const geometry = hydraulicGeometry(state);

    const halfLength = geometry.length / 2;

    const Q = instantaneousFlow(

        state.pump,

        state.time + dt / 2

    );

    const mean = meanFluidVelocity(

        Q,

        geometry.area

    );

    for (const particle of particles) {

        particle.velocity = poiseuilleVelocity(

            particle.radius,

            geometry.radius,

            mean

        );

        particle.x += particle.velocity * dt;

        // Recirculacion periodica visual.

        const length = geometry.length;

        particle.x = (

            (

                (particle.x + halfLength) %

                length + length

            ) % length

        ) - halfLength;

    }

    return particles;

}


// ============================================================
// 29. VALIDACION DEL PERFIL DE VELOCIDAD
// ============================================================
//
// Q = integral de v(r) 2 pi r dr
//
// Se comprueba que la integral numerica del
// perfil parabolico reproduce el caudal impuesto.
//
// ============================================================

export function validateFlowProfile(

    state,

    samples = 1000

) {

    if (!Number.isInteger(samples) || samples < 2) {

        throw new Error("Muestras no validas");

    }

    const geometry = hydraulicGeometry(state);

    const Q = instantaneousFlow(

        state.pump,

        state.time

    );

    const mean = meanFluidVelocity(

        Q,

        geometry.area

    );

    const dr = geometry.radius / samples;

    let integratedFlow = 0;

    for (let j = 0; j < samples; j++) {

        const r = (j + 0.5) * dr;

        const v = poiseuilleVelocity(

            r,

            geometry.radius,

            mean

        );

        integratedFlow +=

            v * TWO_PI * r * dr;

    }

    const error = Math.abs(

        integratedFlow - Q

    );

    return {

        imposedFlow_m3_s: Q,

        integratedFlow_m3_s: integratedFlow,

        absoluteError_m3_s: error,

        relativeErrorPercent: Q > 0

            ? 100 * error / Q

            : null

    };

}


// ============================================================
// 30. ESTADO HIDRODINAMICO COMPLETO
// ============================================================

export function solveFluidDynamics(state) {

    const fluid = getFluidProperties(state);

    const geometry = hydraulicGeometry(state);

    const flow = instantaneousFlow(

        state.pump,

        state.time

    );

    const velocity = meanFluidVelocity(

        flow,

        geometry.area

    );

    const Re = reynoldsNumber(

        fluid.density,

        velocity,

        geometry.diameter,

        fluid.dynamicViscosity

    );

    const frequency = pumpFrequency(

        state.pump

    );

    const omega = pumpAngularFrequency(

        state.pump

    );

    const pulsatile =

        state.pump.enabled &&

        state.pump.mode === "pulsatile" &&

        state.pump.amplitude > 0 &&

        state.pump.meanFlow > 0;

    const Wo = pulsatile

        ? womersleyNumber(

            geometry.radius,

            omega,

            fluid.density,

            fluid.dynamicViscosity

        )

        : 0;

    const pressurePoiseuille =

        poiseuillePressureDrop(

            flow,

            fluid.dynamicViscosity,

            geometry.length,

            geometry.radius

        );

    const pressureDarcy =

        darcyPressureDrop(

            fluid.density,

            fluid.dynamicViscosity,

            velocity,

            geometry.diameter,

            geometry.length

        );

    const shear = wallShearStress(

        fluid.dynamicViscosity,

        velocity,

        geometry.radius

    );

    const drag = catheterDrag(state);

    const warnings = [];

    if (Re >= 2300) {

        warnings.push(

            "El perfil parabolico puede perder " +

            "validez fuera del regimen laminar."

        );

    }

    if (Wo > 1) {

        warnings.push(

            "La inercia pulsatoria es relevante. " +

            "El perfil cuasiestacionario no resuelve " +

            "los efectos de Womersley."

        );

    }

    if (geometry.blockageRatio > 0.05) {

        warnings.push(

            "La obstruccion por el cateter no " +

            "es despreciable."

        );

    }

    if (!geometry.catheterFits) {

        warnings.push(

            "El cateter no cabe dentro del conducto."

        );

    }

    return {

        valid: geometry.catheterFits &&

            Number.isFinite(Re),

        fluid,

        geometry,

        flow,

        flow_L_min: flow * 60000,

        meanVelocity: velocity,

        meanVelocity_cm_s: velocity * 100,

        maximumVelocity: 2 * velocity,

        reynolds: Re,

        regime: flowRegime(Re),

        womersley: Wo,

        frequency,

        angularFrequency: omega,

        period: pumpPeriod(state.pump),

        pressurePoiseuille,

        pressureDarcy,

        pressureDrop_mmHg:

            pressurePoiseuille / 133.322,

        wallShearStress: shear,

        hydraulicPower:

            hydraulicPower(

                pressurePoiseuille,

                flow

            ),

        hydraulicResistance:

            hydraulicResistance(

                fluid.dynamicViscosity,

                geometry.length,

                geometry.radius

            ),

        volume: vascularVolume(state),

        residenceTime:

            residenceTime(

                geometry.length,

                velocity

            ),

        drag,

        extremes: flowExtremes(state.pump),

        warnings

    };

}


// ============================================================
// 31. ACTUALIZACION DEL ESTADO GLOBAL
// ============================================================

export function updateFluidDynamics(state) {

    const result = solveFluidDynamics(state);

    Object.assign(state.results, {

        flowRate: result.flow,

        flowRate_L_min: result.flow_L_min,

        fluidVelocity: result.meanVelocity,

        maximumFluidVelocity:

            result.maximumVelocity,

        reynoldsNumber: result.reynolds,

        flowRegime: result.regime,

        womersleyNumber: result.womersley,

        pressureDrop:

            result.pressurePoiseuille,

        darcyPressureDrop:

            result.pressureDarcy,

        wallShearStress:

            result.wallShearStress,

        hydraulicPower:

            result.hydraulicPower,

        dragForce: result.drag.force,

        dragForceMagnitude:

            result.drag.forceMagnitude,

        fluidResidenceTime:

            result.residenceTime,

        fluidWarnings: result.warnings,

        fluidValid: result.valid

    });

    return result;

}


// ============================================================
// 32. CONTROL DE LA BOMBA
// ============================================================

export function setPumpEnabled(state, enabled) {

    state.pump.enabled = Boolean(enabled);

}


export function setPumpMode(state, mode) {

    if (!["continuous", "pulsatile"].includes(mode)) {

        throw new Error(

            "Modo de bombeo no reconocido"

        );

    }

    state.pump.mode = mode;

}


export function setMeanFlow(state, litersPerMinute) {

    if (

        !Number.isFinite(litersPerMinute) ||

        litersPerMinute < 0

    ) {

        throw new Error("Caudal no valido");

    }

    state.pump.meanFlow =

        litersPerMinute / 60000;

}


export function setHeartRate(state, bpm) {

    if (!Number.isFinite(bpm) || bpm <= 0) {

        throw new Error(

            "Frecuencia cardiaca no valida"

        );

    }

    state.pump.heartRate = bpm;

}


// ============================================================
// 33. EXPORTACION CSV
// ============================================================

export function fluidProfileToCSV(profile) {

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
// FIN DEL MODULO DE DINAMICA DE FLUIDOS
// ============================================================
