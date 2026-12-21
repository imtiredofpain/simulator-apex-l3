import { memo } from 'react';

interface ErrorPageProps {
  children: React.ReactNode;
}

function ErrorPageContainer({ children }: ErrorPageProps) {
  return (
    <div
      className="w-full page-frame h-full p-0 bg-background"
      aria-labelledby="forbidden-title"
      aria-describedby="forbidden-desc"
      role="region"
    >
      <div className="flex items-center justify-center p-4 h-full">
        <div className="w-full max-w-3xl">{children}</div>
      </div>
    </div>
  );
}

export default memo(ErrorPageContainer);
