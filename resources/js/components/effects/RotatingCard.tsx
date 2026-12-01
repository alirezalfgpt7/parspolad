import React from 'react';
import { cn } from '../../utils/i18n.ts';
import './FlipCard.css';

interface RotatingCardProps {
  front: React.ReactNode;
  back: React.ReactNode;
  className?: string;
  minHeightClassName?: string;
  rotateOnHover?: boolean;
  flipped?: boolean;
  onFlippedChange?: (flipped: boolean) => void;
}

export const RotatingCard: React.FC<RotatingCardProps> = ({
  front,
  back,
  className,
  minHeightClassName = 'min-h-[21rem]',
  rotateOnHover = false,
  flipped = false,
  onFlippedChange,
}) => {
  return (
    <div
      className={cn(
        'flip-card-container interactive-flip-card h-full',
        !rotateOnHover && 'interactive-flip-card',
        className,
      )}
      data-flipped={flipped ? 'true' : 'false'}
      onPointerEnter={(event) => {
        if (rotateOnHover && event.pointerType === 'mouse') onFlippedChange?.(true);
      }}
      onPointerLeave={(event) => {
        if (rotateOnHover && event.pointerType === 'mouse') onFlippedChange?.(false);
      }}
    >
      <div className={cn('flip-card h-full', minHeightClassName)}>
        <div className="flip-card-face flip-card-face--front">{front}</div>
        <div className="flip-card-face flip-card-face--back">{back}</div>
      </div>
    </div>
  );
};
