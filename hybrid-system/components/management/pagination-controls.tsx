'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

type PaginationControlsProps = {
  currentPage: number;
  totalPages: number;
  itemsPerPage?: number;
  totalItems?: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange?: (itemsPerPage: number) => void;
  sizes?: number[];
  moreLimit?: number;
};

export function PaginationControls({
  currentPage,
  totalPages,
  itemsPerPage = 10,
  totalItems,
  onPageChange,
  onItemsPerPageChange,
  sizes = [5, 10, 25, 50, 100],
  moreLimit = 5,
}: PaginationControlsProps) {
  const start = totalItems && totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
  const end = totalItems && totalItems > 0 ? Math.min(currentPage * itemsPerPage, totalItems) : 0;
  
  const btnBaseClasses = 'size-7 p-0 text-sm';
  const btnArrowClasses = btnBaseClasses;
  const pageIndex = currentPage - 1; // Convert to 0-based for calculations
  
  // Pagination limit logic
  const currentGroupStart = Math.floor(pageIndex / moreLimit) * moreLimit;
  const currentGroupEnd = Math.min(currentGroupStart + moreLimit, totalPages);

  // Render page buttons based on the current group
  const renderPageButtons = () => {
    const buttons = [];
    for (let i = currentGroupStart; i < currentGroupEnd; i++) {
      const pageNumber = i + 1;
      buttons.push(
        <Button
          key={i}
          size="sm"
          mode="icon"
          variant="ghost"
          className={cn(btnBaseClasses, 'text-muted-foreground', {
            'bg-accent text-accent-foreground': currentPage === pageNumber,
          })}
          onClick={() => {
            if (currentPage !== pageNumber) {
              onPageChange(pageNumber);
            }
          }}
        >
          {pageNumber}
        </Button>,
      );
    }
    return buttons;
  };

  // Render a "previous" ellipsis button if there are previous pages to show
  const renderEllipsisPrevButton = () => {
    if (currentGroupStart > 0) {
      return (
        <Button
          size="sm"
          mode="icon"
          className={btnBaseClasses}
          variant="ghost"
          onClick={() => onPageChange(currentGroupStart)}
        >
          ...
        </Button>
      );
    }
    return null;
  };

  // Render a "next" ellipsis button if there are more pages to show after the current group
  const renderEllipsisNextButton = () => {
    if (currentGroupEnd < totalPages) {
      return (
        <Button
          className={btnBaseClasses}
          variant="ghost"
          size="sm"
          mode="icon"
          onClick={() => onPageChange(currentGroupEnd + 1)}
        >
          ...
        </Button>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-wrap flex-col sm:flex-row justify-between items-center gap-2.5 py-2.5 sm:py-0 grow">
      <div className="flex flex-wrap items-center space-x-2.5 pb-2.5 sm:pb-0 order-2 sm:order-1">
        <div className="text-sm text-muted-foreground">Filas por página</div>
        {onItemsPerPageChange && (
          <Select
            value={`${itemsPerPage}`}
            onValueChange={(value) => {
              const newPageSize = Number(value);
              onItemsPerPageChange(newPageSize);
            }}
          >
            <SelectTrigger className="w-fit h-7 text-sm" size="sm">
              <SelectValue placeholder={`${itemsPerPage}`} />
            </SelectTrigger>
            <SelectContent side="top" className="min-w-12">
              {sizes.map((size) => (
                <SelectItem key={size} value={`${size}`}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="flex flex-col sm:flex-row justify-center sm:justify-end items-center gap-2.5 pt-2.5 sm:pt-0 order-1 sm:order-2">
        <div className="text-sm text-muted-foreground text-nowrap order-2 sm:order-1">
          {totalItems && totalItems > 0 ? `${start} - ${end} de ${totalItems}` : 'Sin resultados'}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center space-x-1 order-1 sm:order-2">
            <Button
              size="sm"
              mode="icon"
              variant="ghost"
              className={btnArrowClasses}
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <span className="sr-only">Ir a página anterior</span>
              <ChevronLeft className="size-4" />
            </Button>

            {renderEllipsisPrevButton()}

            {renderPageButtons()}

            {renderEllipsisNextButton()}

            <Button
              size="sm"
              mode="icon"
              variant="ghost"
              className={btnArrowClasses}
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
            >
              <span className="sr-only">Ir a página siguiente</span>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
