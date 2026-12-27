import type { StrobeColor } from '../bridge/types';

interface StrobeOverlayProps {
  active: boolean;
  color: StrobeColor;
  onEmergencyStop: () => void;
}

const COLOR_MAP: Record<StrobeColor, string> = {
  white: '#ffffff',
  amber: '#ffb300',
  red: '#ff1f1f',
};

export function StrobeOverlay({ active, color, onEmergencyStop }: StrobeOverlayProps) {
  if (!active) return null;

  return (
    <div
      className="strobe-overlay"
      style={{ backgroundColor: COLOR_MAP[color] }}
      role="presentation"
      aria-hidden="true"
      onClick={onEmergencyStop}
    />
  );
}
