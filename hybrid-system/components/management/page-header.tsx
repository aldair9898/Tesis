import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Home } from 'lucide-react';

type PageHeaderProps = {
  title: string;
  description?: string;
  children?: ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
};

export function PageHeader({ title, description, children, breadcrumbs }: PageHeaderProps) {
  return (
    <div className="page-header-wrapper">
      {/* Breadcrumbs */}
      <div className="page-breadcrumbs">
        <Home className="breadcrumb-icon" />
        <span className="breadcrumb-separator">-</span>
        <span className="breadcrumb-item">Gestion de Usuarios</span>
        <span className="breadcrumb-separator">-</span>
        <span className="breadcrumb-item active">Usuarios</span>
      </div>
      
      {/* Title and Actions */}
      <div className="page-header-content">
        <div className="page-header-text">
          <h1 className="page-title">{title}</h1>
          {description && <p className="page-description">{description}</p>}
        </div>
        {children && <div className="page-header-actions">{children}</div>}
      </div>
    </div>
  );
}
