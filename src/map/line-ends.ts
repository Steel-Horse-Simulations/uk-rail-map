// Boxes saying where lines go once they run off the east of the map.
// The names are written by hand for now; once there are services (step 4) they
// are to come from the services instead.
import type { Map as MapView } from 'maplibre-gl';

export interface End { area: 'norway' | 'denmark' | 'germany'; lat: number; to: string[] }

/** Where the website stops scrolling, and where the boxes sit when there is room. */
const EDGE = 7.8, BESIDE = 10.4;

const end = (area: End['area'], lat: number, ...to: string[]): End => ({ area, lat, to });

/** One box for each country. */
const BY_COUNTRY: End[] = [
  end('norway', 60.3, 'Oslo'),
  end('denmark', 55.5, 'Copenhagen'),
  end('germany', 51.4, 'Hamburg', 'Berlin', 'Frankfurt', 'Munich'),
];

/** Closer in: one box for each direction. */
const BY_DIRECTION: End[] = [
  end('norway', 60.53, 'Oslo'),
  end('norway', 58.18, 'Kristiansand', 'Oslo'),
  end('denmark', 55.48, 'Copenhagen'),
  end('germany', 53.1, 'Bremen', 'Hamburg'),
  end('germany', 52.0, 'Hannover', 'Berlin'),
  end('germany', 51.45, 'Kassel'),
  end('germany', 50.3, 'Frankfurt'),
  end('germany', 49.3, 'Stuttgart', 'Munich'),
];

/** Closest: a box for each line, at the point where it crosses the edge. */
const BY_LINE: End[] = [
  end('norway', 60.53, 'Oslo'),
  end('norway', 58.182, 'Kristiansand', 'Oslo'),
  // No Danish line reaches the edge itself; this one is level with Esbjerg.
  end('denmark', 55.48, 'Copenhagen'),
  end('germany', 53.218, 'Bremen', 'Hamburg'),
  end('germany', 52.26, 'Hannover', 'Berlin'),
  end('germany', 52.064, 'Bremen', 'Hamburg'),
  end('germany', 51.695, 'Hannover', 'Berlin'),
  end('germany', 51.553, 'Paderborn', 'Kassel'),
  end('germany', 51.478, 'Arnsberg', 'Kassel'),
  end('germany', 51.256, 'Siegen'),
  end('germany', 50.794, 'Siegen'),
  end('germany', 50.446, 'Frankfurt'),
  end('germany', 50.312, 'Gießen'),
  end('germany', 50.044, 'Mainz', 'Frankfurt'),
  end('germany', 49.811, 'Bad Kreuznach', 'Mainz'),
  end('germany', 49.699, 'Mainz'),
  end('germany', 49.457, 'Mannheim', 'Stuttgart'),
  end('germany', 49.207, 'Landau', 'Karlsruhe'),
  end('germany', 48.575, 'Stuttgart', 'Munich'),
];

/** The boxes for a zoom level, leaving out countries that are not on show. */
export function endsAt(zoom: number, areas?: string[]): End[] {
  const list = zoom < 5.5 ? BY_COUNTRY : zoom < 7.5 ? BY_DIRECTION : BY_LINE;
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
    let below = 0;
    // North to south, so that boxes which would overlap are moved down.
    list.map((e, i) => [e, boxes[i]] as const).sort((a, b) => b[0].lat - a[0].lat).forEach(([e, box]) => {
      const at = map.project([EDGE, e.lat]);
      const visible = at.x > 0 && at.x <= width + 20 && at.y > 0 && at.y < height;
      box.hidden = !visible;
      if (!visible) return;
      // Past the fade if the window shows that far, otherwise against its right side.
      const x = Math.min(map.project([BESIDE, e.lat]).x, width - box.offsetWidth - 48);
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
