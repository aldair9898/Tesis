'use client';

import { useState, useMemo } from 'react';
import type { Category } from '@/app/lib/definitions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, Search as SearchIcon, LayoutGrid, List } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { KeenIcon } from '@/components/keenicons';

type SystemGridProps = {
  categories: Category[];
  isLoading: boolean;
};

type ViewMode = 'grid' | 'list';

export function SystemGrid({ categories, isLoading }: SystemGridProps) {
  const [searchInput, setSearchInput] = useState('');
  const [sortBy, setSortBy] = useState('name-asc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Filtrar y ordenar categorías
  const filteredAndSortedCategories = useMemo(() => {
    let filtered = categories;

    // Filtrar por búsqueda
    if (searchInput) {
      filtered = filtered.filter((cat) =>
        cat.name.toLowerCase().includes(searchInput.toLowerCase()) ||
        (cat.description && cat.description.toLowerCase().includes(searchInput.toLowerCase()))
      );
    }

    // Ordenar
    const sorted = [...filtered];
    switch (sortBy) {
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.name.localeCompare(a.name));
        break;
      default:
        break;
    }

    return sorted;
  }, [categories, searchInput, sortBy]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-stretch gap-7">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-10 w-20" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, index) => (
            <Card key={index}>
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2 mt-2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 px-4 border-dashed border-2 rounded-lg">
        <h3 className="text-xl font-semibold text-foreground">No hay sistemas definidos</h3>
        <p className="text-muted-foreground mt-2">
          Empiece por crear categorías en la sección de{' '}
          <Link href="/settings" className="text-primary underline">
            Gestión de Accesos
          </Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-stretch gap-7">
      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
        {/* Search Input */}
        <div className="relative flex items-center flex-1">
          <SearchIcon
            className="absolute start-4 text-muted-foreground"
            size={16}
          />
          <Input
            value={searchInput}
            placeholder="Buscar sistemas..."
            onChange={(e) => setSearchInput(e.target.value)}
            className="ps-9 w-full"
          />
        </div>

        {/* Sort Select */}
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Ordenar por" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name-asc">Nombre: A - Z</SelectItem>
            <SelectItem value="name-desc">Nombre: Z - A</SelectItem>
          </SelectContent>
        </Select>

        {/* View Mode Toggle */}
        <ToggleGroup
          type="single"
          variant="outline"
          value={viewMode}
          onValueChange={(value) => {
            if (value === 'grid' || value === 'list') setViewMode(value);
          }}
        >
          <ToggleGroupItem value="grid">
            <LayoutGrid size={16} />
          </ToggleGroupItem>
          <ToggleGroupItem value="list">
            <List size={16} />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {/* Results Info */}
      <div className="flex flex-wrap items-center gap-5 justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">
          Mostrando {filteredAndSortedCategories.length} de {categories.length} sistemas
        </h3>
      </div>

      {/* Empty State After Filter */}
      {filteredAndSortedCategories.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-16 px-4 border-dashed border-2 rounded-lg">
          <h3 className="text-xl font-semibold text-foreground">No se encontraron resultados</h3>
          <p className="text-muted-foreground mt-2">
            No hay sistemas que coincidan con tu búsqueda.
          </p>
        </div>
      ) : (
        /* Grid/List View */
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mb-2'
              : 'grid grid-cols-1 gap-5 mb-2'
          }
        >
          {filteredAndSortedCategories.map((category) =>
            viewMode === 'grid' ? (
              /* Grid Card - Metronic Style */
              <Card
                key={category.id}
                className="flex flex-col hover:shadow-md transition-all group"
              >
                <CardContent className="flex flex-col items-center justify-center p-7.5 pb-5">
                  {/* Icon Container */}
                  <div className="mb-5 flex items-center justify-center w-full">
                    <div className="p-5 rounded-xl bg-primary/10 text-primary">
                      <KeenIcon icon="devices" className="text-3xl" />
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1.5 text-center">
                    {category.name}
                  </h3>

                  {/* Description */}
                  <p className="text-sm text-gray-700 dark:text-gray-400 text-center mb-5 line-clamp-2 min-h-[2.5rem]">
                    {category.description || 'Sistema de gestión'}
                  </p>

                  {/* Action Button */}
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="w-full group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors"
                  >
                    <Link href={`/external-systems/${category.id}`} className="flex items-center justify-center">
                      Acceder
                      <ArrowRight className="ms-1.5 h-3.5 w-3.5 transform transition-transform group-hover:translate-x-1" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              /* List Card */
              <Card
                key={category.id}
                className="flex flex-row items-center hover:border-primary transition-colors group"
              >
                <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-0 flex-shrink-0">
                  <div className="p-3 rounded-md bg-primary/10 text-primary flex-shrink-0">
                    <KeenIcon icon="devices" className="text-2xl" />
                  </div>
                  <CardTitle className="text-lg font-semibold">{category.name}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-row items-center justify-between flex-1">
                  <CardDescription className="mb-0 flex-1">
                    {category.description || 'Esta categoría no tiene una descripción.'}
                  </CardDescription>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="flex-shrink-0 ms-4"
                  >
                    <Link href={`/external-systems/${category.id}`}>
                      Acceder
                      <ArrowRight className="ms-2 h-4 w-4 transform transition-transform group-hover:translate-x-1" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )
          )}
        </div>
      )}
    </div>
  );
}
