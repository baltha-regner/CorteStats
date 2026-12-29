/**
 * Partido de ejemplo realista de Hockey sobre Césped (4 cuartos de 15 minutos)
 * Lomas Athletic 3 - 2 GEBA · Metropolitano A · Fecha 12
 *
 * Distribución (91 eventos):
 * - Lomas Athletic: 3 goles (Q1 08', Q2 24', Q4 53'), 24 ingresos al área,
 *   13 tiros al arco, 7 córners cortos (2 convertidos = 29%), 2 tarjetas (1 verde, 1 amarilla).
 * - GEBA: 2 goles (Q2 28', Q3 39'), 21 ingresos al área,
 *   11 tiros al arco, 5 córners cortos (1 convertido = 20%), 3 tarjetas (2 verdes, 1 amarilla).
 */
export const SAMPLE_MATCH_CSV = `Start,Quarter,Team,Category,Descriptors
00:45,Q1,Lomas Athletic,Ingreso al Área,Izquierda
01:55,Q1,GEBA,Ingreso al Área,Derecha
02:40,Q1,Lomas Athletic,Ingreso al Área,Centro
03:05,Q1,Lomas Athletic,Tiro al Arco,Derecha;Atajada
04:18,Q1,Lomas Athletic,Ingreso al Área,Derecha
04:32,Q1,Lomas Athletic,Córner Corto,Arrastrada;Atajada
05:40,Q1,GEBA,Ingreso al Área,Centro
06:00,Q1,GEBA,Tiro al Arco,Desviado
06:55,Q1,Lomas Athletic,Ingreso al Área,Izquierda
07:10,Q1,Lomas Athletic,Córner Corto,Arrastrada;Convertido
07:16,Q1,Lomas Athletic,Gol,Córner Corto;PC
08:30,Q1,Lomas Athletic,Ingreso al Área,Centro
08:48,Q1,Lomas Athletic,Tiro al Arco,Atajada
09:50,Q1,GEBA,Ingreso al Área,Izquierda
10:45,Q1,Lomas Athletic,Ingreso al Área,Derecha
11:12,Q1,Lomas Athletic,Tiro al Arco,Rebote
11:58,Q1,GEBA,Tarjeta,Verde;Obstrucción
12:30,Q1,Lomas Athletic,Ingreso al Área,Centro
13:20,Q1,GEBA,Ingreso al Área,Derecha
13:38,Q1,GEBA,Tiro al Arco,Atajada
14:25,Q1,Lomas Athletic,Ingreso al Área,Derecha
15:50,Q2,GEBA,Ingreso al Área,Centro
16:08,Q2,GEBA,Tiro al Arco,Desviado
17:12,Q2,Lomas Athletic,Ingreso al Área,Izquierda
17:26,Q2,Lomas Athletic,Córner Corto,Variante;Bloqueado
18:45,Q2,GEBA,Ingreso al Área,Derecha
19:02,Q2,GEBA,Córner Corto,Arrastrada;Atajada
20:15,Q2,Lomas Athletic,Ingreso al Área,Derecha
20:30,Q2,Lomas Athletic,Tiro al Arco,Atajada
21:40,Q2,Lomas Athletic,Tarjeta,Verde;Reclamo
22:30,Q2,GEBA,Ingreso al Área,Izquierda
22:55,Q2,GEBA,Tiro al Arco,Atajada
23:18,Q2,Lomas Athletic,Ingreso al Área,Centro
23:32,Q2,Lomas Athletic,Tiro al Arco,Revés
23:36,Q2,Lomas Athletic,Gol,Jugada;Revés
24:50,Q2,Lomas Athletic,Ingreso al Área,Derecha
25:10,Q2,Lomas Athletic,Córner Corto,Arrastrada;Palo
26:05,Q2,GEBA,Ingreso al Área,Centro
26:28,Q2,GEBA,Córner Corto,Variante;Atajada
27:18,Q2,GEBA,Ingreso al Área,Derecha
27:32,Q2,GEBA,Córner Corto,Arrastrada;Convertido
27:38,Q2,GEBA,Gol,Córner Corto;PC
28:40,Q2,Lomas Athletic,Ingreso al Área,Izquierda
29:15,Q2,Lomas Athletic,Tiro al Arco,Desviado
29:45,Q2,GEBA,Ingreso al Área,Centro
30:40,Q3,GEBA,Ingreso al Área,Derecha
31:02,Q3,GEBA,Tiro al Arco,Atajada
32:10,Q3,GEBA,Ingreso al Área,Izquierda
32:28,Q3,GEBA,Tiro al Arco,Palo
33:35,Q3,Lomas Athletic,Ingreso al Área,Centro
33:55,Q3,Lomas Athletic,Tiro al Arco,Atajada
34:40,Q3,GEBA,Ingreso al Área,Centro
35:05,Q3,GEBA,Córner Corto,Arrastrada;Bloqueado
36:12,Q3,Lomas Athletic,Tarjeta,Amarilla;Infracción área
37:05,Q3,GEBA,Ingreso al Área,Derecha
37:28,Q3,GEBA,Tiro al Arco,Atajada
38:15,Q3,GEBA,Ingreso al Área,Centro
38:38,Q3,GEBA,Tiro al Arco,Desvío
38:42,Q3,GEBA,Gol,Jugada;Desvío
40:10,Q3,Lomas Athletic,Ingreso al Área,Izquierda
40:30,Q3,Lomas Athletic,Tiro al Arco,Atajada
41:20,Q3,GEBA,Ingreso al Área,Izquierda
42:10,Q3,GEBA,Ingreso al Área,Derecha
42:35,Q3,GEBA,Tiro al Arco,Desviado
43:15,Q3,Lomas Athletic,Ingreso al Área,Derecha
43:50,Q3,GEBA,Tarjeta,Verde;Distancia
44:30,Q3,GEBA,Ingreso al Área,Centro
45:42,Q4,Lomas Athletic,Ingreso al Área,Derecha
46:02,Q4,Lomas Athletic,Tiro al Arco,Atajada
46:55,Q4,Lomas Athletic,Ingreso al Área,Centro
47:12,Q4,Lomas Athletic,Córner Corto,Variante;Bloqueado
48:10,Q4,GEBA,Ingreso al Área,Izquierda
48:32,Q4,GEBA,Tiro al Arco,Atajada
49:20,Q4,Lomas Athletic,Ingreso al Área,Izquierda
49:38,Q4,Lomas Athletic,Tiro al Arco,Palo
50:30,Q4,Lomas Athletic,Ingreso al Área,Centro
50:55,Q4,Lomas Athletic,Córner Corto,Arrastrada;Atajada
51:45,Q4,GEBA,Tarjeta,Amarilla;Juego brusco
52:20,Q4,Lomas Athletic,Ingreso al Área,Derecha
52:38,Q4,Lomas Athletic,Córner Corto,Arrastrada;Convertido
52:45,Q4,Lomas Athletic,Gol,Córner Corto;PC
54:05,Q4,GEBA,Ingreso al Área,Centro
54:25,Q4,GEBA,Córner Corto,Arrastrada;Atajada
55:18,Q4,Lomas Athletic,Ingreso al Área,Izquierda
55:36,Q4,Lomas Athletic,Tiro al Arco,Atajada
56:20,Q4,GEBA,Ingreso al Área,Derecha
56:40,Q4,GEBA,Tiro al Arco,Bloqueado
57:12,Q4,Lomas Athletic,Ingreso al Área,Centro
57:30,Q4,Lomas Athletic,Tiro al Arco,Desviado
58:10,Q4,Lomas Athletic,Ingreso al Área,Derecha
58:42,Q4,Lomas Athletic,Tiro al Arco,Atajada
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
      <label><group>Zona</group><text>Centro</text></label>
    </instance>
    <instance>
      <ID>2</ID>
      <start>185</start>
      <end>192</end>
      <code>Tiro al Arco</code>
      <label><group>Team</group><text>Lomas Athletic</text></label>
      <label><group>Quarter</group><text>Q1</text></label>
    </instance>
    <instance>
      <ID>3</ID>
      <start>430</start>
      <end>442</end>
      <code>Córner Corto</code>
      <label><group>Team</group><text>Lomas Athletic</text></label>
      <label><group>Quarter</group><text>Q1</text></label>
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
      <label><group>Resultado</group><text>Atajada</text></label>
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
      <label><group>Resultado</group><text>Atajada</text></label>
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
