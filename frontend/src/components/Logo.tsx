import clsx from 'clsx';

/** Logotipo oficial: vivienda + cerebro IA + pin de ubicación + arco 360° + escudo. */
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <img
      src="/logo-mark.png"
      width={size}
      height={size}
      alt="InmoMind AI"
      className={clsx('shrink-0 rounded-[22%] object-cover', className)}
      style={{ width: size, height: size }}
    />
  );
}

/** Versión completa del logo (para fondos azul marino). */
export function LogoFull({ className }: { className?: string }) {
  return <img src="/logo-full.png" alt="InmoMind AI — Gestión inmobiliaria inteligente" className={className} />;
}

export function Logo({ light = false, size = 36, className }: { light?: boolean; size?: number; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      <span className="leading-none">
        <span className={clsx('block text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-navy-800')}>
          InmoMind <span className="text-brand-500">AI</span>
        </span>
        <span className={clsx('block text-[10px] font-semibold uppercase tracking-[0.14em]', light ? 'text-cyan-200' : 'text-cyan-600')}>
          Gestión inmobiliaria inteligente
        </span>
      </span>
    </span>
  );
}
