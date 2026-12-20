"use client"

import { Captions } from "lucide-react"

import { Button } from "@/components/limeplay/video-player/components/button"
import { useCaptionsStore } from "@/components/limeplay/hooks/use-captions"
import { CaptionsControl } from "@/components/limeplay/ui/captions"

export function CaptionsStateControl() {
  const textTrackVisible = useCaptionsStore((state) => state.visible)

  return (
    <CaptionsControl asChild>
      <Button className="cursor-pointer" size="icon" variant="glass">
        <Captions />
      </Button>
    </CaptionsControl>
  )
}
