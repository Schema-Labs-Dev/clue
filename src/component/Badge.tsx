interface BadgeProps {
  type: 'property' | 'business' | 'investment';
  size?: 'sm' | 'md';
}

const badgeConfig: Record<BadgeProps['type'], { label: string; bg: string; text: string }> = {
  property: { label: 'Property', bg: 'bg-black/10', text: 'text-black' },
  business: { label: 'Business', bg: 'bg-[#6E98FB]/10', text: 'text-[#6E98FB]' },
  investment: { label: 'Investment', bg: 'bg-amber-500/10', text: 'text-amber-700' },
};

export default function Badge({ type, size = 'sm' }: BadgeProps) {
  const config = badgeConfig[type];
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center rounded-full font-[family-name:var(--font-google-sans)] font-semibold uppercase tracking-wide ${config.bg} ${config.text} ${sizeClasses}`}
    >
      {config.label}
    </span>
  );
}
