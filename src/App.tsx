import Stack from "@mui/material/Stack";
import Container from "@mui/material/Container";

import { InteractiveTray } from "./tray/InteractiveTray";
import { Sidebar } from "./controls/Sidebar";
import { useDiceRollStore } from "./dice/store";
import { useEffect, useMemo, useState } from "react";
import { DiceRoll } from "./types/DiceRoll";
import OBR from "@owlbear-rodeo/sdk";

import { Die } from "./types/Die";
import { DiceProtocol } from "./types/diceProtocol";
import { DiceStyle } from "./types/DiceStyle";
import { getBonusFromNetEdges } from "./helpers/powerRollHelpers";

export function App() {
  const rollValues = useDiceRollStore((state) => state.rollValues);
  const startRoll = useDiceRollStore((state) => state.startRoll);
  const roll = useDiceRollStore((state) => state.roll);

  const [activeRollRequest, setActiveRollRequest] =
    useState<DiceProtocol.RollRequestBase | null>(null);

  useEffect(() => {
    const sendConfig = () => {
      console.log("request received");
      const config: DiceProtocol.DiceRollerConfig = {
        rollRequestChannels: DiceProtocol.ROLL_REQUEST_CHANNELS,
        dieTypes: ["D3", "D4", "D6", "D8", "D10", "D12", "D20", "D100"],
        styles: [
          { id: "GALAXY", color: "#17191d" },
          { id: "GEMSTONE", color: "#443554" },
          { id: "GLASS", color: "#035978" },
          { id: "IRON", color: "#d3d5db" },
          { id: "NEBULA", color: "#5c67ac" },
          { id: "SUNRISE", color: "#6ba7d5" },
          { id: "SUNSET", color: "#ca3f3a" },
          { id: "WALNUT", color: "#714c3e" },
        ],
      };
      OBR.broadcast.sendMessage(
        DiceProtocol.DICE_CLIENT_HELLO_CHANNEL,
        config,
        { destination: "LOCAL" },
      );
    };

    sendConfig();
    return OBR.broadcast.onMessage(
      DiceProtocol.DICE_ROLLER_HELLO_CHANNEL,
      sendConfig,
    );
  }, []);

  // Handle roll request
  useEffect(
    () =>
      OBR.broadcast.onMessage(
        DiceProtocol.ROLL_REQUEST_CHANNELS[0],
        (event) => {
          const rollRequest = event.data as DiceProtocol.RollRequest;
          if (activeRollRequest !== null) {
            throw new Error(
              `Roll request ${rollRequest.id} was rejected because another roll is in progress.`,
            );
          }
          const validStyles = [
            "GALAXY",
            "GEMSTONE",
            "GLASS",
            "IRON",
            "NEBULA",
            "SUNRISE",
            "SUNSET",
            "WALNUT",
          ];
          const diceRoll: DiceRoll = {
            dice: rollRequest.dice.map(
              (die) =>
                ({
                  id: die.id,
                  style:
                    die.styleId && validStyles.includes(die.styleId)
                      ? die.styleId
                      : rollRequest.styleId &&
                          validStyles.includes(rollRequest.styleId)
                        ? rollRequest.styleId
                        : "GALAXY",
                  type: die.type,
                }) as Die,
            ),
            hidden: rollRequest.gmOnly,
            combination: rollRequest.combination
              ? rollRequest.combination
              : "SUM",
            bonus: rollRequest.bonus ? rollRequest.bonus : 0,
          };
          startRoll(diceRoll);
          OBR.action.open();
          setActiveRollRequest(rollRequest);
        },
      ),
    [activeRollRequest],
  );

  // Handle power roll requests
  useEffect(
    () =>
      OBR.broadcast.onMessage(
        DiceProtocol.ROLL_REQUEST_CHANNELS[1],
        (event) => {
          const rollRequest = event.data as DiceProtocol.PowerRollRequest;
          if (activeRollRequest !== null) {
            throw new Error(
              `Roll request ${rollRequest.id} was rejected because another roll is in progress.`,
            );
          }
          const styleId: DiceStyle = rollRequest.styleId
            ? (rollRequest.styleId as DiceStyle)
            : "GALAXY";
          const diceCount = rollRequest.rollProperties.dice === "2d10" ? 2 : 3;

          const diceRoll: DiceRoll = {
            combination:
              rollRequest.rollProperties.dice === "3d10kl2"
                ? "SUM_LOWEST"
                : "SUM_HIGHEST",
            selectiveSumQuantity: 2,
            dice: [
              {
                id: Math.random().toString(),
                style: styleId,
                type: "D10",
              },
              {
                id: Math.random().toString(),
                style: styleId,
                type: "D10",
              },
              ...(diceCount === 2
                ? []
                : ([
                    {
                      id: Math.random().toString(),
                      style: styleId,
                      type: "D10",
                    },
                  ] as Die[])),
            ],
            hidden: rollRequest.gmOnly,
            bonus:
              rollRequest.rollProperties.bonus +
              (rollRequest.rollProperties.hasSkill ? 2 : 0) +
              getBonusFromNetEdges(rollRequest.rollProperties.netEdges),
            specialRollData: {
              type: "POWER_ROLL",
              ...rollRequest.rollProperties,
            },
          };
          startRoll(diceRoll);
          OBR.action.open();
          setActiveRollRequest(rollRequest);
        },
      ),
    [activeRollRequest],
  );

  const finishedRolling = useMemo(() => {
    const values = Object.values(rollValues);
    if (values.length === 0) {
      return false;
    } else {
      return values.every((value) => value !== null);
    }
  }, [rollValues]);

  // Send roll result to source
  useEffect(() => {
    if (finishedRolling && activeRollRequest !== null && roll !== null) {
      const result = Object.entries(rollValues).map((entry) => ({
        id: entry[0],
        result: entry[1] as number,
      }));

      OBR.broadcast.sendMessage(
        activeRollRequest.replyChannel,
        roll.specialRollData?.type === "POWER_ROLL"
          ? ({
              id: activeRollRequest.id,
              gmOnly: activeRollRequest.gmOnly,
              result,
              rollProperties: (({ type, ...obj }) => obj)(roll.specialRollData),
            } as DiceProtocol.PowerRollResult)
          : ({
              id: activeRollRequest.id,
              gmOnly: activeRollRequest.gmOnly,
              result,
            } as DiceProtocol.RollResult),
        { destination: "LOCAL" },
      );

      setActiveRollRequest(null);
    }
  }, [finishedRolling, rollValues]);

  return (
    <Container disableGutters maxWidth="md">
      <Stack direction="row" justifyContent="center">
        <Sidebar />
        <InteractiveTray />
      </Stack>
    </Container>
  );
}
