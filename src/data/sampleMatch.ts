/**
 * Partido de ejemplo realista de Hockey sobre Césped (4 cuartos de 15 minutos)
 * Lomas Athletic 3 - 2 GEBA · Metropolitano A · Fecha 12
 *
 * Incluye columnas de Ejecución, Resultado y Bloqueo para mostrar cómo CorteStats
 * interpreta planillas de Excel (.xlsx) y CSV con desglose táctico.
 */
export const SAMPLE_MATCH_CSV = `Start,Quarter,Team,Category,Ejecucion,Resultado,Bloqueo,Descriptors
00:45,Q1,Lomas Athletic,Ingreso al Área,Pegada,En área,,Izquierda
01:55,Q1,GEBA,Ingreso al Área,Barrida,En área,,Derecha
02:40,Q1,Lomas Athletic,Ingreso al Área,Pegada,En área,,Centro
03:05,Q1,Lomas Athletic,Tiro al Arco,Pegada,Atajada,Arquero,Derecha
04:18,Q1,Lomas Athletic,Ingreso al Área,Barrida,En área,,Derecha
04:32,Q1,Lomas Athletic,Córner Corto,Arrastrada,Atajada,Arquero,PC
05:40,Q1,GEBA,Ingreso al Área,Pegada,En área,,Centro
06:00,Q1,GEBA,Tiro al Arco,Pegada,Desviado,Sin bloqueo,Desviado
06:55,Q1,Lomas Athletic,Ingreso al Área,Barrida,En área,,Izquierda
07:10,Q1,Lomas Athletic,Córner Corto,Arrastrada,Convertido,Sin bloqueo,PC
07:16,Q1,Lomas Athletic,Gol,Arrastrada,Gol,Sin bloqueo,Córner Corto;PC
08:30,Q1,Lomas Athletic,Ingreso al Área,Pegada,En área,,Centro
08:48,Q1,Lomas Athletic,Tiro al Arco,Barrida,Atajada,Arquero,Atajada
09:50,Q1,GEBA,Ingreso al Área,Barrida,En área,,Izquierda
10:45,Q1,Lomas Athletic,Ingreso al Área,Pegada,En área,,Derecha
11:12,Q1,Lomas Athletic,Tiro al Arco,Revés,Bloqueado,Bloqueo bajo,Rebote
11:58,Q1,GEBA,Tarjeta,,,Verde,Obstrucción
12:30,Q1,Lomas Athletic,Ingreso al Área,Barrida,En área,,Centro
13:20,Q1,GEBA,Ingreso al Área,Pegada,En área,,Derecha
13:38,Q1,GEBA,Tiro al Arco,Pegada,Atajada,Arquero,Atajada
14:25,Q1,Lomas Athletic,Ingreso al Área,Pegada,En área,,Derecha
15:50,Q2,GEBA,Ingreso al Área,Barrida,En área,,Centro
16:08,Q2,GEBA,Tiro al Arco,Pegada,Desviado,Bloqueo alto,Desviado
17:12,Q2,Lomas Athletic,Ingreso al Área,Pegada,En área,,Izquierda
17:26,Q2,Lomas Athletic,Córner Corto,Variante,Bloqueado,Primer salidor,PC
18:45,Q2,GEBA,Ingreso al Área,Barrida,En área,,Derecha
19:02,Q2,GEBA,Córner Corto,Arrastrada,Atajada,Arquero,PC
20:15,Q2,Lomas Athletic,Ingreso al Área,Pegada,En área,,Derecha
20:30,Q2,Lomas Athletic,Tiro al Arco,Revés,Atajada,Arquero,Atajada
21:40,Q2,Lomas Athletic,Tarjeta,,,Verde,Reclamo
22:30,Q2,GEBA,Ingreso al Área,Barrida,En área,,Izquierda
22:55,Q2,GEBA,Tiro al Arco,Barrida,Atajada,Arquero,Atajada
23:18,Q2,Lomas Athletic,Ingreso al Área,Pegada,En área,,Centro
23:32,Q2,Lomas Athletic,Tiro al Arco,Revés,Gol,Sin bloqueo,Jugada
23:36,Q2,Lomas Athletic,Gol,Revés,Gol,Sin bloqueo,Jugada
24:50,Q2,Lomas Athletic,Ingreso al Área,Pegada,En área,,Derecha
25:10,Q2,Lomas Athletic,Córner Corto,Arrastrada,Palo,Sin bloqueo,PC
26:05,Q2,GEBA,Ingreso al Área,Barrida,En área,,Centro
26:28,Q2,GEBA,Córner Corto,Variante,Atajada,Arquero,PC
27:18,Q2,GEBA,Ingreso al Área,Pegada,En área,,Derecha
27:32,Q2,GEBA,Córner Corto,Arrastrada,Convertido,Sin bloqueo,PC
27:38,Q2,GEBA,Gol,Arrastrada,Gol,Sin bloqueo,Córner Corto;PC
28:40,Q2,Lomas Athletic,Ingreso al Área,Barrida,En área,,Izquierda
29:15,Q2,Lomas Athletic,Tiro al Arco,Pegada,Desviado,Bloqueo alto,Desviado
29:45,Q2,GEBA,Ingreso al Área,Pegada,En área,,Centro
30:40,Q3,GEBA,Ingreso al Área,Barrida,En área,,Derecha
31:02,Q3,GEBA,Tiro al Arco,Pegada,Atajada,Arquero,Atajada
32:10,Q3,GEBA,Ingreso al Área,Pegada,En área,,Izquierda
32:28,Q3,GEBA,Tiro al Arco,Revés,Palo,Sin bloqueo,Palo
33:35,Q3,Lomas Athletic,Ingreso al Área,Barrida,En área,,Centro
33:55,Q3,Lomas Athletic,Tiro al Arco,Pegada,Atajada,Arquero,Atajada
34:40,Q3,GEBA,Ingreso al Área,Pegada,En área,,Centro
35:05,Q3,GEBA,Córner Corto,Arrastrada,Bloqueado,Primer salidor,PC
36:12,Q3,Lomas Athletic,Tarjeta,,,Amarilla,Infracción área
37:05,Q3,GEBA,Ingreso al Área,Barrida,En área,,Derecha
37:28,Q3,GEBA,Tiro al Arco,Pegada,Atajada,Arquero,Atajada
38:15,Q3,GEBA,Ingreso al Área,Barrida,En área,,Centro
38:38,Q3,GEBA,Tiro al Arco,Desvío,Gol,Sin bloqueo,Desvío
38:42,Q3,GEBA,Gol,Desvío,Gol,Sin bloqueo,Jugada
40:10,Q3,Lomas Athletic,Ingreso al Área,Pegada,En área,,Izquierda
40:30,Q3,Lomas Athletic,Tiro al Arco,Revés,Atajada,Arquero,Atajada
41:20,Q3,GEBA,Ingreso al Área,Barrida,En área,,Izquierda
42:10,Q3,GEBA,Ingreso al Área,Pegada,En área,,Derecha
42:35,Q3,GEBA,Tiro al Arco,Pegada,Desviado,Bloqueo bajo,Desviado
43:15,Q3,Lomas Athletic,Ingreso al Área,Barrida,En área,,Derecha
43:50,Q3,GEBA,Tarjeta,,,Verde,Distancia
44:30,Q3,GEBA,Ingreso al Área,Pegada,En área,,Centro
45:42,Q4,Lomas Athletic,Ingreso al Área,Pegada,En área,,Derecha
46:02,Q4,Lomas Athletic,Tiro al Arco,Pegada,Atajada,Arquero,Atajada
46:55,Q4,Lomas Athletic,Ingreso al Área,Barrida,En área,,Centro
47:12,Q4,Lomas Athletic,Córner Corto,Variante,Bloqueado,Primer salidor,PC
48:10,Q4,GEBA,Ingreso al Área,Pegada,En área,,Izquierda
48:32,Q4,GEBA,Tiro al Arco,Revés,Atajada,Arquero,Atajada
49:20,Q4,Lomas Athletic,Ingreso al Área,Pegada,En área,,Izquierda
49:38,Q4,Lomas Athletic,Tiro al Arco,Pegada,Palo,Sin bloqueo,Palo
50:30,Q4,Lomas Athletic,Ingreso al Área,Barrida,En área,,Centro
50:55,Q4,Lomas Athletic,Córner Corto,Arrastrada,Atajada,Arquero,PC
51:45,Q4,GEBA,Tarjeta,,,Amarilla,Juego brusco
52:20,Q4,Lomas Athletic,Ingreso al Área,Pegada,En área,,Derecha
52:38,Q4,Lomas Athletic,Córner Corto,Arrastrada,Convertido,Sin bloqueo,PC
52:45,Q4,Lomas Athletic,Gol,Arrastrada,Gol,Sin bloqueo,Córner Corto;PC
54:05,Q4,GEBA,Ingreso al Área,Barrida,En área,,Centro
54:25,Q4,GEBA,Córner Corto,Arrastrada,Atajada,Bloqueo bajo,PC
55:18,Q4,Lomas Athletic,Ingreso al Área,Pegada,En área,,Izquierda
55:36,Q4,Lomas Athletic,Tiro al Arco,Revés,Atajada,Arquero,Atajada
56:20,Q4,GEBA,Ingreso al Área,Pegada,En área,,Derecha
56:40,Q4,GEBA,Tiro al Arco,Pegada,Bloqueado,Bloqueo bajo,Bloqueado
57:12,Q4,Lomas Athletic,Ingreso al Área,Barrida,En área,,Centro
57:30,Q4,Lomas Athletic,Tiro al Arco,Desvío,Desviado,Sin bloqueo,Desviado
58:10,Q4,Lomas Athletic,Ingreso al Área,Pegada,En área,,Derecha
58:42,Q4,Lomas Athletic,Tiro al Arco,Barrida,Atajada,Arquero,Atajada
01:15,Q1,Lomas Athletic,Recuperación,,Recuperación,,Medio campo
03:45,Q1,Lomas Athletic,Recuperación,,Recuperación,,Presión alta
05:12,Q1,Lomas Athletic,Pérdida,,Pérdida,,Salida
06:30,Q1,Lomas Athletic,Recuperación,,Recuperación,,Intercepción
09:15,Q1,Lomas Athletic,Recuperación,,Recuperación,,Medio campo
10:12,Q1,Lomas Athletic,Pérdida,,Pérdida,,Pase interceptado
13:55,Q1,Lomas Athletic,Recuperación,,Recuperación,,Presión alta
16:40,Q2,Lomas Athletic,Pérdida,,Pérdida,,Salida
19:45,Q2,Lomas Athletic,Recuperación,,Recuperación,,Medio campo
21:05,Q2,Lomas Athletic,Pérdida,,Pérdida,,Pase largo
24:10,Q2,Lomas Athletic,Recuperación,,Recuperación,,Presión alta
25:42,Q2,Lomas Athletic,Pérdida,,Pérdida,,Banda derecha
27:05,Q2,Lomas Athletic,Pérdida,,Pérdida,,Salida
29:00,Q2,Lomas Athletic,Recuperación,,Recuperación,,Intercepción
31:40,Q3,Lomas Athletic,Recuperación,,Recuperación,,Medio campo
33:05,Q3,Lomas Athletic,Pérdida,,Pérdida,,Pase interceptado
36:45,Q3,Lomas Athletic,Recuperación,,Recuperación,,Intercepción
39:12,Q3,Lomas Athletic,Pérdida,,Pérdida,,Salida
41:55,Q3,Lomas Athletic,Recuperación,,Recuperación,,Presión alta
42:50,Q3,Lomas Athletic,Pérdida,,Pérdida,,Banda izquierda
44:05,Q3,Lomas Athletic,Recuperación,,Recuperación,,Medio campo
46:25,Q4,Lomas Athletic,Recuperación,,Recuperación,,Presión alta
48:55,Q4,Lomas Athletic,Pérdida,,Pérdida,,Salida
51:10,Q4,Lomas Athletic,Recuperación,,Recuperación,,Intercepción
53:40,Q4,Lomas Athletic,Recuperación,,Recuperación,,Medio campo
55:50,Q4,Lomas Athletic,Pérdida,,Pérdida,,Banda derecha
57:55,Q4,Lomas Athletic,Recuperación,,Recuperación,,Presión alta
`;

export const SAMPLE_MATCH_XML = `<?xml version="1.0" encoding="UTF-8"?>
<file>
  <ALL_INSTANCES>
    <instance>
      <ID>1</ID>
      <start>160</start>
      <end>172</end>
      <code>Ingreso al Área</code>
      <label><group>Team</group><text>Lomas Athletic</text></label>
      <label><group>Quarter</group><text>Q1</text></label>
      <label><group>Ejecución</group><text>Pegada</text></label>
    </instance>
    <instance>
      <ID>2</ID>
      <start>185</start>
      <end>192</end>
      <code>Tiro al Arco</code>
      <label><group>Team</group><text>Lomas Athletic</text></label>
      <label><group>Quarter</group><text>Q1</text></label>
      <label><group>Ejecución</group><text>Pegada</text></label>
      <label><group>Resultado</group><text>Atajada</text></label>
      <label><group>Bloqueo</group><text>Arquero</text></label>
    </instance>
    <instance>
      <ID>3</ID>
      <start>430</start>
      <end>442</end>
      <code>Córner Corto</code>
      <label><group>Team</group><text>Lomas Athletic</text></label>
      <label><group>Quarter</group><text>Q1</text></label>
      <label><group>Ejecución</group><text>Arrastrada</text></label>
      <label><group>Resultado</group><text>Convertido</text></label>
    </instance>
    <instance>
      <ID>4</ID>
      <start>436</start>
      <end>445</end>
      <code>Gol</code>
      <label><group>Team</group><text>Lomas Athletic</text></label>
      <label><group>Quarter</group><text>Q1</text></label>
      <label><group>Tipo</group><text>PC</text></label>
    </instance>
    <instance>
      <ID>5</ID>
      <start>950</start>
      <end>960</end>
      <code>Ingreso al Área</code>
      <label><group>Team</group><text>GEBA</text></label>
      <label><group>Quarter</group><text>Q2</text></label>
    </instance>
    <instance>
      <ID>6</ID>
      <start>1142</start>
      <end>1150</end>
      <code>Córner Corto</code>
      <label><group>Team</group><text>GEBA</text></label>
      <label><group>Quarter</group><text>Q2</text></label>
      <label><group>Ejecución</group><text>Arrastrada</text></label>
      <label><group>Resultado</group><text>Atajada</text></label>
      <label><group>Bloqueo</group><text>Arquero</text></label>
    </instance>
    <instance>
      <ID>7</ID>
      <start>1416</start>
      <end>1425</end>
      <code>Gol</code>
      <label><group>Team</group><text>Lomas Athletic</text></label>
      <label><group>Quarter</group><text>Q2</text></label>
    </instance>
    <instance>
      <ID>8</ID>
      <start>1652</start>
      <end>1662</end>
      <code>Córner Corto</code>
      <label><group>Team</group><text>GEBA</text></label>
      <label><group>Quarter</group><text>Q2</text></label>
      <label><group>Resultado</group><text>Convertido</text></label>
    </instance>
    <instance>
      <ID>9</ID>
      <start>1658</start>
      <end>1666</end>
      <code>Gol</code>
      <label><group>Team</group><text>GEBA</text></label>
      <label><group>Quarter</group><text>Q2</text></label>
      <label><group>Tipo</group><text>Córner Corto</text></label>
    </instance>
    <instance>
      <ID>10</ID>
      <start>2172</start>
      <end>2178</end>
      <code>Tarjeta</code>
      <label><group>Team</group><text>Lomas Athletic</text></label>
      <label><group>Quarter</group><text>Q3</text></label>
      <label><group>Color</group><text>Amarilla</text></label>
    </instance>
    <instance>
      <ID>11</ID>
      <start>2315</start>
      <end>2322</end>
      <code>Ingreso al Área</code>
      <label><group>Team</group><text>GEBA</text></label>
      <label><group>Quarter</group><text>Q3</text></label>
    </instance>
    <instance>
      <ID>12</ID>
      <start>2322</start>
      <end>2330</end>
      <code>Gol</code>
      <label><group>Team</group><text>GEBA</text></label>
      <label><group>Quarter</group><text>Q3</text></label>
    </instance>
    <instance>
      <ID>13</ID>
      <start>3158</start>
      <end>3168</end>
      <code>Córner Corto</code>
      <label><group>Team</group><text>Lomas Athletic</text></label>
      <label><group>Quarter</group><text>Q4</text></label>
      <label><group>Ejecución</group><text>Variante</text></label>
      <label><group>Resultado</group><text>Bloqueado</text></label>
      <label><group>Bloqueo</group><text>Primer salidor</text></label>
    </instance>
    <instance>
      <ID>14</ID>
      <start>3240</start>
      <end>3248</end>
      <code>Tarjeta</code>
      <label><group>Team</group><text>GEBA</text></label>
      <label><group>Quarter</group><text>Q4</text></label>
      <label><group>Color</group><text>Verde</text></label>
    </instance>
  </ALL_INSTANCES>
</file>`;
