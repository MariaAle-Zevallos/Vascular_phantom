
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 13 - VASCULAR BIFURCATION
// ============================================================
//
// Universidad Nacional Mayor de San Marcos
// Facultad de Ciencias Fisicas
// Electricidad y Magnetismo
//
// Bifurcacion vascular interactiva.
// Geometria, torque magnetico y trayectoria del cateter.
//
// ============================================================

import * as THREE from "three";

import {

    NUMERICAL,
    magneticDipoleMoment,
    secondMomentOfArea

} from "./parameters.js";

import {

    totalMagneticField,
    crossProduct,
    magnitude

} from "./electromagnetism.js";


// ============================================================
// 1. PARAMETROS DE LA BIFURCACION
// ============================================================

export const BIFURCATION_DEFAULTS = Object.freeze({

    enabled: false,

    // Posicion de la union vascular [m]

    junction: 0,

    // Angulo asintotico de cada rama [grados]

    angle: 30,

    minAngle: 15,

    maxAngle: 45,

    // Rama positiva o negativa respecto al eje Z

    branch: 1,

    // Longitud de transicion suave [m]

    transitionLength: 0.10,

    // Escala geometrica de Three.js

    sceneScale: 100

});


// ============================================================
// 2. INICIALIZACION DEL ESTADO
// ============================================================

export function initializeBifurcation(state) {

    if (!state.bifurcation) {

        state.bifurcation = {

            ...BIFURCATION_DEFAULTS

        };

    }

    return state.bifurcation;

}


// ============================================================
// 3. ACTIVAR O DESACTIVAR LA BIFURCACION
// ============================================================

export function toggleBifurcation(state, enabled) {

    const config = initializeBifurcation(state);

    config.enabled = Boolean(enabled);

    state.vessel.bifurcation = config.enabled;

    state.vessel.geometry = config.enabled

        ? "bifurcated"

        : "straight";

    state.catheter.deflection = 0;

    state.catheter.angle = 0;

    return config.enabled;

}


// ============================================================
// 4. GEOMETRIA MATEMATICA DE LAS RAMAS
// ============================================================
//
// El conducto principal se encuentra sobre el eje X.
//
// Las ramas se desarrollan en el plano XZ.
//
// Se emplea una transicion exponencial suave para
// evitar un cambio discontinuo de la tangente.
//
// z(x) = s*tan(theta)*[u-a*(1-exp(-u/a))]
//
// u = x - junction
// s = +1 o -1
// a = longitud de transicion
//
// ============================================================

export function branchDisplacement(

    x,

    state,

    branch = null

) {

    const config = initializeBifurcation(state);

    const sign = branch ?? config.branch;

    const u = Math.max(

        0,

        x - config.junction

    );

    const theta = config.angle * Math.PI / 180;

    const a = config.transitionLength;

    return sign * Math.tan(theta) * (

        u - a * (1 - Math.exp(-u / a))

    );

}


// ============================================================
// 5. PENDIENTE LOCAL DE LA TRAYECTORIA
// ============================================================

export function branchSlope(

    x,

    state,

    branch = null

) {

    const config = initializeBifurcation(state);

    const sign = branch ?? config.branch;

    const u = Math.max(

        0,

        x - config.junction

    );

    const theta = config.angle * Math.PI / 180;

    return sign * Math.tan(theta) * (

        1 - Math.exp(

            -u / config.transitionLength

        )

    );

}


// ============================================================
// 6. POSICION ESPACIAL DEL CATETER
// ============================================================

export function getCatheterPosition(

    x,

    state

) {

    const config = initializeBifurcation(state);

    if (

        !config.enabled ||

        x <= config.junction

    ) {

        return [x, 0, 0];

    }

    return [

        x,

        0,

        branchDisplacement(x, state)

    ];

}


// ============================================================
// 7. VECTOR TANGENTE UNITARIO
// ============================================================
//
// La orientacion de referencia de la minibobina
// sigue la tangente local de la trayectoria.
//
// ============================================================

export function getCatheterTangent(

    x,

    state

) {

    const config = initializeBifurcation(state);

    if (

        !config.enabled ||

        x <= config.junction

    ) {

        return [1, 0, 0];

    }

    const slope = branchSlope(x, state);

    const norm = Math.hypot(1, slope);

    return [

        1 / norm,

        0,

        slope / norm

    ];

}


// ============================================================
// 8. VECTOR NORMAL LOCAL
// ============================================================

export function getCatheterNormal(

    x,

    state

) {

    const tangent = getCatheterTangent(

        x,

        state

    );

    return [

        -tangent[2],

        0,

        tangent[0]

    ];

}


// ============================================================
// 9. CAMPO MAGNETICO LOCAL
// ============================================================
//
// El campo se calcula en la posicion fisica de
// referencia de la minibobina.
//
// No se emplea la deformacion visual amplificada.
//
// ============================================================

export function bifurcationMagneticField(state) {

    const point = getCatheterPosition(

        state.catheter.position,

        state

    );

    return totalMagneticField(

        point,

        state.electromagnetism,

        state.numerical ?? NUMERICAL

    );

}


// ============================================================
// 10. MOMENTO DIPOLAR VECTORIAL
// ============================================================

export function bifurcationMagneticMoment(state) {

    let moment = magneticDipoleMoment(

        state.microcoil

    );

    // Inversion periodica de polaridad, si esta activada.

    if (state.microcoil.automaticPolarity) {

        const interval = Math.max(

            0.001,

            state.microcoil.polarityInterval ?? 3

        );

        const cycle = Math.floor(

            state.time / interval

        );

        if (cycle % 2 !== 0) {

            moment *= -1;

        }

    }

    const tangent = getCatheterTangent(

        state.catheter.position,

        state

    );

    return tangent.map(

        component => component * moment

    );

}


// ============================================================
// 11. TORQUE MAGNETICO EN LA BIFURCACION
// ============================================================
//
// tau = m x B
//
// En el plano XZ:
//
// tau_y = m_z*B_x - m_x*B_z
//
// Torque de flexion positivo: giro hacia +Z.
//
// ============================================================

export function bifurcationTorque(state) {

    const B = bifurcationMagneticField(state);

    const m = bifurcationMagneticMoment(state);

    const torque = crossProduct(m, B);

    const Bnorm = magnitude(B);

    const mNorm = magnitude(m);

    const torqueNorm = magnitude(torque);

    let angle = null;

    if (

        Number.isFinite(Bnorm) &&

        Bnorm > 1e-12 &&

        mNorm > 1e-15

    ) {

        const dot =

            m[0] * B[0] +

            m[1] * B[1] +

            m[2] * B[2];

        const cosine = Math.max(

            -1,

            Math.min(

                1,

                dot / (mNorm * Bnorm)

            )

        );

        angle = Math.acos(cosine);

    }

    return {

        field: B,

        fieldMagnitude: Bnorm,

        moment: m,

        torque,

        torqueMagnitude: torqueNorm,

        bendingTorque: -torque[1],

        angle,

        angleDegrees: angle === null

            ? null

            : angle * 180 / Math.PI,

        valid: [

            ...B,

            ...m,

            ...torque

        ].every(Number.isFinite)

    };

}


// ============================================================
// 12. RESPUESTA ELASTICA LOCAL
// ============================================================
//
// Aproximacion de Euler-Bernoulli.
//
// Se calcula la deflexion adicional respecto de
// la trayectoria vascular impuesta.
//
// No se resuelve contacto cateter-pared.
//
// ============================================================

export function bifurcationMechanics(state) {

    const magnetic = bifurcationTorque(state);

    const catheter = state.catheter;

    const E = catheter.youngModulus;

    const L = catheter.flexibleLength;

    const Ig = secondMomentOfArea(

        catheter.outerDiameter,

        catheter.innerDiameter

    );

    const EI = E * Ig;

    const valid =

        magnetic.valid &&

        Number.isFinite(EI) &&

        EI > 0 &&

        Number.isFinite(L) &&

        L > 0;

    const delta = valid

        ? magnetic.bendingTorque * L ** 2 /

            (2 * EI)

        : NaN;

    const phi = valid

        ? magnetic.bendingTorque * L / EI

        : NaN;

    return {

        ...magnetic,

        valid,

        youngModulus: E,

        flexibleLength: L,

        secondMoment: Ig,

        flexuralRigidity: EI,

        deflection: delta,

        deflectionMicrometers: delta * 1e6,

        bendingAngle: phi,

        bendingAngleDegrees:

            phi * 180 / Math.PI,

        linearModelValid:

            valid && Math.abs(phi) < 0.1

    };

}


// ============================================================
// 13. SELECCION IDEALIZADA DE RAMA MEDIANTE TORQUE
// ============================================================
//
// Se evalua el torque en la union vascular.
//
// El signo del torque permite sugerir una rama.
//
// IMPORTANTE:
// Esto constituye un criterio de seleccion idealizado.
// No representa una solucion dinamica de navegacion.
//
// ============================================================

export function selectBranchByTorque(state) {

    const config = initializeBifurcation(state);

    if (!config.enabled) {

        return null;

    }

    const junctionState = {

        ...state,

        catheter: {

            ...state.catheter,

            position: config.junction

        }

    };

    const result = bifurcationTorque(

        junctionState

    );

    if (

        !result.valid ||

        Math.abs(result.bendingTorque) < 1e-14

    ) {

        return null;

    }

    config.branch =

        result.bendingTorque > 0 ? 1 : -1;

    return config.branch;

}


// ============================================================
// 14. CAMBIAR MANUALMENTE DE RAMA
// ============================================================

export function setBranch(state, branch) {

    const config = initializeBifurcation(state);

    if (branch !== 1 && branch !== -1) {

        throw new Error(

            "La rama debe ser +1 o -1."

        );

    }

    config.branch = branch;

    state.catheter.deflection = 0;

    state.catheter.angle = 0;

    return branch;

}


// ============================================================
// 15. MODIFICAR EL ANGULO DE BIFURCACION
// ============================================================

export function setBifurcationAngle(

    state,

    angle

) {

    const config = initializeBifurcation(state);

    if (!Number.isFinite(angle)) {

        throw new Error("Angulo no valido.");

    }

    config.angle = Math.max(

        config.minAngle,

        Math.min(config.maxAngle, angle)

    );

    return config.angle;

}


// ============================================================
// 16. CURVA TRIDIMENSIONAL DE UNA RAMA
// ============================================================

class VascularBranchCurve extends THREE.Curve {

    constructor(state, branch) {

        super();

        this.state = state;

        this.branch = branch;

    }

    getPoint(t, target = new THREE.Vector3()) {

        const config = initializeBifurcation(

            this.state

        );

        const end = this.state.vessel.length / 2;

        const x = config.junction +

            t * (end - config.junction);

        const z = branchDisplacement(

            x,

            this.state,

            this.branch

        );

        const scale = config.sceneScale;

        return target.set(

            x * scale,

            0,

            z * scale

        );

    }

}


// ============================================================
// 17. CREACION DE LA GEOMETRIA VASCULAR
// ============================================================
//
// Este grupo sustituye al tramo vascular recto
// de la escena. No sustituye la bomba ni el reservorio.
//
// ============================================================

export function createBifurcationGeometry(state) {

    const config = initializeBifurcation(state);

    const scale = config.sceneScale;

    const group = new THREE.Group();

    group.name = "vascularGeometry";

    const fluidRadius =

        state.vessel.innerDiameter / 2 * scale;

    const wallRadius = fluidRadius +

        state.vessel.wallThickness * scale;

    const wallMaterial = new THREE.MeshPhysicalMaterial({

        color: 0x9DD9EE,

        transparent: true,

        opacity: 0.22,

        roughness: 0.15,

        metalness: 0,

        depthWrite: false,

        side: THREE.DoubleSide

    });

    const fluidMaterial = new THREE.MeshStandardMaterial({

        color: state.pump.fluid === "water"

            ? 0x36B9E9

            : 0x9B1535,

        transparent: true,

        opacity: 0.20,

        depthWrite: false

    });

    function addVessel(curve, name) {

        const wall = new THREE.Mesh(

            new THREE.TubeGeometry(

                curve,

                100,

                wallRadius,

                24,

                false

            ),

            wallMaterial

        );

        wall.name = name + "_wall";

        const fluid = new THREE.Mesh(

            new THREE.TubeGeometry(

                curve,

                100,

                fluidRadius * 0.97,

                24,

                false

            ),

            fluidMaterial

        );

        fluid.name = name + "_fluid";

        group.add(wall, fluid);

    }

    const start =

        -state.vessel.length / 2 * scale;

    const end =

        state.vessel.length / 2 * scale;

    if (!config.enabled) {

        const straight = new THREE.LineCurve3(

            new THREE.Vector3(start, 0, 0),

            new THREE.Vector3(end, 0, 0)

        );

        addVessel(straight, "straight");

        return group;

    }

    const junction = config.junction * scale;

    const trunk = new THREE.LineCurve3(

        new THREE.Vector3(start, 0, 0),

        new THREE.Vector3(junction, 0, 0)

    );

    addVessel(trunk, "main_trunk");

    const upperBranch = new VascularBranchCurve(

        state,

        1

    );

    const lowerBranch = new VascularBranchCurve(

        state,

        -1

    );

    addVessel(upperBranch, "branch_positive");

    addVessel(lowerBranch, "branch_negative");

    return group;

}


// ============================================================
// 18. ELIMINAR GEOMETRIA ANTERIOR
// ============================================================

export function disposeBifurcationGeometry(group) {

    if (!group) return;

    const materials = new Set();

    group.traverse(object => {

        if (object.geometry) {

            object.geometry.dispose();

        }

        if (object.material) {

            const list = Array.isArray(object.material)

                ? object.material

                : [object.material];

            list.forEach(

                material => materials.add(material)

            );

        }

    });

    materials.forEach(

        material => material.dispose()

    );

    group.removeFromParent();

}


// ============================================================
// 19. CURVA TRIDIMENSIONAL DEL CATETER
// ============================================================
//
// Se superpone la deflexion magnetica calculada
// sobre la trayectoria vascular de referencia.
//
// El factor de amplificacion solo es grafico.
//
// ============================================================

export function createBifurcatedCatheterCurve(state) {

    const config = initializeBifurcation(state);

    const scale = config.sceneScale;

    const start = -state.vessel.length / 2;

    const end = state.catheter.position;

    const flexibleLength = Math.max(

        1e-6,

        state.catheter.flexibleLength

    );

    const delta = Number.isFinite(

        state.catheter.deflection

    ) ? state.catheter.deflection : 0;

    const amplification =

        state.visual.deformationScale ?? 1;

    const maxOffset = Math.max(

        0,

        (

            state.vessel.innerDiameter -

            state.catheter.outerDiameter

        ) / 2

    ) * 0.8;

    const visualDeflection = THREE.MathUtils.clamp(

        delta * amplification,

        -maxOffset,

        maxOffset

    );

    class CatheterCurve extends THREE.Curve {

        getPoint(t, target = new THREE.Vector3()) {

            const x = start + t * (end - start);

            const point = getCatheterPosition(

                x,

                state

            );

            const normal = getCatheterNormal(

                x,

                state

            );

            const s = THREE.MathUtils.clamp(

                (x - end + flexibleLength) /

                    flexibleLength,

                0,

                1

            );

            const displacement =

                visualDeflection * s ** 2;

            return target.set(

                (point[0] + normal[0] * displacement) * scale,

                point[1] * scale,

                (point[2] + normal[2] * displacement) * scale

            );

        }

    }

    return new CatheterCurve();

}


// ============================================================
// 20. ACTUALIZAR RESULTADOS
// ============================================================

export function updateBifurcation(state) {

    const config = initializeBifurcation(state);

    const result = bifurcationMechanics(state);

    state.catheter.deflection = result.valid

        ? result.deflection

        : 0;

    state.catheter.angle = result.valid

        ? result.bendingAngle

        : 0;

    Object.assign(state.results, {

        magneticField: result.field,

        magneticFieldMagnitude:

            result.fieldMagnitude,

        magneticMoment: result.moment,

        magneticTorque: result.torque,

        magneticTorqueMagnitude:

            result.torqueMagnitude,

        bendingTorque: result.bendingTorque,

        deflection: result.deflection,

        bendingAngle: result.bendingAngle,

        magneticAngle: result.angle,

        bifurcationEnabled: config.enabled,

        bifurcationAngle: config.angle,

        selectedBranch: config.enabled

            ? config.branch

            : 0,

        localPosition: getCatheterPosition(

            state.catheter.position,

            state

        ),

        localTangent: getCatheterTangent(

            state.catheter.position,

            state

        ),

        bifurcationValid: result.valid

    });

    return result;

}


// ============================================================
// 21. MODELO HIDRAULICO DE REFERENCIA
// ============================================================
//
// Dos ramas de igual area y reparto ideal simetrico.
//
// Q = Q1 + Q2
//
// No se calculan resistencias hidraulicas ni CFD.
//
// ============================================================

export function calculateBranchFlow(

    totalFlow,

    state

) {

    const config = initializeBifurcation(state);

    const area = Math.PI *

        (state.vessel.innerDiameter / 2) ** 2;

    if (!config.enabled) {

        return {

            mainFlow: totalFlow,

            positiveBranchFlow: 0,

            negativeBranchFlow: 0,

            mainVelocity: totalFlow / area,

            branchVelocity: 0

        };

    }

    return {

        mainFlow: totalFlow,

        positiveBranchFlow: totalFlow / 2,

        negativeBranchFlow: totalFlow / 2,

        mainVelocity: totalFlow / area,

        branchVelocity: totalFlow / (2 * area)

    };

}


// ============================================================
// 22. CONTROLES INTERACTIVOS HTML
// ============================================================

export function createBifurcationControls(

    container,

    state,

    onGeometryChange = () => {}

) {

    initializeBifurcation(state);

    const panel = document.createElement("section");

    panel.id = "bifurcation-panel";

    panel.style.cssText = `

        padding: 12px;

        margin: 12px 0;

        border: 1px solid #34576D;

        border-radius: 10px;

    `;

    panel.innerHTML = `

        <h3 style="color:#63D8E5">

            Geometria vascular

        </h3>

        <button id="toggleBifurcation">

            Agregar bifurcacion

        </button>

        <div id="branchSettings" hidden>

            <p>

                Angulo de cada rama:

                <strong id="branchAngleValue">

                    30°

                </strong>

            </p>

            <input

                type="range"

                id="branchAngle"

                min="15"

                max="45"

                step="5"

                value="30"

                style="width:100%"

            >

            <p>Seleccion de trayectoria</p>

            <select id="branchSelection">

                <option value="1">

                    Rama +Z

                </option>

                <option value="-1">

                    Rama -Z

                </option>

            </select>

            <button id="selectByTorque">

                Elegir rama segun torque

            </button>

            <p id="branchResult"></p>

            <small>

                Seleccion idealizada de trayectoria.

                No representa navegacion autonoma.

            </small>

        </div>

    `;

    container.appendChild(panel);

    const button = panel.querySelector(

        "#toggleBifurcation"

    );

    const settings = panel.querySelector(

        "#branchSettings"

    );

    const angleInput = panel.querySelector(

        "#branchAngle"

    );

    const angleValue = panel.querySelector(

        "#branchAngleValue"

    );

    const branchInput = panel.querySelector(

        "#branchSelection"

    );

    const branchResult = panel.querySelector(

        "#branchResult"

    );

    function sync() {

        const config = initializeBifurcation(state);

        button.textContent = config.enabled

            ? "Quitar bifurcacion"

            : "Agregar bifurcacion";

        settings.hidden = !config.enabled;

        angleInput.value = config.angle;

        angleValue.textContent = config.angle + "°";

        branchInput.value = config.branch;

    }

    button.onclick = () => {

        const config = initializeBifurcation(state);

        toggleBifurcation(

            state,

            !config.enabled

        );

        sync();

        onGeometryChange();

    };

    angleInput.oninput = () => {

        setBifurcationAngle(

            state,

            Number(angleInput.value)

        );

        sync();

        onGeometryChange();

    };

    branchInput.onchange = () => {

        setBranch(

            state,

            Number(branchInput.value)

        );

        branchResult.textContent =

            "Rama seleccionada manualmente.";

    };

    panel.querySelector("#selectByTorque").onclick = () => {

        const branch = selectBranchByTorque(state);

        if (branch === null) {

            branchResult.textContent =

                "Torque nulo o no valido.";

            return;

        }

        branchResult.textContent = branch > 0

            ? "Rama sugerida: +Z"

            : "Rama sugerida: -Z";

        sync();

    };

    sync();

    return {

        panel,

        sync,

        dispose: () => panel.remove()

    };

}


// ============================================================
// FIN DEL MODULO DE BIFURCACION
// ============================================================
