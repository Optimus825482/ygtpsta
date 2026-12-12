export function Logo({ size = 40, withWord = true }: { size?: number; withWord?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#0b2545" stroke="#c8a24b" strokeWidth="2" />
        <path
          d="M11 17.5C11 16.7 11.7 16 12.5 16h23c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5h-23c-.8 0-1.5-.7-1.5-1.5v-13Z"
          stroke="#f5f0e1"
          strokeWidth="1.6"
        />
        <path d="m12 17 12 9 12-9" stroke="#c8a24b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11 33h26" stroke="#c8a24b" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M17 37h14" stroke="#f5f0e1" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
      </svg>
      {withWord && (
        <span className="flex flex-col leading-tight">
          <span className="text-xl font-semibold tracking-tight text-white">
            Merit <span className="text-accent">Arşiv</span>
          </span>
          <span className="mt-0.5 text-[11px] font-normal tracking-wide text-slate-400">Yiğit Avcı</span>
        </span>
      )}
    </span>
  );
}
