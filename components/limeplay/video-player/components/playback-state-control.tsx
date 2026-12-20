"use client"

import { LoaderCircle, Pause, Play, Repeat } from "lucide-react"

import { Button } from "@/components/limeplay/video-player/components/button"
import { usePlaybackStore } from "@/components/limeplay/hooks/use-playback"
import { PlaybackControl } from "@/components/limeplay/ui/playback-control"

export function PlaybackStateControl() {
  const status = usePlaybackStore((state) => state.status)

  return (
    <PlaybackControl asChild>
      <Button className="cursor-pointer" size="icon" variant="glass">
        {status === "playing" ? (
          <Pause />
        ) : status === "ended" ? (
          <Repeat />
        ) : status === "buffering" || status === "loading" ? (
          <LoaderCircle className="animate-spin" />
        ) : (
          <Play />
        )}
      </Button>
    </PlaybackControl>
  )
}
