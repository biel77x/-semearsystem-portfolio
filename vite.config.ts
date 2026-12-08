import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({command})=>({base:'./',plugins:[react(),{name:'demo-csp',apply:'build',transformIndexHtml(html){return html.replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\'; img-src \'self\' data:; connect-src \'none\'; font-src \'self\' data:; object-src \'none\'; base-uri \'none\'; form-action \'none\'">')}}],build:{sourcemap:false},server:{host:'127.0.0.1'}}));
