/* What is what in each model: by the names of its parts and materials ("part|material"). */
export const RULES = {
  vrx: {length:2.06, hull:false, groups:[/^(TyresFront|Wheel$)/,/^(TyresLp|WheelBack)/,/.*/],share:[.15,.15,.7],lods:[7200,3300,1500],solid:/^f_tank/,alloy:/^Wheel/,head:/^HeadLightGlass/,tail:/^BackLightGlass/},
  quatre: {length:3.66,keepWheels:true,wheels:/^(roue|jante|visses)/,paint:/^(carrosserie|capot|face|porte|arriere)/,glass:/^vitre(?!sphares)/,head:/^vitresphares/,tail:/^pahares/,drop:/^(logo|int(?!phares)|housse|pieds|needle|volant)/},
  fiat5: { length: 3.15, drop: /^(Plane\.007|Plane\.017|Plane\.021|Plane\.005|Plane\.016|Circle\.00[234])\|/, wheels: /^$x/, tyres: [[.162, .42, .665, .11], [.162, .42, -.58, .11]], keepWheels: true, minWheelTriangles: 1600, alloy: /^Plane\.01[25]\|/, solid: /^(Plane|Plane\.001|Plane\.003)\|/, glass: /^(Plane\.004|Plane\.006|Plane\.011|side_r_w)\|/, head: /^Circle\.001\|/, tail: /^Plane\.018\|/, dark: /^Circle\.00[568]\|/ },
  coach: { drop: /^$/, back: 1, length: 12.6, paint: /^Plane/, body: [.7, .7, .7], near: .35 },
  // front wheel, back wheel, what turns with the handlebar, the stand, the rest; no engine parts, no maker's badges
  vespa: { length: 1.72, drop: /^(Plane\.011|Plane\.012|Plane\.024)\|/, fine: 16000, groups: [/^(Plane|Cube\.001|Cube\.002|Circle\.008|Circle\.009|Circle\.010|Circle\.011|Circle\.017)$/, /^(Plane\.001|Cube\.003|Cube\.004|Circle\.012|Circle\.013|Circle\.014|Circle\.015)$/, /^(Circle|Helix|Cube|Plane\.002|Plane\.013|Plane\.022|Plane\.023|Cylinder\.005|Cylinder\.006|BezierCurve\.001|Circle\.001|Circle\.002|Circle\.003|Circle\.004|Circle\.005|Circle\.006|Circle\.007|Circle\.016|Circle\.018|Circle\.019|Cylinder\.007|Cylinder\.008|Cylinder\.009|Cylinder\.010|Cylinder\.011|Cylinder\.012|Cylinder\.013|Cylinder\.014|Cylinder\.015|Cylinder\.016|Cylinder\.017|Cylinder\.018|Cylinder\.019)$/, /^(Cylinder|Cylinder\.001|Plane\.014|Plane\.015)$/, /./], share: [.09, .09, .32, .01, .49], lods: [52000, 5200, 1500],
    solid: /\|Paint$/, rubber: /\|Rubber$/, dark: /\|DarkMat/, alloy: /\|Metal$/, head: /^Circle\.003\|/, tail: /^Plane\.018\|/ },
};

/* Candidate replacements and additions from BlenderKit (CC0 as listed by their uploaders); sources in tools/assets/models/candidates.json. */
Object.assign(RULES, {
  m4: { length: 4.79, wheels: /^mycar-wheel/, rubber: /Tyre|Side wall/, solid: /\|(Jet Black|Carbon fiber)$/, glass: /Glass|Two light gains/, head: /\|headlights|Inner headlights/, tail: /Tail lights|Inner red/ },
  defender: { length: 4.0, wheels: /^Front tire/, rubber: /TireProcedural|Textured Rubber/, solid: /Car Paint/, glass: /Glass/, head: /^Front Lights/, tail: /^Rear Lights/ },
  moped: { length: 1.6, hull: false, lods: [7200, 3300, 1500] },
  bluebike: { length: 1.75, hull: false, rubber: /Tires/, lods: [9000, 4200, 2000] },
  pinkbike: { length: 1.6, hull: false, drop: /^Chain0/, lods: [9000, 4200, 2000] },
});
Object.assign(RULES, {
  deux2: { length: 3.83, wheels: /^(roue|jante|pneu|boulons)/, rubber: /pneu/, solid: /^(corps|capot|ailes|malle|porte)/i, glass: /vitres/i },
  a7: { length: 4.97, wheels: /^audi-wheel/ },
  a3: { turn: 1, length: 4.5, solid: /Mat mt\.006_unique_Plane/, rubber: /Tire|tyre/i },
  taycan: { length: 4.96, wheels: /^porsche-wheel/ },
  jimny: { length: 3.65, wheels: /SubD\.(F|R|B)\./i, solid: /(rear_wing|roof|doors|hood|trunk_door)_Baked|front_wing_fender/, glass: /^(wind_window|window|windows)/ },
  patrol: { length: 4.9, wheels: /wheel|tire|rim/i },
  dmax: { length: 5.27, wheels: /wheel|tire|rim/i },
  sedan: { length: 4.9, wheels: /wheel|velg|tire|rim|brake/i, solid: /^(body|frame|Cube\.(087|055|117))[^|]*\|(body|frame|Cube)/, glass: /^windows[^|]*\|(windows|Material\.004)/, head: /^headlight[^|]*\|glass/, tail: /taillight/, dark: /glossy black|\|Mat mt/ },
  civic: { length: 4.18, wheels: /^(wheel|rim)/, paint: /^body/, glass: /glass|window/i },
  alfa: { length: 4.08, wheels: /^(wheel|rim)/, rubber: /\|wheel$/, solid: /Car Paint/, glass: /glass/i, head: /head/i, tail: /tail|rear_light/i },
  truck_yellow: { length: 5.9, hull: false }, truck_red: { length: 5.9, hull: false },
  escooter: { length: 1.7, hull: false, lods: [7200, 3300, 1500] },
  excavator: { length: 7, hull: false },
});
/* From Blend Swap: their node materials do not survive the export, so colors are set here by name. */
Object.assign(RULES, {
  kombi2: { length: 4.28, drop: /\|Material$|^Plane\|/, wheels: /Wheel|Jantes|enjoliveur|roue|pshit/, solid: /\|carpaint/, rubber: /\|rubber/, alloy: /chrome|greypaint|miror|potechap/, glass: /\|glass/, head: /headlight_(cover$|bulb$)|light_headlight/, tail: /_red/ },
  golf: { turn: 1, length: 4.15, rubber: /Tyre|Tryre/i, drop: /Studio|Floor|Bckgrnd/i, wheels: /Alloy|brake|Disc|Circle|Tyre|Tire|-Logo$/i, solid: /(Doors|Bonnet|wings|Roof|boot-lid|Bumper|Side-Panels)\|/i, dark: /trim|Grill|chassis|Plastic|Ariel|window-well|Radiator|brake|Disc|^Circle/i, alloy: /Alloy|Handl|VW-logo|Golf-logo/i, glass: /windows?\||Windscreen|lights-glass/i, head: /headlight/i, tail: /Rear-Lights/, plate: /number-plate/ },
  scooter: { length: 1.75, hull: false, lods: [7200, 3300, 1500], solid: /./ },
  panda: { turn: 1, length: 3.41, wheels: /\|(tire|rim)$/, rubber: /\|tire$/, alloy: /\|rim$/, solid: /main body\|blackpaint|\|(front|aperturaporta)$/, dark: /blackpaint|bumper|fenders|seals|mirrorplastic|tergi|volante|sottopanda|roof metal|pivots|metalgeneric|Material\.00|\|-?$/, glass: /\|glass/, head: /frontlights/, tail: /rearlights/ },
  aprilia: { length: 2.07, hull: false, lods: [7200, 3300, 1500], rubber: /tire|tyre/i, alloy: /rim|alloy|disc|nut|fork|axle|pipe|exhaust|engine|cap_/i, solid: /tank|guard|fairing|cowl|side ?panel/i, dark: /./, head: /^Headlamp$/i },
});
/* The slots of the game, each with the car that now stands in it (sources in candidates.json). */
Object.assign(RULES, {
  estate: { minWheelTriangles: 1600, turn: 1, length: 4.15, rubber: /Tyre|Tryre/i, drop: /Studio|Floor|Bckgrnd|Ariel|-logo/i, wheels: /Alloy|brake|Disc|Circle|Tyre|Tire|-Logo$/i, solid: /(Doors|Bonnet|wings|Roof|boot-lid|Bumper|Side-Panels)\|/i, dark: /trim|Grill|chassis|Plastic|Ariel|window-well|Radiator|brake|Disc|^Circle/i, alloy: /Alloy|Handl|VW-logo|Golf-logo/i, glass: /windows?\||Windscreen|lights-glass/i, head: /headlight/i, tail: /Rear-Lights/, plate: /number-plate/ },
  coupe: { dark: /Grills/, length: 4.79, wheels: /^mycar-wheel/, rubber: /Tyre|Side wall/, solid: /\|(Jet Black|Carbon fiber)$/, glass: /Glass|Two light gains/, head: /\|headlights|Inner headlights/, tail: /Tail lights|Inner red/ },
  deux: { length: 3.83, wheels: /^(roue|jante|pneu|boulons)/, rubber: /pneu/, alloy: /jante|enjoliveur/, solid: /^(corps|capot|ailes|malle|porte)/i, glass: /vitres/i },
  kombi: { length: 4.28, drop: /\|Material$|^Plane\||^rooftop|logo/, wheels: /Wheel|Jantes|enjoliveur|roue|pshit/, solid: /\|carpaint/, rubber: /\|rubber/, alloy: /chrome|greypaint|miror|potechap/, glass: /\|glass/, head: /headlight_(cover$|bulb$)|light_headlight/, tail: /_red/ },
  q3: { length: 3.82, wheels: /^Front tire/, rubber: /TireProcedural|Textured Rubber/, solid: /Car Paint/, glass: /Glass/, head: /^Front Lights/, tail: /^Rear Lights/ },
  tesla: { drop: /bt_part|drivetraine|floor/, length: 3.65, wheels: /SubD\.(F|R|B)\./i, solid: /^(?!.*(window|glass|lamp|light|interior)).*(_Baked|fender)/i, glass: /^(wind_window|window|windows)/ },
  alto: { length: 4.18, wheels: /^(wheel|rim)/, paint: /^body/, glass: /glass|window/i },
  roadster: { back: 1, length: 2.07, hull: false, groups: [/^(Front_tire|Rim|Front Alloy)$/, /^(rear_tire|Rear Rim|Rear Alloy)$/, /.*/], share: [.15, .15, .7], lods: [7200, 3300, 1500], rubber: /tire|tyre/i, alloy: /rim|alloy|disc|nut|fork|axle|pipe|exhaust|engine|cap_/i, solid: /tank|guard|fairing|cowl|side ?panel/i, dark: /./, head: /^Headlamp$/i },
});
