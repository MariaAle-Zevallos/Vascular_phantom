
// ============================================================
// MAGNETIC VASCULAR PHANTOM - UNMSM
// RESULTADOS CIENTIFICOS
// ============================================================
//
// Comparacion entre geometria recta y bifurcada.
// Reutiliza el integrador numerico de Biot-Savart.
//
// Exportacion individual y conjunta de graficas PNG.
//
// ============================================================

const GREEN = '#208b7b';
const PURPLE = '#9674bc';
const GOLD = '#d7a139';

const W = 1100;
const H = 650;

const seq = (a,b,n=81) =>
    Array.from(
        {length:n},
        (_,i)=>a+(b-a)*i/(n-1)
    );

const mag = v => Math.hypot(...v);
const finite = v => Number.isFinite(v);
const deg = 180/Math.PI;


// ============================================================
// 1. CALCULOS CIENTIFICOS
// ============================================================

export function buildScientificCharts(s, coilFieldAtX) {

    const cache = new Map();

    // Coordenadas geometricas en centimetros.

    function route(x, branch) {

        const u = Math.max(0,x);
        const a = s.smooth;

        const k = branch
            ? s.sign*Math.tan(s.angle/deg)
            : 0;

        const e = -Math.expm1(-u/a);

        return {
            z:k*(u-a*e),
            slope:k*e
        };
    }


    // Campo magnetico por unidad de corriente.

    function unit(x,z,g,j) {

        const key = [x,z,g,j].join('|');

        if(cache.has(key)) {
            return cache.get(key);
        }

        const R = s.radius/100;
        const L = s.length/100;

        const c = (j===0?-1:1)*
            (L+g/100)/2;

        const N = j===0?s.n1:s.n2;

        let b;

        // Excluir puntos demasiado proximos
        // al devanado filamentario.

        if(
            Math.abs(Math.abs(x/100)-R)<.001 &&
            Math.abs(z/100-c)<L/2+.001
        ) {

            b = [NaN,NaN,NaN];

        } else if(Math.abs(z)<1e-9) {

            // Interpolacion de 0.5 cm,
            // igual que el simulador original.

            const a = Math.floor(x*2)/2;

            const f = (x-a)*2;

            const p = coilFieldAtX(
                a/100,R,L,c,N,0
            );

            const q = f===0
                ? p
                : coilFieldAtX(
                    (a+.5)/100,R,L,c,N,0
                );

            b = p.map(
                (v,k)=>v*(1-f)+q[k]*f
            );

        } else {

            b = coilFieldAtX(
                x/100,R,L,c,N,z/100
            );

        }

        cache.set(key,b);

        return b;
    }


    // ========================================================
    // MODELO MAGNETOMECANICO
    // ========================================================

    function model(
        x,
        branch,
        i1=s.i1,
        i2=s.i2,
        g=s.gap,
        E=s.E
    ) {

        const {z,slope} = route(x,branch);

        const a = i1===0
            ? [0,0,0]
            : unit(x,z,g,0);

        const b = i2===0
            ? [0,0,0]
            : unit(x,z,g,1);

        const B = a.map(
            (v,j)=>i1*v+i2*b[j]
        );

        const Bmag = mag(B);

        const norm = Math.hypot(1,slope);

        // Torque de flexion:
        // T = -tau_y

        const T = s.m*
            (B[2]-slope*B[0])/norm;

        const EI = E*1e6*s.IG;

        return {

            B:Bmag*1000,

            T:T*1e9,

            max:Math.abs(s.m)*Bmag*1e9,

            delta:
                T*s.Lf**2/(2*EI)*1e6,

            phi:
                T*s.Lf/EI*deg

        };
    }


    // ========================================================
    // PARAMETROS DE COMPARACION
    // ========================================================

    const branchName =
        `Rama ${s.sign>0?'+Z':'−Z'} (${s.angle}°)`;

    const actual = model(s.x,s.branch);

    const equal =
        s.i1===s.i2 &&
        s.i1>=0 &&
        s.i1<=5;

    const series = (
        label,
        color,
        dash,
        xs,
        fn
    ) => ({

        label,
        color,
        dash,

        points:xs.map(
            x=>[x,fn(x)]
        )

    });


    const compare = (xs,fn) => [

        series(
            'Recto',
            PURPLE,
            true,
            xs,
            x=>fn(x,false)
        ),

        series(
            branchName,
            GREEN,
            false,
            xs,
            x=>fn(x,true)
        )

    ];


    const marker = (x,y) =>
        finite(x)&&finite(y)
            ? [x,y]
            : null;


    const meta =
        `N=${s.n1}/${s.n2}`+
        ` · I=${fmt(s.i1)}/${fmt(s.i2)} A`+
        ` · g=${fmt(s.gap)} cm`+
        ` · R=${fmt(s.radius)} cm`+
        ` · L=${fmt(s.length)} cm`+
        ` · E=${fmt(s.E)} MPa`+
        ` · Lf=${fmt(s.Lf*100)} cm`+
        ` · m=${fmt(s.m*1e6)} µA·m²`+
        ` · X=${fmt(s.x)} cm`;


    const make = (
        id,
        title,
        xLabel,
        yLabel,
        lines,
        point,
        note,
        xTicks,
        log=false
    ) => ({

        id,
        title,
        xLabel,
        yLabel,
        lines,
        point,
        note,
        xTicks,
        log,
        meta

    });


    const currents = seq(0,5,51);

    const positions = seq(-20,25,91);

    const gaps = seq(2,30,57);


    const currentPlot = k =>
        compare(
            currents,
            (i,b)=>model(s.x,b,i,i)[k]
        );


    const currentMarker = k =>
        equal
            ? marker(s.i1,actual[k])
            : null;


    const young = seq(
        Math.log10(.05),
        2,
        91
    ).map(x=>10**x);


    const ts = seq(0,4,161);


    // Modelo de bombeo sinusoidal.

    const Q = t =>
        s.Q0*(
            1+s.amplitude*
            Math.sin(
                2*Math.PI*s.bpm*t/60
            )
        );


    const flowLines = [

        series(
            'Caudal principal',
            GREEN,
            false,
            ts,
            Q
        )

    ];


    if(s.branch) {

        flowLines.push(

            series(
                'Caudal por rama',
                PURPLE,
                true,
                ts,
                t=>Q(t)/2
            )

        );

    }


    // ========================================================
    // 2. DEFINICION DE LAS NUEVE GRAFICAS
    // ========================================================

    return [

        // 01 - Deflexion angular estatica

        make(

            '01_deflexion_estatica',

            'Deflexión angular estática',

            'Corriente común I (A)',

            'Ángulo de flexión (°)',

            currentPlot('phi'),

            currentMarker('phi'),

            'I1 = I2 = I; geometría y corriente distal constantes.',

            [0,1,2,3,4,5]

        ),


        // 02 - Respuesta temporal ilustrativa

        make(

            '02_respuesta_temporal',

            'Respuesta temporal ilustrativa',

            'Tiempo desde el escalón (s)',

            'Ángulo de flexión (°)',

            [

                series(

                    'Equilibrio estático',

                    PURPLE,

                    true,

                    ts,

                    ()=>actual.phi

                ),

                series(

                    'Suavizado visual',

                    GREEN,

                    false,

                    ts,

                    t=>actual.phi*
                        (-Math.expm1(-t/.18))

                )

            ],

            null,

            'Relajación gráfica de 0.18 s; NO es dinámica mecánica validada.',

            [0,1,2,3,4]

        ),


        // 03 - Campo magnetico

        make(

            '03_campo_magnetico',

            'Campo magnético local',

            'Corriente común I (A)',

            'Campo |B| (mT)',

            currentPlot('B'),

            currentMarker('B'),

            'Biot–Savart en la posición longitudinal seleccionada.',

            [0,1,2,3,4,5]

        ),


        // 04 - Torque magnetico maximo

        make(

            '04_torque_maximo',

            'Torque magnético máximo',

            'Corriente común I (A)',

            'Torque máximo (nN·m)',

            currentPlot('max'),

            currentMarker('max'),

            'Límite |m||B|; corresponde a orientación perpendicular.',

            [0,1,2,3,4,5]

        ),


        // 05 - Separacion entre bobinas

        make(

            '05_separacion',

            'Influencia de la separación',

            'Separación libre g (cm)',

            'Campo |B| (mT)',

            compare(
                gaps,
                (g,b)=>model(
                    s.x,b,s.i1,s.i2,g
                ).B
            ),

            marker(s.gap,actual.B),

            'Corrientes y posición constantes; se modifica la separación.',

            [2,5,10,15,20,25,30]

        ),


        // 06 - Modulo de Young

        make(

            '06_rigidez',

            'Influencia del módulo de Young',

            'Módulo de Young E (MPa, log)',

            'Deflexión (µm)',

            compare(
                young,
                (E,b)=>model(
                    s.x,
                    b,
                    s.i1,
                    s.i2,
                    s.gap,
                    E
                ).delta
            ),

            marker(s.E,actual.delta),

            'Euler–Bernoulli: deflexión proporcional a 1/E.',

            [.05,.1,.5,1,5,10,50,100],

            true

        ),


        // 07 - Torque espacial

        make(

            '07_torque_espacial',

            'Torque recto y bifurcado',

            'Posición desde la unión X (cm)',

            'Torque de flexión (nN·m)',

            compare(
                positions,
                (x,b)=>model(x,b).T
            ),

            marker(s.x,actual.T),

            'El signo indica el sentido de la flexión; unión en X = 0.',

            [-20,-10,0,10,20,25]

        ),


        // 08 - Deflexion espacial

        make(

            '08_deflexion_espacial',

            'Deflexión a lo largo del vaso',

            'Posición desde la unión X (cm)',

            'Deflexión (µm)',

            compare(
                positions,
                (x,b)=>model(x,b).delta
            ),

            marker(s.x,actual.delta),

            'Desplazamiento físico calculado, sin ampliación visual.',

            [-20,-10,0,10,20,25]

        ),


        // 09 - Bombeo pulsatil

        make(

            '09_bombeo',

            'Bombeo pulsátil',

            'Tiempo (s)',

            'Caudal (L/min)',

            flowLines,

            null,

            'Flujo sinusoidal; reparto ideal Q/2 en ramas de igual sección.',

            [0,1,2,3,4]

        )

    ];

}


// ============================================================
// 3. FORMATO NUMERICO
// ============================================================

function fmt(v) {

    if(Math.abs(v)<1e-12) {
        return '0';
    }

    if(
        Math.abs(v)<.001 ||
        Math.abs(v)>=100000
    ) {
        return v.toExponential(1);
    }

    return Number(
        v.toPrecision(4)
    ).toString();

}


// ============================================================
// 4. ESCALA VERTICAL AUTOMATICA
// ============================================================

function yBounds(values) {

    let lo = Math.min(0,...values);

    let hi = Math.max(0,...values);

    if(lo===hi) {

        lo=0;
        hi=1;

    }

    const raw = (hi-lo)/5;

    const base =
        10**Math.floor(Math.log10(raw));

    const step = (

        [1,2,2.5,5,10]
            .find(v=>v>=raw/base)||10

    )*base;

    lo = Math.floor(lo/step)*step;

    hi = Math.ceil(hi/step)*step;

    return {
        lo,
        hi,
        step
    };

}


// ============================================================
// 5. RENDERIZADO DE GRAFICAS CIENTIFICAS
// ============================================================

function drawChart(canvas,c) {

    canvas.width = W;

    canvas.height = H;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';

    ctx.fillRect(0,0,W,H);

    const L = 108;
    const R = W-36;
    const T = 88;
    const B = H-155;

    const transform = x =>
        c.log?Math.log10(x):x;

    const x0 = transform(c.xTicks[0]);

    const x1 = transform(
        c.xTicks.at(-1)
    );

    const X = x =>
        L+(R-L)*
        (transform(x)-x0)/(x1-x0);


    const vals = c.lines.flatMap(

        l=>l.points.map(p=>p[1])

    ).filter(finite);


    if(c.point&&finite(c.point[1])) {

        vals.push(c.point[1]);

    }

    const {lo,hi,step} = yBounds(vals);

    const Y = y =>
        B-(B-T)*(y-lo)/(hi-lo);


    // Titulo.

    ctx.font = 'bold 27px Arial';

    ctx.fillStyle = '#173d36';

    ctx.textAlign = 'center';

    ctx.fillText(c.title,W/2,37);


    // Parametros fisicos.

    ctx.font = '16px Arial';

    ctx.fillStyle = '#607078';

    ctx.fillText(
        c.meta,
        W/2,
        65,
        W-40
    );


    // Cuadricula.

    ctx.font = '20px Arial';

    ctx.strokeStyle = '#e0e5e9';

    ctx.lineWidth = 1;

    for(
        let j=0;
        j<=Math.round((hi-lo)/step);
        j++
    ) {

        const v = lo+j*step;

        const y = Y(v);

        ctx.beginPath();

        ctx.moveTo(L,y);

        ctx.lineTo(R,y);

        ctx.stroke();

        ctx.fillStyle = '#526273';

        ctx.textAlign = 'right';

        ctx.fillText(
            fmt(v),
            L-12,
            y+6
        );

    }


    for(const x of c.xTicks) {

        const px = X(x);

        ctx.beginPath();

        ctx.moveTo(px,T);

        ctx.lineTo(px,B);

        ctx.stroke();

        ctx.fillStyle = '#526273';

        ctx.textAlign = 'center';

        ctx.fillText(
            fmt(x),
            px,
            B+29
        );

    }


    // Ejes.

    ctx.strokeStyle = '#9aa8b0';

    ctx.strokeRect(
        L,T,R-L,B-T
    );

    ctx.fillStyle = '#435463';

    ctx.font = '21px Arial';

    ctx.textAlign = 'center';

    ctx.fillText(
        c.xLabel,
        (L+R)/2,
        B+65
    );

    ctx.save();

    ctx.translate(
        26,
        (T+B)/2
    );

    ctx.rotate(-Math.PI/2);

    ctx.fillText(
        c.yLabel,
        0,
        0
    );

    ctx.restore();


    // Limitar las curvas a la region del grafico.

    ctx.save();

    ctx.beginPath();

    ctx.rect(L,T,R-L,B-T);

    ctx.clip();


    // Curvas numericas.

    for(const line of c.lines) {

        ctx.strokeStyle = line.color;

        ctx.lineWidth = 4;

        ctx.setLineDash(
            line.dash?[12,9]:[]
        );

        ctx.beginPath();

        let started = false;

        for(const [x,y] of line.points) {

            if(!finite(y)||!finite(x)) {

                started=false;

                continue;

            }

            if(started) {

                ctx.lineTo(X(x),Y(y));

            } else {

                ctx.moveTo(X(x),Y(y));

                started=true;

            }

        }

        ctx.stroke();

    }

    ctx.setLineDash([]);


    // Punto correspondiente al estado actual.

    if(c.point) {

        ctx.fillStyle = GOLD;

        ctx.strokeStyle = '#93671c';

        ctx.lineWidth = 2;

        ctx.beginPath();

        ctx.arc(

            X(c.point[0]),

            Y(c.point[1]),

            8,

            0,

            2*Math.PI

        );

        ctx.fill();

        ctx.stroke();

    }

    ctx.restore();


    // Leyenda.

    const items = c.lines.map(l=>({

        label:l.label,

        color:l.color,

        dash:l.dash

    }));


    if(c.point) {

        items.push({

            label:'Estado capturado',

            color:GOLD,

            point:true

        });

    }


    ctx.font = '19px Arial';

    const widths = items.map(

        l=>ctx.measureText(l.label).width+65

    );

    let x = (

        W-widths.reduce((a,b)=>a+b,0)

    )/2;


    for(let j=0;j<items.length;j++) {

        const l = items[j];

        ctx.strokeStyle = l.color;

        ctx.fillStyle = l.color;

        ctx.lineWidth = 4;

        if(l.point) {

            ctx.beginPath();

            ctx.arc(
                x+17,
                H-61,
                7,
                0,
                2*Math.PI
            );

            ctx.fill();

        } else {

            ctx.setLineDash(
                l.dash?[8,5]:[]
            );

            ctx.beginPath();

            ctx.moveTo(x,H-61);

            ctx.lineTo(x+34,H-61);

            ctx.stroke();

            ctx.setLineDash([]);

        }

        ctx.fillStyle = '#435463';

        ctx.textAlign = 'left';

        ctx.fillText(
            l.label,
            x+43,
            H-55
        );

        x += widths[j];

    }


    // Descripcion cientifica.

    ctx.textAlign = 'center';

    ctx.font = '17px Arial';

    ctx.fillStyle = '#607078';

    ctx.fillText(
        c.note,
        W/2,
        H-20,
        W-40
    );

}


// ============================================================
// 6. EXPORTACION DE IMAGENES PNG
// ============================================================

function download(canvas,name) {

    canvas.toBlob(blob=>{

        if(!blob) return;

        const url =
            URL.createObjectURL(blob);

        const a =
            document.createElement('a');

        a.href = url;

        a.download = name;

        document.body.append(a);

        a.click();

        a.remove();

        setTimeout(

            ()=>URL.revokeObjectURL(url),

            3000

        );

    },'image/png');

}


// ============================================================
// 7. INSTALACION DE LA PESTANA DE RESULTADOS
// ============================================================

export function installScientificResults({

    snapshot,

    coilFieldAtX

}) {

    if(document.getElementById(
        'scientificResults'
    )) return;


    const layout =
        document.querySelector('.layout');

    const header =
        document.querySelector('header');


    if(!layout||!header) {

        throw new Error(
            'No se encontró la estructura del simulador.'
        );

    }


    // ========================================================
    // 8. ESTILOS DE LA INTERFAZ
    // ========================================================

    const css =
        document.createElement('style');

    css.textContent = `

        .science-tabs {
            display:flex;
            gap:10px;
            padding:14px 24px;
            border-bottom:1px solid #294053;
        }

        .science-tabs button {
            width:auto;
            margin:0;
            padding:11px 22px;
            font-weight:bold;
        }

        .science-tabs button[aria-selected="true"] {
            background:#207c70;
            border-color:#72d8c2;
            color:white;
        }

        #scientificResults {
            background:#f3f5f8;
            color:#173d36;
            color-scheme:light;
            padding:28px;
            font-family:Arial,sans-serif;
            min-height:75vh;
        }

        #scientificResults[hidden],
        .layout[hidden] {
            display:none!important;
        }

        .science-head {
            display:flex;
            align-items:center;
            justify-content:space-between;
            gap:15px;
            flex-wrap:wrap;
            margin-bottom:18px;
        }

        .science-head h2 {
            font-size:25px;
            margin:0 0 8px;
            color:#173d36;
        }

        .science-head p,
        .science-info {
            color:#596978;
            font-size:14px;
            line-height:1.6;
            margin:0;
        }

        #scientificResults button {
            background:white;
            color:#435463;
            border:1px solid #dce4e9;
            border-radius:9px;
            width:auto;
            margin:0;
            padding:10px 14px;
            font-weight:600;
            cursor:pointer;
        }

        #scientificResults button:hover {
            background:#e7f4f0;
        }

        .science-actions {
            display:flex;
            gap:8px;
            flex-wrap:wrap;
        }

        .science-info {
            background:white;
            padding:13px 16px;
            border:1px solid #e0e6e9;
            border-radius:12px;
            margin-bottom:20px;
        }

        .science-grid {
            display:grid;
            grid-template-columns:
                repeat(2,minmax(0,1fr));
            gap:20px;
        }

        .science-card {
            background:#ffffff;
            border:1px solid #e0e6e9;
            border-radius:18px;
            padding:16px;
            box-shadow:0 3px 12px #18342a09;
            min-width:0;
        }

        .science-card-head {
            display:flex;
            align-items:center;
            justify-content:space-between;
            gap:12px;
            font-size:15px;
            font-weight:700;
        }

        .science-number {
            display:inline-block;
            background:#efe9f7;
            color:#745595;
            padding:8px;
            border-radius:8px;
            margin-right:9px;
            font-size:12px;
        }

        .science-card canvas {
            width:100%;
            height:auto;
            display:block;
            margin-top:14px;
        }

        .science-card p {
            border-top:1px solid #e7ebee;
            color:#596978;
            font-size:12px;
            line-height:1.5;
            padding-top:10px;
            margin-bottom:0;
        }

        @media(max-width:900px) {

            .science-grid {
                grid-template-columns:1fr;
            }

            #scientificResults {
                padding:15px;
            }

        }

    `;

    document.head.append(css);


    // ========================================================
    // 9. BARRA DE NAVEGACION
    // ========================================================

    const nav =
        document.createElement('nav');

    nav.className = 'science-tabs';

    nav.setAttribute(
        'aria-label',
        'Vistas del laboratorio'
    );

    nav.innerHTML = `

        <button
            id="scienceSimulation"
            aria-selected="true"
        >
            Simulación 3D
        </button>

        <button
            id="scienceResultsTab"
            aria-selected="false"
        >
            Resultados científicos
        </button>

    `;

    header.after(nav);


    // ========================================================
    // 10. PANEL DE RESULTADOS
    // ========================================================

    const page =
        document.createElement('section');

    page.id = 'scientificResults';

    page.hidden = true;

    page.innerHTML = `

        <div class="science-head">

            <div>

                <h2>
                    Resultados científicos
                </h2>

                <p>
                    Comparación recta y bifurcada ·
                    predicciones computacionales
                </p>

            </div>

            <div class="science-actions">

                <button id="scienceRefresh">
                    Actualizar gráficas
                </button>

                <button id="scienceExport">
                    Exportar todas las gráficas (PNG)
                </button>

            </div>

        </div>

        <div
            class="science-info"
            id="scienceInfo"
        ></div>

        <div
            class="science-grid"
            id="scienceGrid"
        ></div>

        <p
            class="science-info"
            style="margin-top:20px"
        >

            Modelo de campo filamentario
            y elasticidad lineal.

            Las zonas próximas al devanado
            se excluyen.

            No se modelan pérdidas medidas,
            contacto vascular ni dinámica
            fluido-estructura.

            La respuesta temporal es únicamente
            una ilustración del suavizado visual.

        </p>

    `;

    layout.after(page);


    const $ = id =>
        document.getElementById(id);

    let canvases = [];


    // ========================================================
    // 11. ACTUALIZACION DE RESULTADOS
    // ========================================================

    function refresh() {

        const s = snapshot();

        const charts =
            buildScientificCharts(
                s,
                coilFieldAtX
            );

        const equal =
            s.i1===s.i2 &&
            s.i1>=0 &&
            s.i1<=5;

        $('scienceInfo').textContent =

            `Estado capturado: `+

            `${s.branch?'bifurcado':'recto'}`+

            ` · N1=${s.n1}, N2=${s.n2}`+

            ` · I1=${fmt(s.i1)} A`+

            `, I2=${fmt(s.i2)} A`+

            ` · E=${fmt(s.E)} MPa`+

            ` · g=${fmt(s.gap)} cm`+

            ` · X=${fmt(s.x)} cm`+

            ` · rama comparada `+

            `${s.sign>0?'+Z':'−Z'}`+

            `, ${s.angle}°. `+

            `Barridos de corriente con I1=I2 `+

            `y campo activado virtualmente. `+

            (

                equal

                    ? ''

                    : 'Sin marcador de estado en esos barridos porque las corrientes no son iguales dentro de 0–5 A. '

            )+

            `El momento distal se mantiene `+

            `en su valor capturado. `+

            `Actualiza para capturar nuevos parámetros.`;


        $('scienceGrid').replaceChildren();

        canvases = [];


        charts.forEach((chart,i)=>{

            const card =
                document.createElement('article');

            card.className =
                'science-card';

            card.innerHTML = `

                <div class="science-card-head">

                    <span>

                        <span class="science-number">

                            ${String(i+1).padStart(2,'0')}

                        </span>

                        ${chart.title}

                    </span>

                    <button type="button">
                        ↓ PNG
                    </button>

                </div>

                <canvas></canvas>

                <p>
                    ${chart.note}
                </p>

            `;

            $('scienceGrid').append(card);

            const canvas =
                card.querySelector('canvas');

            drawChart(canvas,chart);

            canvases.push({

                canvas,

                name:chart.id

            });

            card.querySelector('button').onclick =

                ()=>download(
                    canvas,
                    chart.id+'.png'
                );

        });

    }


    // ========================================================
    // 12. CAMBIO ENTRE PESTANAS
    // ========================================================

    function show(results) {

        layout.hidden = results;

        page.hidden = !results;

        $('scienceSimulation').setAttribute(

            'aria-selected',

            String(!results)

        );

        $('scienceResultsTab').setAttribute(

            'aria-selected',

            String(results)

        );

        if(results) {

            refresh();

        }

        window.scrollTo(0,0);

    }


    $('scienceSimulation').onclick =
        ()=>show(false);

    $('scienceResultsTab').onclick =
        ()=>show(true);

    $('scienceRefresh').onclick =
        refresh;


    // ========================================================
    // 13. EXPORTACION CONJUNTA
    // ========================================================

    $('scienceExport').onclick = ()=>{

        if(!canvases.length) return;

        const gap = 25;

        const top = 82;

        const cols = 2;

        const rows =
            Math.ceil(canvases.length/cols);

        const all =
            document.createElement('canvas');

        all.width =
            cols*W+(cols+1)*gap;

        all.height =
            top+rows*H+(rows+1)*gap;


        const ctx =
            all.getContext('2d');

        ctx.fillStyle = '#f3f5f8';

        ctx.fillRect(
            0,0,
            all.width,
            all.height
        );

        ctx.fillStyle = '#173d36';

        ctx.font = 'bold 32px Arial';

        ctx.fillText(

            'Magnetic Vascular Phantom · Resultados computacionales',

            gap,

            49

        );


        canvases.forEach(({canvas},i)=>{

            ctx.drawImage(

                canvas,

                gap+(i%cols)*(W+gap),

                top+gap+
                Math.floor(i/cols)*(H+gap)

            );

        });


        download(

            all,

            'resultados_cientificos_phantom.png'

        );

    };

}


// ============================================================
// FIN DEL MODULO DE RESULTADOS CIENTIFICOS
// ============================================================
