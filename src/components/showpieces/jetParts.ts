/**
 * Parts of the generic jet. Shared by the 3D scene (lazy chunk) and the page text (main bundle),
 * so it holds data only — no three.js.
 *  dir:    how far, and which way, the part travels when fully separated (model units)
 *  anchor: where its label points, relative to the assembled model
 *  delay:  when in the 0–1 sequence the part starts moving
 * Descriptions are general and conceptual — what each part is for, not how any real type performs.
 */
export type PartId = 'radar' | 'cockpit' | 'intakes' | 'wings' | 'body' | 'bay' | 'tail' | 'engine';

export const JET_PARTS: { id: PartId; n: string; name: string; text: string; dir: [number, number, number]; anchor: [number, number, number]; delay: number }[] = [
  { id: 'radar', n: '01', name: 'Nose radar', text: 'The nose cone (radome) is transparent to radio waves and covers the radar antenna.', dir: [1.6, 0.2, 0], anchor: [3.0, 0, 0], delay: 0 },
  { id: 'cockpit', n: '02', name: 'Cockpit', text: 'Canopy, ejection seat and displays. Modern cockpits replace dials with large touchscreens and helmet displays.', dir: [0.2, 1.3, 0], anchor: [1.35, 0.45, 0], delay: 0.08 },
  { id: 'intakes', n: '03', name: 'Air intakes', text: 'Slow and straighten the air before it reaches the engine. On low-observable designs they also hide the engine face.', dir: [0.1, -0.2, 1.4], anchor: [0.55, -0.06, 0.62], delay: 0.16 },
  { id: 'wings', n: '04', name: 'Wings', text: 'Generate lift and usually carry fuel tanks and pylons; control surfaces on the edges roll the aircraft.', dir: [0, -0.5, 0], anchor: [-1.2, -0.08, 2.1], delay: 0.24 },
  { id: 'bay', n: '05', name: 'Internal bay', text: 'Doors under the fuselage close over stores carried inside, keeping the outer shape smooth.', dir: [0, -1.3, 0], anchor: [-0.2, -0.46, 0.2], delay: 0.32 },
  { id: 'tail', n: '06', name: 'Tail surfaces', text: 'Fins and tailplanes keep the aircraft stable and steer it in yaw and pitch.', dir: [-0.5, 1.0, 0], anchor: [-2.7, 0.9, 0.6], delay: 0.4 },
  { id: 'engine', n: '07', name: 'Engine', text: 'A turbofan. The afterburner adds thrust for short periods by burning extra fuel in the exhaust.', dir: [-1.25, 0, 0], anchor: [-3.2, 0, 0], delay: 0.48 },
];
