<img align="right" src="public/puff.svg" width="114" alt="">

# Pedómetro

[English](README.md) · [Русский](README.ru-RU.md) · **Español** · [Bahasa Indonesia](README.id-ID.md) · [简体中文](README.zh-CN.md)

**Un pedo, cuatro platos.** Graba unos segundos y descubre qué comiste hoy. ¿Sopa de guisantes con música dentro? ¿Un poco de caviar de escorpión hambriento? El gato quiere que conste en acta que él no fue.

**[Probar el Pedómetro →](https://msartaev.github.io/pukoskop/es.html)**

## Cómo probarlo

1. Pulsa **Probar con sonido** para escuchar la demo sin usar el micrófono. Sube el volumen bajo tu responsabilidad.
2. Para obtener tu propio informe, pulsa **Grabar un pedo**. Tienes siete segundos. Pulsa **Listo** para terminar antes o elige un archivo de audio de hasta un minuto y 10 MB.
3. Consulta la duración, el pico de la señal y el número de ráfagas junto a tu menú. Puedes cambiar de idioma en la pantalla de resultados. La escena, los platos y las porciones se mantienen.

**Compartir** envía una imagen PNG de 1080 × 1350 con el mensaje «¡Prueba el Pedómetro!» y un enlace a la versión que estás usando. Si la aplicación de mensajería omite el texto, pulsa **Copiar invitación con enlace**. Si el navegador no permite compartir archivos, puedes descargar la tarjeta.

## Qué se queda en tu dispositivo

El navegador procesa el audio en memoria. Si sales de la pestaña, la grabación se detiene. El Pedómetro no sube el audio a ningún servidor ni guarda tus informes. Si el almacenamiento local está disponible, recuerda tu idioma y los números de las escenas recientes. La [página principal](https://msartaev.github.io/pukoskop/) usa primero tu preferencia, después los idiomas del navegador y, en último lugar, el inglés. Un enlace compartido abre su propia versión sin cambiar tu preferencia.

El total público incluye los informes de grabaciones y archivos, sin las demos. Solo la versión de GitHub Pages envía el tipo de acción al contador. Se guardan totales diarios según la hora de Moscú de visitas, informes completados (incluidas las demos), inicios de la demo y toques en Compartir. El navegador recuerda la última apertura y agrupa las aperturas separadas por menos de 30 minutos en una visita.

La aplicación es gratuita y no requiere una cuenta. Para mostrar el enlace opcional de apoyo, añade un perfil público de Boosty en [src/config.ts](src/config.ts) y vuelve a compilar el proyecto.

## Cómo funciona

- El analizador mide el pico de la señal en dBFS y calcula la amplitud eficaz en intervalos de 20 ms. Una pausa de al menos 120 ms separa dos ráfagas.
- Hay siete categorías de sonido con ocho escenas cada una. En cada categoría se barajan las escenas sin repetirlas durante la ronda. Al iniciar una ronda se evitan las cuatro últimas. La demo alterna siete sonidos sintetizados y varía el tono y el timbre.
- La despensa reúne 32 grupos de ocho alimentos y ocho preparaciones, con un total de 2048 combinaciones. El mismo audio produce el mismo menú y los mismos pesos. Las dos primeras demos tienen menús especiales. Las cuatro porciones juntas pesan como máximo 5 kg.

## Ejecución local

Necesitas Node.js 20 o posterior, npm y un servidor web local. Con Python 3 instalado, ejecuta estos comandos desde la raíz del repositorio.

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

Abre la [aplicación local](http://127.0.0.1:8080/dist/es.html) o la [prueba de audio](http://127.0.0.1:8080/tests/audio.html). La prueba usa una señal sintética y un archivo WAV sin solicitar acceso al micrófono. La grabación en directo requiere HTTPS o localhost.

| Comando | Función |
| --- | --- |
| `npm run typecheck` | Comprobar los tipos de TypeScript en modo estricto sin generar archivos |
| `npm run build` | Compilar la aplicación y las páginas de los cinco idiomas en `dist/` |
| `npm test` | Compilar y ejecutar las pruebas de Node.js |
| `npm run deploy` | Ejecutar las pruebas y publicar en `gh-pages` |

El código fuente está en `main`. GitHub Pages publica la raíz de la rama `gh-pages`. Guarda tus cambios en un commit antes de publicar. El script comprueba la dirección del repositorio y el estado del directorio de trabajo, clona la rama de publicación en una carpeta temporal y envía los cambios sin reescribir el historial. Necesitas permisos de escritura.

## Guía del proyecto

- [audio.ts](src/audio.ts) y [capture.ts](src/capture.ts) gestionan la entrada. [sound.ts](src/sound.ts) analiza la señal, genera los sonidos de la demo y elige las porciones.
- [events.ts](src/events.ts) y [pantry.ts](src/pantry.ts) contienen las escenas y las recetas. Mantén el orden original de las entradas en [en.ts](src/en.ts), [es.ts](src/es.ts), [id.ts](src/id.ts) y [zh.ts](src/zh.ts).
- [copy.ts](src/copy.ts), [language.ts](src/language.ts) y [reports.ts](src/reports.ts) se encargan de las traducciones y la selección del idioma.
- [app.ts](src/app.ts), [display.ts](src/display.ts), [card.ts](src/card.ts) y [share.ts](src/share.ts) gestionan la interfaz, la forma de onda, la tarjeta y la invitación. La aplicación no tiene dependencias en tiempo de ejecución.

## Fuentes y licencias

Algunos nombres de alimentos y valores energéticos proceden de [FoodData Central, SR Legacy, abril de 2018](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip), del Departamento de Agricultura de Estados Unidos. Licencia CC0 1.0. Consulta del 16 de diciembre de 2026. Cuando existe una referencia, el tercer campo del alimento contiene su FDC ID. La energía corresponde al nutriente 1008. El catálogo se incluye en la aplicación.

La fuente Manrope se distribuye bajo la licencia [SIL Open Font License 1.1](public/OFL.txt).
