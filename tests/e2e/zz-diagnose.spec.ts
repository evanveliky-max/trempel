import { test } from '@playwright/test';

test('probe', async ({ page }) => {
  await page.goto('./');
  console.log(
    await page.evaluate(async () => {
      const src = Object.assign(document.createElement('canvas'), { width: 920, height: 1710 });
      const s = src.getContext('2d')!;
      s.fillStyle = '#f00';
      s.fillRect(0, 0, 920, 1710);
      s.fillStyle = '#0f0';
      s.fillRect(500, 500, 300, 400);
      const image = new Image();
      image.src = src.toDataURL('image/jpeg');
      await image.decode();
      const out: string[] = [];
      for (const skew of [0, 0.001, 0.004])
        for (const kind of ['matrix', 'numbers']) {
          const place = new DOMMatrix([2.42, skew, -skew, 2.42, 60, 240]);
          const m = new DOMMatrix().scale(2.42).translate(-(440 / 2.42), -(260 / 2.42)).multiply(place.inverse());
          const c = Object.assign(document.createElement('canvas'), { width: 300, height: 400 });
          const x = c.getContext('2d')!;
          if (kind === 'matrix') x.setTransform(m);
          else x.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
          x.imageSmoothingQuality = 'high';
          x.drawImage(image, 0, 0);
          const d = x.getImageData(0, 0, 300, 400).data;
          let green = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i + 1]! > 200 && d[i]! < 60) green++;
          const t = x.getTransform();
          out.push(`PROBE skew ${skew} ${kind}: ${Math.round(green / 1200)}% right, asked ${[m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v.toFixed(4))} got ${[t.a, t.b, t.c, t.d, t.e, t.f].map((v) => v.toFixed(4))} 2d ${m.is2D}`);
        }
      return out.join('\n');
    }),
  );
});
