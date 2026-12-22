import { TitlePart } from '@shared/navigation/DocumentTitle';
import { PageHeading } from '../PageHeading';
import { memo } from 'react';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Skeleton } from '../ui/skeleton';

interface SimplePageProps {
  title: string | React.ReactNode;
  titleSubject?: string;
  isLoading?: boolean;
  headerAction?: React.ReactNode;
  actionComponent?: React.ReactNode;
  contentComponent: React.ReactNode;
}

const SimplePage = memo(
  ({
    title,
    titleSubject,
    contentComponent,
    headerAction,
    actionComponent,
    isLoading = false,
  }: SimplePageProps) => {
    return (
      <Card className="page-frame flex h-full min-w-0 flex-1 flex-col gap-0 border-0 bg-transparent shadow-none">
        {titleSubject && <TitlePart part="subject" value={titleSubject} />}
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 p-0 pb-5">
          {isLoading ? (
            <Skeleton className="w-3/7 h-8" />
          ) : (
            <PageHeading>{title}</PageHeading>
          )}
          {!isLoading && headerAction}
        </CardHeader>
        {!isLoading && actionComponent && (
          <div className="pb-4">{actionComponent}</div>
        )}
        {isLoading && actionComponent && (
          <div className="pb-4 flex flex-row gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="w-46 h-10" />
            ))}
          </div>
        )}
        <CardContent className="page-content min-h-0 flex-1 p-0 flex flex-col">
          {isLoading ? (
            <Skeleton className="h-full w-full" />
          ) : (
            <div className="min-w-0 flex-1">{contentComponent}</div>
          )}
        </CardContent>
      </Card>
    );
  }
);

export { SimplePage };
