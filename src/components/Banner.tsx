import { ReactNode } from "react";

interface BannerProps {
  title: string;
  description: string;
  icon: ReactNode;
  actions?: ReactNode;
  gradientClass?: string;
}

export function Banner({ title, description, icon, actions, gradientClass = "from-blue-600 to-indigo-600" }: BannerProps) {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm mb-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className={`p-2 bg-gradient-to-br ${gradientClass} rounded-xl text-white shadow-sm`}>
          {icon}
        </div>
        <div>
          <h1 className="text-lg font-display font-bold text-slate-900">{title}</h1>
          <p className="text-slate-500 text-xs">{description}</p>
        </div>
      </div>
      {actions && (
        <div className="flex gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
