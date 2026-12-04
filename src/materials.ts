import * as THREE from 'three';
import type { Textures, TexSet } from './textures';

export interface WetRecord { mat: THREE.MeshStandardMaterial; rough: number; color: THREE.Color; wetK: number }

export function makeMaterials(T: Textures) {
  const wet: WetRecord[] = [];
  const std = (p: THREE.MeshStandardMaterialParameters, wetK = 1, ts?: TexSet, bumpScale = 1) => {
    const params: THREE.MeshStandardMaterialParameters = { ...p };
    if (ts) {
      params.map = ts.map;
      if (ts.bump) { params.bumpMap = ts.bump; params.bumpScale = bumpScale; }
    }
    const m = new THREE.MeshStandardMaterial(params);
    wet.push({ mat: m, rough: m.roughness, color: m.color.clone(), wetK });
    return m;
  };

  const lat = T.lattice;
  const M = {
    brickVo: std({ roughness: 0.92, metalness: 0 }, 1, T.brickVo, 1.4),
    brickRed: std({ roughness: 0.88 }, 1, T.brickRed, 1.2),
    brickDark: std({ roughness: 0.9 }, 1, T.brickDark, 1.2),
    stone: std({ roughness: 0.78 }, 1, T.stone, 0.8),
    stoneScales: std({ roughness: 0.7 }, 1, T.stoneScales, 2.2),
    stoneWarm: std({ roughness: 0.82 }, 1, T.stoneWarm, 0.8),
    lacquer: std({ roughness: 0.42 }, 0.6, T.lacquer),
    lacquerPanel: std({ roughness: 0.45 }, 0.6, T.lacquerPanel),
    woodDark: std({ roughness: 0.72 }, 0.8, T.woodDark, 0.8),
    woodRaw: std({ roughness: 0.75 }, 0.8, T.woodRaw, 0.8),
    walnut: std({ roughness: 0.38, color: 0xffffff }, 0, T.walnut, 0.5),
    brass: std({ roughness: 0.32, metalness: 0.95, color: 0xd8b878 }, 0, T.brass),
    gold: std({ roughness: 0.3, metalness: 1.0, color: 0xe0b55a }, 0.3),
    tileGold: std({ roughness: 0.34, metalness: 0.05 }, 0.7, T.tileGold, 1.2),
    tileGreen: std({ roughness: 0.38, metalness: 0.05 }, 0.7, T.tileGreen, 1.2),
    tileOld: std({ roughness: 0.85 }, 1, T.tileOld, 1.2),
    tileGrey: std({ roughness: 0.82 }, 1, T.tileGrey, 1.2),
    ribGold: std({ roughness: 0.3, color: 0xe2ac3c }, 0.7),
    ribGreen: std({ roughness: 0.35, color: 0x557e4c }, 0.7),
    ribOld: std({ roughness: 0.8, color: 0x7b4430 }, 1),
    ribGrey: std({ roughness: 0.8, color: 0x58544f }, 1),
    ceramicBlue: std({ roughness: 0.3, color: 0x6a86a8 }, 0.6),
    strata: T.strata.map((s) => std({ roughness: 0.96 }, 1.1, s, 1.6)),
    earth: std({ roughness: 0.97 }, 1.1, T.earth, 1.4),
    grass: std({ roughness: 0.95 }, 0.7, T.grass),
    paving: std({ roughness: 0.82 }, 1.2, T.paving, 0.8),
    pavingStone: std({ roughness: 0.8 }, 1.2, T.pavingStone, 0.8),
    gravel: std({ roughness: 0.94 }, 1, T.gravel, 1),
    plaster: std({ roughness: 0.9 }, 1, T.plaster),
    lime: std({ roughness: 0.92 }, 1, T.lime),
    bark: std({ roughness: 0.95, color: 0x9a8a7a }, 0.8, T.woodDark, 1.5),
    iron: std({ roughness: 0.55, metalness: 0.7, color: 0x3a3836 }, 0.5),
    whitePaint: std({ roughness: 0.6, color: 0xe8e2d4 }, 0.6),
    lattice: new THREE.MeshStandardMaterial({ map: lat.map, emissiveMap: lat.emissive, emissive: new THREE.Color(0xffa040), emissiveIntensity: 0.15, roughness: 0.6 }),
    lantern: new THREE.MeshStandardMaterial({ color: 0xb8281c, emissive: new THREE.Color(0xff6a24), emissiveIntensity: 0.8, roughness: 0.6 }),
    lanternCap: std({ roughness: 0.4, metalness: 0.8, color: 0xc89a48 }, 0.3),
    figureRobe: std({ roughness: 0.8, color: 0x8a2a1c }, 0.5),
    figureRobe2: std({ roughness: 0.8, color: 0x2c4a6a }, 0.5),
    figureFace: std({ roughness: 0.8, color: 0xd9b08c }, 0.5),
    hatBlack: std({ roughness: 0.6, color: 0x1a1612 }, 0.5),
    flagPresent: new THREE.MeshStandardMaterial({ map: T.flagPresent, side: THREE.DoubleSide, roughness: 0.8 }),
    flagPast: new THREE.MeshStandardMaterial({ map: T.flagPast, side: THREE.DoubleSide, roughness: 0.8 }),
    plaque: new THREE.MeshStandardMaterial({ map: T.plaque, roughness: 0.35, metalness: 0.85 }),
    felt: std({ roughness: 1, color: 0x1a1410 }, 0),
    glassDark: std({ roughness: 0.2, metalness: 0.3, color: 0x223038 }, 0.2),
  };
  return { M, wet };
}
export type Mats = ReturnType<typeof makeMaterials>['M'];

/** apply rain wetness: darker albedo, lower roughness (glossy sheen) */
export function applyWet(list: WetRecord[], w: number) {
  for (const r of list) {
    const k = w * r.wetK;
    r.mat.roughness = Math.max(0.08, r.rough * (1 - 0.5 * k));
    r.mat.color.copy(r.color).multiplyScalar(1 - 0.22 * k);
  }
}
