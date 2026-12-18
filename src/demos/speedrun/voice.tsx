import { useState } from 'react'

// Reads a word aloud with the voice of the visitor's own system.
export function say(word: string) {
  if (!('speechSynthesis' in window)) return
  const speech = new SpeechSynthesisUtterance(word)
  speech.lang = 'en-US'
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(speech)
}

// Sound stays off until the visitor asks for it.
export function useVoice() {
  const [soundOn, setSoundOn] = useState(false)
  return {
    soundOn,
    toggleSound: (word: string) => {
      setSoundOn(!soundOn)
      if (!soundOn) say(word)
    },
  }
}

type SoundButtonProps = { soundOn: boolean; onToggle: () => void }

export function SoundButton({ soundOn, onToggle }: SoundButtonProps) {
  return (
    <button className="button" type="button" aria-pressed={soundOn} onClick={onToggle}>
      {soundOn ? 'Sound is on' : 'Turn sound on'}
    </button>
  )
}
