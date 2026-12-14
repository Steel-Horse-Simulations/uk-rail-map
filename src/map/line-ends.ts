// Boxes saying where lines go once they run off the east of the map.
// The names are written by hand for now; once there are services (step 4) they
// are to come from the services instead.
import type { Map as MapView } from 'maplibre-gl';

export interface End { area: 'norway' | 'denmark' | 'germany'; lat: number; to: string[] }

/** Where the fade starts. A box only ever shows east of this. */
const FADE = 7.8;

const end = (area: End['area'], lat: number, ...to: string[]): End => ({ area, lat, to });

/** One box for each country. */
const BY_COUNTRY: End[] = [
  end('norway', 60.3, 'Oslo'),
  end('denmark', 55.5, 'Copenhagen'),
  end('germany', 51.4, 'Hamburg', 'Berlin', 'Frankfurt', 'Munich'),
];

/** Closer in: one box for each direction. */
const BY_DIRECTION: End[] = [
  end('norway', 60.55, 'Oslo'),
  end('norway', 58.55, 'Oslo'),
  end('denmark', 55.48, 'Copenhagen'),
  end('germany', 53.1, 'Bremen', 'Hamburg'),
  end('germany', 52.0, 'Hannover', 'Berlin'),
  end('germany', 51.45, 'Kassel'),
  end('germany', 50.35, 'Frankfurt'),
  end('germany', 49.3, 'Stuttgart', 'Munich'),
];

/** Closest: a box for each line, where it runs into the fade (at 8.2°E). */
const BY_LINE: End[] = [
  end('norway', 60.533, 'Oslo'),
  end('norway', 58.505, 'Oslo'),
  // No Danish line reaches this far west; this one is level with Esbjerg.
  end('denmark', 55.48, 'Copenhagen'),
  end('germany', 53.148, 'Bremen', 'Hamburg'),
  end('germany', 52.341, 'Bremen', 'Hamburg'),
  end('germany', 52.26, 'Hannover', 'Berlin'),
  end('germany', 51.84, 'Hannover', 'Berlin'),
  end('germany', 51.612, 'Paderborn', 'Kassel'),
  end('germany', 51.348, 'Kassel'),
  end('germany', 50.806, 'Gießen'),
  end('germany', 50.405, 'Gießen'),
  end('germany', 50.348, 'Frankfurt'),
  end('germany', 50.048, 'Frankfurt'),
  end('germany', 49.364, 'Mannheim', 'Stuttgart'),
  end('germany', 49.079, 'Karlsruhe'),
];

/** How far into the fade each set of boxes starts. */
const LON = new Map([[BY_COUNTRY, 8.6], [BY_DIRECTION, 8.4], [BY_LINE, 8.2]]);

const level = (zoom: number) => (zoom < 6 ? BY_COUNTRY : zoom < 7.5 ? BY_DIRECTION : BY_LINE);

/** The boxes for a zoom level, leaving out countries that are not on show. */
export function endsAt(zoom: number, areas?: string[]): End[] {
  const list = level(zoom);
  return areas ? list.filter((e) => areas.includes(e.area)) : list;
}

/** Keeps the boxes on the map. `areas` limits them to the published countries. */
export function lineEnds(map: MapView, shown: () => boolean, areas?: string[]) {
  const layer = document.createElement('div');
  layer.className = 'ends';
  map.getContainer().append(layer);

  let list: End[] = [];
  let boxes: HTMLElement[] = [];
  const build = (next: End[]) => {
    list = next;
    boxes = next.map(({ to }) => {
      const box = document.createElement('div');
      box.className = 'end';
      const title = Object.assign(document.createElement('strong'), { textContent: to.length > 1 ? 'Trains to' : `To ${to[0]}` });
      box.append(title, ...(to.length > 1 ? to.map((name) => Object.assign(document.createElement('span'), { textContent: name })) : []));
      return box;
    });
    layer.replaceChildren(...boxes);
  };

  const draw = () => {
    const next = shown() ? endsAt(map.getZoom(), areas) : [];
    if (next.length !== list.length || next.some((e, i) => e !== list[i])) build(next);
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    const lon = LON.get(level(map.getZoom()))!;
    let below = 0;
    // North to south, so that boxes which would overlap are moved down.
    list.map((e, i) => [e, boxes[i]] as const).sort((a, b) => b[0].lat - a[0].lat).forEach(([e, box]) => {
      const at = map.project([lon, e.lat]);
      box.hidden = false;
      // Nudged in from the side of the window if need be, but never off the fade.
      const x = Math.min(at.x, width - box.offsetWidth - 4);
      box.hidden = !(at.x <= width && at.y > 0 && at.y < height && x > 0 && x >= map.project([FADE, e.lat]).x);
      if (box.hidden) return;
      const y = Math.max(below, at.y - box.offsetHeight / 2);
      box.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      below = y + box.offsetHeight + 4;
    });
  };
  map.on('move', draw);
  map.on('resize', draw);
  draw();
  return draw;
}
