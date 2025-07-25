const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { glob } = require("glob");

const folders = ["img", "images"];
const basePath = path.join(__dirname, "public", "assets");
const extensions = ["png", "jpg", "jpeg"];
const quality = 85;

async function convertImage(originalPath, outputPath) {
  try {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    await sharp(originalPath).webp({ quality }).toFile(outputPath);
    console.log(`✅ ${path.basename(originalPath)} → ${path.basename(outputPath)}`);
  } catch (err) {
    console.error(`❌ Error en ${originalPath}:`, err.message);
  }
}

(async () => {
  for (const folder of folders) {
    const inputDir = path.join(basePath, folder);
    const outputDir = path.join(basePath, `${folder}-webp`);

    const files = await glob(`${inputDir}/**/*.+(${extensions.join("|")})`);

    for (const file of files) {
      const relativePath = path.relative(inputDir, file);
      const outputPath = path.join(outputDir, relativePath).replace(/\.(png|jpe?g)$/i, ".webp");
      await convertImage(file, outputPath);
    }

    console.log(`🎯 Terminado: /public/assets/${folder} → /${folder}-webp`);
  }
})();
