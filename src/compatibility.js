import { buildSunProfile, compatibilitySun } from "./astrology.js";
import { lifePath, interpretNumber } from "./numerology.js";

export function compareProfiles({ nameA = "Person A", nameB = "Person B", birthDateA, birthDateB } = {}) {
  const sunA = buildSunProfile({ birthDate: birthDateA });
  const sunB = buildSunProfile({ birthDate: birthDateB });
  const pathA = lifePath(birthDateA);
  const pathB = lifePath(birthDateB);
  const sunComp = sunA.sun && sunB.sun ? compatibilitySun(sunA.sun, sunB.sun) : null;
  let numberNote = null;
  if (pathA && pathB) {
    const ia = interpretNumber(pathA.number);
    const ib = interpretNumber(pathB.number);
    numberNote = {
      a: { number: pathA.number, title: ia.title },
      b: { number: pathB.number, title: ib.title },
      reflection:
        pathA.number === pathB.number
          ? "Shared life-path number can feel familiar — and can amplify the same challenges."
          : `Different life-path themes (${ia.title} · ${ib.title}) invite translation, not sameness.`,
    };
  }
  return {
    nameA: String(nameA).slice(0, 80),
    nameB: String(nameB).slice(0, 80),
    sun: sunComp,
    numerology: numberNote,
    prompts: [
      "Where do your natural tempos already fit?",
      "What difference needs respect rather than fixing?",
      "What is one small way each person can feel safer this week?",
    ],
    disclaimer:
      "This comparison is symbolic reflection for conversation — not a scientific score, not a prediction, and not a guarantee about any relationship.",
  };
}
