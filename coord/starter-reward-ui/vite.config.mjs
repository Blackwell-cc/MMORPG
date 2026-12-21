import {defineConfig} from "vite";import {fileURLToPath} from "node:url";
export default defineConfig({root:fileURLToPath(new URL("../../",import.meta.url)),define:{"process.env":"{}"},publicDir:process.env.UPCLASS_UI_ASSETS||"D:/upclass-wt/first-quest-1051/packages/client/public",server:{host:"127.0.0.1",port:5184,strictPort:true}});
