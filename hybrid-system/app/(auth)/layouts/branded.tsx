import { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';

export function BrandedLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <style>
        {`
          .auth-bg {
            background-image: url('/media/images/2600x1200/bg-7.png');
          }
        `}
      </style>
      <div className="w-full flex flex-col justify-center items-center min-h-screen p-8 lg:p-10 bg-center bg-cover bg-no-repeat auth-bg">
        <Card className="w-full max-w-[400px]">
          <CardContent className="p-6">{children}</CardContent>
        </Card>
      </div>
    </>
  );
}

