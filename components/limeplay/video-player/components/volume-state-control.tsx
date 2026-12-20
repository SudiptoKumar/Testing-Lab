"use client"

import { Volume2, Volume1, VolumeX } from "lucide-react"

import { Button } from "@/components/limeplay/video-player/components/button"
import { useVolumeStore } from "@/components/limeplay/hooks/use-volume"
import { MuteControl } from "@/components/limeplay/ui/mute-control"

export function VolumeStateControl() {
  const muted = useVolumeStore((state) => state.muted)
  const volume = useVolumeStore((state) => state.level)

  return (
    <MuteControl asChild>
      <Button className="cursor-pointer" size="icon" variant="glass">
        {muted || volume === 0 ? (
          <VolumeX />
        ) : volume < 0.5 ? (
          <Volume1 />
        ) : (
          <Volume2 />
        )}
      </Button>
    </MuteControl>
  )
}
