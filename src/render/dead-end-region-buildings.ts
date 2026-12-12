import type * as THREE from 'three/webgpu';
import { at, box, cyl, sph } from './geo';

const oak = 0x5f422d;
const warm = 0xa37756;
const ink = 0x28252d;
const copper = 0x9b6345;
const brass = 0xcda55c;
const paper = 0xe3d4a8;
const plum = 0x694f67;

export function deadEndBuildingProp(type: string): THREE.BufferGeometry[] | undefined {
  switch (type) {
    case 'de_build_grade_clock':
      return [
        at(cyl(.56, .56, .24, 16, ink), 0, .22, 0, Math.PI / 2),
        at(cyl(.47, .47, .035, 16, paper), 0, .22, .134, Math.PI / 2),
        at(box(.061, .36, .039, ink), .06, .37, .17, 0, 0, -.34),
        at(box(.26, .045, .039, ink), -.085, .22, .17),
      ];
    case 'de_build_sign_bracket':
      return [-1.37, 1.37].flatMap(x => [
        at(box(.17, .7, .22, ink), x, .29, -.18),
        at(box(.12, .14, .49, ink), x, .59, .025),
        at(sph(.062, brass), x, .36, -.058),
      ]);
    case 'de_build_measure_standard':
      return [
        at(box(2.08, .16, .78, ink), 0, .08, 0),
        at(box(.19, 2.88, .25, oak), -.84, 1.49, 0),
        at(box(.19, 2.07, .25, oak), .84, 1.09, 0),
        at(box(1.92, .28, .2, brass), 0, 2.47, 0, 0, 0, -.42),
        ...Array.from({ length: 9 }, (_, i) =>
          at(box(i % 3 === 0 ? .24 : .14, .054, .047, paper), -.69, .63 + i * .26, .145)),
      ];
    case 'de_build_cask_lift':
      return [
        ...[-.94, .94].map(x => at(box(.21, 2.03, .27, oak), x, 1.03, 0)),
        at(box(2.42, .24, .37, oak), 0, 1.92, 0),
        at(cyl(.37, .37, .2, 12, ink), .22, 1.63, .27, Math.PI / 2),
        at(cyl(.13, .13, .21, 10, brass), .22, 1.63, .39, Math.PI / 2),
        at(box(.05, .81, .05, paper), .49, 1.16, .35),
        at(cyl(.38, .38, .83, 12, warm), .49, .47, .09, Math.PI / 2),
        ...[-.23, .39].map(z => at(cyl(.395, .395, .09, 12, ink), .49, .47, z, Math.PI / 2)),
      ];
    case 'de_build_baggage_tally':
      return [
        at(box(1.72, .16, 1.14, ink), 0, .09, 0),
        ...[-.64, .64].map(x => at(box(.17, 2.18, .22, oak), x, 1.13, 0)),
        at(box(1.69, .77, .24, ink), 0, 1.94, 0),
        ...[-.52, 0, .52].flatMap((x, i) => [
          at(box(.36, .52, .065, paper), x, 1.94, .148),
          at(box(.19, .07, .046, plum), x, 1.86 + i * .077, .186),
        ]),
      ];
    case 'de_build_rain_hood':
      return [
        at(box(.96, 1.66, .88, 0x656363), 0, .83, 0),
        at(box(1.73, .15, 1.46, copper), 0, 1.62, 0),
        ...[-1, 1].map(side =>
          at(box(1.01, .14, 1.46, 0x52727a), side * .43, 1.95, 0, 0, 0, -side * .54)),
        at(box(.72, .13, .96, ink), 0, 2.24, 0),
      ];
    case 'de_build_fitting_counter':
      return [
        at(box(5.4, .77, .93, ink), 0, .405, 0),
        at(box(5.6, .16, 1.08, warm), 0, .88, 0),
        ...[-1.88, 0, 1.88].flatMap(x => [
          at(box(1.65, .46, .085, plum), x, .47, .49),
          at(box(.58, .08, .08, brass), x, .51, .548),
        ]),
        at(box(.62, .1, .62, paper), .67, 1.003, -.18, 0, .21),
      ];
    case 'de_build_drawers':
      return [
        at(box(2.38, 2.04, .68, oak), 0, 1.03, 0),
        at(box(2.4, .08, .76, warm), 0, 2.06, 0),
        ...[.28, .66, 1.04, 1.42, 1.8].flatMap((y, row) => [-.75, 0, .75].flatMap(x => [
          at(box(.71, .34, .07, row % 2 ? 0x7d5846 : plum), x, y, .35),
          at(box(.18, .065, .046, brass), x, y + .042, .405),
        ])),
      ];
    case 'de_build_cask_stack':
      return [[-.39, .464], [.39, .464], [0, 1.296]].flatMap(([x, y], i) => [
        at(cyl(.41, .41, 1.18, 12, i === 2 ? warm : oak), x, y, 0, Math.PI / 2),
        ...[-.48, .48].map(z => at(cyl(.424, .424, .105, 12, ink), x, y, z, Math.PI / 2)),
        at(cyl(.32, .32, .065, 12, warm), x, y, .595, Math.PI / 2),
        at(cyl(.064, .064, .09, 7, brass), x + .11, y -.08, .635, Math.PI / 2),
      ]);
    case 'de_build_rinse_trough':
      return [
        at(box(5.32, .21, 1.19, ink), 0, .77, 0),
        ...[-.60, .60].map(z => at(box(5.35, .32, .13, copper), 0, .99, z)),
        ...[-2.63, 2.63].map(x => at(box(.13, .32, 1.17, copper), x, .99, 0)),
        ...[-1.8, 1.8].flatMap(x => [-.44, .44].map(z => at(box(.15, .7, .15, oak), x, .35, z))),
        at(box(4.9, .028, .91, 0x667e77), 0, .895, 0),
        at(cyl(.13, .13, .06, 8, ink), 1.62, .921, 0),
      ];
    case 'de_build_luggage':
      return [
        at(box(1.98, .51, 1.15, plum), .02, .29, 0),
        at(box(1.73, .37, 1.04, warm), -.13, .72, .02),
        at(box(1.17, .29, .93, ink), .32, 1.04, -.03),
        ...[-.61, .62].map(x => at(box(.076, .05, 1.2, brass), x, .553, 0)),
        at(box(.4, .03, .26, paper), .25, 1.193, .12, 0, -.28),
      ];
    case 'de_build_ticket_counter':
      return [
        at(box(6.15, 1.10, .98, 0x46494b), 0, .55, 0),
        at(box(6.36, .12, 1.17, warm), 0, 1.17, 0),
        ...[-2.13, -.72, .72, 2.13].flatMap(x => [
          at(box(1.19, .81, .065, oak), x, .56, .504),
          at(box(.66, .073, .045, brass), x, .83, .553),
        ]),
        at(box(.95, .035, .43, paper), .56, 1.26, -.04, 0, -.12),
        at(box(.48, .24, .43, copper), -1.54, 1.35, .16),
      ];
    case 'de_build_cloth_horse':
      return [
        ...[-1.08, 1.08].flatMap(x => [-1, 1].map(s =>
          at(box(.11, 1.38, .11, oak), x, .63, s * .21, s * .33))),
        at(cyl(.07, .07, 2.34, 7, warm), 0, 1.23, 0, 0, 0, Math.PI / 2),
        ...[-.5, .45].flatMap((x, i) => [-1, 1].map(s =>
          at(box(.71, .84, .052, i === 0 ? paper : plum), x, .81, s * .14, s * .28))),
      ];
  }
}
