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
    const UNICODE_COUNT = 132
    const UNICODE_START = 0x2800

    let asciiPrepared = false
    let asciiMode = true
    const UNICODE_FONT_WIDTH = 5
const UNICODE_FONT_HEIGHT = 5

let unicodeFontReady = false
let unicodeFont: Image[] = []

function prepareUnicodeFont(): void {
    if (unicodeFontReady) return

    unicodeFontReady = true

    for (let i = 0; i < 132; i++) {
        let glyph = image.create(
            UNICODE_FONT_WIDTH,
            UNICODE_FONT_HEIGHT
        )

        // Braille uses a 2x4 dot matrix.
        let code = i

        for (let dot = 0; dot < 8; dot++) {
            if ((code & (1 << dot)) != 0) {
                let x = dot == 0 || dot == 1 || dot == 2 || dot == 6 ? 0 : 1
                let y = dot < 3 ? dot : dot == 3 ? 3 :
                    dot == 4 ? 0 : dot == 5 ? 1 : dot == 6 ? 2 : 3

                glyph.setPixel(x, y, 1)
            }
        }

        unicodeFont.push(glyph)
    }
}

function printUnicodeGlyph(
    target: Image,
    index: number,
    x: number,
    y: number,
    color: number
): void {
    prepareUnicodeFont()

    let glyph = unicodeFont[index % 132]

    for (let gy = 0; gy < 5; gy++) {
        for (let gx = 0; gx < 2; gx++) {
            if (glyph.getPixel(gx, gy) != 0) {
                target.setPixel(x + gx, y + gy, color)
            }
        }
    }
}

    function unicodeCharacter(level: number): string {
        let index = Math.idiv(level * (UNICODE_COUNT - 1), 255)
        return String.fromCharCode(UNICODE_START + index)
    }
    const SCREEN_HEIGHT = 120
    /**
     * Prepare ASCII rendering assets and initialize the ASCII renderer.
     */
    //% block="prepare ASCII assets"
    //% weight=100
    let asciiPrepared = false
    let asciiOverlay: Sprite = null
    let asciiOverlayKind = 0

    /**
     * Prepare and activate the full-screen ASCII renderer.
     */
    //% block="prepare ASCII assets"
    //% weight=100
    //% group="ASCII display"
/**
 * Take over the rendered game screen.
 */
//% block="prepare ASCII assets"
//% weight=100
//% group="ASCII display"
export function prepareAsciiAssets(): void {
    if (asciiPrepared) return
    prepareUnicodeFont()

    asciiPrepared = true
    asciiMode = true

    game.onShade(function () {
        if (!asciiPrepared || !asciiMode) return

        // Capture the current frame after sprites have rendered.
        let source = image.screenImage()

        // Completely cover the original game screen.
        screen.fill(15)

        // On-screen preview: 32 x 24 characters.
        for (let y = 0; y < 24; y++) {
            for (let x = 0; x < 32; x++) {
                let color = source.getPixel(x * 5 + 2, y * 5 + 2)
                let level = brightness(color)

                // Unicode Braille character for terminal output.
                let glyph = unicodeCharacter(level)

                // Arcade's built-in font has limited Unicode support.
                // Use the ASCII fallback for reliable on-screen rendering.
                let displayGlyph = characterFor(level)

                screen.print(
                    displayGlyph,
                    x * 5,
                    y * 5,
                    color == 0 ? 1 : color,
                    image.font5
                )
            }
        }
    })
}

        asciiOverlay.setPosition(80, 60)
        asciiOverlay.setFlag(SpriteFlag.Ghost, true)
        asciiOverlay.setFlag(SpriteFlag.RelativeToCamera, true)
        asciiOverlay.z = 32767

        game.onUpdate(function () {
            if (!asciiPrepared || !asciiOverlay) return

            // Capture the game framebuffer.
            asciiOverlay.setFlag(SpriteFlag.Invisible, true)
            let source = image.screenImage()

            // Create an opaque ASCII display.
            let frame = image.create(160, 120)
            frame.fill(15)

            // 32 x 24 characters, using 5x5 font.
            for (let y = 0; y < 24; y++) {
                for (let x = 0; x < 32; x++) {
                    let color = source.getPixel(x * 5 + 2, y * 5 + 2)
                    let glyph = characterFor(brightness(color))

                    frame.print(
                        glyph,
                        x * 5,
                        y * 5,
                        color == 0 ? 15 : color,
                        image.font5
                    )
                }
            }

            asciiOverlay.setImage(frame)
            asciiOverlay.setFlag(SpriteFlag.Invisible, false)
        })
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
