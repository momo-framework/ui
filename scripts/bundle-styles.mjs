import { bundle } from 'lightningcss'

export const bundleStyles = filename => new TextDecoder().decode(bundle({ filename, minify: true }).code)
