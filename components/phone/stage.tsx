import { ArrowLeft, BatteryFull, Camera, Home, RotateCw, Signal } from "lucide-react";
import s from "@/components/console.module.css";

export function Stage() {
  return (
    <div className={s.stage}>
      <span className={s.lab}>Example screen</span>
      <div className={s.phone}>
        <div className={s.notch} />
        <div className={s.phoneScr}>
          <div className={s.sb}>
            <span>9:41</span>
            <span><Signal size={16} strokeWidth={1.75} aria-hidden />5G <BatteryFull size={16} strokeWidth={1.75} aria-hidden /></span>
          </div>
          <div className={s.clk}>
            <div className={s.clkT}>9:41</div>
          </div>
          <div className={s.grid4}>
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
      <div className={s.controls}>
        <button className={s.ctl} disabled title="Screen controls are not available yet" aria-describedby="screen-controls-note" aria-label="Home"><Home size={20} strokeWidth={1.75} aria-hidden /></button>
        <button className={s.ctl} disabled title="Screen controls are not available yet" aria-describedby="screen-controls-note" aria-label="Back"><ArrowLeft size={20} strokeWidth={1.75} aria-hidden /></button>
        <button className={s.ctl} disabled title="Screen controls are not available yet" aria-describedby="screen-controls-note" aria-label="Rotate"><RotateCw size={20} strokeWidth={1.75} aria-hidden /></button>
        <button className={s.ctl} disabled title="Screen controls are not available yet" aria-describedby="screen-controls-note" aria-label="Save screenshot"><Camera size={20} strokeWidth={1.75} aria-hidden /></button>
      </div>
      <div className={s.takeover} id="screen-controls-note">
        Screen controls are not available yet.
      </div>
    </div>
  );
}
