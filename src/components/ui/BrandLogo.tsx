import { Link } from 'react-router-dom';

export function BrandLogo({ size = 'md', to = '/' }: { size?: 'sm' | 'md' | 'lg'; to?: string }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group select-none">
      <div
        className={`${iconSize} rounded-xl bg-[#0D1008] dark:bg-[#C8F169] flex items-center justify-center shadow-sm border border-[#C8F169]/30 transition-transform duration-200 group-hover:scale-105`}
      >
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
          <path
            d="M18.5 4L8.5 17.5H15.5L13.5 28L23.5 14.5H16.5L18.5 4Z"
            className="fill-[#C8F169] dark:fill-[#090D04]"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-display font-extrabold tracking-tight`}>
          Shift<span className="text-[#5D8700] dark:text-[#C8F169]">Flex</span>
        </span>
      </div>
    </Link>
  );
}
