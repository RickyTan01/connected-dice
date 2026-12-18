import { Tooltip, IconButton } from "@mui/material";
import OBR from "@owlbear-rodeo/sdk";
import { getPluginId } from "../plugin/getPluginId";
import AlignHorizontalLeftIcon from "@mui/icons-material/AlignHorizontalLeft";
import AlignHorizontalRightIcon from "@mui/icons-material/AlignHorizontalRight";
import { useState } from "react";
import {
  getPopoverAlignment,
  setPopoverAlignment,
} from "../helpers/popoverAlignment";

export function Alignment() {
  const [side, setSide] = useState<"LEFT" | "RIGHT">(getPopoverAlignment());
  const nextSide = side === "LEFT" ? "RIGHT" : "LEFT";

  return (
    <Tooltip title="Switch Popup Side" placement="top" disableInteractive>
      <IconButton
        onClick={async () => {
          console.log("here");
          await OBR.popover.close(getPluginId(`popover/${side}`));
          await OBR.popover.open({
            id: getPluginId(`popover/${nextSide}`),
            url: new URL("popover.html", window.location.href).href,
            width: 0,
            height: 0,
            anchorOrigin: { horizontal: nextSide, vertical: "BOTTOM" },
            transformOrigin: { horizontal: nextSide, vertical: "BOTTOM" },
            disableClickAway: true,
            hidePaper: true,
            marginThreshold: 0,
          });
          setPopoverAlignment(nextSide);
          setSide(nextSide);
        }}
      >
        {side === "LEFT" ? (
          <AlignHorizontalLeftIcon />
        ) : (
          <AlignHorizontalRightIcon />
        )}
      </IconButton>
    </Tooltip>
  );
}
