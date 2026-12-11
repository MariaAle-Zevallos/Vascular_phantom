
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// INTEGRATED BIFURCATION SIMULATOR
// ============================================================
//
// Universidad Nacional Mayor de San Marcos
// Facultad de Ciencias Fisicas
// Electricidad y Magnetismo
//
// Sistema magnetomecanico con bifurcacion opcional.
//
// ============================================================

import * as THREE from "three";

import { OrbitControls } from
    "three/addons/controls/OrbitControls.js";

import {

    createSimulationState,
    applyCoilPreset,
    updateCoilGeometry,
    FLUIDS

} from "./parameters.js";

import {

    initializeBifurcation,
    createBifurcationGeometry,
    disposeBifurcationGeometry,
    createBifurcatedCatheterCurve,
    createBifurcationControls,
    getCatheterPosition,
    branchDisplacement,
    updateBifurcation,
    calculateBranchFlow

} from "./bifurcation.js";


// ============================================================
// 1. ESTADO GENERAL
// ============================================================

let state = createSimulationState("mixed");

initializeBifurcation(state);

const $ = id => document.getElementById(id);

const scale = 100;

const clamp = THREE.MathUtils.clamp;

const V = (x,y,z) => new THREE.Vector3(x,y,z);

let automatic = false;

let direction = 1;

let dirty = true;

let lastResult = null;

let lastCSV = null;


// ============================================================
// 2. ESCENA TRIDIMENSIONAL
// ============================================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x07111d);

const viewport = $("viewport");

const camera = new THREE.PerspectiveCamera(

    45, 1, 0.01, 1500

);

camera.position.set(85,65,100);

const renderer = new THREE.WebGLRenderer({

    antialias: true

});

renderer.setPixelRatio(

    Math.min(window.devicePixelRatio,2)

);

viewport.appendChild(renderer.domElement);

const orbit = new OrbitControls(

    camera,

    renderer.domElement

);

orbit.enableDamping = true;

orbit.target.set(0,0,0);

orbit.minDistance = 1;

orbit.maxDistance = 400;

const ambient = new THREE.HemisphereLight(

    0xe3f6ff,

    0x263746,

    2.4

);

scene.add(ambient);

const light = new THREE.DirectionalLight(

    0xffffff,

    3

);

light.position.set(40,80,30);

scene.add(light);

const fill = new THREE.DirectionalLight(

    0x91d4ff,

    1.5

);

fill.position.set(-40,20,-40);

scene.add(fill);

const grid = new THREE.GridHelper(

    160,40,0x34576d,0x1a3044

);

grid.position.y = -19;

scene.add(grid);


// ============================================================
// 3. MATERIALES
// ============================================================

const copper = new THREE.MeshStandardMaterial({

    color: 0xc88b4f,

    metalness: 0.75,

    roughness: 0.3

});

const catheterMaterial = new THREE.MeshStandardMaterial({

    color: 0xe8edf3,

    roughness: 0.3

});

const tracerMaterial = new THREE.MeshStandardMaterial({

    color: 0xe94d68,

    emissive: 0x3b0717

});


// ============================================================
// 4. GRUPOS GEOMETRICOS
// ============================================================

const coilsGroup = new THREE.Group();

scene.add(coilsGroup);

let vascularGroup = null;

let returnGroup = null;

let catheterMesh = null;

let lastGeometryKey = "";

let lastCatheterKey = "";

const microcoil = new THREE.Group();

scene.add(microcoil);

let previousTurns = -1;


function clearGeometry(group) {

    const geometries = new Set();

    group.traverse(object => {

        if (object.geometry) {

            geometries.add(object.geometry);

        }

    });

    geometries.forEach(g => g.dispose());

    group.clear();

}


// ============================================================
// 5. BOBINAS ELECTROMAGNETICAS
// ============================================================

function buildCoils() {

    clearGeometry(coilsGroup);

    updateCoilGeometry(state);

    for (const coil of state.electromagnetism.coils) {

        const radius = coil.radius * scale;

        const length = coil.length * scale;

        const turns = Math.min(

            80,

            coil.turns

        );

        const ringGeometry = new THREE.TorusGeometry(

            radius,

            0.10,

            8,

            64

        );

        for (let j=0; j<turns; j++) {

            const ring = new THREE.Mesh(

                ringGeometry,

                copper

            );

            ring.position.set(

                coil.position.x * scale,

                coil.position.y * scale,

                coil.position.z * scale

                    - length/2

                    + length*(j+0.5)/turns

            );

            coilsGroup.add(ring);

        }

    }

}


// ============================================================
// 6. CIRCUITO HIDRAULICO Y BIFURCACION
// ============================================================

let flowPaths = [];

const particles = [];

const particleGeometry = new THREE.SphereGeometry(

    0.11,8,8

);

for (let j=0; j<150; j++) {

    const particle = new THREE.Mesh(

        particleGeometry,

        tracerMaterial

    );

    scene.add(particle);

    particles.push({

        mesh: particle,

        distance: 0,

        fraction: j/150

    });

}


function buildReturnCircuit() {

    if (returnGroup) {

        disposeBifurcationGeometry(returnGroup);

    }

    returnGroup = new THREE.Group();

    scene.add(returnGroup);

    flowPaths = [];

    const half = state.vessel.length/2;

    const radius = state.vessel.innerDiameter/2*scale;

    const wall = new THREE.MeshPhysicalMaterial({

        color: 0x9dd9ee,

        transparent: true,

        opacity: 0.20,

        depthWrite: false

    });

    const fluid = new THREE.MeshStandardMaterial({

        color: state.pump.fluid === "blood"

            ? 0x9b1535

            : 0x36b9e9,

        transparent: true,

        opacity: 0.18,

        depthWrite: false

    });

    const start = V(-half*scale,0,0);

    const junction = V(0,0,0);

    const merge = V(half*scale+10,0,0);

    const trunk = new THREE.LineCurve3(

        start,

        junction

    );

    const commonReturn = new THREE.CatmullRomCurve3([

        merge,

        V(half*scale+15,-12,0),

        V(half*scale,-15,-12),

        V(-half*scale,-15,-12),

        V(-half*scale-12,-10,0),

        start

    ]);


    function addPipe(curve) {

        const tubeWall = new THREE.Mesh(

            new THREE.TubeGeometry(

                curve,100,radius+0.1,16,false

            ),

            wall

        );

        const tubeFluid = new THREE.Mesh(

            new THREE.TubeGeometry(

                curve,100,radius*0.97,16,false

            ),

            fluid

        );

        returnGroup.add(tubeWall,tubeFluid);

    }

    addPipe(commonReturn);

    const branches = state.bifurcation.enabled

        ? [1,-1]

        : [0];


    for (const sign of branches) {

        class Daughter extends THREE.Curve {

            getPoint(t,target=new THREE.Vector3()) {

                const x = half*t;

                const z = sign === 0

                    ? 0

                    : branchDisplacement(

                        x,state,sign

                    );

                return target.set(

                    x*scale,0,z*scale

                );

            }

        }

        const daughter = new Daughter();

        const end = daughter.getPoint(1);

        const outlet = new THREE.CatmullRomCurve3([

            end,

            V(end.x+5,0,end.z*0.6),

            merge

        ]);

        addPipe(outlet);

        const path = new THREE.CurvePath();

        path.add(trunk);

        path.add(daughter);

        path.add(outlet);

        path.add(commonReturn);

        flowPaths.push({

            path,

            length: path.getLength(),

            splitStart: trunk.getLength(),

            splitEnd:

                trunk.getLength() +

                daughter.getLength() +

                outlet.getLength()

        });

    }

    particles.forEach((particle,j) => {

        const route = flowPaths[j%flowPaths.length];

        particle.distance =

            particle.fraction*route.length;

    });

}


// ============================================================
// 7. ACTUALIZACION DE LA GEOMETRIA
// ============================================================

function rebuildVascularGeometry() {

    if (vascularGroup) {

        disposeBifurcationGeometry(vascularGroup);

    }

    vascularGroup = createBifurcationGeometry(state);

    scene.add(vascularGroup);

    buildReturnCircuit();

    $("geometryStatus").textContent =

        state.bifurcation.enabled

            ? "Geometría vascular bifurcada"

            : "Geometría vascular recta";

    lastCatheterKey = "";

}


function synchronizeGeometry() {

    const key = JSON.stringify([

        state.bifurcation.enabled,

        state.bifurcation.angle,

        state.vessel.innerDiameter,

        state.vessel.length,

        state.pump.fluid

    ]);

    if (key !== lastGeometryKey) {

        lastGeometryKey = key;

        rebuildVascularGeometry();

    }

}


// ============================================================
// 8. MINIBOBINA DISTAL
// ============================================================

function buildMicrocoil() {

    const turns = state.microcoil.turns;

    if (turns === previousTurns) return;

    previousTurns = turns;

    clearGeometry(microcoil);

    const visibleTurns = Math.min(60,turns);

    // Radio ampliado para facilitar la observacion.

    const radius = Math.max(

        0.12,

        state.microcoil.radius*scale

    );

    const length = state.microcoil.length*scale;

    const geometry = new THREE.TorusGeometry(

        radius,0.016,8,32

    );

    for (let j=0; j<visibleTurns; j++) {

        const ring = new THREE.Mesh(

            geometry,copper

        );

        ring.rotation.y = Math.PI/2;

        ring.position.x =

            -length/2 +

            length*(j+0.5)/visibleTurns;

        microcoil.add(ring);

    }

}


// ============================================================
// 9. VECTORES FISICOS
// ============================================================

const fieldArrow = new THREE.ArrowHelper(

    V(0,0,1),

    V(0,0,0),

    5,

    0x36d8ad,

    1,

    0.55

);

const momentArrow = new THREE.ArrowHelper(

    V(1,0,0),

    V(0,0,0),

    4,

    0xffce58,

    0.8,

    0.45

);

const torqueArrow = new THREE.ArrowHelper(

    V(0,-1,0),

    V(0,0,0),

    4,

    0xd982ff,

    0.8,

    0.45

);

scene.add(

    fieldArrow,

    momentArrow,

    torqueArrow

);


function updateArrow(arrow,vector,origin,length) {

    const value = new THREE.Vector3(...vector);

    const norm = value.length();

    arrow.position.copy(origin);

    arrow.visible =

        Number.isFinite(norm) && norm>1e-15;

    if (arrow.visible) {

        arrow.setDirection(value.normalize());

        arrow.setLength(length,length*0.22,length*0.12);

    }

}


// ============================================================
// 10. ACTUALIZAR CATETER
// ============================================================

function updateCatheter(result) {

    const key = JSON.stringify([

        state.catheter.position,

        state.catheter.flexibleLength,

        state.catheter.deflection,

        state.visual.deformationScale,

        state.bifurcation.enabled,

        state.bifurcation.angle,

        state.bifurcation.branch

    ]);

    if (key === lastCatheterKey) return;

    lastCatheterKey = key;

    if (catheterMesh) {

        scene.remove(catheterMesh);

        catheterMesh.geometry.dispose();

    }

    const curve = createBifurcatedCatheterCurve(state);

    catheterMesh = new THREE.Mesh(

        new THREE.TubeGeometry(

            curve,

            100,

            state.catheter.outerDiameter/2*scale,

            16,

            false

        ),

        catheterMaterial

    );

    scene.add(catheterMesh);

    const tip = curve.getPoint(1);

    const tangent = curve.getTangent(1).normalize();

    microcoil.position.copy(tip);

    microcoil.quaternion.setFromUnitVectors(

        V(1,0,0),

        tangent

    );

    updateArrow(

        fieldArrow,

        result.field,

        tip,

        5

    );

    updateArrow(

        momentArrow,

        result.moment,

        tip,

        4

    );

    updateArrow(

        torqueArrow,

        result.torque,

        tip,

        4

    );

}


// ============================================================
// 11. MODELO HIDRODINAMICO
// ============================================================

function calculateFlow() {

    const pump = state.pump;

    const omega = 2*Math.PI*pump.heartRate/60;

    const Q = pump.enabled

        ? pump.meanFlow*(

            1+pump.amplitude*Math.sin(omega*state.time)

        )

        : 0;

    const branch = calculateBranchFlow(Q,state);

    const fluid = FLUIDS[pump.fluid];

    const Re =

        fluid.density *

        branch.mainVelocity *

        state.vessel.innerDiameter /

        fluid.dynamicViscosity;

    return {

        Q,

        velocity: branch.mainVelocity,

        reynolds: Re,

        branchFlow: branch.positiveBranchFlow,

        branchVelocity: branch.branchVelocity

    };

}


// ============================================================
// 12. MOVIMIENTO DE LOS TRAZADORES
// ============================================================

function updateParticles(flow,dt) {

    if (!flowPaths.length) return;

    tracerMaterial.color.set(

        state.pump.fluid === "blood"

            ? 0xe94d68

            : 0x4cbfee

    );

    particles.forEach((particle,j) => {

        const route = flowPaths[j%flowPaths.length];

        const inBranch =

            state.bifurcation.enabled &&

            particle.distance >= route.splitStart &&

            particle.distance < route.splitEnd;

        const velocity = inBranch

            ? flow.branchVelocity

            : flow.velocity;

        particle.distance = (

            particle.distance+velocity*scale*dt

        )%route.length;

        // CurvePath.getPoint usa las longitudes
        // acumuladas de sus curvas constituyentes.

        const point = route.path.getPoint(

            particle.distance/route.length

        );

        particle.mesh.position.copy(point);

    });

}


// ============================================================
// 13. CONTROLES GENERALES
// ============================================================

const bindings = [];


function createSlider(

    container,

    id,

    label,

    min,

    max,

    step,

    unit,

    getter,

    setter

) {

    const element = document.createElement("div");

    element.className = "control";

    element.innerHTML = `

        <label for="${id}">

            ${label}

            <output id="${id}Out"></output>

        </label>

        <input

            type="range"

            id="${id}"

            min="${min}"

            max="${max}"

            step="${step}"

        >

    `;

    $(container).appendChild(element);

    const input = element.querySelector("input");

    const output = element.querySelector("output");

    function sync() {

        input.value = getter();

        output.textContent =

            Number(getter().toFixed(3)) + " " + unit;

    }

    input.oninput = () => {

        setter(Number(input.value));

        sync();

        dirty = true;

    };

    bindings.push(sync);

    sync();

}


function syncControls() {

    bindings.forEach(sync=>sync());

}


// ============================================================
// 14. CONTROLES ELECTROMAGNETICOS
// ============================================================

createSlider(

    "magneticControls","N1",

    "Espiras bobina 1",

    1,3000,1,"",

    ()=>state.electromagnetism.coils[0].turns,

    value=>{

        state.electromagnetism.coils[0].turns=value;

        buildCoils();

    }

);

createSlider(

    "magneticControls","N2",

    "Espiras bobina 2",

    1,3000,1,"",

    ()=>state.electromagnetism.coils[1].turns,

    value=>{

        state.electromagnetism.coils[1].turns=value;

        buildCoils();

    }

);

for (let i=0; i<2; i++) {

    createSlider(

        "magneticControls","I"+(i+1),

        "Corriente bobina "+(i+1),

        -5,5,0.05,"A",

        ()=>state.electromagnetism.coils[i].current,

        value=>state.electromagnetism.coils[i].current=value

    );

}

createSlider(

    "magneticControls","gap",

    "Separación libre",

    2,30,0.5,"cm",

    ()=>state.electromagnetism.gap*100,

    value=>{

        state.electromagnetism.gap=value/100;

        buildCoils();

    }

);

$("preset").onchange=()=>{

    applyCoilPreset(

        state,

        $("preset").value

    );

    buildCoils();

    syncControls();

    dirty=true;

};

$("toggleField").onclick=()=>{

    state.electromagnetism.enabled=

        !state.electromagnetism.enabled;

    $("toggleField").textContent=

        state.electromagnetism.enabled

            ? "Desactivar campo magnético"

            : "Activar campo magnético";

    dirty=true;

};


// ============================================================
// 15. CONTROLES MECANICOS
// ============================================================

createSlider(

    "mechanicalControls","Nc",

    "Espiras de la minibobina",

    1,100,1,"",

    ()=>state.microcoil.turns,

    value=>state.microcoil.turns=value

);

createSlider(

    "mechanicalControls","Ic",

    "Corriente de minibobina",

    -100,100,1,"mA",

    ()=>state.microcoil.current*1000,

    value=>state.microcoil.current=value/1000

);

createSlider(

    "mechanicalControls","young",

    "Módulo de Young",

    0.05,100,0.05,"MPa",

    ()=>state.catheter.youngModulus/1e6,

    value=>state.catheter.youngModulus=value*1e6

);

createSlider(

    "mechanicalControls","flexibleLength",

    "Longitud flexible",

    1,10,0.5,"cm",

    ()=>state.catheter.flexibleLength*100,

    value=>state.catheter.flexibleLength=value/100

);

$("visualScale").onchange=()=>{

    state.visual.deformationScale=

        Number($("visualScale").value);

    dirty=true;

};

$("reversePolarity").onclick=()=>{

    state.microcoil.current *= -1;

    syncControls();

    dirty=true;

};


// ============================================================
// 16. CONTROLES HIDRAULICOS
// ============================================================

createSlider(

    "fluidControls","meanFlow",

    "Caudal medio",

    0,10,0.1,"L/min",

    ()=>state.pump.meanFlow*60000,

    value=>state.pump.meanFlow=value/60000

);

createSlider(

    "fluidControls","bpm",

    "Frecuencia cardíaca",

    40,180,1,"BPM",

    ()=>state.pump.heartRate,

    value=>state.pump.heartRate=value

);

createSlider(

    "fluidControls","amplitude",

    "Amplitud pulsátil",

    0,1,0.05,"",

    ()=>state.pump.amplitude,

    value=>state.pump.amplitude=value

);

createSlider(

    "fluidControls","diameter",

    "Diámetro interior del conducto",

    0.5,3,0.1,"cm",

    ()=>state.vessel.innerDiameter*100,

    value=>state.vessel.innerDiameter=value/100

);

$("fluid").onchange=()=>{

    state.pump.fluid=$("fluid").value;

    dirty=true;

};

$("togglePump").onclick=()=>{

    state.pump.enabled=!state.pump.enabled;

    $("togglePump").textContent=

        state.pump.enabled

            ? "Apagar bomba"

            : "Encender bomba";

};


// ============================================================
// 17. CONTROLES DE BIFURCACION
// ============================================================

createBifurcationControls(

    $("bifurcationControls"),

    state,

    ()=>{

        automatic=false;

        $("automatic").textContent=

            "Iniciar recorrido automático";

        dirty=true;

        lastGeometryKey="";

    }

);


// ============================================================
// 18. DESPLAZAMIENTO LONGITUDINAL
// ============================================================

function changePosition(position) {

    state.catheter.position=clamp(

        position,

        -0.20,

        0.25

    );

    dirty=true;

}

createSlider(

    "motionControls","catheterPosition",

    "Posición longitudinal",

    -20,25,0.1,"cm",

    ()=>state.catheter.position*100,

    value=>{

        automatic=false;

        $("automatic").textContent=

            "Iniciar recorrido automático";

        changePosition(value/100);

    }

);

createSlider(

    "motionControls","speed",

    "Velocidad impuesta",

    0.1,10,0.1,"cm/s",

    ()=>state.catheter.advanceSpeed*100,

    value=>state.catheter.advanceSpeed=value/100

);

$("automatic").onclick=()=>{

    automatic=!automatic;

    $("automatic").textContent=

        automatic

            ? "Detener recorrido automático"

            : "Iniciar recorrido automático";

};

function stopAutomatic() {

    automatic=false;

    $("automatic").textContent=

        "Iniciar recorrido automático";

}

$("advance").onclick=()=>{

    stopAutomatic();

    changePosition(state.catheter.position+0.01);

    syncControls();

};

$("retreat").onclick=()=>{

    stopAutomatic();

    changePosition(state.catheter.position-0.01);

    syncControls();

};

$("junction").onclick=()=>{

    stopAutomatic();

    changePosition(0);

    syncControls();

};


// ============================================================
// 19. CONTROLES DE CAMARA
// ============================================================

$("overview").onclick=()=>{

    camera.position.set(85,65,100);

    orbit.target.set(0,0,0);

    orbit.update();

};

$("topView").onclick=()=>{

    camera.position.set(0,110,0.01);

    orbit.target.set(0,0,0);

    orbit.update();

};

$("focus").onclick=()=>{

    const tip=microcoil.position.clone();

    camera.position.copy(

        tip.clone().add(V(4,3,5))

    );

    orbit.target.copy(tip);

    orbit.update();

};

$("pause").onclick=()=>{

    state.running=!state.running;

    $("pause").textContent=

        state.running

            ? "Pausar simulación"

            : "Reanudar simulación";

};


// ============================================================
// 20. RESULTADOS NUMERICOS
// ============================================================

function updateResults(result,flow) {

    const valid=result.valid;

    $("B").textContent=valid

        ? (result.fieldMagnitude*1000).toFixed(3)+" mT"

        : "No válido";

    $("moment").textContent=

        (Math.hypot(...result.moment)*1e6)

            .toFixed(3)+" µA·m²";

    $("torque").textContent=valid

        ? (result.bendingTorque*1e9).toFixed(3)+" nN·m"

        : "No válido";

    $("delta").textContent=valid

        ? result.deflectionMicrometers.toFixed(3)+" µm"

        : "No válido";

    $("magneticAngle").textContent=

        result.angleDegrees === null

            ? "—"

            : result.angleDegrees.toFixed(2)+"°";

    $("bendingAngle").textContent=valid

        ? result.bendingAngleDegrees.toFixed(4)+"°"

        : "No válido";

    $("flow").textContent=

        (flow.Q*60000).toFixed(2)+" L/min";

    $("branchFlow").textContent=

        state.bifurcation.enabled

            ? (flow.branchFlow*60000).toFixed(2)+" L/min"

            : "—";

    $("velocity").textContent=

        (flow.velocity*100).toFixed(2)+" cm/s";

    $("reynolds").textContent=

        flow.reynolds.toFixed(0);

    $("position").textContent=

        (state.catheter.position*100).toFixed(2)+" cm";

    $("branch").textContent=

        !state.bifurcation.enabled

            ? "Recto"

            : state.catheter.position <= 0

                ? "Tronco"

                : state.bifurcation.branch>0

                    ? "+Z"

                    : "−Z";

    let warning="";

    if (!valid) {

        warning+="Campo local no válido o demasiado próximo al bobinado. ";

    }

    if (valid && !result.linearModelValid) {

        warning+="La aproximación de pequeñas rotaciones puede perder validez. ";

    }

    if (state.visual.deformationScale>1) {

        warning+="Deflexión visual amplificada y limitada gráficamente. ";

    }

    if (state.bifurcation.enabled) {

        warning+="Reparto simétrico ideal Q/2. No se calcula contacto con paredes. ";

    }

    warning+="Corrientes simuladas; no son límites eléctricos ni térmicos seguros.";

    $("warning").textContent=warning;

    lastCSV={

        time_s:state.time,

        bifurcation:state.bifurcation.enabled?1:0,

        branch:state.bifurcation.enabled

            ? state.bifurcation.branch

            : 0,

        branch_angle_deg:state.bifurcation.angle,

        position_cm:state.catheter.position*100,

        N1:state.electromagnetism.coils[0].turns,

        N2:state.electromagnetism.coils[1].turns,

        I1_A:state.electromagnetism.enabled

            ? state.electromagnetism.coils[0].current

            : 0,

        I2_A:state.electromagnetism.enabled

            ? state.electromagnetism.coils[1].current

            : 0,

        gap_cm:state.electromagnetism.gap*100,

        Nc:state.microcoil.turns,

        Ic_A:state.microcoil.current,

        E_MPa:state.catheter.youngModulus/1e6,

        Bx_T:result.field[0],

        By_T:result.field[1],

        Bz_T:result.field[2],

        B_mT:result.fieldMagnitude*1000,

        torque_x_Nm:result.torque[0],

        torque_y_Nm:result.torque[1],

        torque_z_Nm:result.torque[2],

        bending_torque_nNm:result.bendingTorque*1e9,

        deflection_um:result.deflectionMicrometers,

        magnetic_angle_deg:result.angleDegrees,

        bending_angle_deg:result.bendingAngleDegrees,

        flow_L_min:flow.Q*60000,

        branch_flow_L_min:flow.branchFlow*60000,

        Reynolds:flow.reynolds,

        valid:valid?1:0

    };

}


// ============================================================
// 21. GRAFICA DE BOMBEO PULSATIL
// ============================================================

const canvas=$("pulseGraph");

const ctx=canvas.getContext("2d");

function drawPulseGraph() {

    const w=canvas.clientWidth;

    const h=canvas.clientHeight;

    if (!w || !h) return;

    if (canvas.width!==w || canvas.height!==h) {

        canvas.width=w;

        canvas.height=h;

    }

    ctx.clearRect(0,0,w,h);

    const left=48;

    const right=w-15;

    const top=15;

    const bottom=h-25;

    const duration=180/state.pump.heartRate;

    const maxQ=Math.max(

        1,

        state.pump.meanFlow*60000*

        (1+state.pump.amplitude)*1.15

    );

    ctx.font="11px Arial";

    ctx.fillStyle="#94a9bb";

    ctx.strokeStyle="#294354";

    for (let j=0;j<=4;j++) {

        const y=bottom-(bottom-top)*j/4;

        ctx.beginPath();

        ctx.moveTo(left,y);

        ctx.lineTo(right,y);

        ctx.stroke();

        ctx.fillText((maxQ*j/4).toFixed(1),8,y+3);

    }

    const curve=(factor,color)=>{

        ctx.strokeStyle=color;

        ctx.lineWidth=2;

        ctx.beginPath();

        for (let j=0;j<=250;j++) {

            const t=state.time-duration+j*duration/250;

            const Q=state.pump.enabled

                ? factor*state.pump.meanFlow*60000*

                    (1+state.pump.amplitude*

                        Math.sin(2*Math.PI*state.pump.heartRate*t/60))

                : 0;

            const x=left+(right-left)*j/250;

            const y=bottom-Q/maxQ*(bottom-top);

            if(j===0) ctx.moveTo(x,y);

            else ctx.lineTo(x,y);

        }

        ctx.stroke();

    };

    curve(1,"#e94d68");

    if (state.bifurcation.enabled) {

        curve(0.5,"#72d8c2");

    }

    ctx.fillStyle="#94a9bb";

    ctx.fillText("Tiempo (s)",right-65,h-5);

    ctx.fillText("Q (L/min)",8,10);

}


// ============================================================
// 22. EXPORTACION CSV
// ============================================================

$("exportCSV").onclick=()=>{

    if (!lastCSV) return;

    const keys=Object.keys(lastCSV);

    const csv=

        keys.join(",")+"\n"+

        keys.map(key=>lastCSV[key]??"").join(",");

    const blob=new Blob(

        [csv],

        {type:"text/csv;charset=utf-8"}

    );

    const url=URL.createObjectURL(blob);

    const link=document.createElement("a");

    link.href=url;

    link.download="vascular_bifurcation_results.csv";

    link.click();

    setTimeout(

        ()=>URL.revokeObjectURL(url),

        1000

    );

};

$("reset").onclick=()=>{

    window.location.reload();

};


// ============================================================
// 23. CICLO PRINCIPAL
// ============================================================

const clock=new THREE.Clock();

let accumulator=0;

let previousBranch=state.bifurcation.branch;

function animate() {

    const frameDt=Math.min(clock.getDelta(),0.05);

    const dt=state.running?frameDt:0;

    state.time+=dt;

    if (automatic && state.running) {

        changePosition(

            state.catheter.position+

            direction*state.catheter.advanceSpeed*dt

        );

        if (state.catheter.position>=0.25) {

            direction=-1;

        }

        if (state.catheter.position<=-0.20) {

            direction=1;

        }

    }

    // Detecta cambios manuales de rama y los cambios
    // realizados mediante la seleccion por torque.

    if (previousBranch!==state.bifurcation.branch) {

        previousBranch=state.bifurcation.branch;

        dirty=true;

    }

    synchronizeGeometry();

    buildMicrocoil();

    const flow=calculateFlow();

    updateParticles(flow,dt);

    accumulator+=frameDt;

    if (accumulator>=0.05 || dirty || !lastResult) {

        lastResult=updateBifurcation(state);

        updateCatheter(lastResult);

        // Actualiza también vectores cuando cambia el
        // campo sin variar la geometría del catéter.

        updateArrow(

            fieldArrow,lastResult.field,

            microcoil.position,5

        );

        updateArrow(

            momentArrow,lastResult.moment,

            microcoil.position,4

        );

        updateArrow(

            torqueArrow,lastResult.torque,

            microcoil.position,4

        );

        updateResults(lastResult,flow);

        syncControls();

        drawPulseGraph();

        accumulator=0;

        dirty=false;

    }

    orbit.update();

    renderer.render(scene,camera);

}


// ============================================================
// 24. AJUSTE RESPONSIVO
// ============================================================

function resize() {

    const width=viewport.clientWidth;

    const height=viewport.clientHeight;

    if(!width || !height)return;

    camera.aspect=width/height;

    camera.updateProjectionMatrix();

    renderer.setSize(width,height);

}

new ResizeObserver(resize).observe(viewport);


// ============================================================
// 25. INICIALIZACION
// ============================================================

resize();

buildCoils();

buildMicrocoil();

synchronizeGeometry();

renderer.setAnimationLoop(animate);


// ============================================================
// FIN DEL SIMULADOR
// ============================================================
