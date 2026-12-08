
// ============================================================
// MAGNETIC VASCULAR PHANTOM
// 08 - THREE DIMENSIONAL GEOMETRY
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
// Visualizacion tridimensional mediante Three.js.
//
// ============================================================

import * as THREE from "three";

import { OrbitControls } from
    "three/addons/controls/OrbitControls.js";

import { FLUIDS } from "./parameters.js";

import {
    magneticVectorGrid,
    completeFieldLine
} from "./electromagnetism.js";

import {
    catheterCenterline,
    visualDeformation
} from "./mechanics.js";


// ============================================================
// 1. CONVERSION DE COORDENADAS
// ============================================================

export function toSceneVector(point, state) {

    const scale = state.visual.sceneScale;

    return new THREE.Vector3(
        point[0] * scale,
        point[1] * scale,
        point[2] * scale
    );

}

function clamp(x, min, max) {
    return Math.max(min, Math.min(max, x));
}

function material(color, options = {}) {

    return new THREE.MeshStandardMaterial({
        color,
        roughness: 0.45,
        metalness: 0.15,
        ...options
    });

}


// ============================================================
// 2. LIBERACION DE RECURSOS GRAFICOS
// ============================================================

export function clearGroup(group) {

    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();

    group.traverse(object => {

        if (object.geometry) {
            geometries.add(object.geometry);
        }

        if (object.material) {

            const list = Array.isArray(object.material)
                ? object.material
                : [object.material];

            for (const mat of list) {

                materials.add(mat);

                if (mat.map) textures.add(mat.map);

            }

        }

    });

    group.clear();

    geometries.forEach(g => g.dispose());
    materials.forEach(m => m.dispose());
    textures.forEach(t => t.dispose());

}


// ============================================================
// 3. CREACION DE ETIQUETAS TRIDIMENSIONALES
// ============================================================

export function createLabel(
    text,
    color = "#E5EDF4",
    size = 4
) {

    const canvas = document.createElement("canvas");

    canvas.width = 1024;
    canvas.height = 128;

    const ctx = canvas.getContext("2d");

    ctx.font = "600 48px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;

    ctx.fillText(
        text,
        canvas.width / 2,
        canvas.height / 2
    );

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false
    });

    const sprite = new THREE.Sprite(mat);

    sprite.scale.set(size * 4, size / 2, 1);

    return sprite;

}


// ============================================================
// 4. ESCENA PRINCIPAL
// ============================================================

export function createScene(container, state) {

    if (!container) {
        throw new Error("Contenedor 3D no encontrado");
    }

    const scene = new THREE.Scene();

    scene.background = new THREE.Color(
        state.visual.background
    );

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 600;

    const camera = new THREE.PerspectiveCamera(
        45,
        width / height,
        0.1,
        2000
    );

    camera.position.set(65, 48, 85);

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.setSize(width, height);

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.25;

    renderer.domElement.style.display = "block";

    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.08;

    controls.minDistance = 5;
    controls.maxDistance = 600;

    controls.target.set(0, -3, 0);
    controls.update();

    // Grupos independientes.

    const coils = new THREE.Group();
    const vessel = new THREE.Group();
    const circuit = new THREE.Group();
    const catheter = new THREE.Group();
    const particles = new THREE.Group();
    const field = new THREE.Group();
    const fieldLines = new THREE.Group();
    const labels = new THREE.Group();

    scene.add(
        coils,
        vessel,
        circuit,
        catheter,
        particles,
        field,
        fieldLines,
        labels
    );

    // Iluminacion.

    const ambient = new THREE.HemisphereLight(
        0xddeeff,
        0x273447,
        2.2
    );

    const keyLight = new THREE.DirectionalLight(
        0xffffff,
        3.0
    );

    keyLight.position.set(30, 65, 45);

    const fillLight = new THREE.DirectionalLight(
        0x90caff,
        1.5
    );

    fillLight.position.set(-40, 20, -30);

    scene.add(ambient, keyLight, fillLight);

    // Cuadricula de referencia.

    const grid = new THREE.GridHelper(
        160,
        32,
        0x355368,
        0x203647
    );

    grid.position.y = -20;

    const axes = new THREE.AxesHelper(10);

    axes.position.set(-35, -19.8, 0);

    scene.add(grid, axes);

    const view = {

        container,
        scene,
        camera,
        renderer,
        controls,

        groups: {
            coils,
            vessel,
            circuit,
            catheter,
            particles,
            field,
            fieldLines,
            labels
        },

        grid,
        axes,

        particleMesh: null,
        pumpRotor: null,
        returnCurve: null,

        showFieldLines: false,

        staticSignature: null,
        catheterSignature: null,
        fieldSignature: null,

        resizeObserver: null

    };

    // Ajuste automatico al tamano de la ventana.

    view.resizeObserver = new ResizeObserver(() => {

        resizeScene(view);

    });

    view.resizeObserver.observe(container);

    updateGeometry(view, state);

    return view;

}


// ============================================================
// 5. AJUSTE DE RESOLUCION
// ============================================================

export function resizeScene(view) {

    const width = view.container.clientWidth;
    const height = view.container.clientHeight;

    if (width <= 0 || height <= 0) return;

    view.camera.aspect = width / height;

    view.camera.updateProjectionMatrix();

    view.renderer.setSize(width, height);

}


// ============================================================
// 6. FUNCIONES PARA TUBOS Y CONDUCTOS
// ============================================================

function cylinderAlongX(
    radius,
    length,
    mat,
    openEnded = false
) {

    const geometry = new THREE.CylinderGeometry(
        radius,
        radius,
        length,
        64,
        1,
        openEnded
    );

    geometry.rotateZ(-Math.PI / 2);

    return new THREE.Mesh(geometry, mat);

}

function tubeFromCurve(
    curve,
    radius,
    mat,
    segments = 100
) {

    return new THREE.Mesh(

        new THREE.TubeGeometry(
            curve,
            segments,
            radius,
            12,
            false
        ),

        mat

    );

}


// ============================================================
// 7. CONSTRUCCION DE UNA BOBINA EXTERNA
// ============================================================
//
// Las espiras graficas se limitan para mantener
// el rendimiento del navegador.
//
// El calculo fisico conserva el numero real.
//
// ============================================================

export function buildExternalCoil(coil, state) {

    const group = new THREE.Group();

    const scale = state.visual.sceneScale;

    const R = coil.radius * scale;
    const L = coil.length * scale;

    const visibleTurns = Math.max(
        1,
        Math.min(
            coil.turns,
            state.visual.maxVisibleTurns
        )
    );

    // Espesor grafico del conductor.

    const wire = Math.max(

        0.018,

        Math.min(
            0.14,
            (coil.wireDiameter || 0.0006)
                * scale / 2
        )

    );

    const copper = material(
        state.visual.copperColor,
        {
            metalness: 0.85,
            roughness: 0.28
        }
    );

    // Cada toro tiene su eje normal sobre Z.

    const ringGeometry = new THREE.TorusGeometry(
        R,
        wire,
        8,
        96
    );

    const rings = new THREE.InstancedMesh(
        ringGeometry,
        copper,
        visibleTurns
    );

    const transform = new THREE.Object3D();

    for (let j = 0; j < visibleTurns; j++) {

        const z = -L / 2 +

            L * (j + 0.5) / visibleTurns;

        transform.position.set(0, 0, z);

        transform.updateMatrix();

        rings.setMatrixAt(j, transform.matrix);

    }

    rings.instanceMatrix.needsUpdate = true;

    group.add(rings);

    // Soportes esquematicos en ambos extremos.

    const supportMaterial = material(
        "#475A69",
        {
            metalness: 0.3,
            roughness: 0.65
        }
    );

    for (const sign of [-1, 1]) {

        const support = new THREE.Mesh(

            new THREE.TorusGeometry(
                R,
                Math.max(0.10, R * 0.025),
                12,
                96
            ),

            supportMaterial

        );

        support.position.z = sign * L / 2;

        group.add(support);

    }

    group.position.set(
        coil.position.x * scale,
        coil.position.y * scale,
        coil.position.z * scale
    );

    group.name = `external-coil-${coil.id}`;

    group.userData = {

        coilId: coil.id,

        physicalTurns: coil.turns,

        visibleTurns

    };

    return group;

}


// ============================================================
// 8. ACTUALIZACION DE LAS BOBINAS
// ============================================================

export function buildCoilSystem(view, state) {

    clearGroup(view.groups.coils);

    for (const coil of state.electromagnetism.coils) {

        const mesh = buildExternalCoil(coil, state);

        view.groups.coils.add(mesh);

    }

}


// ============================================================
// 9. PHANTOM VASCULAR TRANSPARENTE
// ============================================================

export function buildVascularPhantom(view, state) {

    clearGroup(view.groups.vessel);

    const scale = state.visual.sceneScale;

    const length = state.vessel.length * scale;

    const innerRadius =

        state.vessel.innerDiameter * scale / 2;

    const outerRadius = innerRadius +

        state.vessel.wallThickness * scale;

    // Pared transparente del conducto.

    const wallMaterial = material(

        state.visual.vesselColor,

        {
            transparent: true,
            opacity: state.visual.vesselOpacity,
            depthWrite: false,
            side: THREE.DoubleSide
        }

    );

    const outerWall = cylinderAlongX(
        outerRadius,
        length,
        wallMaterial,
        true
    );

    outerWall.renderOrder = 3;

    view.groups.vessel.add(outerWall);

    // Volumen esquematico del fluido.

    const fluid = FLUIDS[state.pump.fluid];

    const fluidMaterial = material(

        fluid.color,

        {
            transparent: true,
            opacity: state.visual.fluidOpacity,
            depthWrite: false,
            side: THREE.DoubleSide,
            roughness: 0.2
        }

    );

    const fluidVolume = cylinderAlongX(
        innerRadius * 0.98,
        length,
        fluidMaterial
    );

    fluidVolume.renderOrder = 2;

    view.groups.vessel.add(fluidVolume);

    // Conectores de los extremos.

    for (const sign of [-1, 1]) {

        const connector = new THREE.Mesh(

            new THREE.TorusGeometry(
                outerRadius,
                Math.max(0.08, outerRadius * 0.10),
                12,
                48
            ),

            material("#8296A5", {
                metalness: 0.55
            })

        );

        connector.rotation.y = Math.PI / 2;

        connector.position.x = sign * length / 2;

        view.groups.vessel.add(connector);

    }

}


// ============================================================
// 10. CIRCUITO DE RECIRCULACION
// ============================================================
//
// La geometria del retorno es esquematica.
//
// No impone la longitud hidraulica real.
//
// ============================================================

export function buildReturnCircuit(view, state) {

    clearGroup(view.groups.circuit);

    view.pumpRotor = null;

    const scale = state.visual.sceneScale;

    const half = state.vessel.length * scale / 2;

    const tubeRadius =

        state.vessel.innerDiameter * scale / 2;

    const maxCoilRadius = Math.max(

        ...state.electromagnetism.coils.map(
            c => c.radius * scale
        )

    );

    const drop = Math.max(14, maxCoilRadius + 7);

    const extension = 6;

    const right = half + extension;

    const left = -half - extension;

    const points = [

        [half, 0, 0],

        [right - 2, 0, 0],

        [right, -3, 0],

        [right, -drop + 3, 0],

        [right - 3, -drop, 0],

        [half * 0.5, -drop, 0],

        [0, -drop, 0],

        [-half * 0.5, -drop, 0],

        [left + 3, -drop, 0],

        [left, -drop + 3, 0],

        [left, -3, 0],

        [left + 2, 0, 0],

        [-half, 0, 0]

    ].map(p => new THREE.Vector3(...p));

    const curve = new THREE.CatmullRomCurve3(
        points,
        false,
        "centripetal"
    );

    view.returnCurve = curve;

    const hoseMaterial = material(
        "#6CA4B8",
        {
            transparent: true,
            opacity: 0.45,
            depthWrite: false
        }
    );

    const hose = tubeFromCurve(
        curve,
        tubeRadius * 1.12,
        hoseMaterial,
        150
    );

    view.groups.circuit.add(hose);

    const fluid = FLUIDS[state.pump.fluid];

    const inside = tubeFromCurve(

        curve,

        tubeRadius * 0.85,

        material(fluid.color, {
            transparent: true,
            opacity: 0.35,
            depthWrite: false
        }),

        150

    );

    view.groups.circuit.add(inside);

    // Bomba y reservorio.

    const pump = buildPump();

    pump.position.set(
        half * 0.55,
        -drop,
        0
    );

    view.pumpRotor = pump.userData.rotor;

    view.groups.circuit.add(pump);

    const reservoir = buildReservoir(state);

    reservoir.position.set(
        -half * 0.55,
        -drop,
        0
    );

    view.groups.circuit.add(reservoir);

    view.grid.position.y = -drop - 6;

    view.axes.position.y = -drop - 5.8;

}


// ============================================================
// 11. GEOMETRIA DE LA BOMBA
// ============================================================

export function buildPump() {

    const group = new THREE.Group();

    const housing = new THREE.Mesh(

        new THREE.CylinderGeometry(
            3.0,
            3.0,
            3.5,
            48
        ),

        material("#344D61", {
            metalness: 0.65
        })

    );

    housing.rotation.x = Math.PI / 2;

    group.add(housing);

    const cover = new THREE.Mesh(

        new THREE.CylinderGeometry(
            2.5,
            2.5,
            0.3,
            48
        ),

        material("#8BA8BA", {
            metalness: 0.4
        })

    );

    cover.rotation.x = Math.PI / 2;

    cover.position.z = 1.9;

    group.add(cover);

    const rotor = new THREE.Group();

    rotor.position.z = 2.1;

    const bladeMaterial = material(
        "#243746",
        { metalness: 0.3 }
    );

    for (let j = 0; j < 5; j++) {

        const angle = 2 * Math.PI * j / 5;

        const blade = new THREE.Mesh(

            new THREE.BoxGeometry(
                1.4,
                0.32,
                0.3
            ),

            bladeMaterial

        );

        blade.position.set(
            Math.cos(angle) * 1.05,
            Math.sin(angle) * 1.05,
            0
        );

        blade.rotation.z = angle + 0.35;

        rotor.add(blade);

    }

    group.add(rotor);

    group.userData.rotor = rotor;

    return group;

}


// ============================================================
// 12. RESERVORIO TRANSPARENTE
// ============================================================

export function buildReservoir(state) {

    const group = new THREE.Group();

    const width = 9;
    const height = 7;
    const depth = 7;

    // Recipiente de dimensiones esquematicas.

    const shell = new THREE.Mesh(

        new THREE.BoxGeometry(
            width,
            height,
            depth
        ),

        material("#9DD9EE", {
            transparent: true,
            opacity: 0.18,
            side: THREE.DoubleSide,
            depthWrite: false
        })

    );

    shell.renderOrder = 3;

    group.add(shell);

    const fluidHeight = height * 0.58;

    const liquid = new THREE.Mesh(

        new THREE.BoxGeometry(

            width * 0.94,

            fluidHeight,

            depth * 0.94

        ),

        material(

            FLUIDS[state.pump.fluid].color,

            {
                transparent: true,
                opacity: 0.55,
                depthWrite: false
            }

        )

    );

    liquid.position.y = -height / 2 +

        fluidHeight / 2 + 0.10;

    liquid.renderOrder = 2;

    group.add(liquid);

    const edges = new THREE.LineSegments(

        new THREE.EdgesGeometry(shell.geometry),

        new THREE.LineBasicMaterial({
            color: 0x91b9cd,
            transparent: true,
            opacity: 0.65
        })

    );

    group.add(edges);

    return group;

}


// ============================================================
// 13. MICROBOBINA DISTAL
// ============================================================

export function buildMicrocoil(state) {

    const group = new THREE.Group();

    const scale = state.visual.sceneScale;

    const coil = state.microcoil;

    const R = coil.radius * scale;

    const L = coil.length * scale;

    const N = Math.max(
        1,
        Math.min(coil.turns, 80)
    );

    const wireRadius = Math.max(
        0.003,
        Math.min(0.015, L / (N * 2.4))
    );

    const copper = material(
        state.visual.microcoilColor,
        {
            metalness: 0.85,
            roughness: 0.25
        }
    );

    const geometry = new THREE.TorusGeometry(
        R,
        wireRadius,
        6,
        32
    );

    const rings = new THREE.InstancedMesh(
        geometry,
        copper,
        N
    );

    const transform = new THREE.Object3D();

    for (let i = 0; i < N; i++) {

        transform.position.set(

            0,

            0,

            -L / 2 + L * (i + 0.5) / N

        );

        transform.updateMatrix();

        rings.setMatrixAt(i, transform.matrix);

    }

    rings.instanceMatrix.needsUpdate = true;

    group.add(rings);

    return group;

}


// ============================================================
// 14. CONSTRUCCION DEL CATETER FLEXIBLE
// ============================================================
//
// Se utiliza la solucion mecanica de mechanics.js.
//
// La deformacion visible se amplifica y limita,
// pero los valores fisicos permanecen intactos.
//
// ============================================================

export function buildCatheter(view, state) {

    const group = view.groups.catheter;

    clearGroup(group);

    const centerline = catheterCenterline(

        state,

        50,

        false

    );

    if (

        centerline.length < 2 ||

        !centerline.every(
            p => p.every(Number.isFinite)
        )

    ) {

        return;

    }

    const visual = visualDeformation(state);

    const physicalDeflection =

        state.catheter.deflection;

    const factor =

        Math.abs(physicalDeflection) > 1e-15

            ? visual.displayed / physicalDeflection

            : 1;

    // Escala solo la coordenada transversal Z.

    const points = centerline.map(p =>

        toSceneVector(

            [
                p[0],
                p[1],
                p[2] * factor
            ],

            state

        )

    );

    const root = points[0];

    const tip = points[points.length - 1];

    const scale = state.visual.sceneScale;

    const entrance =

        -state.vessel.length * scale / 2;

    // Segmento rigido proximal.

    const shaftPoints = [...points];

    if (root.x > entrance + 1e-8) {

        shaftPoints.unshift(

            new THREE.Vector3(
                entrance - 1,
                0,
                0
            )

        );

    }

    const curve = new THREE.CatmullRomCurve3(

        shaftPoints,

        false,

        "centripetal"

    );

    const shaftRadius =

        state.catheter.outerDiameter * scale / 2;

    const shaft = tubeFromCurve(

        curve,

        shaftRadius,

        material(
            state.visual.catheterColor,
            {
                roughness: 0.35,
                metalness: 0.1
            }
        ),

        70

    );

    group.add(shaft);

    // Orientacion grafica de la microbobina.

    const tangent = tip.clone().sub(

        points[points.length - 2]

    ).normalize();

    const microcoil = buildMicrocoil(state);

    microcoil.position.copy(tip);

    microcoil.quaternion.setFromUnitVectors(

        new THREE.Vector3(0, 0, 1),

        tangent

    );

    group.add(microcoil);

    // Marcador de la punta.

    const tipMarker = new THREE.Mesh(

        new THREE.SphereGeometry(
            shaftRadius * 0.65,
            12,
            12
        ),

        material("#FFD19B", {
            emissive: "#B87333",
            emissiveIntensity: 0.35
        })

    );

    tipMarker.position.copy(tip);

    group.add(tipMarker);

    group.userData.tip = tip.clone();

    group.userData.visualDeflection = visual.displayed;

}


// ============================================================
// 15. PARTICULAS TRAZADORAS DEL FLUIDO
// ============================================================
//
// Recibe las posiciones calculadas por fluid.js.
//
// No representa celulas sanguineas reales.
//
// ============================================================

export function updateParticleGeometry(
    view,
    state,
    particles
) {

    if (!particles || particles.length === 0) {

        view.groups.particles.visible = false;

        return;

    }

    const color = FLUIDS[state.pump.fluid].particleColor;

    const count = particles.length;

    const scale = state.visual.sceneScale;

    const radius = Math.max(

        0.015,

        state.vessel.innerDiameter * scale * 0.035

    );

    const signature = [

        count,
        radius,
        color

    ].join("|");

    if (

        !view.particleMesh ||

        view.particleMesh.userData.signature !== signature

    ) {

        clearGroup(view.groups.particles);

        const mesh = new THREE.InstancedMesh(

            new THREE.SphereGeometry(
                radius,
                8,
                6
            ),

            material(color, {
                transparent: true,
                opacity: 0.85,
                roughness: 0.6
            }),

            count

        );

        mesh.frustumCulled = false;

        mesh.userData.signature = signature;

        view.particleMesh = mesh;

        view.groups.particles.add(mesh);

    }

    const transform = new THREE.Object3D();

    particles.forEach((particle, i) => {

        transform.position.set(

            particle.x * scale,

            particle.y * scale,

            particle.z * scale

        );

        transform.updateMatrix();

        view.particleMesh.setMatrixAt(

            i,

            transform.matrix

        );

    });

    view.particleMesh.instanceMatrix.needsUpdate = true;

    view.groups.particles.visible = state.visual.showFlow;

}


// ============================================================
// 16. VECTORES TRIDIMENSIONALES DEL CAMPO MAGNETICO
// ============================================================
//
// La direccion procede del calculo de Biot-Savart.
//
// La longitud de las flechas se normaliza para
// facilitar su observacion.
//
// ============================================================

export function buildMagneticArrows(view, state) {

    clearGroup(view.groups.field);

    if (!state.electromagnetism.enabled) return;

    const samples = magneticVectorGrid(state, 5);

    const valid = samples.filter(p =>

        Number.isFinite(p.magnitude) &&

        p.magnitude > 1e-12

    );

    if (valid.length === 0) return;

    const maximum = Math.max(

        ...valid.map(p => p.magnitude)

    );

    const scale = state.visual.sceneScale;

    const radius = Math.max(

        ...state.electromagnetism.coils.map(
            c => c.radius * scale
        )

    );

    for (const point of valid) {

        const intensity = clamp(

            point.magnitude / maximum,

            0,

            1

        );

        const length = radius * (

            0.06 +

            0.40 * Math.sqrt(intensity)

        );

        const direction = new THREE.Vector3(

            ...point.direction

        ).normalize();

        const origin = toSceneVector(

            point.position,

            state

        );

        const color = new THREE.Color().setHSL(

            0.58 - 0.14 * intensity,

            0.8,

            0.52

        );

        const arrow = new THREE.ArrowHelper(

            direction,

            origin,

            length,

            color,

            length * 0.28,

            length * 0.13

        );

        view.groups.field.add(arrow);

    }

}


// ============================================================
// 17. LINEAS DE CAMPO MAGNETICO
// ============================================================
//
// Las trayectorias se calculan mediante RK4.
//
// Solo deben recalcularse cuando cambien
// los parametros electromagneticos.
//
// ============================================================

export function buildFieldLines(view, state) {

    clearGroup(view.groups.fieldLines);

    if (!state.electromagnetism.enabled) return;

    const radius = Math.min(

        ...state.electromagnetism.coils.map(
            c => c.radius
        )

    );

    const seeds = [

        [-0.8 * radius, 0, 0],

        [-0.4 * radius, 0, 0],

        [0.4 * radius, 0, 0],

        [0.8 * radius, 0, 0]

    ];

    for (const seed of seeds) {

        const points = completeFieldLine(

            seed,

            state,

            {
                step: 0.002,
                maxSteps: 150,
                maxDistance: 0.8
            }

        );

        if (points.length < 2) continue;

        const vertices = points.map(p =>

            toSceneVector(p, state)

        );

        const geometry = new THREE.BufferGeometry()
            .setFromPoints(vertices);

        const mat = new THREE.LineBasicMaterial({

            color: state.visual.magneticFieldColor,

            transparent: true,

            opacity: 0.65

        });

        const line = new THREE.Line(

            geometry,

            mat

        );

        view.groups.fieldLines.add(line);

    }

}


// ============================================================
// 18. CONTROL DE LINEAS DE CAMPO
// ============================================================

export function setFieldLinesVisible(
    view,
    state,
    enabled
) {

    view.showFieldLines = Boolean(enabled);

    if (view.showFieldLines) {

        buildFieldLines(view, state);

    } else {

        clearGroup(view.groups.fieldLines);

    }

    view.groups.fieldLines.visible =

        view.showFieldLines &&

        state.visual.showMagneticField;

}


// ============================================================
// 19. ETIQUETAS DE LOS COMPONENTES
// ============================================================

export function buildSceneLabels(view, state) {

    clearGroup(view.groups.labels);

    const scale = state.visual.sceneScale;

    const half = state.vessel.length * scale / 2;

    for (const coil of state.electromagnetism.coils) {

        const label = createLabel(

            `Bobina ${coil.id} - ${coil.turns} espiras`,

            "#E8B17A",

            4

        );

        label.position.set(

            coil.position.x * scale,

            coil.radius * scale + 3,

            coil.position.z * scale

        );

        view.groups.labels.add(label);

    }

    const vesselLabel = createLabel(

        "PHANTOM VASCULAR",

        "#A7DCEB",

        5

    );

    vesselLabel.position.set(

        -half * 0.70,

        4,

        0

    );

    view.groups.labels.add(vesselLabel);

    if (view.returnCurve) {

        const drop = Math.max(

            14,

            ...state.electromagnetism.coils.map(

                c => c.radius * scale + 7

            )

        );

        const pumpLabel = createLabel(

            "Bomba de recirculacion",

            "#DCEBF2",

            4

        );

        pumpLabel.position.set(

            half * 0.55,

            -drop + 5,

            0

        );

        view.groups.labels.add(pumpLabel);

        const reservoirLabel = createLabel(

            "Reservorio",

            "#DCEBF2",

            4

        );

        reservoirLabel.position.set(

            -half * 0.55,

            -drop + 5,

            0

        );

        view.groups.labels.add(reservoirLabel);

    }

}


// ============================================================
// 20. FIRMAS DE ACTUALIZACION
// ============================================================
//
// Evita reconstruir toda la escena
// en cada fotograma.
//
// ============================================================

function staticSignature(state) {

    return JSON.stringify({

        scale: state.visual.sceneScale,

        vessel: state.vessel,

        fluid: state.pump.fluid,

        maxVisibleTurns: state.visual.maxVisibleTurns,

        coils: state.electromagnetism.coils.map(c => ({

            id: c.id,

            radius: c.radius,

            length: c.length,

            turns: c.turns,

            position: c.position,

            wireDiameter: c.wireDiameter

        }))

    });

}

function catheterSignature(state) {

    return JSON.stringify({

        position: state.catheter.position,

        angle: state.catheter.angle,

        deflection: state.catheter.deflection,

        length: state.catheter.flexibleLength,

        diameter: state.catheter.outerDiameter,

        microcoilTurns: state.microcoil.turns,

        microcoilRadius: state.microcoil.radius,

        microcoilLength: state.microcoil.length,

        vesselLength: state.vessel.length,

        vesselDiameter: state.vessel.innerDiameter,

        scale: state.visual.sceneScale,

        deformationScale:

            state.visual.deformationScale

    });

}

function fieldSignature(state) {

    return JSON.stringify({

        enabled: state.electromagnetism.enabled,

        numerical: state.numerical,

        scale: state.visual.sceneScale,

        coils: state.electromagnetism.coils

    });

}


// ============================================================
// 21. ACTUALIZACION GENERAL DE LA GEOMETRIA
// ============================================================

export function updateGeometry(
    view,
    state,
    particles = null
) {

    const staticKey = staticSignature(state);

    if (view.staticSignature !== staticKey) {

        buildCoilSystem(view, state);

        buildVascularPhantom(view, state);

        buildReturnCircuit(view, state);

        buildSceneLabels(view, state);

        view.staticSignature = staticKey;

        view.fieldSignature = null;

        view.catheterSignature = null;

    }

    const catheterKey = catheterSignature(state);

    if (view.catheterSignature !== catheterKey) {

        buildCatheter(view, state);

        view.catheterSignature = catheterKey;

    }

    const magneticKey = fieldSignature(state);

    if (

        state.visual.showMagneticField &&

        view.fieldSignature !== magneticKey

    ) {

        buildMagneticArrows(view, state);

        if (view.showFieldLines) {

            buildFieldLines(view, state);

        }

        view.fieldSignature = magneticKey;

    }

    if (particles !== null) {

        updateParticleGeometry(

            view,

            state,

            particles

        );

    }

    view.groups.coils.visible =

        state.visual.showCoils;

    view.groups.catheter.visible =

        state.visual.showCatheter;

    view.groups.field.visible =

        state.visual.showMagneticField;

    view.groups.fieldLines.visible =

        state.visual.showMagneticField &&

        view.showFieldLines;

    view.groups.particles.visible =

        state.visual.showFlow &&

        view.particleMesh !== null &&

        (particles === null || particles.length > 0);

    view.grid.visible = state.visual.showGrid;

    view.axes.visible = state.visual.showGrid;

    return view;

}


// ============================================================
// 22. ANIMACION GRAFICA DE LA BOMBA
// ============================================================
//
// La rotacion del rotor es ilustrativa.
//
// No representa las RPM reales de la bomba.
//
// ============================================================

export function updatePumpGeometry(view, state, dt) {

    if (!view.pumpRotor || !state.pump.enabled) {

        return;

    }

    const flowRatio = clamp(

        state.pump.meanFlow / (2e-3 / 60),

        0,

        5

    );

    view.pumpRotor.rotation.z -=

        dt * 4 * flowRatio;

}


// ============================================================
// 23. CONTROL DE LA CAMARA
// ============================================================

export function resetCamera(view) {

    view.camera.position.set(65, 48, 85);

    view.controls.target.set(0, -3, 0);

    view.controls.update();

}

export function topView(view) {

    view.camera.position.set(0, 110, 0.001);

    view.controls.target.set(0, 0, 0);

    view.controls.update();

}

export function frontView(view) {

    view.camera.position.set(0, 0, 110);

    view.controls.target.set(0, 0, 0);

    view.controls.update();

}

export function sideView(view) {

    view.camera.position.set(110, 0, 0);

    view.controls.target.set(0, 0, 0);

    view.controls.update();

}


// ============================================================
// 24. SEGUIMIENTO DEL CATETER
// ============================================================

export function followCatheter(view, state) {

    if (!state.visual.followCatheter) return;

    const tip = view.groups.catheter.userData.tip;

    if (!tip) return;

    const previous = view.controls.target.clone();

    view.controls.target.lerp(tip, 0.06);

    const displacement =

        view.controls.target.clone().sub(previous);

    view.camera.position.add(displacement);

}


// ============================================================
// 25. RENDERIZADO DE LA ESCENA
// ============================================================

export function renderScene(view, state) {

    followCatheter(view, state);

    view.controls.update();

    view.renderer.render(

        view.scene,

        view.camera

    );

}


// ============================================================
// 26. LIMPIEZA DE LA ESCENA
// ============================================================

export function disposeScene(view) {

    view.resizeObserver?.disconnect();

    view.controls.dispose();

    clearGroup(view.scene);

    view.renderer.dispose();

    view.renderer.domElement.remove();

}


// ============================================================
// FIN DEL MODULO DE GEOMETRIA TRIDIMENSIONAL
// ============================================================
