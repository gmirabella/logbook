package expo.modules.logbookkeys

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LogbookKeysModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LogbookKeys")

    View(LogbookKeysView::class) {
      Events("onShortcut")
    }
  }
}
