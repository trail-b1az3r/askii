enum AsciiRenderMode {
    //% block="colored"
    Colored,
    //% block="black and white"
    Monochrome
}

enum AsciiResolution {
    //% block="80 x 60 (default)"
    Default80x60,
    //% block="160 x 120 (maximum)"
    Maximum160x120
}

namespace asciiScreen {
    const SCREEN_WIDTH = 160
    const SCREEN_HEIGHT = 120
    const UNICODE_COUNT = 132
    const UNICODE_START = 0x2800

    // Approximate luminance of the standard Arcade 16-color palette.
    const LUMINANCE = [
        0, 255, 76, 174,
        145, 236, 123, 170,
        29, 218, 91, 67,
        54, 105, 92, 0
    ]

    // RGB values used for ANSI-colored serial output.
    const RED = [
        0, 255, 255, 255, 255, 255, 255, 255,
        128, 255, 128, 128, 128, 128, 128, 0
    ]
    const GREEN = [
        0, 255, 33, 102, 140, 171, 255, 255,
        0, 128, 0, 128, 128, 0, 128, 0
    ]
    const BLUE = [
        0, 255, 33, 60, 0, 0, 0, 255,
        128, 0, 128, 0, 128, 128, 128, 0
    ]

    const ANSI_RESET = "\x1b[0m"

    let asciiPrepared = false
    let lastFrameTime = 0
    let asciiFrame: Image = null

    function paletteIndex(color: number): number {
        return Math.min(15, Math.max(0, color))
    }

    function brightness(color: number): number {
        return LUMINANCE[paletteIndex(color)]
    }

    function unicodeGlyphIndex(level: number): number {
        return Math.min(UNICODE_COUNT - 1,
            Math.max(0, Math.idiv(level * (UNICODE_COUNT - 1), 255)))
    }

    function unicodeCharacter(level: number): string {
        return String.fromCharCode(UNICODE_START + unicodeGlyphIndex(level))
    }

    function ansiColor(color: number): string {
        const index = paletteIndex(color)
        return "\x1b[38;2;"
            + RED[index] + ";"
            + GREEN[index] + ";"
            + BLUE[index] + "m"
    }

    function outputWidth(resolution: AsciiResolution): number {
        return resolution == AsciiResolution.Maximum160x120 ? 160 : 80
    }

    function outputHeight(resolution: AsciiResolution): number {
        return resolution == AsciiResolution.Maximum160x120 ? 120 : 60
    }

    function samplePixel(source: Image, column: number, row: number,
        columns: number, rows: number): number {
        const sourceX = Math.min(SCREEN_WIDTH - 1,
            Math.idiv(column * SCREEN_WIDTH, columns))
        const sourceY = Math.min(SCREEN_HEIGHT - 1,
            Math.idiv(row * SCREEN_HEIGHT, rows))
        return paletteIndex(source.getPixel(sourceX, sourceY))
    }

    /*
     * Map one of the 132 Unicode Braille characters to its eight-dot bitmap.
     * The Braille code point is also emitted by renderAsAscii() for terminals.
     */
    function brailleMask(level: number): number {
        // Braille Unicode U+2800 + N encodes the dot mask N.
        // Keep this identical to unicodeCharacter() so the on-screen
        // bitmap glyph matches the Unicode character sent to the console.
        return unicodeGlyphIndex(level)
    }

    /*
     * Braille dot positions in a 2-column by 4-row cell:
     * left column: dots 1, 2, 3, 7
     * right column: dots 4, 5, 6, 8
     */
    function drawBrailleGlyph(target: Image, x: number, y: number,
        mask: number, color: number): void {
        const dotX = [0, 0, 0, 1, 1, 1, 0, 1]
        const dotY = [0, 1, 2, 0, 1, 2, 3, 3]

        for (let dot = 0; dot < 8; dot++) {
            if ((mask & (1 << dot)) != 0) {
                target.setPixel(x + dotX[dot], y + dotY[dot], color)
            }
        }
    }

    /*
     * Build an 80x30 Braille display. Each character cell represents a
     * 2x4 pixel region of the original 160x120 framebuffer.
     */
    function buildScreenFrame(source: Image): void {
        if (!asciiFrame) {
            asciiFrame = image.create(SCREEN_WIDTH, SCREEN_HEIGHT)
        }

        asciiFrame.fill(15)

        for (let row = 0; row < 30; row++) {
            for (let column = 0; column < 80; column++) {
                let totalBrightness = 0
                let colorTotal = 0

                for (let dy = 0; dy < 4; dy++) {
                    for (let dx = 0; dx < 2; dx++) {
                        const color = paletteIndex(
                            source.getPixel(column * 2 + dx, row * 4 + dy)
                        )
                        totalBrightness += brightness(color)
                        colorTotal += color
                    }
                }

                const average = Math.idiv(totalBrightness, 8)
                const averageColor = paletteIndex(Math.idiv(colorTotal, 8))
                const mask = brailleMask(average)

                drawBrailleGlyph(
                    asciiFrame,
                    column * 2,
                    row * 4,
                    mask,
                    averageColor == 0 ? 1 : averageColor
                )
            }
        }
    }

    /**
     * Prepare and activate the custom on-screen Braille renderer.
     * Call once near the beginning of the game.
     */
    //% block="prepare ASCII assets"
    //% weight=100
    //% group="ASCII display"
    export function prepareAsciiAssets(): void {
        if (asciiPrepared) return

        asciiPrepared = true
        asciiFrame = image.create(SCREEN_WIDTH, SCREEN_HEIGHT)
        asciiFrame.fill(15)

        game.onShade(function () {
            if (!asciiPrepared) return

            // Convert at 10 FPS to leave time for normal game logic.
            const now = control.millis()
            if (now - lastFrameTime >= 100) {
                lastFrameTime = now

                // Capture the game after its sprites have been drawn.
                const source = image.screenImage()
                buildScreenFrame(source)
            }

            // Draw one cached image per shade pass, rather than thousands
            // of individual text or pixel drawing operations.
            screen.drawImage(asciiFrame, 0, 0)
        })
    }

    /**
     * Print the framebuffer as Unicode Braille text to the serial console.
     * 80x60 is the default sampling resolution; 160x120 is the maximum.
     */
    //% block="render entire game as ASCII text $mode at $resolution"
    //% mode.defl=AsciiRenderMode.Colored
    //% resolution.defl=AsciiResolution.Default80x60
    //% weight=90
    //% group="ASCII display"
    export function renderAsAscii(mode: AsciiRenderMode,
        resolution: AsciiResolution): void {

        const columns = outputWidth(resolution)
        const rows = outputHeight(resolution)
        const source = image.screenImage()
        let output = ""

        for (let row = 0; row < rows; row++) {
            let line = ""

            for (let column = 0; column < columns; column++) {
                const color = samplePixel(
                    source, column, row, columns, rows
                )
                const character = unicodeCharacter(brightness(color))

                if (mode == AsciiRenderMode.Colored) {
                    line += ansiColor(color) + character
                } else {
                    line += character
                }
            }

            if (mode == AsciiRenderMode.Colored) {
                line += ANSI_RESET
            }

            output += line + "\n"
        }

        console.log(output)
    }
}

/**
 * Frame update blocks.
 */
//% block="Frame"
//% weight=100
//% blockNamespace="frameUpdate"
namespace frameUpdate {
    /**
     * Register a handler that runs on every game update.
     */
    //% block="on frame update"
    //% draggableParameters
    //% weight=100
    //% group="Frame"
    export function onFrameUpdate(handler: () => void): void {
        game.onUpdate(function () {
            handler()
        })
    }
}
