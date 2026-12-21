import type { MapLayout } from "./maps.ts";

// Westward route from the Thunder Plateau. The reciprocal gate is at 48% of the map height.
export function emberRoad(base: MapLayout): MapLayout {
  const x = 292, y = Math.round(base.height * 451 / 941);
  const props = base.props.filter(p => p.x > 570 || Math.abs(p.y - y) > 220);
  return {
    ...base,
    props: [...props, {id: "ember-track", x: 270, y},
      {id: "flag-52", x: x - 30, y: y - 205},
      {id: "flag-52", x: x - 30, y: y + 205}],
    defs: {...base.defs, "ember-track": {id: "ember-track", label: "ทางลานผาอัคนี", height: 125, colliders: []}},
    links: [...base.links!, {id: "ember-west", label: "ลานผาอัคนี", x, y, radius: 60,
      arrive: {x: x + 300, y}, to: "embercliff-flats-01"}],
  };
}
