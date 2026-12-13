export const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200';
export const primaryBtn =
  'rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300';
export const ghostBtn = 'rounded-xl border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50';

export const ErrorBanner = ({ children }: { children: string }) =>
  children ? <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{children}</p> : null;
export const SuccessBanner = ({ children }: { children: string }) =>
  children ? <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{children}</p> : null;