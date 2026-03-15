'use client';

import { useEffect, useState } from 'react';
import { ApexOptions } from 'apexcharts';
import ApexChart from 'react-apexcharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface AccessDistributionChartProps {
  data?: {
    label: string;
    value: number;
  }[];
}

export function AccessDistributionChart({
  data = [
    { label: 'Lectura', value: 45 },
    { label: 'Escritura', value: 30 },
    { label: 'Ejecución', value: 15 },
    { label: 'Administración', value: 10 },
  ],
}: AccessDistributionChartProps) {
  const options: ApexOptions = {
    labels: data.map(d => d.label),
    colors: ['#3B82F6', '#10B981', '#F59E0B', '#EF4444'],
    plotOptions: {
      pie: {
        donut: {
          size: '75%',
        },
      },
    },
    dataLabels: {
      enabled: true,
      formatter: function(val: string | number) {
        return Math.round(Number(val)) + '%';
      },
      style: {
        colors: ['#fff'],
      },
    },
    stroke: {
      colors: ['#fff'],
      width: 2,
    },
    responsive: [
      {
        breakpoint: 480,
        options: {
          chart: {
            height: 280,
          },
          legend: {
            position: 'bottom',
          },
        },
      },
    ],
    legend: {
      position: 'bottom',
      fontSize: '13px',
      fontFamily: 'inherit',
    },
  };

  const series = data.map(d => d.value);

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Distribución de Accesos</CardTitle>
        <p className="text-xs text-muted-foreground mt-1">Por tipo de permiso</p>
      </CardHeader>
      <CardContent>
        <ApexChart
          options={options}
          series={series}
          type="donut"
          height={300}
        />
      </CardContent>
    </Card>
  );
}
