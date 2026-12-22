import { renderToString } from 'vue/server-renderer'
import { createPage } from './app.ts'

console.log(await renderToString(createPage()))
