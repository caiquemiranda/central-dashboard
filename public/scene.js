// Paisagem determinística desenhada em camadas, sem imagens externas.
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
function paint() {
  let seed = 7482;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const w = 1400,
    h = 240;
  canvas.width = w * 2;
  canvas.height = h * 2;
  ctx.scale(2, 2);
  function gradient(y, end, colors) {
    const g = ctx.createLinearGradient(0, y, 0, end);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  }
  ctx.fillStyle = gradient(0, 170, ["#bcded4", "#fee8c5", "#ffd290"]);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff5ca";
  ctx.beginPath();
  ctx.arc(969, 86, 38, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = "#fff8df42";
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * 110, rand() * 94, rand() * 2, 0, 0, 7);
    ctx.fill();
  }
  function pine(x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    for (const d of [-1, 1]) {
      ctx.moveTo(x, y - size);
      for (let j = 1; j <= 11; j++) {
        const r = size * j * (0.012 + rand() * 0.011);
        ctx.lineTo(x + d * r, y - size + (j * size) / 11);
        ctx.lineTo(x + d * r * 0.36, y - size + ((j - 0.85) * size) / 11);
      }
      ctx.lineTo(x, y);
      ctx.closePath();
    }
    ctx.fill();
  }
  function ridge(points, color, trees = 0) {
    ctx.fillStyle = color;
    let r = 0;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i];
      for (let x = a; x < c; x++) {
        r = r * 0.87 + (rand() - 0.5) * 2.7;
        const y = b + ((d - b) * (x - a)) / (c - a) + r;
        ctx.fillRect(x, y, 1.1, h);
        if (trees && rand() < 0.42) pine(x, y + 2, rand() * trees + 3);
      }
    }
  }
  ridge(
    [
      [0, 100],
      [650, 120],
      [795, 57],
      [841, 89],
      [886, 69],
      [983, 119],
      [1080, 65],
      [1110, 73],
      [1201, 28],
      [1400, 88],
    ],
    "#a9bcab",
  );
  ridge(
    [
      [0, 90],
      [567, 150],
      [746, 88],
      [818, 126],
      [865, 113],
      [963, 145],
      [1175, 75],
      [1250, 92],
      [1400, 46],
    ],
    "#80a89b",
  );
  ridge(
    [
      [0, 120],
      [581, 72],
      [685, 107],
      [718, 106],
      [897, 164],
      [977, 155],
      [1120, 117],
      [1249, 65],
      [1400, 38],
    ],
    "#538e82",
    5,
  );
  ctx.fillStyle = gradient(119, 164, ["#ffeece00", "#ffeac68f"]);
  ctx.fillRect(0, 119, w, 46);
  ctx.fillStyle = gradient(164, 240, ["#eddcb0", "#98c4b4", "#4f9587"]);
  ctx.fillRect(0, 164, w, 76);
  for (let i = 0; i < 470; i++) {
    ctx.fillStyle = rand() > 0.5 ? "#fff4cf85" : "#44655628";
    ctx.fillRect(
      770 + rand() * 390,
      164 + rand() * 76,
      rand() * 45,
      rand() * 1.8,
    );
  }
  ridge(
    [
      [0, 150],
      [560, 118],
      [669, 138],
      [752, 150],
      [884, 181],
      [910, 192],
      [920, 242],
      [1400, 260],
    ],
    "#32776b",
    14,
  );
  ridge(
    [
      [0, 280],
      [956, 248],
      [1004, 189],
      [1102, 165],
      [1165, 128],
      [1225, 118],
      [1400, 47],
    ],
    "#216256",
    20,
  );
  ridge(
    [
      [0, 120],
      [599, 142],
      [704, 189],
      [817, 217],
      [860, 250],
      [1000, 260],
      [1092, 211],
      [1163, 192],
      [1345, 137],
      [1400, 112],
    ],
    "#114f43",
    42,
  );
  ctx.fillStyle = "#0c4139";
  for (let i = 0; i < 60; i++)
    pine(1180 + rand() * 240, 255, 55 + rand() * 145);
  for (let i = 0; i < 55; i++) pine(440 + rand() * 252, 252, rand() * 114 + 20);
  for (const [x, y, s] of [
    [840, 47, 9],
    [873, 35, 6],
    [896, 52, 5],
    [815, 63, 5],
  ]) {
    ctx.strokeStyle = "#365949";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x - s, y - 3);
    ctx.quadraticCurveTo(x - 3, y - 3, x, y + 2);
    ctx.quadraticCurveTo(x + 3, y - 4, x + s, y - 4);
    ctx.stroke();
  }
  const data = ctx.getImageData(0, 0, w * 2, h * 2);
  for (let i = 0; i < data.data.length; i += 4) {
    const noise = (rand() - 0.5) * 14;
    for (let j = 0; j < 3; j++) data.data[i + j] += noise;
  }
  ctx.putImageData(data, 0, 0);
}
paint();
