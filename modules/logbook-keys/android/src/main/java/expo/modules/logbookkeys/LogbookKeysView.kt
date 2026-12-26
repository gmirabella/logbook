package expo.modules.logbookkeys

import android.content.Context
import android.graphics.Rect
import android.view.KeyEvent
import android.view.inputmethod.InputMethodManager
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

// Present only while a navigation screen is mounted. A plain View has no
// InputConnection, so the keyboard cannot start a word or compose candidates.
class LogbookKeysView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onShortcut by EventDispatcher()

  init {
    isFocusable = true
    isFocusableInTouchMode = true
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  private fun claimFocus() {
    post {
      if (!isAttachedToWindow || !hasWindowFocus() || isFocused) return@post
      if (rootView.findFocus()?.onCheckIsTextEditor() == true) return@post
      requestFocus()
    }
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    claimFocus()
  }

  override fun onWindowFocusChanged(hasWindowFocus: Boolean) {
    super.onWindowFocusChanged(hasWindowFocus)
    if (hasWindowFocus) claimFocus()
  }

  override fun onFocusChanged(gainFocus: Boolean, direction: Int, rect: Rect?) {
    super.onFocusChanged(gainFocus, direction, rect)
    if (gainFocus) {
      val ime = context.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
      ime.hideSoftInputFromWindow(windowToken, 0)
    } else {
      claimFocus()
    }
  }

  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (event.isCtrlPressed || event.isMetaPressed || event.isCanceled) return super.dispatchKeyEvent(event)
    val key = when (event.keyCode) {
      KeyEvent.KEYCODE_DPAD_UP -> "w"
      KeyEvent.KEYCODE_DPAD_DOWN -> "s"
      KeyEvent.KEYCODE_DPAD_LEFT -> "a"
      KeyEvent.KEYCODE_DPAD_RIGHT -> "d"
      KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_NUMPAD_ENTER, KeyEvent.KEYCODE_DPAD_CENTER -> "Enter"
      KeyEvent.KEYCODE_ESCAPE, KeyEvent.KEYCODE_DEL -> "Backspace"
      else -> {
        val c = event.unicodeChar.toChar().lowercaseChar()
        if (c !in 'a'..'z' && c !in '0'..'9' && c != '/' && c != '?') return super.dispatchKeyEvent(event)
        c.toString()
      }
    }
    if (event.action == KeyEvent.ACTION_DOWN && (event.repeatCount == 0 || key in listOf("w","a","s","d"))) {
      onShortcut(mapOf("key" to key))
    }
    return true
  }
}
