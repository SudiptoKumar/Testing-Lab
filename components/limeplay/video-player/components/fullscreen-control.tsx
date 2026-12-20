"use client"

import { Minimize, Maximize } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/limeplay/video-player/components/button"

const playerSelector = '[data-layout-type="root-container"]'

export function FullscreenControl() {
  const button = useRef<HTMLButtonElement>(null)
  const [available, setAvailable] = useState(false)
  const [active, setActive] = useState(false)

  useEffect(() => {
    setAvailable(document.fullscreenEnabled)
    const update = () => {
      setActive(document.fullscreenElement === button.current?.closest(playerSelector))
    }
    document.addEventListener("fullscreenchange", update)
    return () => document.removeEventListener("fullscreenchange", update)
  }, [])

  if (!available) return null

  return (
    <Button
      aria-label={active ? "Exit fullscreen" : "Enter fullscreen"}
      onClick={(event) => {
        const player = event.currentTarget.closest(playerSelector)
        if (!player) return
        const change = active ? document.exitFullscreen() : player.requestFullscreen()
        void change.catch(() => undefined)
      }}
      ref={button}
      size="icon"
      type="button"
      variant="glass"
    >
      {active ? <Minimize /> : <Maximize />}
    </Button>
  )
}
