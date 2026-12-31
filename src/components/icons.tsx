const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d={path} stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export const Minus = () => <Icon path="M2 8h12" />;
export const Plus = () => <Icon path="M2 8h12M8 2v12" />;
