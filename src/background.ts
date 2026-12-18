import OBR from "@owlbear-rodeo/sdk";
import { getPopoverAlignment } from "./helpers/popoverAlignment";
import { getPluginId } from "./plugin/getPluginId";

OBR.onReady(() => {
  const side = getPopoverAlignment();
  OBR.popover.open({
    id: getPluginId(`popover/${side}`),
    url: new URL("popover.html", window.location.href).href,
    width: 0,
    height: 0,
    anchorOrigin: { horizontal: side, vertical: "BOTTOM" },
    transformOrigin: { horizontal: side, vertical: "BOTTOM" },
    disableClickAway: true,
    hidePaper: true,
    marginThreshold: 0,
  });
});
