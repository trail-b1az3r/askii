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
    /**
     * Prepare ASCII rendering assets and initialize the ASCII renderer.
     */
    //% block="prepare ASCII assets"
    //% weight=100
    //% group="ASCII display"
    export function prepareAsciiAssets(): void {
        // Initialize the ASCII character density ramp.
        // Initialize palette lookup data.
        // Precalculate brightness values for all 16 Arcade colors.
        // Prepare the renderer for subsequent ASCII frame updates.

        for (let color = 0; color < 16; color++) {
            brightness(color)
        }

        // Ensure the framebuffer is available.
        image.screenImage()
    }
    // Characters are ordered from visually sparse to visually dense.
    const DENSITY = " .'`^\":,;Il!i~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"

    // Approximate luminance values for the standard 16-color Arcade palette.
    const LUMINANCE = [
        0, 255, 76, 174,
        145, 236, 123, 170,
        29, 218, 91, 67,
        54, 105, 92, 0
    ]

    // Standard Arcade palette RGB values, used to produce ANSI terminal colors.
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

    // ANSI escape sequences are understood by many terminal emulators.
    const ANSI_RESET = "\x1b[0m"

    /**
     * Return a safe palette index for a framebuffer pixel.
     */
    function paletteIndex(color: number): number {
        return Math.min(15, Math.max(0, color))
    }

    /**
     * Convert an Arcade palette color into an approximate brightness.
     */
    function brightness(color: number): number {
        return LUMINANCE[paletteIndex(color)]
    }

    /**
     * Select a character from the density ramp.
     * Dark pixels use sparse characters and bright pixels use dense ones.
     */
    function characterFor(level: number): string {
        const index = Math.idiv(level * (DENSITY.length - 1), 255)
        const safeIndex = Math.min(DENSITY.length - 1, Math.max(0, index))
        return DENSITY.charAt(safeIndex)
    }

    /**
     * Convert a palette index into an ANSI foreground color.
     * This makes colored mode useful in ANSI-compatible serial terminals.
     */
    function ansiColor(color: number): string {
        const index = paletteIndex(color)
        return "\x1b[38;2;"
            + RED[index] + ";"
            + GREEN[index] + ";"
            + BLUE[index] + "m"
    }

    /**
     * Determine the requested text resolution.
     */
    function outputWidth(resolution: AsciiResolution): number {
        if (resolution == AsciiResolution.Maximum160x120) {
            return 160
        }
        return 80
    }

    /**
     * Determine the requested text height.
     */
    function outputHeight(resolution: AsciiResolution): number {
        if (resolution == AsciiResolution.Maximum160x120) {
            return 120
        }
        return 60
    }

    /**
     * Sample one source pixel for one output character.
     * At 80x60, each output character represents a 2x2 source region.
     * At 160x120, each output character represents one source pixel.
     */
    function samplePixel(source: Image, column: number, row: number,
        columns: number, rows: number): number {
        const sourceX = Math.min(SCREEN_WIDTH - 1,
            Math.idiv(column * SCREEN_WIDTH, columns))
        const sourceY = Math.min(SCREEN_HEIGHT - 1,
            Math.idiv(row * SCREEN_HEIGHT, rows))
        return paletteIndex(source.getPixel(sourceX, sourceY))
    }

    /**
     * Convert one framebuffer pixel to an ASCII character.
     */
    function renderCharacter(color: number): string {
        return characterFor(brightness(color))
    }

    /**
     * Render the complete game framebuffer as ASCII text.
     *
     * 80x60 is the default output size.
     * 160x120 is the maximum output size.
     * Colored mode uses ANSI true-color escape sequences.
     * Black-and-white mode emits plain ASCII without color escapes.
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

        // Build a complete frame before printing it, so rows stay together.
        let output = ""

        for (let row = 0; row < rows; row++) {
            let line = ""

            for (let column = 0; column < columns; column++) {
                const color = samplePixel(source, column, row, columns, rows)
                const character = renderCharacter(color)

                if (mode == AsciiRenderMode.Colored) {
                    line += ansiColor(color) + character
                } else {
                    line += character
                }
            }

            // Reset ANSI color at the end of each row.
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
 *
 * Put game logic or the ASCII renderer inside this callback to run it
 * once for every MakeCode Arcade game update.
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
