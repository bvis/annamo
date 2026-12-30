/* Which monuments of Offlined Landmarks 3D (github.com/Aruvaro-Chulvi/OfflinedLandmarks3D, CC BY 4.0) stand in Rome, and what is left of each:
     node tools/assets/models/monuments.mjs cities/roma/tools/monuments.mjs <OfflinedLandmarks3D>/models cities/roma/public/monuments
   `id` is its folder there and `heading` where its front looks, from its meta.json; `drop` names parts that the game has itself; `keep(x, y, z, part, color)` tells which triangles
   stay, in the model's own axes, or in metres from its foot where it is turned and scaled; `whole(x, y, z)` which are never thinned out in the fine version; `near` and `far` are how many metres off the two versions may be.
   Below them seven scans that people made of statues and fountains, all CC BY 4.0. `id` is their record on zenodo.org, whose file goes to models/<id>/model.glb beside the others.
   Their sizes are not in metres, so `scale` brings them to a height known or judged from photographs. `dye` fills in what the camera did not see. */
export const MONUMENTS = {
  vittoriano: { id: 'Q506234', heading: 342.4, drop: /lawns/, near: .15, far: 1.2 },
  trevi: { id: 'Q185382', heading: 160.5, keep: (x, y, z) => z > -30 },
  constantine: { id: 'Q5786', heading: 12.9, drop: /area/ },
  pantheon: { id: 'Q99309', heading: 356.4, drop: /interior|piazza|fountain|water/, whole: (x, y, z) => z > 47.5 && y > 15.5 && y < 17.6, near: .06, far: .6 },
  colosseum: { id: 'Q10285', heading: 19.7, drop: /paving/, near: .3, far: 3.5 },
  castle: { id: 'Q486382', heading: 175.5, keep: (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) < 66 && !(x < -62 && z > -52 && z < -36), near: .08, far: 1 },
  basilica: { id: 'Q12512', heading: 89.2, drop: /obelisk|colonnade|corridors|water/, keep: (x, y, z, part, [red]) => part !== 'square' || red > .58 && (z < 143 ? Math.abs(x) < 61 : z < 225.5 && Math.abs(x) < 43), // of the square only the steps, not its dark paving
    whole: (x, y, z) => z > 143, near: .25, far: 2 },
  neptune: { id: '10296301', heading: 180, plain: true, drop: /Object_[356]$/, scale: 1.65, at: [.09, -.606, -3.15], near: .004, far: .06 }, // the water, the slab and the base are the game's own
  marcus: { id: '10365135', heading: 303, plain: true, turn: [0, 28.4, 0], scale: .1414, at: [7.5, -15.5, 16.7], near: .006, far: .06 },
  caesar: { id: '10319815', heading: 36.2, plain: true, scale: 2.96, at: [0, -.6, 0], dye: (c, x, y) => y > 4.7 && Math.max(...c) > .4 ? [.27, .3, .28] : Math.max(...c) < .4 ? c.map(v => v * 1.3 + .05) : c, near: .004, far: .06 }, // a camera on the ground sees no crown of the head
  bees: { id: '10265010', heading: 200, plain: true, turn: [0, 8.6, 0], scale: .14, at: [.8, 8.6, 1.5], dye: c => Math.max(...c) < .06 ? [.58, .53, .46] : c, near: .004, far: .05 },
  pigna: { id: '10378061', heading: 30, plain: true, turn: [0, 0, 98.5], scale: .42, at: [-7.65, -3.76, -.57], keep: (x, y) => y > -.4, near: .004, far: .06 },
  mascherone: { id: '10262787', heading: 221, plain: true, turn: [-90, 4.6, 5], scale: .83, at: [.3, -2.3, -2.9], keep: (x, y, z) => Math.abs(x) < 1.8 && y < 3.6 && z < 1.6 && (y > .12 || z > -.2), dye: ([r, g, b]) => r - b > .22 ? [g * 1.05, g, g * .9] : [Math.min(1, r * 1.12), g, b * .9], near: .004, far: .06 },
  paolina: { id: '10312906', heading: 136.6, plain: true, turn: [0, 90, 0], scale: 166, at: [-.0005, -.0152, -.0056], keep: (x, y, z) => Math.abs(x) < 1.3 && y > -.05 && y < 4.3 && z < (y > .5 ? 1.1 : .55), near: .004, far: .05 },
};
