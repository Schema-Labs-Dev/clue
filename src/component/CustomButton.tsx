'use client';

import {useState} from 'react';

interface InteractiveButtonProps {
  text?: string;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  className?: string;
  bgColor?: string;
  hoverColor?: string;
  clickColor?: string;
  disabled?: boolean;
  textColor?: string;
  uppercase?: boolean;
}

export default function InteractiveButton({
  text = 'Button',
  onClick,
  className = '',
  bgColor = '#223454',
  hoverColor = '#0E2040',
  clickColor = 'rgba(34, 52, 84, 0.30)',
  disabled = false,
  textColor = '',
  uppercase = false,
}: InteractiveButtonProps) {
  const [isClicked, setIsClicked] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;

    setIsClicked(true);
    setTimeout(() => setIsClicked(false), 200);

    if (onClick) {
      onClick(e);
    }
  };

  return (
    <div
      className={`
        flex items-center gap-1.5 px-6 py-4 rounded-[14px] transition-colors duration-200
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${className}
      `}
      style={{
        backgroundColor: isClicked ? clickColor : bgColor,
      }}
      onMouseEnter={(e) => {
        if (!disabled && !isClicked) {
          (e.target as HTMLDivElement).style.backgroundColor = hoverColor;
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled && !isClicked) {
          (e.target as HTMLDivElement).style.backgroundColor = bgColor;
        }
      }}
      onClick={handleClick}>
      <p
        className={`font-['DM_Sans'] text-sm font-medium leading-normal ${
          uppercase ? 'uppercase' : ''
        }`}
        style={{color: textColor}}>
        {text}
      </p>
    </div>
  );
}
