import { useMemo } from "react";

import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Grow from "@mui/material/Grow";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";

import {
  checkD100Combination,
  getCombinedDiceValue,
} from "../helpers/getCombinedDiceValue";
import { DiceRoll } from "../types/DiceRoll";
import { Die, isDie } from "../types/Die";
import { Dice, isDice } from "../types/Dice";
import { DicePreview } from "../previews/DicePreview";

export function DiceResults({
  diceRoll,
  rollValues,
  expanded,
  onExpand,
}: {
  diceRoll: DiceRoll;
  rollValues: Record<string, number>;
  expanded: boolean;
  onExpand: (expand: boolean) => void;
}) {
  const finalValue = useMemo(() => {
    return getCombinedDiceValue(diceRoll, rollValues);
  }, [diceRoll, rollValues]);

  return (
    <Stack alignItems="center" maxHeight="calc(100vh - 100px)">
      <Tooltip
        title={expanded ? "Hide Breakdown" : "Show Breakdown"}
        disableInteractive
      >
        <Button
          sx={{ pointerEvents: "all", padding: 0.5, minWidth: "40px" }}
          onClick={() => onExpand(!expanded)}
          color="inherit"
        >
          <Typography variant="h4" color="white">
            {finalValue}
          </Typography>
        </Button>
      </Tooltip>
      <Grow
        in={expanded}
        mountOnEnter
        unmountOnExit
        style={{ transformOrigin: "50% 0 0" }}
      >
        <Stack overflow="auto" sx={{ pointerEvents: "all" }}>
          <DiceResultsExpanded diceRoll={diceRoll} rollValues={rollValues} />
        </Stack>
      </Grow>
    </Stack>
  );
}

function combination(dice: Dice) {
  if (dice.combination === "HIGHEST") {
    return ">";
  } else if (dice.combination === "LOWEST") {
    return "<";
  } else if (
    dice.combination === "NONE" ||
    dice.combination === "SUM_HIGHEST" ||
    dice.combination === "SUM_LOWEST"
  ) {
    return ",";
  } else {
    return "+";
  }
}

function sortDice(
  die: Die[],
  rollValues: Record<string, number>,
  combination:
    | "HIGHEST"
    | "LOWEST"
    | "SUM"
    | "NONE"
    | "SUM_HIGHEST"
    | "SUM_LOWEST"
    | undefined
) {
  return [...die].sort((a, b) => {
    const aValue = rollValues[a.id];
    const bValue = rollValues[b.id];
    if (combination === "HIGHEST" || combination === "SUM_HIGHEST") {
      return bValue - aValue;
    } else if (combination === "LOWEST" || combination === "SUM_LOWEST") {
      return aValue - bValue;
    } else {
      return 0;
    }
  });
}

function makeD10ZeroesEqual10(dice: Dice, values: Record<string, number>) {
  if (checkD100Combination(dice, values) !== null) return values;
  const dieArray = dice.dice.filter(isDie);
  const newValues = { ...values };
  for (const die of dieArray) {
    const value = values[die.id];
    if (die.type === "D10" && value === 0) newValues[die.id] = 10;
  }
  return newValues;
}

function DiceResultsExpanded({
  diceRoll,
  rollValues,
}: {
  diceRoll: DiceRoll;
  rollValues: Record<string, number>;
}) {
  const accurateRollValues = useMemo(
    () => makeD10ZeroesEqual10(diceRoll, rollValues),
    [diceRoll, rollValues]
  );
  const die = useMemo(
    () =>
      sortDice(
        diceRoll.dice.filter(isDie),
        accurateRollValues,
        diceRoll.combination
      ),
    [diceRoll, accurateRollValues]
  );
  const dice = useMemo(() => diceRoll.dice.filter(isDice), [diceRoll]);
  const droppedDieIds: string[] = [];
  if (diceRoll.selectiveSumQuantity) {
    droppedDieIds.push(
      ...[...die].splice(diceRoll.selectiveSumQuantity).map(d => d.id)
    );
  }

  return (
    <Stack divider={<Divider />} gap={1}>
      <Stack direction="row" flexWrap="wrap" gap={1} justifyContent="center">
        {die.map((d, i) => (
          <Stack
            direction="row"
            key={d.id}
            gap={1}
            sx={{ opacity: droppedDieIds.includes(d.id) ? 0.6 : 1 }}
          >
            <DicePreview diceStyle={d.style} diceType={d.type} size="small" />
            <Typography lineHeight="28px" color="white">
              {accurateRollValues[d.id]}
            </Typography>
            {i < die.length - 1 && (
              <Typography lineHeight="28px" color="white">
                {combination(diceRoll)}
              </Typography>
            )}
          </Stack>
        ))}
        {die.length > 0 &&
          diceRoll.combination !== "NONE" &&
          diceRoll.combination !== "SUM_HIGHEST" &&
          diceRoll.combination !== "SUM_LOWEST" && (
            <>
              <Typography lineHeight="28px" color="white">
                =
              </Typography>
              <Typography lineHeight="28px" color="white">
                {getCombinedDiceValue(
                  {
                    dice: die,
                    combination: diceRoll.combination,
                    selectiveSumQuantity: diceRoll.selectiveSumQuantity,
                  },
                  accurateRollValues
                )}
              </Typography>
            </>
          )}
      </Stack>
      {dice.map((d, i) => (
        <DiceResultsExpanded
          key={i}
          diceRoll={d}
          rollValues={accurateRollValues}
        />
      ))}
      {diceRoll.bonus && (
        <Typography textAlign="center" lineHeight="28px" color="white">
          {diceRoll.bonus > 0 && "+"}
          {diceRoll.bonus}
        </Typography>
      )}
      {diceRoll.specialRollData?.type === "POWER_ROLL" &&
        [-2, 2].includes(diceRoll.specialRollData.netEdges) && (
          <Typography textAlign="center" lineHeight="28px" color="white">
            {diceRoll.specialRollData.netEdges === -2 && "-1 Tier"}
            {diceRoll.specialRollData.netEdges === 2 && "+1 Tier"}
          </Typography>
        )}
    </Stack>
  );
}
