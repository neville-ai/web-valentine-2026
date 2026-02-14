import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import noSoundSrc from '../sound/yah.mpeg?url'
import yesSoundSrc from '../sound/yeah.mpeg?url'
import bgmSoundSrc from '../sound/valentine-soft.ogg?url'

type Position = {
  x: number
  y: number
}

const TOTAL_NO_CLICKS = 11
const GROWTH_CLICKS = 10
const NO_BUTTON_BASE_WIDTH = 150
const NO_BUTTON_BASE_HEIGHT = 58

const IMAGE_BASE = `${import.meta.env.BASE_URL}imagek/`

const QUESTION_IMAGES = Array.from(
  { length: TOTAL_NO_CLICKS },
  (_, index) => `${IMAGE_BASE}image${(index % 4) + 1}.png`,
)
const YES_IMAGE = `${IMAGE_BASE}imageyes.png`

const NO_LINES = [
  'Yahh... mochi nggak sayang ai?',
  'Yakin nih nggak sayang ai?',
  'Ai jadi kepikiran terus loh...',
  'Sedih banget kalau mochi pilih No...',
  'Ai cuma mau bikin mochi senyum...',
  'Kasih ai satu kesempatan lagi ya?',
  'Hati ai mulai retak dikit ini...',
  'Mochi tega ninggalin ai sendirian?',
  'Ai janji bakal jadi yang terbaik buat mochi.',
  'Beneran final jawabannya masih No?',
  'Oke... ai nangis di pojokan dulu :(',
]


const PRAISE_LINES = [
  'Mochi yang cantik, baik, imut, lucu, yang terperfect.',
  'Ai mau bilang semangat terus kedepan nya yaa.',
  'Mochi senang ai senang. Mochi sedih ai sedih.',
  'Ai selalu dukung mochi, apapun yang mochi mau lakukan.',
  'Terima kasih sudah jadi pasangan terbaik buat ai.',
]

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function App() {
  const [noClicks, setNoClicks] = useState(0)
  const [noEvadeMode, setNoEvadeMode] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [noPosition, setNoPosition] = useState<Position>({ x: 70, y: 8 })

  const arenaRef = useRef<HTMLDivElement | null>(null)
  const pointerRef = useRef<Position | null>(null)
  const noPositionRef = useRef<Position>(noPosition)
  const noAudioRef = useRef<HTMLAudioElement | null>(null)
  const yesAudioRef = useRef<HTMLAudioElement | null>(null)
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    noPositionRef.current = noPosition
  }, [noPosition])

  useEffect(() => {
    const bgm = bgmAudioRef.current
    if (!bgm) return

    bgm.volume = 0.45
    bgm.loop = true

    const tryStartBgm = () => {
      void bgm.play().catch(() => {
        // Ignore autoplay blocked errors.
      })
    }

    tryStartBgm()

    const startOnInteraction = () => {
      tryStartBgm()
      window.removeEventListener('pointerdown', startOnInteraction)
      window.removeEventListener('keydown', startOnInteraction)
    }

    window.addEventListener('pointerdown', startOnInteraction)
    window.addEventListener('keydown', startOnInteraction)

    return () => {
      window.removeEventListener('pointerdown', startOnInteraction)
      window.removeEventListener('keydown', startOnInteraction)
    }
  }, [])

  const scaledClicks = Math.min(noClicks, GROWTH_CLICKS)
  const yesScale = useMemo(() => 1 + scaledClicks * 0.14, [scaledClicks])
  const noScale = useMemo(() => Math.max(0.2, 1 - scaledClicks * 0.08), [scaledClicks])

  const noButtonWidth = noEvadeMode ? NO_BUTTON_BASE_WIDTH : NO_BUTTON_BASE_WIDTH * noScale
  const noButtonHeight = noEvadeMode ? NO_BUTTON_BASE_HEIGHT : NO_BUTTON_BASE_HEIGHT * noScale

  const questionImageIndex = Math.min(noClicks, GROWTH_CLICKS)
  const currentImage = accepted
    ? YES_IMAGE
    : QUESTION_IMAGES[questionImageIndex]
  const currentNoLine = noClicks > 0 ? NO_LINES[Math.min(noClicks - 1, NO_LINES.length - 1)] : ''

  const noText = noEvadeMode
    ? 'Catch me :('
    : noClicks < GROWTH_CLICKS
      ? 'No'
      : 'No (1x lagi)'

  const randomPositionInArena = (buttonWidth = noButtonWidth, buttonHeight = noButtonHeight) => {
    if (!arenaRef.current) return noPositionRef.current

    const rect = arenaRef.current.getBoundingClientRect()
    return {
      x: Math.random() * Math.max(0, rect.width - buttonWidth),
      y: Math.random() * Math.max(0, rect.height - buttonHeight),
    }
  }

  const playSound = (audio: HTMLAudioElement | null) => {
    if (!audio) return
    audio.currentTime = 0
    void audio.play().catch(() => {
      // Ignore blocked autoplay errors.
    })
  }

  const handleNoClick = () => {
    if (accepted || noClicks >= TOTAL_NO_CLICKS) return

    playSound(noAudioRef.current)

    const nextClicks = noClicks + 1
    setNoClicks(nextClicks)

    if (nextClicks === TOTAL_NO_CLICKS) {
      setNoEvadeMode(true)
      const randomStart = randomPositionInArena(NO_BUTTON_BASE_WIDTH, NO_BUTTON_BASE_HEIGHT)
      setNoPosition(randomStart)
      noPositionRef.current = randomStart
    }
  }

  const handleYesClick = () => {
    playSound(yesAudioRef.current)
    setAccepted(true)
  }

  const handleArenaMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!noEvadeMode || accepted || !arenaRef.current) return

    const rect = arenaRef.current.getBoundingClientRect()
    pointerRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
  }

  useEffect(() => {
    if (!noEvadeMode || accepted) return

    const runTick = () => {
      if (!arenaRef.current) return

      const rect = arenaRef.current.getBoundingClientRect()
      const pointer = pointerRef.current
      const currentPos = noPositionRef.current

      const currentCenterX = currentPos.x + noButtonWidth / 2
      const currentCenterY = currentPos.y + noButtonHeight / 2

      let moveX = (Math.random() - 0.5) * 20
      let moveY = (Math.random() - 0.5) * 20

      if (pointer) {
        let dx = currentCenterX - pointer.x
        let dy = currentCenterY - pointer.y
        let distance = Math.hypot(dx, dy)

        if (distance < 0.001) {
          dx = Math.random() - 0.5
          dy = Math.random() - 0.5
          distance = Math.hypot(dx, dy)
        }

        const panicDistance = Math.max(noButtonWidth, noButtonHeight) / 2 + 15

        if (distance <= panicDistance + 120) {
          const runPower = panicDistance - distance + 74
          const sideStep = (Math.random() - 0.5) * 32
          const perpX = -dy / distance
          const perpY = dx / distance

          moveX = (dx / distance) * runPower + perpX * sideStep
          moveY = (dy / distance) * runPower + perpY * sideStep
        }
      }

      const nextX = clamp(currentPos.x + moveX, 0, rect.width - noButtonWidth)
      const nextY = clamp(currentPos.y + moveY, 0, rect.height - noButtonHeight)

      const nextPos = { x: nextX, y: nextY }
      noPositionRef.current = nextPos
      setNoPosition(nextPos)
    }

    const intervalId = window.setInterval(runTick, 90)
    return () => window.clearInterval(intervalId)
  }, [accepted, noButtonHeight, noButtonWidth, noEvadeMode])

  if (accepted) {
    return (
      <>
        <audio ref={noAudioRef} src={noSoundSrc} preload="auto" />
        <audio ref={yesAudioRef} src={yesSoundSrc} preload="auto" />
        <audio ref={bgmAudioRef} src={bgmSoundSrc} preload="auto" autoPlay loop />
        <main className="message-page">
          <section className="message-card">
            <div className="sticker" aria-hidden="true">
              <img className="sticker-image" src={currentImage} alt="our memory" loading="lazy" />
            </div>
            <p className="message-tag">For my love</p>
            <h1>Yay, you said YES!</h1>
            <p className="message-intro">Ini spesial buat kamu:</p>
            <div className="message-lines">
              {PRAISE_LINES.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </section>
        </main>
      </>
    )
  }

  return (
    <>
      <audio ref={noAudioRef} src={noSoundSrc} preload="auto" />
      <audio ref={yesAudioRef} src={yesSoundSrc} preload="auto" />
      <audio ref={bgmAudioRef} src={bgmSoundSrc} preload="auto" autoPlay loop />
      <main className="page">
        <section className="card" ref={arenaRef} onMouseMove={handleArenaMouseMove}>
          <h1>Will you be my Valentine? {'<3'}</h1>
          <h1>Mau yaa mochi? {'<3'}</h1>

          <div className="sticker" aria-hidden="true">
            <img className="sticker-image" src={currentImage} alt="our memory" loading="lazy" />
          </div>

          <div className="button-row">
            <button
              type="button"
              className="btn btn-yes"
              style={{ transform: `scale(${yesScale})` }}
              onClick={handleYesClick}
            >
              Yes
            </button>

            <button
              type="button"
              className="btn btn-no"
              style={
                noEvadeMode
                  ? {
                      position: 'absolute',
                      left: `${noPosition.x}px`,
                      top: `${noPosition.y}px`,
                      width: `${noButtonWidth}px`,
                      height: `${noButtonHeight}px`,
                      transform: 'none',
                      transition: 'left 90ms linear, top 90ms linear',
                    }
                  : {
                      transform: `scale(${noScale})`,
                    }
              }
              onClick={handleNoClick}
            >
              {noText}
            </button>
          </div>

          {currentNoLine ? <p className="sad-line">{currentNoLine}</p> : null}

          <p className="hint">
           
          </p>
        </section>
      </main>
    </>
  )
}

export default App

