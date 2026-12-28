# playoffs-datos

Datos de resultados y clasificación para una web personal. La página lee `datos.json` al abrirse.

- `jornadaActual`: jornada que se muestra. Solo avanza cuando la jornada está completa.
- `partidos`: [jornada, fecha, hora de Nueva York, visitante, puntos, local, puntos]
- `marcas`: X clasificado, Y campeón de división, Z nº 1 asegurado. `eliminados`: se acumulan por jornada.
- `probabilidad`: fuente "NFL.com" o "estimación" (simulación propia). `influencia`: simulación propia.
- `playoffs`: [WC | DIV | CONF | SB, visitante, puntos, local, puntos]

Actualizar: `python3 calculo/actualizar.py` (la cabecera del archivo explica las opciones).

Resultados: [nflverse](https://github.com/nflverse/nfldata).
