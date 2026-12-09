import React from 'react';

export const CardsSkeletonGrid: React.FC<{ count?: number; columns?: string }> = ({
  count = 4,
  columns = 'grid-cols-1 md:grid-cols-2',
}) => {
  return (
    <div className={`grid ${columns} gap-3 sm:gap-4`} aria-busy="true" aria-label="Chargement...">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-[24px] bg-white dark:bg-[#1c1c1f] p-4 sm:p-5 space-y-3 animate-pulse"
        >
          <div className="h-3 w-28 rounded-full bg-[#e7e9ed] dark:bg-[#2a2a30]" />
          <div className="h-5 w-3/4 rounded-full bg-[#e7e9ed] dark:bg-[#2a2a30]" />
          <div className="h-3 w-full rounded-full bg-[#f2f3f5] dark:bg-[#252529]" />
          <div className="h-3 w-2/3 rounded-full bg-[#f2f3f5] dark:bg-[#252529]" />
          <div className="h-10 w-full rounded-full bg-[#e7e9ed] dark:bg-[#2a2a30] mt-2" />
        </div>
      ))}
    </div>
  );
};
