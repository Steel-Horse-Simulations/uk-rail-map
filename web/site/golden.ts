// Puts the Golden Ticket picture together: three equal strips, one per stand, each cut from the whole-scene picture that
// matches that stand's medal, with a soft blend (GOLDEN.blend) at the two seams so no hard edge shows where the scenery
// differs a little between pictures.
import { GOLDEN, sceneName, seams, type GoldenExtra } from '../../src/profile/golden.ts';

const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error(src));
  image.src = src;
});

/** A copy of a scene that fades in from nothing across a seam and stays solid to the right of it. */
function fadedIn(image: HTMLImageElement, width: number, height: number, start: number, end: number): HTMLCanvasElement {
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  const g = layer.getContext('2d')!;
  g.drawImage(image, 0, 0, width, height);
  const ramp = g.createLinearGradient(start, 0, end, 0);
  ramp.addColorStop(0, 'rgba(0,0,0,0)');
  ramp.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = ramp;
  g.fillRect(0, 0, width, height);
  return layer;
}

/**
 * The assembled picture as an image address, with its height over its width, or null if a scene picture is missing or the
 * browser will not hand the picture back (the page then shows the shared placeholder).
 */
export async function assembleGolden(scenes: readonly number[], extras: readonly GoldenExtra[] = [], base = 'badges/'): Promise<{ url: string; aspect: number } | null> {
  try {
    const images = new Map<number, HTMLImageElement>();
    await Promise.all([...new Set(scenes)].map(async (n) => { images.set(n, await load(`${base}${sceneName(n)}.webp`)); }));
    const first = images.get(scenes[0])!;
    const width = first.naturalWidth;
    const height = first.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const g = canvas.getContext('2d')!;
    g.drawImage(first, 0, 0, width, height);
    // Strip 1 fades in at the first seam and stays solid; strip 2 fades in at the second seam over it, so at each seam the
    // two neighbouring pictures are mixed in exact proportion and nothing else shows through.
    seams(width).forEach((seam, i) => {
      const n = scenes[i + 1];
      if (n === scenes[i]) return;
      g.drawImage(fadedIn(images.get(n)!, width, height, seam.start, seam.end), 0, 0);
    });
    // The extras for the ticket's level (coos, unicorn, haggis, train), each drawn over the scenery where it belongs.
    const pieces = await Promise.all(extras.map((e) => load(`${base}${e.file}.webp`)));
    extras.forEach((e, i) => g.drawImage(pieces[i], e.x * width, e.y * width, e.w * width, e.h * width));
    return { url: canvas.toDataURL('image/webp', 0.92), aspect: height / width };
  } catch {
    return null;
  }
}

export { GOLDEN };
