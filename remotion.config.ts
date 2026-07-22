import { Config } from "@remotion/cli/config";
import fs from "fs";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// Font loading occasionally exceeds the default 30s when many tabs start at
// once; give delayRender() plenty of headroom.
Config.setDelayRenderTimeoutInMilliseconds(120000);
Config.setChromiumOpenGlRenderer("swangle");

// In the managed sandbox a chrome-headless-shell is preinstalled for
// Playwright; reuse it instead of letting Remotion download its own.
const sandboxHeadlessShell =
  "/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell";
if (fs.existsSync(sandboxHeadlessShell)) {
  Config.setBrowserExecutable(sandboxHeadlessShell);
}
