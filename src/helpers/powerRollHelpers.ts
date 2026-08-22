import { DiceRoll } from "../types/DiceRoll";

export const getPowerRollTierText = (
  diceRoll: DiceRoll,
  rollValues: Record<string, number | null>
) => {
  if (diceRoll.specialRollData?.type !== "POWER_ROLL") return "";
  // Validate Input
  const naturalBonus = diceRoll.specialRollData.bonus;
  if (!validNetEdgesValue(diceRoll.specialRollData.netEdges))
    throw new Error("Invalid Edges Value");

  // Get die results
  const dieValues = Object.entries(rollValues)
    .map(entry => entry[1])
    .filter(val => val !== null)
    .map(val => (val === 0 ? 10 : val));
  let dieResults: DieResult[] = getDieResults(
    dieValues as number[],
    diceRoll.specialRollData.dice !== "3d10kl2" ? "highest" : "lowest"
  );

  // Add selected dice to total
  let naturalResult = 0;
  for (const dieResult of dieResults) {
    if (!dieResult.dropped) naturalResult += dieResult.value;
  }
  const critical = naturalResult >= 19;
  if (critical) return "Critical";

  // Apply single edges
  let totalBonus =
    naturalBonus +
    getBonusFromNetEdges(diceRoll.specialRollData.netEdges) +
    (diceRoll.specialRollData.hasSkill ? 2 : 0);
  const total = naturalResult + totalBonus;

  // Get tier
  let tier = 0;
  if (critical) tier = 3;
  else if (total < 12) tier = 1;
  else if (total < 17) tier = 2;
  else tier = 3;

  // Apply double edges
  switch (diceRoll.specialRollData.netEdges) {
    case -2:
      if (tier > 1) tier -= 1;
      break;
    case 2:
      if (tier < 3) tier += 1;
      break;
  }

  return `Tier ${tier}`;
};

function validNetEdgesValue(value: number) {
  const validEdgeOrBane = [-2, -1, 0, 1, 2];
  if (!validEdgeOrBane.includes(value)) return false;
  return true;
}

export function getBonusFromNetEdges(netEdges: number) {
  switch (netEdges) {
    case -1:
      return -2;
    case 1:
      return 2;
  }
  return 0;
}

function getDieResults(
  dieValues: number[],
  selectionStrategy: "highest" | "lowest"
): DieResult[] {
  return dieValues
    .sort((a, b) => a - b)
    .map((val, index) => ({
      value: val,
      dropped:
        selectionStrategy === "lowest"
          ? index >= 2
          : index < dieValues.length - 2,
    }));
}

type DieResult = {
  value: number;
  dropped: boolean;
};
