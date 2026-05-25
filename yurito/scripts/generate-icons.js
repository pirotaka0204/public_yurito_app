import sharp from 'sharp'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const publicDir = join(__dirname, '../public')

const sizes = [192, 512]

async function generateIcons() {
  try {
    for (const size of sizes) {
      await sharp(join(publicDir, 'favicon.svg'))
        .resize(size, size, { fit: 'contain', background: { r: 245, g: 240, b: 232, alpha: 1 } })
        .png()
        .toFile(join(publicDir, `icon-${size}x${size}.png`))
      console.log(`Generated icon-${size}x${size}.png`)
    }
    console.log('All icons generated successfully')
  } catch (error) {
    console.error('Error generating icons:', error)
    process.exit(1)
  }
}

generateIcons()
