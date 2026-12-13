// Where the map may be dragged. An axis that fits in the window stays put; one
// that is bigger than the window can be dragged as far as the map's edges.

export interface Frame {
  width: number;
  height: number;
  /** Pixels covered by the panel and margins. */
  left: number;
  top: number;
  bottom: number;
}
type Box = [[west: number, south: number], [east: number, north: number]];

const RAD = Math.PI / 180;
// Web Mercator, with the whole world running from 0 to 1.
const toX = (lon: number) => (lon + 180) / 360;
const toY = (lat: number) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / (2 * Math.PI);
const toLon = (x: number) => x * 360 - 180;
const toLat = (y: number) => (2 * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - Math.PI / 2) / RAD;

/** `before` and `after` are the covered pixels at the start and end of the axis. */
function axis(centre: number, low: number, high: number, world: number, size: number, before: number, after: number) {
  const least = low + (size / 2 - before) / world;
  const most = high - (size / 2 - after) / world;
  return least < most ? Math.min(most, Math.max(least, centre)) : (least + most) / 2;
}

/** The zoom at which the whole map just fits: there is no zooming out further. */
export function fitZoom([[west, south], [east, north]]: Box, frame: Frame): number {
  const across = (frame.width - frame.left) / (toX(east) - toX(west));
  const down = (frame.height - frame.top - frame.bottom) / (toY(south) - toY(north));
  return Math.log2(Math.min(across, down) / 512);
}

export function constrain([lon, lat]: [number, number], zoom: number, box: Box, frame: Frame): [number, number] {
  const world = 512 * 2 ** zoom;
  const [[west, south], [east, north]] = box;
  return [
    toLon(axis(toX(lon), toX(west), toX(east), world, frame.width, frame.left, 0)),
    toLat(axis(toY(lat), toY(north), toY(south), world, frame.height, frame.top, frame.bottom)),
  ];
}
