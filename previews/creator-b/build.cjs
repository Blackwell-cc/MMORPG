const fs = require("node:fs"),
  esbuild = require("esbuild");
const { resolve } = require("node:path");
const root = resolve(__dirname, "../..");
const font = fs.readFileSync(root + "/packages/client/public/art/v62/fonts/Prompt-SemiBold.ttf").toString("base64");
esbuild
  .build({
    entryPoints: [__dirname + "/try.ts"],
    bundle: true,
    write: false,
    minify: true,
    alias: { "@upclass/shared": root + "/packages/shared/src" },
    plugins: [
      {
        name: "rawCSS",
        setup(api) {
          api.onResolve({ filter: /^\/art\/.*\.png\?url$/ }, ({ path }) => ({
            path: resolve(root, "packages/client/public", path.slice(1, -4)),
          }));
          api.onResolve({ filter: /css\?raw$/ }, (args) => ({
            path: resolve(args.resolveDir, args.path.slice(0, -4)),
            namespace: "rawcss",
          }));
          api.onLoad({ filter: /.*/, namespace: "rawcss" }, (args) => ({
            contents: fs.readFileSync(args.path, "utf8"),
            loader: "text",
          }));
        },
      },
    ],
    loader: { ".png": "dataurl", ".webp": "dataurl" },
  })
  .then((out) => {
    fs.writeFileSync(
      process.argv[2] || __dirname + "/try.html",
      `<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UPCLASS · สร้างตัวละคร</title>
<style>@font-face{font-family:Prompt;src:url(data:font/ttf;base64,${font})}body{margin:0;background:#152b1f}dialog{font:16px Prompt;color:#fff3db;background:#16362d;border:1px solid #d8ad68;text-align:center;border-radius:18px;max-width:82vw}dialog::backdrop{background:#0b241dc7}dialog img{display:block;margin:auto;height:42vh;max-width:78vw;object-fit:contain}dialog button{cursor:pointer;font:inherit;border:none;background:#ffda89;border-radius:10px;padding:8px 26px}</style><body><dialog><strong></strong><img alt=""><p></p><form method="dialog"><button></button></form></dialog><script>${out.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script></body></html>`,
    );
  });
