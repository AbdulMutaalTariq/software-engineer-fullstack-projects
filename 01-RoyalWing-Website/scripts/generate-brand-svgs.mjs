import fs from "fs";
import path from "path";
import {
  siAudi,
  siAstonmartin,
  siBentley,
  siBmw,
  siFerrari,
  siFord,
  siLamborghini,
  siMclaren,
  siPorsche,
} from "simple-icons";

const map = {
  bmw: siBmw,
  audi: siAudi,
  porsche: siPorsche,
  ford: siFord,
  bentley: siBentley,
  "aston-martin": siAstonmartin,
  mclaren: siMclaren,
  ferrari: siFerrari,
  lamborghini: siLamborghini,
};

const outDir = path.join("public", "assets", "brands");

for (const [file, icon] of Object.entries(map)) {
  const svg = `<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>${icon.title}</title><path d="${icon.path}" fill="#${icon.hex}"/></svg>`;
  fs.writeFileSync(path.join(outDir, `${file}.svg`), svg);
  console.log(`${file}.svg`);
}
