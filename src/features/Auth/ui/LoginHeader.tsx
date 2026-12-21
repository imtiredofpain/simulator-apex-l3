import { memo } from "react";

const LoginHeader = memo(function LoginHeader({ title, description, showDescription }: { title: string; description: string; showDescription: boolean }) {
  return (
    <div className="space-y-2">
      <h1 className="text-[32px] leading-tight font-medium tracking-[-.035em]">{title}</h1>
      {showDescription && (
        <p className="text-sm text-muted-foreground text-balance">{description}</p>
      )}
    </div>
  );
});

export default LoginHeader;