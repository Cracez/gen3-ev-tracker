import { useState } from 'react';
import { getFallbackSpriteUrl, getSpriteUrl } from '@/data/catalog';

interface PokemonSpriteProps {
  dexNumber: number;
  name: string;
  size?: number;
  className?: string;
}

export function PokemonSprite({ dexNumber, name, size = 48, className = '' }: PokemonSpriteProps) {
  const [sourceStage, setSourceStage] = useState<'frlg' | 'default' | 'fallback'>('frlg');

  const src =
    sourceStage === 'frlg'
      ? getSpriteUrl(dexNumber)
      : sourceStage === 'default'
        ? getFallbackSpriteUrl(dexNumber)
        : '';

  if (sourceStage === 'fallback' || !src) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center rounded-full border border-[#3A4150] bg-[#1A1D24] font-mono-tabular text-xs font-bold text-[#9CA3AF] ${className}`}
        aria-label={name}
      >
        #{String(dexNumber).padStart(3, '0')}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (sourceStage === 'frlg') setSourceStage('default');
        else setSourceStage('fallback');
      }}
      className={`pixelated shrink-0 object-contain select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
