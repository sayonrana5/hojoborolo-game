import * as THREE from 'three';

let maxAnisotropy = 4;

export function setTextureAnisotropy(val: number) {
  maxAnisotropy = Math.max(1, val);
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Classic Indian hostel cream-and-speckle terrazzo mosaic floor */
export function createTerrazzoFloorTexture(repeatX = 5, repeatY = 5): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ddd5c4';
  ctx.fillRect(0, 0, size, size);

  // Subtle tile grid (2x2 tiles per canvas)
  ctx.strokeStyle = 'rgba(110, 98, 82, 0.32)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Terrazzo speckles
  const chipColors = ['#a89b86', '#7b8b87', '#c5b49b', '#6d6257', '#f0eadb', '#8d5b4c'];
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = chipColors[i % chipColors.length];
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1.5 + Math.random() * 4.2;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.5 + Math.random() * 0.6), Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/** Darker Kota stone / cement floor for hostel corridor */
export function createCorridorFloorTexture(repeatX = 12, repeatY = 2.5): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#75827c';
  ctx.fillRect(0, 0, size, size);

  // Tile variation
  const shades = ['#6d7a74', '#798780', '#707d77', '#7f8d86'];
  for (let tx = 0; tx < 2; tx++) {
    for (let ty = 0; ty < 2; ty++) {
      ctx.fillStyle = shades[(tx + ty * 2) % shades.length];
      ctx.fillRect(tx * 128 + 2, ty * 128 + 2, 124, 124);
    }
  }

  // Subtle stone grain
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,28,25,0.08)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 3, 2);
  }

  // Grout lines
  ctx.strokeStyle = 'rgba(42, 49, 46, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/** Iconic Indian hostel two-tone plaster wall (warm cream top + sage-teal dado + thin brown stripe) */
export function createHostelWallTexture(repeatX = 2, dadoHex = '#4b8681'): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Upper cream plaster
  ctx.fillStyle = '#efe6cf';
  ctx.fillRect(0, 0, w, h);

  // Subtle plaster texture
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(180,160,120,0.06)' : 'rgba(255,252,240,0.08)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 6, 4);
  }

  // Lower dado paint (bottom 38%)
  const dadoY = Math.floor(h * 0.62);
  ctx.fillStyle = dadoHex;
  ctx.fillRect(0, dadoY, w, h - dadoY);

  // Border stripe between upper cream & dado
  ctx.fillStyle = '#2d4b4a';
  ctx.fillRect(0, dadoY - 8, w, 10);

  // Dark skirting baseboard
  ctx.fillStyle = '#3f3831';
  ctx.fillRect(0, h - 22, w, 22);

  return finalizeTexture(canvas, repeatX, 1, true);
}

/** Warm teak wood grain texture for hostel beds, desks & doors */
export function createWoodTexture(baseHex = '#8d5d36', grainHex = '#5d381e', repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 38; i++) {
    ctx.globalAlpha = 0.16 + Math.random() * 0.22;
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    const y0 = (i / 38) * size;
    ctx.moveTo(0, y0);
    for (let x = 0; x <= size; x += 32) {
      ctx.lineTo(x, y0 + Math.sin(x * 0.03 + i) * 4);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/** Checked cotton Indian hostel bedsheet */
export function createBedsheetTexture(primary: string, stripe: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = stripe;
  for (let x = 0; x < size; x += 48) {
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x, 0, 12, size);
    ctx.fillRect(x + 22, 0, 4, size);
  }
  for (let y = 0; y < size; y += 48) {
    ctx.globalAlpha = 0.3;
    ctx.fillRect(0, y, size, 12);
    ctx.fillRect(0, y + 22, size, 4);
  }
  ctx.globalAlpha = 1;

  return finalizeTexture(canvas, 2, 3, true);
}

/** Laptop screen displaying hilarious main.c missing semicolon error */
export function createLaptopScreenTexture(fixed = false): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  // Top tab bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, 34);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 31, 140, 3);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('main.c', 22, 22);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('maths_notes.pdf', 165, 22);

  // Code lines
  const lines = fixed
    ? [
        '#include <stdio.h>',
        '',
        'int main() {',
        '  int attendance = 72;',
        '  printf("Eligible? %d", attendance>=75);',
        '  return 0;',
        '}',
      ]
    : [
        '#include <stdio.h>',
        '',
        'int main() {',
        '  int attendance = 72  // ERROR!',
        '  printf("Eligible? %d", attendance>=75);',
        '  return 0;',
        '}',
      ];
  ctx.font = '18px monospace';
  lines.forEach((line, i) => {
    ctx.fillStyle = '#64748b';
    ctx.fillText(`${i + 1}`, 14, 72 + i * 28);
    if (line.includes('ERROR')) {
      ctx.fillStyle = '#fb7185';
    } else if (line.includes('#include')) {
      ctx.fillStyle = '#c084fc';
    } else if (line.includes('printf')) {
      ctx.fillStyle = '#34d399';
    } else {
      ctx.fillStyle = '#e2e8f0';
    }
    ctx.fillText(line, 44, 72 + i * 28);
  });

  // Bottom terminal strip
  ctx.fillStyle = fixed ? '#064e3b' : '#4c0519';
  ctx.fillRect(0, h - 54, w, 54);
  ctx.fillStyle = fixed ? '#6ee7b7' : '#fda4af';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(
    fixed ? 'gcc main.c -> OK! 0 errors.' : 'error: expected ";" before printf',
    18,
    h - 22
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Room doorplate or signage */
export function createSignTexture(
  title: string,
  subtitle = '',
  bg = '#1e3a3a',
  fg = '#fef3c7'
): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = fg;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.font = 'bold 74px sans-serif';
  ctx.fillText(title, w / 2, subtitle ? 98 : 122);

  if (subtitle) {
    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(subtitle, w / 2, 148);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Wall poster inside Room 204 */
export function createPosterTexture(
  heading: string,
  line1: string,
  line2: string,
  bg: string,
  accent: string
): THREE.CanvasTexture {
  const w = 320;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = accent;
  ctx.fillRect(20, 20, w - 40, 12);
  ctx.fillRect(20, h - 32, w - 40, 12);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(heading, w / 2, 130);

  ctx.fillStyle = accent;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(line1, w / 2, 230);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(line2, w / 2, 290);

  // Decorative circle icon
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(w / 2, 360, 28, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Cork notice board with pinned circulars */
export function createNoticeBoardTexture(): THREE.CanvasTexture {
  const w = 768;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Cork background
  ctx.fillStyle = '#a4754a';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65, 38, 18, 0.22)' : 'rgba(220, 185, 135, 0.16)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
  }

  // Header strip
  ctx.fillStyle = '#1b4332';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('HOSTEL BLOCK B · NOTICE BOARD', w / 2, 40);

  // Pinned notices
  const cards = [
    { x: 34, y: 86, cw: 214, ch: 155, bg: '#fef9c3', title: 'URGENT!', body: '75% Attendance\nMandatory for\nSem 1 Finals!' },
    { x: 274, y: 92, cw: 218, ch: 148, bg: '#ffe4e6', title: 'NO KETTLES', body: 'Electric kettles\nbanned in rooms.\nFine: Rs. 500' },
    { x: 518, y: 86, cw: 214, ch: 158, bg: '#e0f2fe', title: 'EXTRA CLASS', body: 'Maths I on\nSaturday 8 AM\nLH-101!' },
    { x: 108, y: 266, cw: 250, ch: 142, bg: '#dcfce7', title: 'FRESHERS NIGHT', body: 'Auditions Friday\n5 PM · Auditorium\nSign up now!' },
    { x: 404, y: 266, cw: 252, ch: 142, bg: '#f3e8ff', title: 'WIFI DOWN', body: 'Router maintenance\nfrom 2 PM - 5 PM\n(send prayers)' },
  ];

  cards.forEach((c) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(c.x + 5, c.y + 6, c.cw, c.ch);
    ctx.fillStyle = c.bg;
    ctx.fillRect(c.x, c.y, c.cw, c.ch);

    // Pin dot
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(c.x + c.cw / 2, c.y + 12, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.title, c.x + c.cw / 2, c.y + 44);

    ctx.font = '18px sans-serif';
    c.body.split('\n').forEach((line, idx) => {
      ctx.fillText(line, c.x + c.cw / 2, c.y + 76 + idx * 24);
    });
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Soft radial contact shadow decal texture */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(15, 20, 25, 0.55)');
  grad.addColorStop(0.55, 'rgba(15, 20, 25, 0.22)');
  grad.addColorStop(1, 'rgba(15, 20, 25, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Campus lawn grass texture */
export function createGrassTexture(repeatX = 10, repeatY = 10): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5c9347';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#6ca653' : i % 3 === 1 ? '#4e7f3c' : '#7cb55f';
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 6);
  }
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/** Alarm phone glowing screen */
export function createAlarmScreenTexture(ringing: boolean): THREE.CanvasTexture {
  const w = 160;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = ringing ? '#991b1b' : '#0f172a';
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('08:00', w / 2, 110);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = ringing ? '#fde047' : '#94a3b8';
  ctx.fillText(ringing ? 'MATHS QUIZ!' : 'ALARM OFF', w / 2, 152);

  if (ringing) {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(24, 185, w - 48, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('PRESS E', w / 2, 209);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Green slate classroom blackboard with Engineering Maths formulas */
export function createBlackboardTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b4332';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * w,
      Math.random() * h,
      70 + Math.random() * 110,
      26 + Math.random() * 40,
      Math.random(),
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('ENGINEERING MATHS I  ·  LH-101', 42, 62);

  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 78);
  ctx.lineTo(w - 42, 78);
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '30px monospace';
  ctx.fillText('1)  f(x) = 3x^3 - 4x + 7', 52, 140);
  ctx.fillText("    Find f'(2) = ?", 52, 192);
  ctx.fillText('2)  Integral: ∫ e^(2x) dx = ½e^(2x) + C', 52, 260);
  ctx.fillText('3)  det([[a, b], [c, d]]) = ad - bc', 52, 318);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('ATTENDANCE 75% STRICT · LATECOMERS STAND UP!', 52, 392);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Asphalt road with yellow dashed lane divider */
export function createRoadTexture(repeatX = 6): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3f4752';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(15,20,25,0.12)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, w, 12);
  ctx.fillRect(0, h - 12, w, 12);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(32, h / 2 - 5, 110, 10);
  ctx.fillRect(288, h / 2 - 5, 110, 10);

  return finalizeTexture(canvas, repeatX, 1, true);
}

/** Warm red-terracotta Indian engineering college brick facade */
export function createBrickFacadeTexture(repeatX = 4, repeatY = 2): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e3d5bf';
  ctx.fillRect(0, 0, w, h);

  const brickH = 32;
  const brickW = 64;
  for (let row = 0; row < h / brickH; row++) {
    const offset = row % 2 === 0 ? 0 : brickW / 2;
    for (let col = -1; col <= w / brickW; col++) {
      const shade = (row + col) % 3 === 0 ? '#a84b34' : (row + col) % 3 === 1 ? '#b7573e' : '#9c432e';
      ctx.fillStyle = shade;
      ctx.fillRect(col * brickW + offset + 2, row * brickH + 2, brickW - 4, brickH - 4);
    }
  }

  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/** Courtyard paver walkway texture */
export function createPaverTexture(repeatX = 8, repeatY = 8): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b9afa0';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#c8bfb0' : '#aba192';
      ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
  }
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/** Canteen Menu Board */
export function createCanteenMenuTexture(): THREE.CanvasTexture {
  const w = 640;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('SHARMA JI CANTEEN', w / 2, 72);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('SAMOSA  ₹15   ·   CUTTING CHAI  ₹10', w / 2, 138);
  ctx.fillText('MAGGI   ₹30   ·   COLD COFFEE   ₹40', w / 2, 192);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

