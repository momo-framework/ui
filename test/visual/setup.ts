import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/noto-sans/400.css'
import '@fontsource/noto-sans/600.css'
import '../../src/styles/index.css'

const still = document.createElement('style')
still.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }'
document.head.append(still)
