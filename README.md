# Vascular_phantom

<div align="center">

# PHANTOM VASCULAR MAGNETICO

### Simulación tridimensional de catéteres endovasculares mediante actuación magnética

**UNIVERSIDAD NACIONAL MAYOR DE SAN MARCOS**

*Decana de América*

**Facultad de Ciencias Físicas**

**Escuela Profesional de Física**

---

### PROYECTO FINAL

| Información académica | Detalle |
|:---|:---|
| **Estudiante** | María Alessandra Zevallos Rocano |
| **Curso** | Electricidad y Magnetismo |
| **Código** | 23130099 |
| **Semestre académico** | 2026-II |

**Lima, Perú — 2026**

---

![Physics](https://img.shields.io/badge/Physics-Electromagnetism-24577A)
![Python](https://img.shields.io/badge/Python-Scientific_Computing-3776AB)
![JavaScript](https://img.shields.io/badge/JavaScript-Numerical_Modeling-F7DF1E)
![Three.js](https://img.shields.io/badge/Three.js-3D_Visualization-333333)
![WebGL](https://img.shields.io/badge/WebGL-3D_Rendering-990000)

*Electromagnetismo clásico · Acoplamiento magnetomecánico · Física computacional · Visualización científica 3D*

</div>

## Resumen

El presente proyecto propone el desarrollo de un modelo computacional tridimensional e interactivo de un phantom vascular para el estudio de catéteres endovasculares controlados mediante actuación magnética.

El sistema físico está constituido por un circuito hidráulico que emplea agua como fluido de trabajo, bobinas electromagnéticas externas y una microbobina controlada eléctricamente, ubicada en el extremo distal de un catéter flexible.

La interacción entre el momento dipolar magnético de la microbobina y el campo magnético externo genera un torque capaz de modificar la orientación y producir la deformación mecánica de la punta del catéter.

El modelo computacional integra los fundamentos del electromagnetismo clásico, la mecánica de fluidos, la teoría elástica de vigas, los métodos de integración numérica y la visualización científica tridimensional.

El objetivo principal consiste en investigar la relación entre la distribución espacial del campo magnético, la corriente eléctrica aplicada y la respuesta mecánica del catéter bajo condiciones experimentales controladas. Asimismo, se busca establecer una relación cuantitativa entre las predicciones teóricas, las simulaciones computacionales y las observaciones experimentales.

**Palabras clave:** Actuación magnética, phantom vascular, bobinas de Helmholtz, torque magnético, ley de Biot–Savart, física computacional, catéter endovascular, acoplamiento magnetomecánico.

---

## Tabla de contenidos

- [1. Introducción](#1-introducción)
- [2. Objetivos](#2-objetivos)
- [3. Descripción del sistema experimental](#3-descripción-del-sistema-experimental)
- [4. Parámetros físicos y geométricos](#4-parámetros-físicos-y-geométricos)
- [5. Fundamento electromagnético](#5-fundamento-electromagnético)
- [6. Ley de Biot–Savart](#6-ley-de-biotsavart)
- [7. Campo magnético de las bobinas de Helmholtz](#7-campo-magnético-de-las-bobinas-de-helmholtz)
- [8. Campo magnético de un solenoide finito](#8-campo-magnético-de-un-solenoide-finito)
- [9. Momento dipolar magnético de la microbobina](#9-momento-dipolar-magnético-de-la-microbobina)
- [10. Torque magnético](#10-torque-magnético)
- [11. Diferencia entre torque y fuerza magnética](#11-diferencia-entre-torque-y-fuerza-magnética)
- [12. Superposición y orientación de campos magnéticos](#12-superposición-y-orientación-de-campos-magnéticos)
- [13. Modelo mecánico del catéter](#13-modelo-mecánico-del-catéter)
- [14. Dinámica del fluido](#14-dinámica-del-fluido)
- [15. Modelo dinámico acoplado](#15-modelo-dinámico-acoplado)
- [16. Análisis eléctrico y térmico](#16-análisis-eléctrico-y-térmico)
- [17. Metodología computacional](#17-metodología-computacional)
- [18. Descripción de los módulos de código](#18-descripción-de-los-módulos-de-código)
- [19. Ejemplo del núcleo físico en JavaScript](#19-ejemplo-del-núcleo-físico-en-javascript)
- [20. Visualización tridimensional interactiva](#20-visualización-tridimensional-interactiva)
- [21. Simulaciones científicas en Python](#21-simulaciones-científicas-en-python)
- [22. Validación experimental](#22-validación-experimental)
- [23. Instalación y ejecución](#23-instalación-y-ejecución)
- [24. Limitaciones del modelo](#24-limitaciones-del-modelo)
- [25. Referencias bibliográficas](#25-referencias-bibliográficas)
- [26. Institución](#26-institución)

---

## 1. Introducción

El control magnético de dispositivos endovasculares constituye un campo de investigación interdisciplinario que integra electromagnetismo, mecánica de materiales, dinámica de fluidos e ingeniería biomédica.

A diferencia de los mecanismos convencionales de navegación, la actuación magnética permite generar momentos de fuerza sobre dispositivos de dimensiones reducidas mediante campos magnéticos externos.

En este proyecto se desarrolla un phantom vascular experimental y computacional destinado al estudio de estos fenómenos.

El phantom reproduce de manera simplificada un conducto vascular mediante una manguera transparente en cuyo interior circula agua impulsada por una bomba eléctrica.

Dentro del conducto se introduce un catéter flexible que contiene una microbobina de cobre en su extremo distal.

La microbobina genera un momento dipolar magnético al circular una corriente eléctrica por sus espiras.

La interacción con el campo producido por los electroimanes externos origina un torque magnético que modifica la orientación de la punta del catéter.

El proyecto busca establecer una conexión cuantitativa entre la teoría electromagnética, la simulación computacional y las observaciones experimentales.

El fundamento físico del sistema puede resumirse mediante las siguientes relaciones:

```math
I_{\mathrm{ext}}\longrightarrow\mathbf{B}
```

```math
I_c\longrightarrow\mathbf{m}
```

```math
\boldsymbol{\tau}=\mathbf{m}\times\mathbf{B}
```

```math
\boldsymbol{\tau}\longrightarrow\text{Deformación mecánica}
```

La generación del campo magnético externo y del momento dipolar de la microbobina permite establecer un mecanismo de acoplamiento entre las variables eléctricas y la respuesta mecánica del catéter.

---

## 2. Objetivos

### 2.1. Objetivo general

Desarrollar un modelo experimental y computacional tridimensional de un phantom vascular que permita estudiar la actuación magnetomecánica de un catéter flexible mediante campos magnéticos externos controlados.

### 2.2. Objetivos específicos

- Calcular la distribución espacial del campo magnético generado por bobinas de Helmholtz.
- Estudiar el campo producido por un solenoide de longitud finita y aproximadamente 2000 espiras.
- Determinar la dependencia del campo magnético respecto a la corriente, el número de espiras y la geometría de los electroimanes.
- Calcular el momento dipolar magnético de una microbobina.
- Evaluar el torque producido por la interacción entre el momento magnético y el campo externo.
- Modelar la deformación elástica de la punta del catéter.
- Representar tridimensionalmente el movimiento del dispositivo dentro del conducto vascular.
- Estudiar la influencia del flujo hidráulico sobre el comportamiento mecánico del catéter.
- Evaluar el calentamiento de los bobinados por efecto Joule.
- Desarrollar una interfaz interactiva para modificar los parámetros físicos.
- Comparar las predicciones computacionales con mediciones experimentales.

---

## 3. Descripción del sistema experimental

El sistema se encuentra dividido en cuatro subsistemas:

| Subsistema | Función |
|---|---|
| Electromagnético | Generación y control del campo externo |
| Magnetomecánico | Orientación y deformación del catéter |
| Hidráulico | Circulación del fluido dentro del phantom |
| Computacional | Simulación, análisis y visualización 3D |

### 3.1. Circuito hidráulico

El circuito hidráulico consiste en un sistema de recirculación de agua compuesto por:

- Reservorio plástico.
- Bomba eléctrica de corriente continua.
- Manguera transparente.
- Abrazaderas de fijación.
- Conducto de retorno.
- Catéter flexible.

La configuración general es:

```mermaid
flowchart LR
    A[Reservorio] --> B[Bomba de 12 V]
    B --> C[Conducto vascular]
    C --> D[Manguera de retorno]
    D --> A
```

El agua constituye el fluido de referencia para las primeras simulaciones y pruebas experimentales.

Posteriormente podrán utilizarse mezclas de agua y glicerina para estudiar la influencia de la viscosidad sobre el movimiento del dispositivo.

### 3.2. Sistema electromagnético externo

Se consideran dos configuraciones de generación de campo magnético:

1. Un par de bobinas circulares en configuración de Helmholtz.
2. Un solenoide experimental de aproximadamente 2000 espiras.

Las bobinas externas de Helmholtz se alimentan mediante dos fuentes independientes de 12 V y 3 A nominales.

El solenoide puede caracterizarse mediante una fuente regulable de hasta 30 V y 5 A, previa determinación de su resistencia y condiciones térmicas.

Los valores nominales de las fuentes representan límites de alimentación y no necesariamente corrientes reales de operación.

### 3.3. Microbobina distal

El elemento activo del catéter consiste en una microbobina de cobre alimentada mediante dos conductores eléctricos finos y flexibles.

La corriente de la microbobina es independiente de la corriente de los electroimanes externos.

Esta configuración permite modificar el momento magnético del catéter sin alterar necesariamente el campo externo.

### 3.4. Acoplamiento entre los subsistemas

```mermaid
flowchart TD
    A[Fuentes de corriente continua] --> B[Electroimanes externos]
    A --> C[Microbobina distal]
    B --> D[Campo magnetico externo]
    C --> E[Momento dipolar magnetico]
    D --> F[Torque magnetico]
    E --> F
    F --> G[Deformacion del cateter]
    H[Bomba hidraulica] --> I[Flujo de agua]
    G --> J[Respuesta mecanica del dispositivo]
    I -. Acoplamiento futuro .-> J
    J --> K[Simulacion tridimensional]
```

---

## 4. Parámetros físicos y geométricos

### 4.1. Bobinas de Helmholtz

| Parámetro | Símbolo | Valor |
|---|---|---|
| Número de bobinas | — | 2 |
| Radio medio | R | 5 cm |
| Diámetro medio | D | 10 cm |
| Separación entre centros | s | 5 cm |
| Espiras iniciales por bobina | N | 50–60 |
| Espiras objetivo por bobina | N | 150 |
| Diámetro nominal del cobre | d | 0.6 mm |
| Voltaje máximo por fuente | V | 12 V |
| Corriente nominal máxima | I | 3 A |
| Núcleo del modelo | — | Aire |

### 4.2. Solenoide experimental

| Parámetro | Valor |
|---|---|
| Número aproximado de espiras | 2000 |
| Longitud provisional | 30 cm |
| Radio medio provisional | 7.5 cm |
| Resistencia eléctrica | Pendiente de medición |
| Voltaje máximo disponible | 30 V |
| Corriente máxima disponible | 5 A |

Las dimensiones y la resistencia del solenoide deberán actualizarse a partir de mediciones experimentales.

### 4.3. Microbobina y catéter

| Parámetro | Símbolo | Valor de referencia |
|---|---|---|
| Número de espiras | Nc | 15 |
| Radio medio | Rc | 0.5 mm |
| Longitud de la microbobina | Lc | 6 mm |
| Diámetro exterior del catéter | De | 1.9 mm |
| Diámetro interior del catéter | Di | 1.2 mm |
| Diámetro provisional del conductor | dc | 0.1 mm |
| Corriente central de referencia | Ic | 100 mA |
| Módulo de Young supuesto | E | 1 MPa |
| Longitud flexible inicial | Lf | 4 cm |

### 4.4. Propiedades hidráulicas

| Parámetro | Valor de referencia |
|---|---|
| Fluido | Agua |
| Temperatura | 20 °C |
| Densidad | 998 kg/m³ |
| Viscosidad dinámica | 0.001 Pa·s |
| Diámetro interior supuesto del conducto | 2 cm |
| Longitud experimental recta | 60 cm |
| Longitud total aproximada | 200 cm |
| Capacidad del reservorio | 3 L |
| Alimentación de la bomba | 12 V DC |

Los valores geométricos representan el diseño de referencia y deberán contrastarse con el montaje físico.

Todos los cálculos científicos serán realizados utilizando unidades del Sistema Internacional.

---

## 5. Fundamento electromagnético

### 5.1. Ecuaciones de Maxwell

La generación y distribución del campo electromagnético se encuentran gobernadas por las ecuaciones de Maxwell.

**Ley de Gauss para el campo eléctrico**

```math
\nabla\cdot\mathbf{E}=\frac{\rho_e}{\varepsilon_0}
```

Esta ecuación establece la relación entre la divergencia del campo eléctrico y la densidad volumétrica de carga eléctrica.

**Ley de Gauss para el magnetismo**

```math
\nabla\cdot\mathbf{B}=0
```

Esta expresión establece que el campo magnético no presenta fuentes o sumideros aislados en el electromagnetismo clásico.

**Ley de Faraday**

```math
\nabla\times\mathbf{E}=-\frac{\partial\mathbf{B}}{\partial t}
```

Describe la generación de campos eléctricos inducidos a partir de variaciones temporales del campo magnético.

**Ley de Ampère-Maxwell**

```math
\nabla\times\mathbf{B}=\mu_0\mathbf{J}+\mu_0\varepsilon_0\frac{\partial\mathbf{E}}{\partial t}
```

Esta ecuación describe la generación del campo magnético a partir de corrientes eléctricas y campos eléctricos variables en el tiempo, en el vacío o bajo la formulación microscópica con cargas y corrientes totales.

Donde:

- E: campo eléctrico.
- B: campo de inducción magnética.
- J: densidad de corriente eléctrica.
- ρe: densidad volumétrica de carga.
- μ0: permeabilidad magnética del vacío.
- ε0: permitividad eléctrica del vacío.

### 5.2. Aproximación magnetostática

Para las primeras etapas del proyecto se considera un régimen magnetostático en medios aproximadamente no magnéticos.

Una vez estabilizada la corriente continua, se aproxima:

```math
\frac{\partial\mathbf{B}}{\partial t}\approx0
```

```math
\frac{\partial\mathbf{E}}{\partial t}\approx0
```

Por consiguiente:

```math
\nabla\times\mathbf{B}=\mu_0\mathbf{J}
```

Junto con:

```math
\nabla\cdot\mathbf{B}=0
```

Estas expresiones permiten calcular el campo magnético producido por corrientes estacionarias.

La simulación considerará estados de equilibrio correspondientes a distintos valores de corriente eléctrica.

Los transitorios inductivos durante el encendido, apagado o inversión de corriente requieren un modelo electromagnético dependiente del tiempo.

---

## 6. Ley de Biot–Savart

La distribución del campo magnético producido por un conductor que transporta corriente se obtiene mediante la ley de Biot–Savart:

```math
\boxed{\mathbf{B}(\mathbf{r})=\frac{\mu_0I}{4\pi}\oint_C\frac{d\boldsymbol{\ell}'\times(\mathbf{r}-\mathbf{r}')}{|\mathbf{r}-\mathbf{r}'|^3}}
```

Esta expresión relaciona el campo magnético en una posición de observación con la geometría del conductor y la corriente que circula por él.

La permeabilidad magnética del vacío se aproxima por:

```math
\mu_0\approx4\pi\times10^{-7}\ \mathrm{T\,m/A}
```

### 6.1. Discretización numérica

Para calcular el campo en una geometría tridimensional, cada espira puede dividirse en segmentos diferenciales.

La integral se aproxima mediante una suma:

```math
\mathbf{B}(\mathbf{r})\approx\frac{\mu_0I}{4\pi}\sum_{j=1}^{M}\frac{\Delta\boldsymbol{\ell}_j\times(\mathbf{r}-\mathbf{r}_j)}{|\mathbf{r}-\mathbf{r}_j|^3}
```

Donde M representa el número de segmentos utilizados en la discretización de la trayectoria del conductor.

La precisión numérica depende del número de segmentos y de la distancia entre el conductor y el punto de observación.

El campo total se obtiene aplicando el principio de superposición:

```math
\mathbf{B}_{\mathrm{total}}=\sum_{k=1}^{N}\mathbf{B}_k
```

La simulación web inicial calcula componentes del campo sobre la trayectoria central del catéter.

La extensión futura evaluará el campo vectorial en una malla tridimensional de coordenadas cartesianas.

### 6.2. Parametrización de una espira circular

Para una espira circular de radio R situada en el plano XY:

```math
\mathbf{r}'(\varphi)=R\cos\varphi\,\hat{\mathbf{x}}+R\sin\varphi\,\hat{\mathbf{y}}
```

El elemento diferencial de longitud se obtiene derivando respecto al parámetro angular:

```math
d\boldsymbol{\ell}'=\frac{d\mathbf{r}'}{d\varphi}\,d\varphi
```

```math
d\boldsymbol{\ell}'=R(-\sin\varphi\,\hat{\mathbf{x}}+\cos\varphi\,\hat{\mathbf{y}})\,d\varphi
```

Con el intervalo de integración:

```math
0\leq\varphi\leq2\pi
```

Esta parametrización será utilizada para implementar la integración numérica de Biot–Savart.

### 6.3. Campo de una espira circular

El campo sobre el eje de simetría de una espira es:

```math
B_z(z)=\frac{\mu_0IR^2}{2(R^2+z^2)^{3/2}}
```

Para N espiras ideales coincidentes:

```math
B_z(z)=\frac{\mu_0NIR^2}{2(R^2+z^2)^{3/2}}
```

En el centro de la espira:

```math
\boxed{B_z(0)=\frac{\mu_0NI}{2R}}
```

Esta solución analítica permitirá comprobar la consistencia de los resultados numéricos.

---

## 7. Campo magnético de las bobinas de Helmholtz

Las bobinas de Helmholtz consisten en dos bobinas circulares coaxiales, de igual radio y número de espiras, separadas una distancia igual al radio.

Ambas transportan corriente en el mismo sentido respecto a su eje común.

Considerando sus centros en:

```math
z_1=-\frac{R}{2}
```

```math
z_2=+\frac{R}{2}
```

El campo magnético axial resultante se expresa como:

```math
B_z(z)=\frac{\mu_0NIR^2}{2}\left[\frac{1}{\left(R^2+(z-R/2)^2\right)^{3/2}}+\frac{1}{\left(R^2+(z+R/2)^2\right)^{3/2}}\right]
```

En el punto medio del sistema:

```math
B_z(0)=\frac{\mu_0NIR^2}{\left(R^2+R^2/4\right)^{3/2}}
```

Simplificando:

```math
B_z(0)=\frac{\mu_0NIR^2}{\left(\frac{5}{4}R^2\right)^{3/2}}
```

Finalmente:

```math
\boxed{B_0=\left(\frac{4}{5}\right)^{3/2}\frac{\mu_0NI}{R}}
```

Esta expresión constituye una referencia analítica para validar la integración numérica de Biot–Savart.

### 7.1. Uniformidad del campo

La configuración de Helmholtz permite reducir las variaciones espaciales del campo cerca del centro.

Por simetría:

```math
\left.\frac{\partial B_z}{\partial z}\right|_{z=0}=0
```

Para una separación entre bobinas igual a su radio:

```math
\left.\frac{\partial^2B_z}{\partial z^2}\right|_{z=0}=0
```

La expansión de Taylor alrededor del centro puede escribirse como:

```math
B_z(z)=B_z(0)+B_z'(0)z+\frac{B_z''(0)}{2!}z^2+\frac{B_z'''(0)}{3!}z^3+\cdots
```

Debido a la simetría y a la condición geométrica de Helmholtz, los primeros términos de variación axial no nulos aparecen a partir del cuarto orden:

```math
B_z(z)=B_0+\frac{B_z^{(4)}(0)}{4!}z^4+\mathcal{O}(z^6)
```

Esta propiedad resulta útil para estudiar el torque magnético en una región aproximadamente uniforme.

### 7.2. Campo magnético teórico

Para un radio medio de 5 cm:

| Corriente por bobina | 50 espiras | 60 espiras | 150 espiras |
|---:|---:|---:|---:|
| 0.5 A | 0.450 mT | 0.540 mT | 1.349 mT |
| 1.0 A | 0.899 mT | 1.079 mT | 2.698 mT |
| 1.5 A | 1.349 mT | 1.619 mT | 4.046 mT |
| 2.0 A | 1.798 mT | 2.158 mT | 5.395 mT |
| 2.5 A | 2.248 mT | 2.698 mT | 6.744 mT |
| 3.0 A | 2.698 mT | 3.237 mT | 8.093 mT |

Para la configuración final de 150 espiras por bobina:

```math
B_0=\left(\frac{4}{5}\right)^{3/2}\frac{(4\pi\times10^{-7})(150)(3)}{0.05}
```

```math
\boxed{B_0\approx8.093\ \mathrm{mT}}
```

Los resultados corresponden a un modelo ideal de bobinas delgadas con núcleo de aire.

Las corrientes indicadas son parámetros de simulación y no límites térmicos seguros previamente establecidos.

---

## 8. Campo magnético de un solenoide finito

El proyecto considera adicionalmente un solenoide experimental de aproximadamente 2000 espiras.

Para un solenoide de longitud L, radio R y N espiras, el campo magnético sobre su eje es:

```math
B_x(x)=\frac{\mu_0NI}{2L}\left[\frac{x+L/2}{\sqrt{R^2+(x+L/2)^2}}-\frac{x-L/2}{\sqrt{R^2+(x-L/2)^2}}\right]
```

En el centro del solenoide:

```math
\boxed{B_x(0)=\frac{\mu_0NI}{\sqrt{L^2+4R^2}}}
```

En el límite de un solenoide suficientemente largo:

```math
L\gg R
```

Se recupera la expresión convencional:

```math
B\approx\mu_0\frac{N}{L}I
```

Definiendo la densidad lineal de espiras:

```math
n=\frac{N}{L}
```

Se obtiene:

```math
\boxed{B\approx\mu_0nI}
```

Para una geometría provisional de 30 cm de longitud y 7.5 cm de radio medio:

| Corriente | Campo magnético central ideal |
|---:|---:|
| 0.5 A | 3.75 mT |
| 1.0 A | 7.49 mT |
| 2.0 A | 14.99 mT |
| 3.0 A | 22.48 mT |
| 4.0 A | 29.97 mT |
| 5.0 A | 37.47 mT |

La corriente realmente alcanzable depende de la resistencia eléctrica, el voltaje disponible y las condiciones térmicas del solenoide.

### 8.1. Comparación entre configuraciones

| Configuración | Campo teórico a 3 A |
|---|---:|
| Helmholtz de 50 espiras | 2.698 mT |
| Helmholtz de 60 espiras | 3.237 mT |
| Helmholtz de 150 espiras | 8.093 mT |
| Solenoide de 2000 espiras | 22.48 mT |

El valor calculado para el solenoide corresponde exclusivamente a las dimensiones provisionales indicadas.

Una mayor intensidad de campo no implica necesariamente un mayor torque, debido a que también debe considerarse la orientación relativa entre el campo y la microbobina.

---

## 9. Momento dipolar magnético de la microbobina

La microbobina situada en la punta del catéter constituye el elemento activo del sistema.

Cuando una corriente eléctrica circula por una espira, aparece un momento dipolar magnético perpendicular al plano de dicha espira.

Para una microbobina de Nc espiras:

```math
\boxed{\mathbf{m}=N_cI_cA_c\hat{\mathbf{n}}}
```

Donde:

- Nc: número de espiras de la microbobina.
- Ic: corriente eléctrica central.
- Ac: área transversal de cada espira.
- n: vector unitario normal a la espira.

Para una microbobina circular:

```math
A_c=\pi R_c^2
```

Por tanto:

```math
\mathbf{m}=N_cI_c\pi R_c^2\hat{\mathbf{n}}
```

Las dimensiones físicas del momento magnético son:

```math
[\mathbf{m}]=\mathrm{A\,m^2}
```

### 9.1. Cálculo para la microbobina experimental

Considerando:

```math
N_c=15
```

```math
I_c=0.1\ \mathrm{A}
```

```math
R_c=5\times10^{-4}\ \mathrm{m}
```

Se obtiene:

```math
m=15(0.1)\pi(5\times10^{-4})^2
```

```math
\boxed{m=1.1781\times10^{-6}\ \mathrm{A\,m^2}}
```

La orientación del momento magnético se determina mediante la regla de la mano derecha.

### 9.2. Inversión de polaridad

Al invertir la polaridad de la corriente:

```math
I_c\longrightarrow-I_c
```

El momento magnético también invierte su dirección:

```math
\mathbf{m}\longrightarrow-\mathbf{m}
```

Esta propiedad permite controlar el sentido del torque magnético.

Para una corriente nula:

```math
I_c=0\quad\Longrightarrow\quad\mathbf{m}=0
```

Por consiguiente, una microbobina de cobre desconectada no presenta el momento dipolar activo requerido por el modelo magnetostático.

Los fenómenos transitorios de inducción electromagnética no forman parte de esta primera aproximación.

---

## 10. Torque magnético

El torque magnético es el mecanismo físico principal de actuación del catéter.

Permite transformar la interacción electromagnética en una respuesta mecánica de orientación y flexión.

### 10.1. Fuerza magnética sobre un conductor

Un elemento diferencial de conductor que transporta corriente dentro de un campo magnético externo experimenta una fuerza dada por:

```math
\boxed{d\mathbf{F}=I_c\,d\boldsymbol{\ell}\times\mathbf{B}}
```

Esta expresión se obtiene a partir de la componente magnética de la fuerza de Lorentz:

```math
\mathbf{F}_B=q\mathbf{v}\times\mathbf{B}
```

La fuerza electromagnética completa sobre una carga puntual es:

```math
\mathbf{F}=q(\mathbf{E}+\mathbf{v}\times\mathbf{B})
```

Para una espira conductora, la distribución de fuerzas sobre distintas regiones del conductor puede producir un momento de fuerza respecto a su centro.

### 10.2. Momento de fuerza

El torque diferencial se define como:

```math
d\boldsymbol{\tau}=\mathbf{r}\times d\mathbf{F}
```

Sustituyendo la fuerza magnética:

```math
d\boldsymbol{\tau}=I_c\mathbf{r}\times(d\boldsymbol{\ell}\times\mathbf{B})
```

Integrando sobre una espira:

```math
\boldsymbol{\tau}=I_c\oint_C\mathbf{r}\times(d\boldsymbol{\ell}\times\mathbf{B})
```

Para un campo magnético aproximadamente uniforme sobre la microbobina, esta integral conduce a:

```math
\boxed{\boldsymbol{\tau}=\mathbf{m}\times\mathbf{B}}
```

El módulo del torque es:

```math
\boxed{\tau=mB\sin\theta}
```

Donde θ es el ángulo formado por el momento dipolar magnético y el campo externo.

La unidad del torque en el Sistema Internacional es:

```math
[\tau]=\mathrm{N\,m}
```

### 10.3. Dependencia angular del torque

| Ángulo entre m y B | Torque |
|---:|---|
| 0° | Nulo |
| 30° | 0.5 mB |
| 45° | 0.707 mB |
| 60° | 0.866 mB |
| 90° | Máximo |
| 120° | 0.866 mB |
| 150° | 0.5 mB |
| 180° | Nulo |

Cuando el momento magnético se encuentra perpendicular al campo externo, el torque inicial es máximo.

```math
\theta=\frac{\pi}{2}
```

```math
\boxed{\tau_{\max}=mB}
```

Cuando ambos vectores son paralelos:

```math
\theta=0\quad\Longrightarrow\quad\tau=0
```

Cuando son antiparalelos:

```math
\theta=\pi\quad\Longrightarrow\quad\tau=0
```

Sin embargo, la configuración antiparalela corresponde a un equilibrio magnético inestable para un dipolo libre de rotar.

### 10.4. Dirección vectorial del torque

Se define un sistema cartesiano de referencia:

- Eje X: dirección longitudinal del conducto vascular.
- Eje Y: dirección vertical.
- Eje Z: dirección transversal del campo de Helmholtz.

Inicialmente, la microbobina se orienta sobre X:

```math
\mathbf{m}=m_x\hat{\mathbf{x}}
```

El campo magnético externo se orienta sobre Z:

```math
\mathbf{B}=B_z\hat{\mathbf{z}}
```

Aplicando el producto vectorial:

```math
\boldsymbol{\tau}=m_xB_z(\hat{\mathbf{x}}\times\hat{\mathbf{z}})
```

Dado que:

```math
\hat{\mathbf{x}}\times\hat{\mathbf{z}}=-\hat{\mathbf{y}}
```

Se obtiene:

```math
\boxed{\boldsymbol{\tau}=-m_xB_z\hat{\mathbf{y}}}
```

Este torque produce una tendencia de rotación alrededor del eje Y y una deflexión hacia Z.

Si se invierte la corriente central, también se invierte el sentido del torque y de la flexión.

En forma cartesiana general:

```math
\begin{aligned}
\boldsymbol{\tau}={}&(m_yB_z-m_zB_y)\hat{\mathbf{x}}\\
&+(m_zB_x-m_xB_z)\hat{\mathbf{y}}\\
&+(m_xB_y-m_yB_x)\hat{\mathbf{z}}
\end{aligned}
```

Esta expresión será utilizada para implementar el cálculo vectorial tridimensional.

### 10.5. Energía potencial magnética

La energía potencial de un dipolo magnético dentro de un campo externo es:

```math
U_m=-\mathbf{m}\cdot\mathbf{B}
```

Equivalentemente:

```math
U_m=-mB\cos\theta
```

El torque generalizado asociado al ángulo puede obtenerse mediante:

```math
\tau_{\theta}=-\frac{\partial U_m}{\partial\theta}
```

Por tanto:

```math
\tau_{\theta}=-mB\sin\theta
```

El signo negativo expresa la tendencia del sistema a disminuir el ángulo entre el momento magnético y el campo externo.

La configuración de mínima energía corresponde a:

```math
\theta=0
```

```math
U_{\min}=-mB
```

La configuración de máxima energía corresponde a:

```math
\theta=\pi
```

```math
U_{\max}=+mB
```

Es decir, el momento magnético tiende a alinearse con el campo aplicado.

En el catéter, dicha tendencia se encuentra contrarrestada por la rigidez elástica del material.

### 10.6. Torque esperado en el experimento

Para una corriente central de 100 mA:

```math
m=1.1781\times10^{-6}\ \mathrm{A\,m^2}
```

Considerando las bobinas de Helmholtz de 150 espiras:

```math
B_0=8.093\times10^{-3}\ \mathrm{T}
```

Para una orientación perpendicular:

```math
\tau_{\max}=(1.1781\times10^{-6})(8.093\times10^{-3})
```

```math
\boxed{\tau_{\max}\approx9.53\times10^{-9}\ \mathrm{N\,m}}
```

| Espiras externas | Corriente externa | Campo | Torque máximo |
|---:|---:|---:|---:|
| 50 | 3 A | 2.698 mT | 3.18 nN·m |
| 60 | 3 A | 3.237 mT | 3.81 nN·m |
| 150 | 3 A | 8.093 mT | 9.53 nN·m |

Los valores anteriores representan torques máximos iniciales calculados para una orientación perpendicular.

### 10.7. Dependencia respecto a las corrientes

Sustituyendo el momento dipolar y el campo de Helmholtz en la expresión del torque:

```math
\tau=N_cI_c\pi R_c^2\left(\frac{4}{5}\right)^{3/2}\frac{\mu_0NI_{\mathrm{ext}}}{R}\sin\theta
```

Por tanto, para una geometría y orientación constantes:

```math
\boxed{\tau\propto I_cI_{\mathrm{ext}}}
```

Esto significa que el torque puede controlarse modificando la corriente de la microbobina, la corriente externa o ambas simultáneamente.

La relación es válida dentro de las hipótesis magnetostáticas y geométricas del modelo.

---

## 11. Diferencia entre torque y fuerza magnética

Es fundamental distinguir dos mecanismos físicos.

### 11.1. Torque magnético

Produce una tendencia de rotación u orientación:

```math
\boldsymbol{\tau}=\mathbf{m}\times\mathbf{B}
```

### 11.2. Fuerza magnética de gradiente

Para un dipolo localizado cuyo momento se mantiene fijo respecto a la posición:

```math
\boxed{\mathbf{F}_m=\nabla(\mathbf{m}\cdot\mathbf{B})}
```

En componentes cartesianas:

```math
F_i=\sum_{j=1}^{3}m_j\frac{\partial B_j}{\partial x_i}
```

Si además el momento dipolar se mantiene constante espacialmente y la región se encuentra libre de corrientes externas:

```math
\mathbf{F}_m=(\mathbf{m}\cdot\nabla)\mathbf{B}
```

### 11.3. Campo magnético uniforme

En un campo espacialmente uniforme:

```math
\nabla\mathbf{B}\approx0
```

Por consiguiente:

```math
\mathbf{F}_m\approx0
```

Sin embargo, el torque puede ser distinto de cero:

```math
\boldsymbol{\tau}=\mathbf{m}\times\mathbf{B}\neq0
```

Esto significa que un campo magnético uniforme puede producir torque sin generar una fuerza traslacional neta significativa.

La configuración de Helmholtz se utiliza principalmente para estudiar la orientación y flexión de la punta del catéter.

Para obtener una propulsión magnética longitudinal se requieren gradientes de campo adecuados.

La primera versión de la simulación representa el avance longitudinal mediante una velocidad impuesta, mientras que la flexión transversal se obtiene a partir del modelo magnetomecánico.

La propulsión magnética autónoma será objeto de una etapa posterior de investigación.

---

## 12. Superposición y orientación de campos magnéticos

Una posible extensión experimental consiste en combinar un campo axial producido por el solenoide con un campo transversal producido por las bobinas de Helmholtz.

Por el principio de superposición:

```math
\mathbf{B}_{\mathrm{total}}=\mathbf{B}_H+\mathbf{B}_S
```

Para componentes ortogonales:

```math
\mathbf{B}_{\mathrm{total}}=B_S\hat{\mathbf{x}}+B_H\hat{\mathbf{z}}
```

El módulo del campo magnético resultante es:

```math
\boxed{B_{\mathrm{total}}=\sqrt{B_S^2+B_H^2}}
```

La orientación respecto al eje longitudinal es:

```math
\alpha=\operatorname{atan2}(B_H,B_S)
```

La combinación de ambos campos permite plantear un control angular de la dirección magnética.

Si inicialmente el momento dipolar se encuentra orientado sobre el eje longitudinal:

```math
\mathbf{m}=m\hat{\mathbf{x}}
```

El torque magnético resultante será:

```math
\boldsymbol{\tau}=\mathbf{m}\times\mathbf{B}_{\mathrm{total}}
```

Desarrollando el producto vectorial:

```math
\boldsymbol{\tau}=m\hat{\mathbf{x}}\times(B_S\hat{\mathbf{x}}+B_H\hat{\mathbf{z}})
```

Por las propiedades del producto vectorial:

```math
\hat{\mathbf{x}}\times\hat{\mathbf{x}}=0
```

```math
\hat{\mathbf{x}}\times\hat{\mathbf{z}}=-\hat{\mathbf{y}}
```

Finalmente:

```math
\boxed{\boldsymbol{\tau}=-mB_H\hat{\mathbf{y}}}
```

La componente axial del campo magnético no contribuye al torque inicial, debido a que es paralela al momento dipolar de la microbobina.

Por el contrario, la componente transversal genera un torque que modifica la orientación del catéter.

Cuando el catéter se encuentra deformado, su momento magnético puede representarse como:

```math
\mathbf{m}=m\cos\phi\,\hat{\mathbf{x}}+m\sin\phi\,\hat{\mathbf{z}}
```

El torque resultante será:

```math
\boldsymbol{\tau}=m(B_S\sin\phi-B_H\cos\phi)\hat{\mathbf{y}}
```

Esta ecuación permite estudiar la influencia simultánea de los campos axial y transversal sobre el equilibrio angular.

La operación simultánea de ambos sistemas será implementada después de verificar su compatibilidad geométrica y experimental.

---

## 13. Modelo mecánico del catéter

La sección flexible del catéter se aproxima mediante la teoría de vigas de Euler–Bernoulli.

### 13.1. Módulo de Young

El módulo de Young relaciona el esfuerzo mecánico con la deformación unitaria en el régimen elástico lineal:

```math
E=\frac{\sigma}{\varepsilon}
```

Como parámetro de referencia se considera:

```math
\boxed{E=1\ \mathrm{MPa}}
```

Equivalentemente:

```math
E=10^6\ \mathrm{Pa}
```

Este valor es una hipótesis de simulación y no una medición experimental del material real.

El módulo de Young corresponde al material sólido del catéter. Las propiedades del agua se describen mediante su densidad, viscosidad y compresibilidad.

### 13.2. Segundo momento de área

Para una sección transversal tubular:

```math
\boxed{I_g=\frac{\pi}{64}(D_e^4-D_i^4)}
```

Considerando:

```math
D_e=1.9\times10^{-3}\ \mathrm{m}
```

```math
D_i=1.2\times10^{-3}\ \mathrm{m}
```

Se obtiene aproximadamente:

```math
I_g=5.38\times10^{-13}\ \mathrm{m^4}
```

La rigidez flexional se expresa mediante:

```math
EI_g
```

Para el módulo de Young de referencia:

```math
EI_g\approx5.38\times10^{-7}\ \mathrm{N\,m^2}
```

### 13.3. Ecuación de flexión

En el régimen de pequeñas deformaciones:

```math
EI_g\frac{d^2w}{dx^2}=M(x)
```

Para una viga empotrada con un torque aplicado en su extremo libre:

```math
M(x)=\tau
```

Aquí τ representa el momento de flexión escalar con el convenio de signos elegido para el desplazamiento transversal.

Las condiciones de frontera en el empotramiento son:

```math
w(0)=0
```

```math
w'(0)=0
```

Integrando:

```math
EI_g\frac{dw}{dx}=\tau x+C_1
```

Aplicando la condición de pendiente nula:

```math
C_1=0
```

Por tanto:

```math
w'(x)=\frac{\tau x}{EI_g}
```

Integrando nuevamente:

```math
w(x)=\frac{\tau x^2}{2EI_g}+C_2
```

Aplicando la condición de desplazamiento nulo:

```math
C_2=0
```

Se obtiene:

```math
w(x)=\frac{\tau x^2}{2EI_g}
```

El desplazamiento lateral de la punta es:

```math
\boxed{\delta=\frac{\tau L_f^2}{2EI_g}}
```

El ángulo de deflexión para pequeñas rotaciones es:

```math
\boxed{\phi=\frac{\tau L_f}{EI_g}}
```

### 13.4. Acoplamiento magnetomecánico

Sustituyendo el torque magnético:

```math
\delta=\frac{mB\sin\theta\,L_f^2}{2EI_g}
```

Sustituyendo el momento dipolar:

```math
\boxed{\delta=\frac{N_cI_c\pi R_c^2B\sin\theta\,L_f^2}{2EI_g}}
```

Esta expresión establece una relación directa entre las variables electromagnéticas y la respuesta mecánica del dispositivo.

En el modelo ideal, la deflexión es proporcional a:

- La corriente central.
- La intensidad del campo externo.
- El número de espiras centrales.
- El cuadrado del radio de la microbobina.
- El cuadrado de la longitud flexible.

Asimismo, es inversamente proporcional a:

- El módulo de Young.
- El segundo momento de área del catéter.

### 13.5. Deflexión teórica de referencia

Considerando una longitud flexible de 4 cm, una corriente central de 100 mA y E = 1 MPa:

| Espiras externas | Campo a 3 A | Deflexión máxima ideal |
|---:|---:|---:|
| 50 | 2.698 mT | 4.73 µm |
| 60 | 3.237 mT | 5.67 µm |
| 150 | 8.093 mT | 14.18 µm |

Estas deformaciones pueden resultar difíciles de observar directamente a escala macroscópica.

La visualización tridimensional incorporará factores de ampliación gráfica claramente identificados, sin modificar los resultados físicos reportados.

### 13.6. Modelo magnetomecánico no lineal

Para rotaciones finitas, el ángulo entre el momento magnético y el campo cambia durante la deformación.

Si el ángulo inicial es θ0 y la punta gira un ángulo φ hacia el campo, el equilibrio se aproxima mediante:

```math
\frac{EI_g}{L_f}\phi=mB\sin(\theta_0-\phi)
```

Para una orientación inicial perpendicular:

```math
\theta_0=\frac{\pi}{2}
```

Entonces:

```math
\boxed{\phi=\frac{mBL_f}{EI_g}\cos\phi}
```

Definiendo la función:

```math
f(\phi)=\phi-\frac{mBL_f}{EI_g}\cos\phi
```

La solución satisface:

```math
f(\phi)=0
```

Esta ecuación implícita puede resolverse mediante métodos numéricos, tales como:

- Bisección.
- Newton–Raphson.
- Iteración de punto fijo.

Para Newton–Raphson:

```math
\phi_{k+1}=\phi_k-\frac{f(\phi_k)}{f'(\phi_k)}
```

Donde:

```math
f'(\phi)=1+\frac{mBL_f}{EI_g}\sin\phi
```

Para una deformación ideal de curvatura constante, el desplazamiento transversal es:

```math
\boxed{\delta=\frac{L_f}{\phi}(1-\cos\phi)}
```

En el límite de ángulos pequeños:

```math
1-\cos\phi\approx\frac{\phi^2}{2}
```

Por consiguiente:

```math
\delta\approx\frac{L_f\phi}{2}
```

Recuperándose la aproximación lineal:

```math
\delta\approx\frac{\tau L_f^2}{2EI_g}
```

---

## 14. Dinámica del fluido

El flujo dentro del conducto vascular se estudia inicialmente considerando agua como fluido newtoniano e incompresible.

### 14.1. Ecuación de continuidad

Para un fluido incompresible:

```math
\nabla\cdot\mathbf{u}=0
```

En un conducto de sección constante:

```math
Q=A_v\bar{v}
```

Donde:

- Q: caudal volumétrico.
- Av: área transversal del conducto.
- v: velocidad media del fluido.

Para una sección circular:

```math
A_v=\pi R_v^2
```

La velocidad media se obtiene mediante:

```math
\boxed{\bar{v}=\frac{Q}{\pi R_v^2}}
```

Para un diámetro interior de 2 cm:

| Caudal | Velocidad media del agua |
|---:|---:|
| 0.5 L/min | 2.65 cm/s |
| 1.0 L/min | 5.31 cm/s |
| 2.0 L/min | 10.61 cm/s |
| 3.0 L/min | 15.92 cm/s |
| 5.0 L/min | 26.53 cm/s |

El caudal real deberá medirse experimentalmente.

### 14.2. Ecuaciones de Navier–Stokes

La dinámica de un fluido newtoniano incompresible se encuentra gobernada por:

```math
\rho_f\left(\frac{\partial\mathbf{u}}{\partial t}+(\mathbf{u}\cdot\nabla)\mathbf{u}\right)=-\nabla p+\eta\nabla^2\mathbf{u}+\rho_f\mathbf{g}
```

Donde:

- ρf: densidad del fluido.
- u: campo vectorial de velocidades.
- p: presión.
- η: viscosidad dinámica.
- g: aceleración de la gravedad.

La primera versión web utiliza trazadores animados a partir de la velocidad media.

La resolución espacial completa de Navier–Stokes constituye una extensión futura mediante dinámica de fluidos computacional (CFD).

### 14.3. Número de Reynolds

El número de Reynolds permite caracterizar la importancia relativa de los efectos inerciales y viscosos:

```math
\boxed{Re=\frac{\rho_f\bar{v}D_v}{\eta}}
```

Para un caudal de referencia de 2 L/min, agua y diámetro interior de 2 cm:

```math
Re\approx2118
```

El flujo se encuentra próximo al intervalo convencional de transición para tuberías rectas.

La presencia de curvas, bomba, perturbaciones y del propio catéter puede modificar el régimen de flujo observado.

### 14.4. Perfil de velocidad laminar

Para un flujo estacionario, laminar, completamente desarrollado y en una tubería circular rígida, el perfil de velocidad se aproxima mediante la solución de Hagen–Poiseuille:

```math
u(r)=\frac{\Delta p}{4\eta L}(R_v^2-r^2)
```

La velocidad máxima aparece en el eje del conducto:

```math
u_{\max}=\frac{\Delta pR_v^2}{4\eta L}
```

La velocidad media correspondiente es:

```math
\bar{v}=\frac{u_{\max}}{2}
```

El caudal volumétrico resulta:

```math
\boxed{Q=\frac{\pi R_v^4\Delta p}{8\eta L}}
```

Estas relaciones servirán como referencia analítica cuando las condiciones experimentales sean compatibles con un flujo laminar desarrollado.

### 14.5. Arrastre hidrodinámico

Como aproximación preliminar, una fuerza de arrastre puede expresarse mediante:

```math
\mathbf{F}_D=\frac{1}{2}\rho_fC_DA_p|\mathbf{u}-\mathbf{v}_c|(\mathbf{u}-\mathbf{v}_c)
```

Donde:

- CD: coeficiente de arrastre.
- Ap: área proyectada.
- vc: velocidad del catéter.

El coeficiente de arrastre depende de la geometría, orientación, número de Reynolds y confinamiento dentro del conducto.

Su determinación experimental o computacional será necesaria para predecir el movimiento longitudinal del dispositivo.

---

## 15. Modelo dinámico acoplado

Una extensión del modelo de movimiento longitudinal considera la segunda ley de Newton aplicada al catéter:

```math
m_{\mathrm{eff}}\frac{d\mathbf{v}_c}{dt}=\sum_i\mathbf{F}_i
```

Considerando las fuerzas relevantes:

```math
\begin{aligned}
m_{\mathrm{eff}}\frac{d\mathbf{v}_c}{dt}={}&\mathbf{F}_m+\mathbf{F}_D\\
&+\mathbf{F}_{\mathrm{contacto}}\\
&+\mathbf{F}_{\mathrm{cables}}\\
&+\mathbf{F}_{\mathrm{gravedad}}\\
&+\mathbf{F}_{\mathrm{flotacion}}\\
&+\mathbf{F}_{\mathrm{avance}}
\end{aligned}
```

La posición se obtiene mediante:

```math
\frac{d\mathbf{r}_c}{dt}=\mathbf{v}_c
```

### 15.1. Respuesta angular

Para la respuesta angular se plantea un modelo reducido de segundo orden:

```math
\boxed{J_{\mathrm{eff}}\ddot{\phi}+c_{\theta}\dot{\phi}+k_{\theta}\phi=mB\sin(\theta_0-\phi)}
```

Donde:

- Jeff: momento de inercia efectivo.
- cθ: coeficiente de amortiguamiento rotacional.
- kθ: rigidez rotacional equivalente.
- φ: ángulo de deflexión.
- θ0: orientación inicial respecto al campo.

Para la aproximación de una viga bajo un momento aplicado en su extremo:

```math
k_{\theta}=\frac{EI_g}{L_f}
```

La frecuencia angular natural del sistema linealizado sin acoplamiento magnético adicional es:

```math
\omega_0=\sqrt{\frac{k_{\theta}}{J_{\mathrm{eff}}}}
```

El factor de amortiguamiento relativo correspondiente es:

```math
\zeta=\frac{c_{\theta}}{2\sqrt{J_{\mathrm{eff}}k_{\theta}}}
```

Este modelo permite estudiar posteriormente la respuesta transitoria, las oscilaciones, el tiempo de estabilización y el acoplamiento entre el campo magnético y la estructura flexible.

### 15.2. Integración temporal

El sistema angular puede expresarse mediante dos ecuaciones diferenciales de primer orden.

Definiendo:

```math
\omega=\frac{d\phi}{dt}
```

Se obtiene:

```math
\frac{d\phi}{dt}=\omega
```

```math
\frac{d\omega}{dt}=\frac{mB\sin(\theta_0-\phi)-c_{\theta}\omega-k_{\theta}\phi}{J_{\mathrm{eff}}}
```

Para su integración numérica podrán utilizarse:

- Método de Euler.
- Método de Runge–Kutta de cuarto orden.
- Integradores adaptativos de SciPy.

Los parámetros dinámicos deberán determinarse antes de interpretar una animación como una predicción temporal cuantitativa.

---

## 16. Análisis eléctrico y térmico

### 16.1. Resistencia eléctrica del bobinado

La resistencia de un conductor se aproxima por:

```math
R_e=\rho_{\mathrm{Cu}}\frac{\ell}{A_w}
```

La longitud ideal del conductor de una bobina circular es:

```math
\ell=2\pi RN
```

El área transversal del alambre es:

```math
A_w=\frac{\pi d_w^2}{4}
```

Por tanto:

```math
\boxed{R_e=\rho_{\mathrm{Cu}}\frac{2\pi RN}{A_w}}
```

La resistividad del cobre a temperatura ambiente se aproxima por:

```math
\rho_{\mathrm{Cu}}=1.68\times10^{-8}\ \Omega\,\mathrm{m}
```

Para un conductor de 0.6 mm:

```math
d_w=6\times10^{-4}\ \mathrm{m}
```

El área transversal resulta:

```math
A_w=\frac{\pi(6\times10^{-4})^2}{4}
```

```math
A_w\approx2.827\times10^{-7}\ \mathrm{m^2}
```

Para una bobina de 150 espiras y radio medio de 5 cm:

```math
\ell=2\pi(0.05)(150)
```

```math
\ell\approx47.12\ \mathrm{m}
```

La resistencia ideal de cada bobina es:

```math
\boxed{R_e\approx2.8\ \Omega}
```

### 16.2. Restricciones de alimentación

La corriente disponible queda limitada por el voltaje y la corriente nominal de la fuente regulada:

```math
I_{\mathrm{ef}}=\min\left(I_{\mathrm{solicitada}},I_{\max},\frac{V_{\max}}{R_e}\right)
```

Esta expresión supone una fuente con limitación de corriente apropiada.

Los adaptadores de tensión fija no garantizan por sí mismos dicha regulación.

Para las bobinas de Helmholtz se emplean dos fuentes independientes de 12 V y 3 A nominales.

La microbobina distal necesita una alimentación independiente con limitación de corriente adecuada a su resistencia y dimensiones.

### 16.3. Potencia disipada por efecto Joule

La potencia eléctrica transformada en calor se obtiene mediante:

```math
P_J=VI
```

Aplicando la ley de Ohm:

```math
V=IR_e
```

Por consiguiente:

```math
\boxed{P_J=I^2R_e}
```

Para dos bobinas idénticas:

```math
P_{\mathrm{total}}=2I^2R_e
```

| Espiras por bobina | Resistencia ideal | Potencia total a 3 A |
|---:|---:|---:|
| 50 | 0.933 Ω | 16.8 W |
| 60 | 1.120 Ω | 20.16 W |
| 150 | 2.800 Ω | 50.4 W |

### 16.4. Dependencia térmica de la resistencia

La resistencia del cobre aumenta aproximadamente de manera lineal con la temperatura dentro de un intervalo moderado:

```math
R_e(T)=R_0[1+\alpha_{\mathrm{Cu}}(T-T_0)]
```

Donde:

```math
\alpha_{\mathrm{Cu}}\approx3.93\times10^{-3}\ \mathrm{K^{-1}}
```

### 16.5. Transferencia de calor

El modelo térmico distribuido considera:

```math
\rho_s c_p\frac{\partial T}{\partial t}=\nabla\cdot(k\nabla T)+q_J
```

Donde:

- ρs: densidad del material sólido.
- cp: calor específico.
- k: conductividad térmica.
- qJ: generación volumétrica de calor.

La generación volumétrica de calor por efecto Joule se aproxima por:

```math
q_J=\mathbf{J}\cdot\mathbf{E}=\rho_{\mathrm{Cu}}J^2
```

### 16.6. Modelo térmico concentrado

Como primera aproximación a la evolución temporal de la temperatura:

```math
C_{\mathrm{th}}\frac{dT}{dt}=I^2R_e(T)-hA_s(T-T_{\infty})
```

Donde:

- Cth: capacidad térmica efectiva del sistema.
- h: coeficiente de transferencia de calor por convección.
- As: área efectiva de intercambio térmico.
- T∞: temperatura ambiente.

El estudio térmico permitirá evaluar la estabilidad de los bobinados durante la operación experimental.

En la versión inicial se calcula la potencia eléctrica disipada, no la temperatura real ni la corriente térmicamente admisible.

Las bobinas requieren caracterización eléctrica, aislamiento y regulación de corriente antes de su funcionamiento experimental.

---

## 17. Metodología computacional

El proyecto se desarrollará mediante una arquitectura modular que permita separar los modelos físicos de la representación gráfica.

### 17.1. Herramientas computacionales

| Herramienta | Aplicación |
|---|---|
| Python | Cálculo científico |
| NumPy | Operaciones vectoriales y matriciales |
| SciPy | Integración y solución numérica |
| Matplotlib | Figuras y gráficas científicas |
| JavaScript | Cálculo interactivo en navegador |
| Three.js | Renderizado tridimensional |
| HTML5 | Estructura de la interfaz |
| CSS3 | Diseño y organización visual |
| WebGL | Renderizado acelerado por GPU |
| Git | Control de versiones |
| GitHub Pages | Publicación del simulador |

### 17.2. Flujo de cálculo

```mermaid
flowchart TD
    A[Parametros experimentales] --> B[Geometria tridimensional]
    A --> C[Corrientes electricas]
    C --> D[Campo magnetico Biot Savart]
    B --> D
    C --> E[Momento dipolar]
    D --> F[Torque magnetico]
    E --> F
    F --> G[Deformacion mecanica]
    A --> H[Modelo hidraulico]
    G --> I[Movimiento del cateter]
    H --> J[Trazadores del fluido]
    I --> K[Visualizacion 3D]
    J --> K
    K --> L[Exportacion de resultados]
    L --> M[Validacion experimental]
```

### 17.3. Estructura propuesta del repositorio

```text
Magnetic-Vascular-Phantom/
│
├── README.md
├── index.html
├── requirements.txt
│
├── css/
│   └── styles.css
│
├── js/
│   ├── main.js
│   ├── electromagnetism.js
│   ├── mechanics.js
│   ├── fluid.js
│   ├── geometry.js
│   ├── animation.js
│   └── controls.js
│
├── simulations/
│   ├── 01_magnetic_field.py
│   ├── 02_magnetic_torque.py
│   ├── 03_catheter_mechanics.py
│   ├── 04_fluid_dynamics.py
│   └── 05_thermal_analysis.py
│
├── experimental/
│
├── figures/
│
└── results/
```

La estructura anterior corresponde a la arquitectura objetivo del proyecto.

Los módulos se incorporarán progresivamente mediante control de versiones.

---

## 18. Descripción de los módulos de código

### 18.1. electromagnetism.js

Responsable del cálculo del campo magnético y de las interacciones magnéticas.

Funciones previstas:

- Campo producido por una espira circular.
- Integración numérica de Biot–Savart.
- Campo de las bobinas de Helmholtz.
- Campo axial de un solenoide finito.
- Superposición vectorial de campos.
- Momento dipolar de la microbobina.
- Torque magnético.
- Energía potencial magnética.
- Gradiente espacial del campo.

### 18.2. mechanics.js

Responsable de la respuesta mecánica del catéter.

Funciones previstas:

- Segundo momento de área del catéter.
- Rigidez flexional.
- Deflexión lateral.
- Ángulo de flexión.
- Equilibrio magnetomecánico no lineal.
- Dinámica angular amortiguada.
- Restricciones geométricas y contacto.

### 18.3. fluid.js

Responsable del modelo hidráulico.

Funciones previstas:

- Velocidad media del fluido.
- Número de Reynolds.
- Caudal volumétrico.
- Perfiles de velocidad bajo hipótesis definidas.
- Aproximación de fuerzas de arrastre.
- Movimiento de trazadores hidráulicos.

### 18.4. geometry.js

Responsable de construir los objetos tridimensionales mediante Three.js.

Elementos:

- Reservorio de agua.
- Bomba eléctrica.
- Conducto vascular transparente.
- Bobinas de Helmholtz.
- Solenoide de 2000 espiras.
- Microbobina distal.
- Cuerpo flexible del catéter.
- Conductores eléctricos.
- Representaciones vectoriales del campo.

### 18.5. animation.js

Responsable de actualizar visualmente el movimiento.

Características previstas:

- Avance longitudinal del catéter.
- Retroceso controlado.
- Rotación de la microbobina.
- Flexión transversal.
- Inversión de polaridad.
- Movimiento de partículas del agua.
- Seguimiento de la punta mediante cámara.
- Actualización temporal de la geometría.

### 18.6. controls.js

Responsable de la interacción con el usuario.

Permitirá modificar:

- Corriente de los electroimanes.
- Corriente de la microbobina.
- Número de espiras.
- Caudal del agua.
- Módulo de Young.
- Posición longitudinal.
- Velocidad de avance impuesta.
- Escala visual de deformación.
- Orientación del campo magnético.

### 18.7. main.js

Responsable de integrar los diferentes módulos.

Sus funciones principales serán:

- Inicializar la escena tridimensional.
- Configurar los parámetros físicos.
- Ejecutar los modelos de cálculo.
- Actualizar los resultados numéricos.
- Coordinar la animación.
- Gestionar la exportación de resultados.

---

## 19. Ejemplo del núcleo físico en JavaScript

El siguiente fragmento representa el cálculo básico de actuación magnetomecánica en unidades del Sistema Internacional.

```javascript
// ============================================
// MAGNETIC VASCULAR PHANTOM
// Modelo electromagnetico y magnetomecanico
// ============================================

const MU0 = 4 * Math.PI * 1e-7;

// Campo central de Helmholtz
function helmholtzField(N, I, R) {
    return Math.pow(4 / 5, 1.5)
        * MU0 * N * I / R;
}

// Campo central de un solenoide finito
function solenoidField(N, I, L, R) {
    return MU0 * N * I
        / Math.sqrt(L ** 2 + 4 * R ** 2);
}

// Momento dipolar magnetico
function magneticMoment(N, I, R) {
    return N * I * Math.PI * R ** 2;
}

// Producto vectorial
function crossProduct(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
}

// Torque magnetico escalar
function magneticTorque(m, B, theta) {
    return m * B * Math.sin(theta);
}

// Torque magnetico vectorial
function vectorTorque(m, B) {
    return crossProduct(m, B);
}

// Segundo momento de area
function secondMoment(De, Di) {
    return Math.PI / 64
        * (De ** 4 - Di ** 4);
}

// Deflexion elastica
function catheterDeflection(torque, L, E, Ig) {
    return torque * L ** 2
        / (2 * E * Ig);
}

// Angulo de deflexion
function catheterAngle(torque, L, E, Ig) {
    return torque * L / (E * Ig);
}

// Velocidad media del fluido
function fluidVelocity(Q, R) {
    return Q / (Math.PI * R ** 2);
}

// Resistencia electrica
function electricalResistance(rho, length, area) {
    return rho * length / area;
}

// Potencia termica
function jouleHeating(I, resistance) {
    return I ** 2 * resistance;
}

// ============================================
// PARAMETROS DE REFERENCIA
// ============================================

const N_EXT = 150;
const I_EXT = 3.0;
const R_EXT = 0.05;

const N_MICRO = 15;
const I_MICRO = 0.1;
const R_MICRO = 0.0005;

const L_FREE = 0.04;
const E = 1e6;

const D_EXT = 0.0019;
const D_INT = 0.0012;

const B = helmholtzField(
    N_EXT,
    I_EXT,
    R_EXT
);

const m = magneticMoment(
    N_MICRO,
    I_MICRO,
    R_MICRO
);

const torque = magneticTorque(
    m,
    B,
    Math.PI / 2
);

const torqueVector = vectorTorque(
    [m, 0, 0],
    [0, 0, B]
);

const Ig = secondMoment(
    D_EXT,
    D_INT
);

const delta = catheterDeflection(
    torque,
    L_FREE,
    E,
    Ig
);

const phi = catheterAngle(
    torque,
    L_FREE,
    E,
    Ig
);

console.log(
    "Campo magnetico (mT):",
    B * 1e3
);

console.log(
    "Momento magnetico (A m²):",
    m
);

console.log(
    "Torque (nN m):",
    torque * 1e9
);

console.log(
    "Vector torque (N m):",
    torqueVector
);

console.log(
    "Deflexion lateral (µm):",
    delta * 1e6
);

console.log(
    "Angulo de flexion (grados):",
    phi * 180 / Math.PI
);
```

### 19.1. Resultados teóricos esperados

```text
Campo magnetico:       8.093 mT
Momento magnetico:     1.178e-6 A m²
Torque magnetico:      9.534 nN m
Deflexion lateral:     14.18 µm
Angulo de flexion:     0.0406 grados
```

Estos valores constituyen referencias analíticas para verificar la consistencia física de los módulos de simulación.

---

## 20. Visualización tridimensional interactiva

La interfaz de simulación se desarrollará mediante Three.js y WebGL.

El usuario podrá observar el sistema desde diferentes perspectivas y modificar los parámetros físicos en tiempo real.

### 20.1. Características principales

- Renderizado tridimensional del phantom vascular.
- Manguera transparente para observar el dispositivo.
- Representación de las espiras de cobre.
- Visualización de la microbobina y sus cables.
- Movimiento longitudinal del catéter.
- Flexión magnética de su extremo distal.
- Representación vectorial del campo magnético.
- Inversión de la polaridad eléctrica.
- Visualización del flujo hidráulico.
- Cámara orbital.
- Cámara de seguimiento del catéter.
- Exportación de resultados numéricos.

### 20.2. Movimiento longitudinal

La posición longitudinal inicial del catéter será controlada mediante una velocidad impuesta:

```math
x(t)=x_0+v_{\mathrm{imp}}t
```

Este movimiento representa el avance o retroceso externo del dispositivo.

No constituye una predicción de propulsión magnética autónoma.

### 20.3. Movimiento transversal

La flexión de la punta será calculada mediante el modelo magnetomecánico.

En el régimen lineal:

```math
w(s)=\frac{\tau s^2}{2EI_g}
```

Donde s representa la coordenada longitudinal de la sección flexible.

El extremo del catéter se encontrará en:

```math
w(L_f)=\delta
```

### 20.4. Representación tridimensional de la deformación

Para una geometría inicialmente orientada sobre el eje X, la posición de la sección flexible puede aproximarse por:

```math
\mathbf{r}(s)=\left(x_{\mathrm{root}}+s,\ y_0,\ \frac{\tau s^2}{2EI_g}\right)
```

Con:

```math
0\leq s\leq L_f
```

Esta parametrización permite construir la trayectoria espacial del catéter mediante una geometría tubular en Three.js.

La orientación de la microbobina se actualizará siguiendo la tangente de la trayectoria.

```math
\hat{\mathbf{t}}(s)=\frac{d\mathbf{r}/ds}{|d\mathbf{r}/ds|}
```

El momento magnético estará relacionado con esta orientación mediante:

```math
\mathbf{m}=N_cI_cA_c\hat{\mathbf{t}}
```

### 20.5. Escalamiento visual

Las dimensiones físicas de la microbobina y las deformaciones pueden ser demasiado pequeñas para apreciarse en una visualización general.

Por este motivo se implementará:

```math
\delta_{\mathrm{visual}}=S\delta_{\mathrm{fisica}}
```

Donde S representa un factor de ampliación gráfica.

Este factor no modifica los valores físicos calculados.

La interfaz distinguirá explícitamente entre:

- Deformación física calculada.
- Deformación gráfica ampliada.
- Movimiento longitudinal impuesto.
- Movimiento transversal obtenido del modelo magnético.

### 20.6. Controles interactivos

| Control | Función |
|---|---|
| Corriente externa | Modifica el campo magnético |
| Corriente central | Modifica el momento dipolar |
| Número de espiras | Modifica la intensidad de campo |
| Inversión de polaridad | Cambia el sentido de flexión |
| Avanzar | Desplazamiento longitudinal impuesto |
| Retroceder | Desplazamiento longitudinal inverso |
| Caudal | Modifica la velocidad media de los trazadores |
| Módulo de Young | Modifica la rigidez del catéter |
| Cámara orbital | Permite explorar el modelo |
| Cámara de seguimiento | Acompaña la punta del catéter |
| Escala visual | Amplía gráficamente la deformación |
| Exportación CSV | Almacena los resultados calculados |

---

## 21. Simulaciones científicas en Python

Se desarrollarán simulaciones independientes para analizar cada fenómeno físico.

### Simulation 01 — Magnetic Field

Archivo:

`simulations/01_magnetic_field.py`

Contenido:

- Distribución espacial del campo magnético.
- Integración vectorial de Biot–Savart.
- Perfiles axiales y transversales.
- Mapas bidimensionales y tridimensionales.
- Comparación entre Helmholtz y solenoide.
- Dependencia respecto a corriente y espiras.
- Estudio de uniformidad del campo.

### Simulation 02 — Magnetic Torque

Archivo:

`simulations/02_magnetic_torque.py`

Contenido:

- Torque en función del campo magnético.
- Torque en función de la corriente central.
- Dependencia angular.
- Energía potencial magnética.
- Mapas paramétricos de actuación.
- Representación vectorial del momento y del campo.

### Simulation 03 — Catheter Mechanics

Archivo:

`simulations/03_catheter_mechanics.py`

Contenido:

- Deflexión lateral.
- Rigidez flexional.
- Influencia del módulo de Young.
- Curvatura de la estructura.
- Equilibrio magnetomecánico no lineal.
- Integración numérica de la respuesta angular.

### Simulation 04 — Fluid Dynamics

Archivo:

`simulations/04_fluid_dynamics.py`

Contenido:

- Velocidad media.
- Número de Reynolds.
- Perfiles de velocidad bajo hipótesis definidas.
- Fuerza de arrastre.
- Influencia del caudal.
- Extensión futura mediante CFD.

### Simulation 05 — Thermal Analysis

Archivo:

`simulations/05_thermal_analysis.py`

Contenido:

- Resistencia eléctrica de las bobinas.
- Efecto Joule.
- Dependencia térmica de la resistividad.
- Evolución temporal de la temperatura.
- Evaluación de las condiciones de refrigeración.

Los resultados serán almacenados en archivos CSV y representados mediante gráficas científicas.

---

## 22. Validación experimental

La validación del modelo comprenderá la comparación de las predicciones computacionales con mediciones realizadas sobre el phantom físico.

Las variables experimentales principales serán:

| Magnitud | Instrumento o método |
|---|---|
| Corriente eléctrica | Multímetro o fuente regulable |
| Voltaje | Multímetro |
| Resistencia | Multímetro |
| Campo magnético | Sensor Hall o gaussímetro |
| Temperatura | Termopar o sensor térmico |
| Caudal | Medición de volumen y tiempo |
| Desplazamiento | Cámara y análisis de imágenes |
| Ángulo de flexión | Procesamiento de imágenes |
| Geometría | Regla o calibrador |

### 22.1. Medición del caudal

El caudal experimental se obtendrá mediante:

```math
Q_{\mathrm{exp}}=\frac{\Delta V}{\Delta t}
```

La velocidad media experimental se calculará mediante:

```math
\bar{v}_{\mathrm{exp}}=\frac{Q_{\mathrm{exp}}}{A_v}
```

### 22.2. Error absoluto

La diferencia entre una magnitud simulada y una medida experimentalmente se define como:

```math
\varepsilon_a=|X_{\mathrm{sim}}-X_{\mathrm{exp}}|
```

### 22.3. Error relativo porcentual

```math
\varepsilon_r=\frac{|X_{\mathrm{sim}}-X_{\mathrm{exp}}|}{|X_{\mathrm{exp}}|}\times100\%
```

Esta expresión se utilizará cuando el valor experimental sea distinto de cero y suficientemente grande respecto a su incertidumbre.

### 22.4. Error cuadrático medio

Para una serie de M mediciones:

```math
\mathrm{RMSE}=\sqrt{\frac{1}{M}\sum_{i=1}^{M}(X_{\mathrm{sim},i}-X_{\mathrm{exp},i})^2}
```

### 22.5. Validación del campo magnético

El campo calculado numéricamente será comparado inicialmente con las soluciones analíticas de Helmholtz y del solenoide finito.

Posteriormente será contrastado con mediciones experimentales realizadas en distintas posiciones del phantom.

### 22.6. Validación de la deformación

La posición del extremo distal del catéter será registrada mediante una cámara.

El procesamiento de imágenes permitirá estimar:

- Desplazamiento transversal.
- Posición longitudinal.
- Ángulo de flexión.
- Curvatura.
- Respuesta frente a cambios de polaridad.

Las mediciones deberán incluir una referencia espacial conocida y una estimación de incertidumbre.

---

## 23. Instalación y ejecución

### 23.1. Clonar el repositorio

Una vez disponible el repositorio:

```bash
git clone https://github.com/TU-USUARIO/Magnetic-Vascular-Phantom.git
```

Ingresar a la carpeta:

```bash
cd Magnetic-Vascular-Phantom
```

Reemplazar TU-USUARIO por el nombre de usuario correspondiente en GitHub.

### 23.2. Crear un entorno virtual de Python

```bash
python -m venv .venv
```

En Windows:

```powershell
.venv\Scripts\activate
```

En Linux o WSL:

```bash
source .venv/bin/activate
```

### 23.3. Instalar dependencias

Cuando el archivo de dependencias esté implementado:

```bash
pip install -r requirements.txt
```

Las dependencias científicas previstas son:

```text
numpy
scipy
matplotlib
pandas
```

### 23.4. Ejecutar las simulaciones en Python

Una vez implementados los módulos:

```bash
python simulations/01_magnetic_field.py
```

```bash
python simulations/02_magnetic_torque.py
```

```bash
python simulations/03_catheter_mechanics.py
```

```bash
python simulations/04_fluid_dynamics.py
```

```bash
python simulations/05_thermal_analysis.py
```

### 23.5. Ejecutar la interfaz tridimensional

Cuando index.html se encuentre disponible, iniciar un servidor local:

```bash
python -m http.server 8000
```

Abrir en el navegador:

```text
http://localhost:8000
```

La versión inicial de Three.js se cargará mediante una CDN, por lo que será necesaria una conexión a internet.

### 23.6. Publicación mediante GitHub Pages

Para publicar la simulación:

1. Ingresar a Settings.
2. Seleccionar Pages.
3. Seleccionar Deploy from a branch.
4. Elegir la rama main.
5. Seleccionar la carpeta raíz.
6. Guardar la configuración.

La dirección tendrá la siguiente estructura:

```text
https://TU-USUARIO.github.io/Magnetic-Vascular-Phantom/
```

La simulación podrá ejecutarse directamente desde un navegador compatible con WebGL.

---

## 24. Limitaciones del modelo

El presente proyecto constituye un modelo experimental y computacional de carácter académico.

Las principales aproximaciones son:

- Bobinas ideales de núcleo de aire.
- Aproximación magnetostática.
- Corrientes eléctricas estacionarias.
- Aproximación dipolar de la microbobina.
- Material elástico lineal en la primera etapa.
- Módulo de Young supuesto.
- Geometría vascular inicialmente recta.
- Agua como fluido de referencia.
- Aproximación de pequeñas deformaciones.
- Representación simplificada del flujo.
- Ausencia inicial de contacto mecánico detallado.
- Ausencia inicial de interacción fluido-estructura completamente resuelta.
- Avance longitudinal impuesto en la animación inicial.
- Dimensiones y resistencia del solenoide pendientes de medición.
- Ausencia de caracterización completa de la rigidez adicional introducida por los conductores eléctricos.

Los resultados del modelo inicial permiten estudiar tendencias físicas y relaciones entre parámetros electromagnéticos y mecánicos.

Las fuerzas magnéticas de gradiente, el efecto mecánico de los cables, los fenómenos de contacto y el acoplamiento dinámico completo serán incorporados progresivamente.

Las deformaciones ampliadas de la visualización no deben interpretarse como desplazamientos experimentales reales.

El código y los resultados deberán verificarse numérica y experimentalmente.

Los resultados obtenidos no constituyen una validación clínica ni garantizan la viabilidad de un dispositivo médico.

---

## 25. Referencias bibliográficas

### Electromagnetismo

1. Griffiths, D. J. (2017).  
   *Introduction to Electrodynamics*.  
   Cambridge University Press, 4th edition.

2. Jackson, J. D. (1999).  
   *Classical Electrodynamics*.  
   John Wiley & Sons, 3rd edition.

3. OpenStax.  
   *University Physics, Volume 2: Force and Torque on a Current Loop*.  
   https://openstax.org/books/university-physics-volume-2/pages/11-5-force-and-torque-on-a-current-loop

4. OpenStax.  
   *University Physics, Volume 2: The Biot–Savart Law*.  
   https://openstax.org/books/university-physics-volume-2/pages/12-1-the-biot-savart-law

5. OpenStax.  
   *University Physics, Volume 2: Solenoids and Toroids*.  
   https://openstax.org/books/university-physics-volume-2/pages/12-6-solenoids-and-toroids

### Mecánica y elasticidad

6. Landau, L. D., & Lifshitz, E. M. (1986).  
   *Theory of Elasticity*.  
   Butterworth-Heinemann, 3rd edition.

7. Gere, J. M., & Goodno, B. J. (2018).  
   *Mechanics of Materials*.  
   Cengage Learning, 9th edition.

### Mecánica de fluidos

8. Batchelor, G. K. (1967).  
   *An Introduction to Fluid Dynamics*.  
   Cambridge University Press.

9. White, F. M. (2016).  
   *Fluid Mechanics*.  
   McGraw-Hill Education, 8th edition.

### Métodos numéricos

10. Burden, R. L., Faires, J. D., & Burden, A. M. (2016).  
    *Numerical Analysis*.  
    Cengage Learning, 10th edition.

### Documentación computacional

11. NumPy Documentation.  
    https://numpy.org/doc/

12. SciPy Documentation.  
    https://docs.scipy.org/doc/scipy/

13. Matplotlib Documentation.  
    https://matplotlib.org/stable/

14. Three.js Documentation.  
    https://threejs.org/docs/

15. MDN Web Docs — WebGL API.  
    https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API

16. GitHub Pages Documentation.  
    https://docs.github.com/en/pages

---

## 26. Autoría e institución

### Estudiante

**María Alessandra Zevallos Rocano**

### Información académica

- **Curso:** Electricidad y Magnetismo.
- **Trabajo:** Proyecto final.
- **Escuela Profesional:** Física.
- **Facultad:** Ciencias Físicas.
- **Universidad:** Universidad Nacional Mayor de San Marcos.
- **Semestre académico:** 2026-II.

El presente proyecto se desarrolla como parte de las actividades académicas del curso de Electricidad y Magnetismo, integrando los fundamentos teóricos del electromagnetismo clásico con métodos computacionales y experimentales para el estudio de sistemas de actuación magnética.

---

<div align="center">

### MAGNETIC VASCULAR PHANTOM

*Del campo electromagnético al movimiento mecánico controlado.*

**María Alessandra Zevallos Rocano**

**Universidad Nacional Mayor de San Marcos**

**Facultad de Ciencias Físicas — Escuela Profesional de Física**

**Lima, Perú — 2026**

</div>
