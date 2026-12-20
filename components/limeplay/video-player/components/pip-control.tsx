"use client"

import { PictureInPicture2 } from "lucide-react"

import { Button } from "@/components/limeplay/video-player/components/button"
import { usePictureInPictureStore } from "@/components/limeplay/hooks/use-picture-in-picture"
import { PictureInPictureControl as PictureInPictureControlPrimitive } from "@/components/limeplay/ui/picture-in-picture-control"

export function PictureInPictureControl() {
  const isPictureInPictureActive = usePictureInPictureStore(
    (state) => state.active
  )

  return (
    <PictureInPictureControlPrimitive asChild shortcut="P">
      <Button className="cursor-pointer" size="icon" variant="glass">
        <PictureInPicture2
         
        />
      </Button>
    </PictureInPictureControlPrimitive>
  )
}
