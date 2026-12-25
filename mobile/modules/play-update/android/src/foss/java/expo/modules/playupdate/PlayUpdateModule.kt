package expo.modules.playupdate

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** FOSS build: no Play library. Updates come from GitHub releases. */
class PlayUpdateModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PlayUpdate")
    Function("installedFromPlay") { false }
    AsyncFunction("startUpdate") { false }
  }
}
