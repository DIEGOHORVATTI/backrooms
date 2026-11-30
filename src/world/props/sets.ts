import type { Vignette } from './vignettes'

export type PropSet = 'lobby' | 'storage' | 'abandoned' | 'hotel' | 'meadow' | 'library' | 'hunt'

type Mix = { vignettes: [Vignette, number][]; max: number }

export const SETS: Record<PropSet, Mix> = {
  lobby: {
    vignettes: [
      ['chairs', 2],
      ['clothes', 2],
      ['crts', 1],
      ['row', 1],
      ['boxes', 1],
      ['puddles', 1.5],
    ],
    max: 16,
  },
  storage: {
    vignettes: [
      ['racks', 3],
      ['boxes', 3],
      ['terminal', 1.5],
      ['infirmary', 1],
      ['sofa', 1],
      ['clothes', 0.5],
      ['puddles', 2],
      ['exitSigns', 1],
    ],
    max: 32,
  },
  abandoned: {
    vignettes: [
      ['vending', 2],
      ['cooler', 2],
      ['chairs', 0.5],
      ['windows', 3],
    ],
    max: 18,
  },
  hotel: {
    vignettes: [
      ['shelf', 2],
      ['cabinet', 2],
      ['sofa', 2],
      ['living', 2],
      ['bedroom', 1],
      ['tvset', 1],
      ['portraits', 3],
      ['chandelier', 1.5],
    ],
    max: 36,
  },
  library: {
    vignettes: [
      ['shelf', 6],
      ['living', 1.5],
      ['chandelier', 1],
      ['portraits', 1],
    ],
    max: 48,
  },
  hunt: {
    vignettes: [
      ['chairs', 2],
      ['boxes', 2],
      ['crts', 1],
      ['clothes', 1],
      ['cooler', 1],
      ['vending', 1],
      ['sofa', 1],
      ['living', 1.5],
      ['shelf', 1],
      ['cabinet', 1],
      ['tvset', 1],
      ['racks', 1],
    ],
    max: 60,
  },
  meadow: {
    vignettes: [
      ['living', 2],
      ['sofa', 2],
      ['tvset', 1.5],
      ['bedroom', 1],
      ['fridge', 1],
    ],
    max: 10,
  },
}
